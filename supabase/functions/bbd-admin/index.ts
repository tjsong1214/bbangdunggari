import { createClient } from "npm:@supabase/supabase-js@2";

// 관리자 화면. 휴대폰은 자기 앱 버전만 알리고(mine), 모아서 보는 것(see)은 관리자만 할 수 있다.
const secrets = Deno.env.get("SUPABASE_SECRET_KEYS");
const key = (secrets && JSON.parse(secrets)["default"]) || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const db = createClient(Deno.env.get("SUPABASE_URL")!, key, { auth: { persistSession: false } });
const ORIGINS = ["https://tjsong1214.github.io", "http://localhost:8000"];
const hash = async (s: string) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") ?? "";
  const headers: Record<string, string> = {
    "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "vary": "origin",
    "access-control-allow-origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
    "access-control-allow-headers": "content-type, x-device-token", "access-control-allow-methods": "POST, OPTIONS",
  };
  const say = (status: number, o: unknown) => new Response(JSON.stringify(o), { status, headers });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return say(405, { error: "method" });
  try {
    const token = req.headers.get("x-device-token"), b = await req.json().catch(() => null);
    if (!token) return say(401, { error: "device" });
    const d = await db.from("bbd_devices").select("id, bbd_members!inner(is_admin)").eq("token_hash", await hash(token)).is("revoked_at", null).maybeSingle();
    if (d.error) throw d.error;
    if (!d.data) return say(401, { error: "device" });
    if (b?.action === "mine") {
      const v = b.version ?? null;
      if (!["app", "ios", "web"].includes(b.kind) || (v !== null && (!Number.isInteger(v) || v < 1 || v > 100000))) return say(400, { error: "input" });
      const r = await db.from("bbd_devices").update({ kind: b.kind, app_version: v }).eq("id", d.data.id);
      if (r.error) throw r.error;
      return say(200, { done: true });
    }
    if (b?.action === "see") {
      if (!(d.data.bbd_members as unknown as { is_admin: boolean }).is_admin) return say(403, { error: "admin" });
      const r = await db.rpc("bbd_admin_view");
      if (r.error) throw r.error;
      return say(200, r.data);
    }
    return say(404, { error: "action" });
  } catch (e) {
    console.error(e);
    return say(500, { error: "server" });
  }
});
