import { createClient } from "npm:@supabase/supabase-js@2";

// 관리자의 구글 드라이브가 기록 사본을 받아가는 곳. 열쇠는 드라이브 쪽이 만들고 여기에는 해시만 남는다.
const secrets = Deno.env.get("SUPABASE_SECRET_KEYS");
const key = (secrets && JSON.parse(secrets)["default"]) || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const db = createClient(Deno.env.get("SUPABASE_URL")!, key, { auth: { persistSession: false } });

const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const hash = async (s: string) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))]
    .map((b) => b.toString(16).padStart(2, "0")).join("");

Deno.serve(async (req) => {
  try {
    if (req.method !== "POST") return reply(405, { error: "method" });
    const given = req.headers.get("x-backup-key") ?? "";
    if (!/^[0-9a-f]{64}$/.test(given)) return reply(401, { error: "key" });
    const body = await req.json().catch(() => null);
    if (body?.action === "pair") {
      if (typeof body.code !== "string" || !/^[0-9a-f]{24}$/.test(body.code)) return reply(400, { error: "code" });
      const r = await db.rpc("bbd_backup_pair", { p_code_hash: await hash(body.code), p_key_hash: await hash(given) });
      if (r.error) throw r.error;
      return r.data ? reply(200, { paired: true }) : reply(403, { error: "code" });
    }
    if (body?.action === "data") {
      const r = await db.rpc("bbd_backup_data", { p_key_hash: await hash(given) });
      if (r.error) throw r.error;
      if (!r.data) return reply(401, { error: "key" });
      const day = new Map(r.data.games.map((g: { id: string; played_on: string }) => [g.id, g.played_on]));
      const list = r.data.photos as { id: string; game_id: string; path: string }[], urls = new Map<string, string>();
      if (list.length) {
        const signed = await db.storage.from("bbd").createSignedUrls(list.map((p) => p.path), 1800);
        if (signed.error) throw signed.error;
        for (const u of signed.data) if (u.path && u.signedUrl) urls.set(u.path, u.signedUrl);
      }
      return reply(200, { data: r.data, photos: list.filter((p) => urls.has(p.path)).map((p) => ({ name: `${day.get(p.game_id)}_${p.id.slice(0, 8)}.jpg`, url: urls.get(p.path) })) });
    }
    return reply(404, { error: "action" });
  } catch (e) {
    console.error(e instanceof Error ? e.name : (e as { code?: string })?.code ?? "db");
    return reply(500, { error: "server" });
  }
});
