import { createClient } from "npm:@supabase/supabase-js@2";

// 빵둥가리 당구장 서버. 비밀번호는 Supabase의 비밀 값에만 있고 코드에는 없다.
const secrets = Deno.env.get("SUPABASE_SECRET_KEYS");
const key = (secrets && JSON.parse(secrets)["default"]) || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const db = createClient(Deno.env.get("SUPABASE_URL")!, key, { auth: { persistSession: false } });
const ORIGINS = ["https://tjsong1214.github.io", "http://localhost:8000"];
const KST = 9 * 3600000;

class Fail extends Error {
  constructor(public status: number, public code: string) { super(code); }
}
type Body = Record<string, unknown>;
type User = { id: number; admin: boolean; device: number };
// deno-lint-ignore no-explicit-any
const ok = <T>(r: { data: T; error: any }): NonNullable<T> => {
  if (r.error) { console.error(r.error); throw new Fail(500, "server"); }
  return r.data as NonNullable<T>;
};
const hash = async (s: string) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))]
    .map((b) => b.toString(16).padStart(2, "0")).join("");
const today = () => new Date(Date.now() + KST).toISOString().slice(0, 10);
const bad = () => new Fail(400, "input");
const date = (v: unknown) => {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw bad();
  const ms = Date.parse(v + "T00:00:00Z");
  if (Number.isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== v) throw bad();
  return v;
};
const text = (v: unknown, max = 40) => { if (typeof v !== "string" || v.trim().length > max) throw bad(); return v.trim(); };
const whole = (v: unknown, min: number, max: number) => { if (!Number.isInteger(v) || (v as number) < min || (v as number) > max) throw bad(); return v as number; };
const uuid = (v: unknown) => { if (typeof v !== "string" || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v)) throw bad(); return v; };
const rank = (v: unknown) => { if (!Array.isArray(v) || v.length !== 3 || [...v].sort().join() !== "1,2,3") throw bad(); return v as number[]; };

