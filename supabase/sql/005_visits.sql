-- 관리자 화면에서 보는 접속 기록. 날짜마다 몇 번 열었는지만 세고, 시각은 마지막 한 번만 남는다.
create table public.bbd_visits (
  member_id smallint not null references public.bbd_members,
  day date not null,
  times integer not null default 1 check (times > 0),
  primary key (member_id, day)
);
alter table public.bbd_visits enable row level security;
revoke all on public.bbd_visits from anon, authenticated;
grant all on public.bbd_visits to service_role;
alter table public.bbd_devices
  add column kind text check (kind in ('app', 'ios', 'web')),
  add column app_version integer check (app_version between 1 and 100000),
  add column counted boolean not null default false;

-- 앱을 여는 동안 마지막 접속 시각이 계속 바뀐다. 30분 넘게 쉬었다가 다시 열었을 때만 한 번으로 센다.
create function public.bbd_count_visit() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if not old.counted or new.last_seen_at > old.last_seen_at + interval '30 minutes' then
    insert into public.bbd_visits (member_id, day) values (new.member_id, (new.last_seen_at at time zone 'Asia/Seoul')::date)
      on conflict (member_id, day) do update set times = public.bbd_visits.times + 1;
    new.counted := true;
  end if;
  return new;
end $$;
create trigger bbd_devices_visit before update of last_seen_at on public.bbd_devices for each row execute function public.bbd_count_visit();

create function public.bbd_admin_view() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'since', (select min(day) from public.bbd_visits),
    'people', (select jsonb_agg(jsonb_build_object(
      'id', m.id, 'login', d.created_at, 'seen', d.last_seen_at, 'kind', d.kind, 'version', d.app_version,
      'push', exists (select 1 from public.bbd_push p where p.device_id = d.id),
      'week', coalesce(v.week, 0), 'month', coalesce(v.month, 0), 'all', coalesce(v.total, 0)) order by m.id)
      from public.bbd_members m
      left join public.bbd_devices d on d.member_id = m.id and d.revoked_at is null
      left join lateral (select sum(times) total, sum(times) filter (where day > t.today - 7) week, sum(times) filter (where day > t.today - 30) as month
        from public.bbd_visits, (select (now() at time zone 'Asia/Seoul')::date today) t where member_id = m.id) v on true));
$$;
revoke all on function public.bbd_count_visit(), public.bbd_admin_view() from public, anon, authenticated;
grant execute on function public.bbd_count_visit(), public.bbd_admin_view() to service_role;
