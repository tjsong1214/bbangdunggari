import { createClient } from "npm:@supabase/supabase-js@2";

// 소개 페이지에 별명과 소개 글을 준다. 초대 링크로 연 사람만 받을 수 있고, 승부 기록은 주지 않는다.
const secrets = Deno.env.get("SUPABASE_SECRET_KEYS");
const key = (secrets && JSON.parse(secrets)["default"]) || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const db = createClient(Deno.env.get("SUPABASE_URL")!, key, { auth: { persistSession: false } });
const ORIGINS = ["https://tjsong1214.github.io", "http://localhost:8000"];
const hash = async (s: string) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))]
    .map((b) => b.toString(16).padStart(2, "0")).join("");

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") ?? "";
  const reply = (status: number, body: unknown) =>
    new Response(body === null ? null : JSON.stringify(body), { status, headers: {
      "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "vary": "origin",
      "access-control-allow-origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
      "access-control-allow-headers": "content-type", "access-control-allow-methods": "POST, OPTIONS",
    } });
  if (req.method === "OPTIONS") return reply(204, null);
  if (req.method !== "POST") return reply(405, { error: "method" });
  const body = await req.json().catch(() => null), invite = body?.invite;
  if (typeof invite !== "string" || invite.length > 64) return reply(403, { error: "invite" });
  const [set, members] = await Promise.all([
    db.from("bbd_settings").select("win, beer, lo, hi, guide, invite_hash").single(),
    db.from("bbd_members").select("id, nick, art, base").order("id"),
  ]);
  if (set.error || members.error) { console.error(set.error ?? members.error); return reply(500, { error: "server" }); }
  const { invite_hash, guide, ...rules } = set.data;
  if (!invite_hash || (await hash(invite)) !== invite_hash) return reply(403, { error: "invite" });
  return reply(200, { members: members.data, rules, guide });
});
