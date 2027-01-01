-- 관리자의 구글 드라이브가 기록 사본을 받아가는 곳. 한 번 쓰는 연결 번호와 열쇠는 해시로만 남긴다.
create table public.bbd_backup (
  id smallint primary key default 1 check (id = 1),
  code_hash text, code_until timestamptz, key_hash text, last_at timestamptz
);
alter table public.bbd_backup enable row level security;
revoke all on public.bbd_backup from anon, authenticated;
grant all on public.bbd_backup to service_role;

create function public.bbd_backup_pair(p_code_hash text, p_key_hash text) returns boolean
language plpgsql security invoker set search_path = '' as $$
begin
  update public.bbd_backup set key_hash = p_key_hash, code_hash = null, code_until = null
    where id = 1 and code_hash = p_code_hash and code_until > now();
  return found;
end $$;

-- 로그인 기기, 비밀번호 시도, 알림 주소, 초대 코드는 사본에 넣지 않는다.
create function public.bbd_backup_data(p_key_hash text) returns jsonb
language plpgsql security invoker set search_path = '' as $$
begin
  update public.bbd_backup set last_at = now() where id = 1 and key_hash = p_key_hash;
  if not found then return null; end if;
  return jsonb_build_object(
    'members', (select jsonb_agg(to_jsonb(m) order by m.id) from public.bbd_members m),
    'settings', (select to_jsonb(s) - 'invite_hash' from public.bbd_settings s where id = 1),
    'games', (select coalesce(jsonb_agg(to_jsonb(g) || jsonb_build_object('beers', (select coalesce(jsonb_agg(to_jsonb(b) - 'game_id' order by b.round), '[]') from public.bbd_beers b where b.game_id = g.id)) order by g.played_on, g.seq), '[]') from public.bbd_games g),
    'photos', (select coalesce(jsonb_agg(to_jsonb(p) order by p.created_at, p.id), '[]') from public.bbd_photos p),
    'duels', (select coalesce(jsonb_agg(to_jsonb(d) || jsonb_build_object('replies', (select coalesce(jsonb_agg(to_jsonb(r) - 'duel_id' order by r.member_id), '[]') from public.bbd_replies r where r.duel_id = d.id)) order by d.play_on), '[]') from public.bbd_duels d));
end $$;
revoke all on function public.bbd_backup_pair(text, text), public.bbd_backup_data(text) from public, anon, authenticated;
grant execute on function public.bbd_backup_pair(text, text), public.bbd_backup_data(text) to service_role;
