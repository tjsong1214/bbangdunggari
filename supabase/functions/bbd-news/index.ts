import { createClient } from "npm:@supabase/supabase-js@2";

// 휴대폰이 지난번에 본 뒤로 온 결투 신청과 답을 알려준다. 등록된 기기만 볼 수 있다.
const secrets = Deno.env.get("SUPABASE_SECRET_KEYS");
const key = (secrets && JSON.parse(secrets)["default"]) || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const db = createClient(Deno.env.get("SUPABASE_URL")!, key, { auth: { persistSession: false } });

const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const hash = async (s: string) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))]
    .map((b) => b.toString(16).padStart(2, "0")).join("");
const day = (d: string) => { const x = new Date(d + "T00:00:00Z"); return `${x.getUTCMonth() + 1}월 ${x.getUTCDate()}일 ${"일월화수목금토"[x.getUTCDay()]}요일`; };

Deno.serve(async (req) => {
  try {
    if (req.method !== "POST") return reply(405, { error: "method" });
    const token = req.headers.get("x-device-token");
    if (!token) return reply(401, { error: "device" });
    const device = await db.from("bbd_devices").select("member_id").eq("token_hash", await hash(token)).is("revoked_at", null).maybeSingle();
    if (device.error) throw device.error;
    if (!device.data) return reply(401, { error: "device" });
    const me = device.data.member_id, after = (await req.json().catch(() => null))?.after;
    // 처음 묻는 휴대폰에는 예전 소식을 알리지 않는다.
    if (typeof after !== "string" || !/^\d{4}-\d{2}-\d{2}T[\d:.]+(Z|[+-]\d{2}:\d{2})$/.test(after) || Number.isNaN(Date.parse(after))) return reply(200, { after: new Date().toISOString(), news: [] });
    const [who, duels, answers] = await Promise.all([
      db.from("bbd_members").select("id, nick, art"),
      db.from("bbd_duels").select("id, play_on, say, from_id, created_at").gt("created_at", after).neq("from_id", me),
      db.from("bbd_replies").select("member_id, yes, at, bbd_duels!inner(id, play_on, from_id)").gt("at", after).neq("member_id", me).eq("bbd_duels.from_id", me),
    ]);
    for (const r of [who, duels, answers]) if (r.error) throw r.error;
    // deno-lint-ignore no-explicit-any
    const m = (id: number) => { const x = (who.data as any[]).find((o) => o.id === id); return { nick: x.nick, art: x.art }; };
    const news = [
      // deno-lint-ignore no-explicit-any
      ...(duels.data as any[]).map((d) => ({ at: d.created_at, key: `d${d.id}`, duel: d.id, ...m(d.from_id), title: "결투 신청!", text: `${day(d.play_on)}. ${d.say}` })),
      // deno-lint-ignore no-explicit-any
      ...(answers.data as any[]).map((a) => ({ at: a.at, key: `r${a.bbd_duels.id}${a.member_id}`, duel: a.bbd_duels.id, ...m(a.member_id), title: a.yes ? "결투를 받아들였어요!" : "그날은 어렵대요", text: day(a.bbd_duels.play_on) })),
    ].sort((a, b) => (a.at < b.at ? -1 : 1));
    return reply(200, { after: news.length ? news[news.length - 1].at : after, news });
  } catch (e) {
    console.error(e);
    return reply(500, { error: "server" });
  }
});
