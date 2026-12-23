-- Migration 292: choose the date a commission was paid.
--
-- set_commission_paid gains p_paid_on (date, optional; default today). Calling
-- it again on an already-paid job just moves the date — the frozen amount
-- stays what it was when first marked paid.
--
-- The date is stored at 12:00 UTC so it shows as the same calendar day in US
-- time zones (midnight UTC would display a day early).

drop function if exists public.set_commission_paid(uuid, boolean);

create or replace function public.set_commission_paid(p_job_id uuid, p_paid boolean, p_paid_on date default null)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare j record;
begin
  select id, business_id, commission_user_id, commission_override, commission_paid_amount
    into j from jobs where id = p_job_id;
  if j.id is null or j.commission_user_id is null then
    raise exception 'No commission on this job';
  end if;
  if not (j.commission_user_id = auth.uid() or public.is_business_admin(j.business_id)) then
    raise exception 'Not allowed';
  end if;
  perform set_config('amixos.commission_rpc', '1', true);
  update jobs set
    commission_paid_at = case when p_paid
      then coalesce((p_paid_on::timestamp + interval '12 hours') at time zone 'UTC', now()) end,
    -- Freeze what was paid so a later rate change can't rewrite history;
    -- re-dating a paid job keeps the amount it was paid at.
    commission_paid_amount = case when p_paid
      then coalesce(j.commission_paid_amount, j.commission_override, public.job_commission_calc(j.id)) end
  where id = p_job_id;
  perform set_config('amixos.commission_rpc', '', true);
end $$;
revoke all on function public.set_commission_paid(uuid, boolean, date) from public;
grant execute on function public.set_commission_paid(uuid, boolean, date) to authenticated;

notify pgrst, 'reload schema';
