-- 빵둥가리 당구장. 같은 프로젝트의 다른 앱과 섞이지 않게 모두 bbd_로 시작한다.
create table public.bbd_members (
  id smallint primary key check (id between 1 and 3),
  nick text not null check (char_length(nick) between 1 and 8),
  art text not null unique check (art in ('b', 'd', 'g')),
  base smallint not null check (base between 1 and 60),
  is_admin boolean not null default false
);
create table public.bbd_settings (
  id smallint primary key default 1 check (id = 1),
  win smallint not null default 1 check (win between 0 and 5),
  beer smallint not null default 2 check (beer between 0 and 5),
  lo smallint not null default 5 check (lo between 1 and 30),
  hi smallint not null default 40 check (hi between 31 and 99),
  invite_hash text,
  guide jsonb not null
);
create table public.bbd_devices (
  id bigint generated always as identity primary key,
  member_id smallint not null references public.bbd_members,
  token_hash text not null unique,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  revoked_at timestamptz
);
create unique index bbd_devices_one on public.bbd_devices (member_id) where revoked_at is null;
create table public.bbd_attempts (
  id bigint generated always as identity primary key,
  client_hash text not null,
  member_id smallint not null,
  succeeded boolean not null default false,
  at timestamptz not null default now()
);
create index bbd_attempts_at on public.bbd_attempts (at);
create table public.bbd_games (
  id uuid primary key default gen_random_uuid(),
  played_on date not null,
  seq smallint not null check (seq > 0),
  venue text not null default '' check (char_length(venue) <= 40),
  bar text not null default '' check (char_length(bar) <= 40),
  first smallint not null references public.bbd_members,
  second smallint not null references public.bbd_members,
  third smallint not null references public.bbd_members,
  legacy_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (played_on, seq),
  check (first <> second and second <> third and first <> third)
);
create table public.bbd_beers (
  game_id uuid not null references public.bbd_games on delete cascade,
  round smallint not null check (round between 1 and 20),
  first smallint not null references public.bbd_members,
  second smallint not null references public.bbd_members,
  third smallint not null references public.bbd_members,
  cans smallint not null default 1 check (cans between 1 and 9),
  primary key (game_id, round),
  check (first <> second and second <> third and first <> third)
);
create table public.bbd_photos (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.bbd_games on delete cascade,
  path text not null unique,
  created_at timestamptz not null default now()
);
create index bbd_photos_game on public.bbd_photos (game_id);
create table public.bbd_duels (
  id uuid primary key default gen_random_uuid(),
  play_on date not null unique,
  from_id smallint not null references public.bbd_members,
  venue text not null default '' check (char_length(venue) <= 40),
  say text not null check (char_length(say) between 1 and 40),
  created_at timestamptz not null default now()
);
create table public.bbd_replies (
  duel_id uuid not null references public.bbd_duels on delete cascade,
  member_id smallint not null references public.bbd_members,
  yes boolean not null,
  at timestamptz not null default now(),
  primary key (duel_id, member_id)
);

-- 휴대폰에서 표를 직접 읽거나 쓰지 못한다. 서버 기능을 거쳐야만 한다.
do $$ declare t text; begin
  foreach t in array array['members','settings','devices','attempts','games','beers','photos','duels','replies'] loop
    execute format('alter table public.bbd_%s enable row level security', t);
    execute format('revoke all on public.bbd_%s from anon, authenticated', t);
    execute format('grant all on public.bbd_%s to service_role', t);
  end loop;
end $$;

-- 한 판과 맥주 라운드를 한 번에 저장한다. 중간에 실패하면 아무것도 바뀌지 않는다.
create function public.bbd_save_game(p_id uuid, p_on date, p_venue text, p_bar text, p_rank smallint[], p_beers jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare v_id uuid := p_id; v_seq smallint;
begin
  perform pg_advisory_xact_lock(hashtext('bbd_games'));
  if v_id is null then
    select coalesce(max(seq), 0) + 1 into v_seq from public.bbd_games where played_on = p_on;
    insert into public.bbd_games (played_on, seq, venue, bar, first, second, third)
      values (p_on, v_seq, p_venue, p_bar, p_rank[1], p_rank[2], p_rank[3]) returning id into v_id;
  else
    select case when played_on = p_on then seq else (select coalesce(max(g.seq), 0) + 1 from public.bbd_games g where g.played_on = p_on) end
      into v_seq from public.bbd_games where id = v_id;
    if v_seq is null then raise exception 'gone'; end if;
    update public.bbd_games set played_on = p_on, seq = v_seq, venue = p_venue, bar = p_bar, first = p_rank[1], second = p_rank[2], third = p_rank[3], updated_at = now() where id = v_id;
    delete from public.bbd_beers where game_id = v_id;
  end if;
  insert into public.bbd_beers (game_id, round, first, second, third, cans)
    select v_id, n, (b->'rank'->>0)::smallint, (b->'rank'->>1)::smallint, (b->'rank'->>2)::smallint, (b->>'cans')::smallint
    from jsonb_array_elements(p_beers) with ordinality x(b, n);
  return v_id;
end $$;
create function public.bbd_save_settings(p_base jsonb, p_win smallint, p_beer smallint, p_lo smallint, p_hi smallint)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  update public.bbd_members m set base = (p_base->>(m.id::text))::smallint where p_base ? m.id::text;
  update public.bbd_settings set win = p_win, beer = p_beer, lo = p_lo, hi = p_hi where id = 1;
end $$;
revoke all on function public.bbd_save_game(uuid, date, text, text, smallint[], jsonb) from public, anon, authenticated;
revoke all on function public.bbd_save_settings(jsonb, smallint, smallint, smallint, smallint) from public, anon, authenticated;
grant execute on function public.bbd_save_game(uuid, date, text, text, smallint[], jsonb) to service_role;
grant execute on function public.bbd_save_settings(jsonb, smallint, smallint, smallint, smallint) to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('bbd', 'bbd', false, 3000000, array['image/jpeg']);
