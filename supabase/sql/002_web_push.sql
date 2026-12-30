-- 아이폰(홈 화면에 추가한 앱)의 알림 주소와 보내는 열쇠. 열쇠는 서버가 처음 쓸 때 스스로 만든다.
create table public.bbd_push (
  device_id bigint primary key references public.bbd_devices on delete cascade,
  endpoint text not null unique check (char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) between 80 and 100),
  auth text not null check (char_length(auth) between 20 and 30),
  created_at timestamptz not null default now()
);
create table public.bbd_vapid (id smallint primary key default 1 check (id = 1), jwk jsonb not null);
create table public.bbd_sent (key text primary key, at timestamptz not null default now());
do $$ declare t text; begin
  foreach t in array array['push','vapid','sent'] loop
    execute format('alter table public.bbd_%s enable row level security', t);
    execute format('revoke all on public.bbd_%s from anon, authenticated', t);
    execute format('grant all on public.bbd_%s to service_role', t);
  end loop;
end $$;
