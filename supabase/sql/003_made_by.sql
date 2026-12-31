-- 누가 올렸는지 적어 둔다. 셋 모두 기록할 수 있고, 고치기와 지우기는 올린 사람과 관리자만 한다.
alter table public.bbd_games add column made_by smallint references public.bbd_members;
alter table public.bbd_photos add column made_by smallint references public.bbd_members;
-- 지금까지의 기록은 모두 관리자가 올렸다.
update public.bbd_games set made_by = (select id from public.bbd_members where is_admin);
update public.bbd_photos set made_by = (select id from public.bbd_members where is_admin);
alter table public.bbd_games alter column made_by set not null;
alter table public.bbd_photos alter column made_by set not null;
alter table public.bbd_games alter column made_by set default 1;
alter table public.bbd_photos alter column made_by set default 1;

-- p_all: 남의 기록도 고칠 수 있는 관리자인지, p_again: 그날 기록이 이미 있어도 하나 더 저장할지
create function public.bbd_put_game(p_id uuid, p_on date, p_venue text, p_bar text, p_rank smallint[], p_beers jsonb, p_by smallint, p_all boolean, p_again boolean)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare v_id uuid; v_by smallint;
begin
  perform pg_advisory_xact_lock(hashtext('bbd_games'));
  if p_id is null then
    if not p_again and exists (select 1 from public.bbd_games where played_on = p_on) then raise exception 'twin'; end if;
  else
    select made_by into v_by from public.bbd_games where id = p_id;
    if v_by is null then raise exception 'gone'; end if;
    if v_by <> p_by and not p_all then raise exception 'owner'; end if;
  end if;
  v_id := public.bbd_save_game(p_id, p_on, p_venue, p_bar, p_rank, p_beers);
  if p_id is null then update public.bbd_games set made_by = p_by where id = v_id; end if;
  return v_id;
end $$;
revoke all on function public.bbd_put_game(uuid, date, text, text, smallint[], jsonb, smallint, boolean, boolean) from public, anon, authenticated;
grant execute on function public.bbd_put_game(uuid, date, text, text, smallint[], jsonb, smallint, boolean, boolean) to service_role;