async function checkInvite(invite: unknown) {
  const s = ok(await db.from("bbd_settings").select("invite_hash").single());
  if (typeof invite !== "string" || !s.invite_hash || (await hash(invite)) !== s.invite_hash) throw new Fail(403, "invite");
}
async function me(req: Request): Promise<User> {
  const token = req.headers.get("x-device-token");
  if (!token) throw new Fail(401, "device");
  const r = await db.from("bbd_devices").select("id, bbd_members!inner(id, is_admin)").eq("token_hash", await hash(token)).is("revoked_at", null).maybeSingle();
  if (r.error) throw new Fail(500, "server");
  if (!r.data) throw new Fail(401, "device");
  await db.from("bbd_devices").update({ last_seen_at: new Date().toISOString() }).eq("id", r.data.id);
  const m = r.data.bbd_members as unknown as { id: number; is_admin: boolean };
  return { id: m.id, admin: m.is_admin, device: r.data.id };
}
const names = async (b: Body) => { await checkInvite(b.invite); return { members: ok(await db.from("bbd_members").select("id, nick, art").order("id")) }; };
async function login(b: Body, req: Request) {
  await checkInvite(b.invite);
  const pin = Deno.env.get("BBD_PIN") ?? Deno.env.get("CREW_PIN");
  if (!pin || !/^\d{6}$/.test(pin)) throw new Fail(503, "pin_not_set");
  const member = whole(b.member_id, 1, 3);
  // 먼저 실패로 적고 나서 센다. 동시에 여러 번 시도해도 제한을 넘지 못한다.
  const client = await hash((req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim());
  const attempt = ok(await db.from("bbd_attempts").insert({ client_hash: client, member_id: member }).select("id").single());
  const since = new Date(Date.now() - 15 * 60000).toISOString();
  const count = async (col: string, v: string | number) => {
    const r = await db.from("bbd_attempts").select("id", { count: "exact", head: true }).eq(col, v).eq("succeeded", false).gte("at", since);
    if (r.error) throw new Fail(500, "server");
    return r.count ?? 0;
  };
  if ((await count("client_hash", client)) > 5 || (await count("member_id", member)) > 10) throw new Fail(429, "wait");
  if ((await hash(String(b.pin ?? ""))) !== (await hash(pin))) throw new Fail(403, "pin");
  const token = [...crypto.getRandomValues(new Uint8Array(32))].map((x) => x.toString(16).padStart(2, "0")).join("");
  const made = await db.from("bbd_devices").insert({ member_id: member, token_hash: await hash(token) });
  await db.from("bbd_attempts").update({ succeeded: true }).eq("id", attempt.id);
  if (made.error) throw new Fail(made.error.code === "23505" ? 409 : 500, made.error.code === "23505" ? "taken" : "server");
  return { token };
}

async function state(_: Body, user: User) {
  const [members, set, games, duels] = await Promise.all([
    db.from("bbd_members").select("id, nick, art, base").order("id").then(ok),
    db.from("bbd_settings").select("win, beer, lo, hi, guide").single().then(ok),
    db.from("bbd_games").select("id, played_on, seq, venue, bar, first, second, third, made_by, bbd_beers(round, first, second, third, cans), bbd_photos(id, path, created_at, made_by)").order("played_on").order("seq").then(ok),
    db.from("bbd_duels").select("id, play_on, from_id, venue, say, bbd_replies(member_id, yes)").order("play_on").then(ok),
  ]);
  const paths = games.flatMap((g) => g.bbd_photos.map((p) => p.path)), urls = new Map<string, string>();
  if (paths.length) for (const u of ok(await db.storage.from("bbd").createSignedUrls(paths, 86400))) if (u.path && u.signedUrl) urls.set(u.path, u.signedUrl);
  const { guide, ...rules } = set;
  return {
    today: today(), me: { id: user.id, admin: user.admin }, members, rules, guide,
    games: games.map((g) => ({
      id: g.id, on: g.played_on, seq: g.seq, by: g.made_by, venue: g.venue, bar: g.bar, rank: [g.first, g.second, g.third],
      beers: g.bbd_beers.sort((a, b) => a.round - b.round).map((b) => ({ rank: [b.first, b.second, b.third], cans: b.cans })),
      photos: g.bbd_photos.filter((p) => urls.has(p.path)).sort((a, b) => (a.created_at < b.created_at ? -1 : 1)).map((p) => ({ id: p.id, by: p.made_by, url: urls.get(p.path) })),
    })),
    duels: duels.map((d) => ({ id: d.id, on: d.play_on, from: d.from_id, venue: d.venue, say: d.say, replies: Object.fromEntries(d.bbd_replies.map((r) => [r.member_id, r.yes])) })),
  };
}
const after = async (user: User, more = {}) => ({ ...more, state: await state({}, user) });
const admin = (user: User) => { if (!user.admin) throw new Fail(403, "admin"); };
/** 올린 사람과 관리자만 지울 수 있다. */
const owner = async (table: "bbd_games" | "bbd_photos", id: string, user: User) => {
  const r = await db.from(table).select("made_by").eq("id", id).maybeSingle();
  if (r.error) throw new Fail(500, "server");
  if (!r.data) throw new Fail(409, "gone");
  if (!user.admin && r.data.made_by !== user.id) throw new Fail(403, "owner");
};

// 기록하기와 사진 올리기는 셋 모두 할 수 있다.

async function game_save(b: Body, user: User) {
  const g = b.game as Body;
  if (!g || typeof g !== "object" || !Array.isArray(g.beers) || g.beers.length > 20) throw bad();
  const on = date(g.on);
  if (on > today()) throw new Fail(400, "future");
  if (on < "2020-01-01") throw bad();
  const r = await db.rpc("bbd_put_game", {
    p_id: g.id == null ? null : uuid(g.id), p_on: on, p_venue: text(g.venue), p_bar: text(g.bar), p_rank: rank(g.rank),
    p_beers: g.beers.map((x: Body) => ({ rank: rank(x?.rank), cans: whole(x?.cans, 1, 9) })),
    p_by: user.id, p_all: user.admin, p_again: b.again === true,
  });
  if (r.error) { if (["gone", "twin"].includes(r.error.message)) throw new Fail(409, r.error.message); if (r.error.message === "owner") throw new Fail(403, "owner"); console.error(r.error); throw new Fail(500, "server"); }
  return await after(user, { id: r.data });
}
async function game_delete(b: Body, user: User) {
  const id = uuid(b.id);
  await owner("bbd_games", id, user);
  const photos = ok(await db.from("bbd_photos").select("path").eq("game_id", id));
  if (!ok(await db.from("bbd_games").delete().eq("id", id).select("id")).length) throw new Fail(409, "gone");
  if (photos.length) await db.storage.from("bbd").remove(photos.map((p) => p.path));
  return await after(user);
}
async function photo_add(b: Body, user: User) {
  const id = uuid(b.game_id);
  if (typeof b.data !== "string" || b.data.length > 4000000) throw new Fail(400, "photo");
  let bytes: Uint8Array;
  try { bytes = Uint8Array.from(atob(b.data), (c) => c.charCodeAt(0)); } catch { throw new Fail(400, "photo"); }
  if (bytes.length > 3000000 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) throw new Fail(400, "photo");
  const g = await db.from("bbd_games").select("id, bbd_photos(id)").eq("id", id).maybeSingle();
  if (g.error) throw new Fail(500, "server");
  if (!g.data) throw new Fail(409, "gone");
  if (g.data.bbd_photos.length >= 9) throw new Fail(400, "many");
  const path = `${id}/${crypto.randomUUID()}.jpg`;
  const up = await db.storage.from("bbd").upload(path, bytes, { contentType: "image/jpeg" });
  if (up.error) { console.error(up.error); throw new Fail(500, "server"); }
  ok(await db.from("bbd_photos").insert({ game_id: id, path, made_by: user.id }).select("id").single());
  return await after(user);
}
async function photo_delete(b: Body, user: User) {
  const id = uuid(b.id);
  await owner("bbd_photos", id, user);
  const gone = ok(await db.from("bbd_photos").delete().eq("id", id).select("path"));
  if (gone.length) await db.storage.from("bbd").remove(gone.map((p) => p.path));
  return await after(user);
}
async function settings_save(b: Body, user: User) {
  admin(user);
  const base = b.base as Record<string, unknown>;
  if (!base || typeof base !== "object") throw bad();
  const r = await db.rpc("bbd_save_settings", {
    p_base: Object.fromEntries(["1", "2", "3"].map((i) => [i, whole(base[i], 1, 60)])),
    p_win: whole(b.win, 0, 5), p_beer: whole(b.beer, 0, 5), p_lo: whole(b.lo, 1, 30), p_hi: whole(b.hi, 31, 99),
  });
  if (r.error) { console.error(r.error); throw new Fail(500, "server"); }
  return await after(user);
}

// 결투 신청과 답은 셋 모두 할 수 있다.
async function duel_send(b: Body, user: User) {
  const on = date(b.on);
  if (on <= today()) throw new Fail(400, "past");
  if (Date.parse(on) > Date.now() + 366 * 86400000) throw bad();
  const say = text(b.say); if (!say) throw bad();
  const r = await db.from("bbd_duels").insert({ play_on: on, from_id: user.id, venue: text(b.venue), say }).select("id").single();
  if (r.error) { if (r.error.code === "23505") throw new Fail(409, "exists"); console.error(r.error); throw new Fail(500, "server"); }
  return await after(user, { id: r.data.id });
}
async function duel_reply(b: Body, user: User) {
  if (typeof b.yes !== "boolean") throw bad();
  const id = uuid(b.id), d = await db.from("bbd_duels").select("from_id").eq("id", id).maybeSingle();
  if (d.error) throw new Fail(500, "server");
  if (!d.data) throw new Fail(409, "gone");
  if (d.data.from_id === user.id) throw bad();
  ok(await db.from("bbd_replies").upsert({ duel_id: id, member_id: user.id, yes: b.yes, at: new Date().toISOString() }).select("yes").single());
  return await after(user);
}
async function duel_cancel(b: Body, user: User) {
  ok(await db.from("bbd_duels").delete().eq("id", uuid(b.id)).eq("from_id", user.id).select("id"));
  return await after(user);
}
async function logout(_: Body, user: User) {
  ok(await db.from("bbd_devices").update({ revoked_at: new Date().toISOString() }).eq("id", user.device).select("id"));
  return { done: true };
}

const OPEN: Record<string, (b: Body, r: Request) => Promise<unknown>> = { names, login };
const ACTIONS: Record<string, (b: Body, u: User) => Promise<unknown>> = { state, game_save, game_delete, photo_add, photo_delete, settings_save, duel_send, duel_reply, duel_cancel, logout };
Deno.serve(async (req) => {
  const origin = req.headers.get("origin") ?? "";
  const headers: Record<string, string> = {
    "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "vary": "origin",
    "access-control-allow-origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
    "access-control-allow-headers": "content-type, x-device-token", "access-control-allow-methods": "POST, OPTIONS",
  };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  try {
    if (req.method !== "POST") throw new Fail(405, "method");
    const body = await req.json().catch(() => null), a = String(body?.action);
    if (!body || typeof body !== "object") throw bad();
    if (Object.hasOwn(OPEN, a)) return new Response(JSON.stringify(await OPEN[a](body, req)), { headers });
    const user = await me(req);
    if (!Object.hasOwn(ACTIONS, a)) throw new Fail(404, "action");
    return new Response(JSON.stringify(await ACTIONS[a](body, user)), { headers });
  } catch (e) {
    const f = e instanceof Fail ? e : new Fail(500, "server");
    if (!(e instanceof Fail)) console.error(e);
    return new Response(JSON.stringify({ error: f.code }), { status: f.status, headers });
  }
});
