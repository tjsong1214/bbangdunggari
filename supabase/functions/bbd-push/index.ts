import { createClient } from "npm:@supabase/supabase-js@2";
import { b64, seal, sign, un64 } from "./webpush.ts";

// 아이폰 홈 화면 앱에 결투 소식을 바로 보낸다. 안드로이드 앱은 스스로 확인하므로 여기서 다루지 않는다.
const secrets = Deno.env.get("SUPABASE_SECRET_KEYS");
const key = (secrets && JSON.parse(secrets)["default"]) || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const db = createClient(Deno.env.get("SUPABASE_URL")!, key, { auth: { persistSession: false } });
const ORIGINS = ["https://tjsong1214.github.io", "http://localhost:8000"], SITE = "https://tjsong1214.github.io/bbangdunggari/";
// 정해진 알림 회사의 주소로만 보낸다.
const HOSTS = /^(web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com)$/;
class Fail extends Error { constructor(public status: number, public code: string) { super(code); } }
// deno-lint-ignore no-explicit-any
type Any = any;
const ok = (r: Any) => { if (r.error) { console.error(r.error); throw new Fail(500, "server"); } return r.data; };
const hash = async (s: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const uuid = (v: unknown) => { if (typeof v !== "string" || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v)) throw new Fail(400, "input"); return v; };
const day = (d: string) => { const x = new Date(d + "T00:00:00Z"); return `${x.getUTCMonth() + 1}월 ${x.getUTCDate()}일 ${"일월화수목금토"[x.getUTCDay()]}요일`; };

async function vapid(): Promise<JsonWebKey> {
  const read = async () => ok(await db.from("bbd_vapid").select("jwk").maybeSingle())?.jwk;
  const have = await read(); if (have) return have;
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]) as CryptoKeyPair;
  const { kty, crv, x, y, d } = await crypto.subtle.exportKey("jwk", pair.privateKey);
  await db.from("bbd_vapid").insert({ jwk: { kty, crv, x, y, d } }); // 동시에 만들었으면 먼저 저장된 것을 쓴다
  return await read();
}
async function send(members: number[], message: { title: string; body: string; duel: string }) {
  const list = ok(await db.from("bbd_push").select("device_id, endpoint, p256dh, auth, bbd_devices!inner(member_id, revoked_at)").in("bbd_devices.member_id", members).is("bbd_devices.revoked_at", null));
  if (!list.length) return 0;
  const jwk = await vapid(); let sent = 0;
  await Promise.all(list.map(async (p: Any) => {
    try {
      const r = await fetch(p.endpoint, {
        method: "POST", signal: AbortSignal.timeout(10000), redirect: "error",
        headers: { authorization: await sign(p.endpoint, jwk, SITE), "content-encoding": "aes128gcm", "content-type": "application/octet-stream", ttl: "86400", urgency: "high" },
        body: await seal(JSON.stringify(message), p.p256dh, p.auth),
      });
      if (r.ok) sent++; else console.error("push", r.status, (await r.text()).slice(0, 200));
      if (r.status === 404 || r.status === 410) await db.from("bbd_push").delete().eq("device_id", p.device_id); // 알림을 끈 휴대폰
    } catch (e) { console.error("push", e); }
  }));
  return sent;
}
/** 같은 소식을 두 번 보내지 않는다. */
const once = async (k: string) => { const r = await db.from("bbd_sent").insert({ key: k }); if (r.error && r.error.code !== "23505") ok(r); return !r.error; };

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") ?? "";
  const headers: Record<string, string> = {
    "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "vary": "origin", "access-control-allow-origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
    "access-control-allow-headers": "content-type, x-device-token", "access-control-allow-methods": "POST, OPTIONS",
  };
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  try {
    const token = req.headers.get("x-device-token"), b = await req.json().catch(() => null);
    if (req.method !== "POST" || !b) throw new Fail(400, "input");
    if (!token) throw new Fail(401, "device");
    const dev = ok(await db.from("bbd_devices").select("id, member_id, bbd_members!inner(nick)").eq("token_hash", await hash(token)).is("revoked_at", null).maybeSingle());
    if (!dev) throw new Fail(401, "device");
    const me = dev.member_id as number, nick = dev.bbd_members.nick as string, rest = [1, 2, 3].filter((i) => i !== me);
    if (b.action === "key") { const j = await vapid(); return reply({ key: b64(new Uint8Array([4, ...un64(j.x!), ...un64(j.y!)])) }); }
    if (b.action === "on") {
      const s = b.sub, k = s?.keys; let url: URL;
      try { url = new URL(s.endpoint); } catch { throw new Fail(400, "input"); }
      if (url.protocol !== "https:" || url.port || !HOSTS.test(url.hostname) || !/^[\w-]{87}=?$/.test(k?.p256dh) || !/^[\w-]{22}(==)?$/.test(k?.auth)) throw new Fail(400, "input");
      ok(await db.from("bbd_push").delete().eq("endpoint", s.endpoint).neq("device_id", dev.id));
      ok(await db.from("bbd_push").upsert({ device_id: dev.id, endpoint: s.endpoint, p256dh: k.p256dh, auth: k.auth }));
      return reply({ on: true });
    }
    if (b.action === "test") return reply({ sent: await send([me], { title: `${nick}의 결투 신청`, body: "이렇게 보여요", duel: "" }) });
    if (b.action === "duel") {
      const d = ok(await db.from("bbd_duels").select("id, play_on, say, from_id").eq("id", uuid(b.id)).maybeSingle());
      if (!d || d.from_id !== me) throw new Fail(400, "input");
      return reply({ sent: await once(`d${d.id}`) ? await send(rest, { title: `${nick}의 결투 신청`, body: `${day(d.play_on)}. ${d.say}`, duel: d.id }) : 0 });
    }
    if (b.action === "reply") {
      const r = ok(await db.from("bbd_replies").select("yes, at, bbd_duels!inner(id, play_on, from_id)").eq("duel_id", uuid(b.id)).eq("member_id", me).maybeSingle());
      if (!r) throw new Fail(400, "input");
      return reply({ sent: await once(`r${r.bbd_duels.id}${me}${r.at}`) ? await send([r.bbd_duels.from_id], { title: r.yes ? `${nick}의 답: 받아들일게` : `${nick}의 답: 그날은 어려워`, body: day(r.bbd_duels.play_on), duel: r.bbd_duels.id }) : 0 });
    }
    throw new Fail(404, "action");
  } catch (e) {
    const f = e instanceof Fail ? e : new Fail(500, "server");
    if (!(e instanceof Fail)) console.error(e);
    return reply({ error: f.code }, f.status);
  }
});
