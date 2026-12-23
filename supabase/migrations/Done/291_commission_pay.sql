-- Migration 291: Commission pay
--
-- A business can pay commission to a person who brings it work (e.g. someone
-- who finds jobs for Blessing Pivots). Off by default; owner/admin turns it on.
--
--   * Each price-sheet item can carry a commission: per unit (× the line's
--     quantity) or flat (once per line). Auto-priced job lines link to their
--     item (job_items.price_item_id), so a job's commission is calculated.
--   * A job names who earns it (jobs.commission_user_id).
--   * Earned when the job's invoice is paid; marked paid (and the amount frozen)
--     by the earner or owner/admin through set_commission_paid().
--   * commission_rows() is the only read path: the earner sees their own rows
--     across every business, owner/admin see their business's rows. Nothing is
--     added to dashboards or revenue.
--
-- Price-sheet sync (242/259) deliberately leaves the commission columns alone:
-- commission is what *that* business pays, not part of the shared prices.

-- ── Columns ─────────────────────────────────────────────────────────────────
alter table public.businesses
  add column if not exists commission_enabled boolean not null default false;

alter table public.price_sheet_items
  add column if not exists commission_rate numeric,
  add column if not exists commission_mode text not null default 'per_unit';

do $$ begin
  alter table public.price_sheet_items
    add constraint price_sheet_items_commission_mode_chk check (commission_mode in ('per_unit', 'flat'));
exception when duplicate_object then null; end $$;

alter table public.jobs
  add column if not exists commission_user_id uuid references auth.users(id) on delete set null,
  add column if not exists commission_override numeric,
  add column if not exists commission_paid_at timestamptz,
  add column if not exists commission_paid_amount numeric;

create index if not exists jobs_commission_user_idx
  on public.jobs (commission_user_id) where commission_user_id is not null;

-- ── Guard: nobody sets their own pay ────────────────────────────────────────
-- The override is owner/admin only; the paid stamp only moves through
-- set_commission_paid() (which raises the flag below).
create or replace function public.jobs_commission_guard()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then return new; end if; -- service role / cron
  if coalesce(current_setting('amixos.commission_rpc', true), '') = '1' then return new; end if;
  if tg_op = 'INSERT' then
    if new.commission_override is not null and not public.is_business_admin(new.business_id) then
      raise exception 'Only an owner or admin can set a commission amount';
    end if;
    new.commission_paid_at := null;
    new.commission_paid_amount := null;
    return new;
  end if;
  if new.commission_override is distinct from old.commission_override
     and not public.is_business_admin(new.business_id) then
    raise exception 'Only an owner or admin can set a commission amount';
  end if;
  new.commission_paid_at := old.commission_paid_at;
  new.commission_paid_amount := old.commission_paid_amount;
  return new;
end $$;

revoke all on function public.jobs_commission_guard() from public, anon, authenticated;

drop trigger if exists jobs_commission_guard on public.jobs;
create trigger jobs_commission_guard
  before insert or update on public.jobs
  for each row execute function public.jobs_commission_guard();

-- Item commission rates: owner/admin only (the person paying sets the pay).
create or replace function public.price_items_commission_guard()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then return new; end if;
  if (tg_op = 'INSERT' and new.commission_rate is not null)
     or (tg_op = 'UPDATE' and (new.commission_rate is distinct from old.commission_rate
                               or new.commission_mode is distinct from old.commission_mode)) then
    if not public.is_business_admin(new.business_id) then
      raise exception 'Only an owner or admin can set commission';
    end if;
  end if;
  return new;
end $$;
revoke all on function public.price_items_commission_guard() from public, anon, authenticated;

drop trigger if exists price_items_commission_guard on public.price_sheet_items;
create trigger price_items_commission_guard
  before insert or update on public.price_sheet_items
  for each row execute function public.price_items_commission_guard();

-- ── Calculated amount for one job ───────────────────────────────────────────
create or replace function public.job_commission_calc(p_job_id uuid)
returns numeric language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(sum(
    case p.commission_mode when 'flat' then p.commission_rate
         else coalesce(ji.quantity, 0) * p.commission_rate end
  ), 0)
  from job_items ji
  join price_sheet_items p on p.id = ji.price_item_id
  where ji.job_id = p_job_id and p.commission_rate is not null;
$$;
revoke all on function public.job_commission_calc(uuid) from public;

-- ── Read path ───────────────────────────────────────────────────────────────
create or replace function public.commission_rows(p_business_id uuid default null)
returns table (
  job_id uuid,
  business_id uuid,
  business_name text,
  job_title text,
  job_number text,
  client_name text,
  earner_id uuid,
  earner_name text,
  amount numeric,
  status text,          -- 'waiting' (client hasn't paid) | 'owed' | 'paid'
  client_paid_at timestamptz,
  commission_paid_at timestamptz,
  job_date date
)
language sql stable security definer set search_path = public, pg_temp as $$
  select
    j.id,
    j.business_id,
    b.name,
    j.title,
    j.estimate_number,
    coalesce(nullif(trim(c.company), ''), nullif(trim(concat_ws(' ', c.first_name, c.last_name)), '')),
    j.commission_user_id,
    (select nullif(trim(concat_ws(' ', e.first_name, e.last_name)), '')
       from employees e
      where e.business_id = j.business_id and e.user_id = j.commission_user_id
      order by e.active desc nulls last
      limit 1),
    coalesce(j.commission_paid_amount, j.commission_override, public.job_commission_calc(j.id)),
    case when j.commission_paid_at is not null then 'paid'
         when i.status = 'paid' then 'owed'
         else 'waiting' end,
    case when i.status = 'paid' then i.paid_at end,
    j.commission_paid_at,
    coalesce(j.completed_date, j.scheduled_date, j.created_at::date)
  from jobs j
  join businesses b on b.id = j.business_id and b.commission_enabled
  left join clients c on c.id = j.client_id
  left join invoices i on i.id = j.invoice_id
  where j.commission_user_id is not null
    and (p_business_id is null or j.business_id = p_business_id)
    and (j.commission_user_id = auth.uid() or public.is_business_admin(j.business_id))
  order by coalesce(j.completed_date, j.scheduled_date, j.created_at::date) desc, j.id;
$$;
revoke all on function public.commission_rows(uuid) from public;
grant execute on function public.commission_rows(uuid) to authenticated;

-- ── Mark paid / undo ────────────────────────────────────────────────────────
create or replace function public.set_commission_paid(p_job_id uuid, p_paid boolean)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare j record;
begin
  select id, business_id, commission_user_id, commission_override into j from jobs where id = p_job_id;
  if j.id is null or j.commission_user_id is null then
    raise exception 'No commission on this job';
  end if;
  if not (j.commission_user_id = auth.uid() or public.is_business_admin(j.business_id)) then
    raise exception 'Not allowed';
  end if;
  perform set_config('amixos.commission_rpc', '1', true);
  update jobs set
    commission_paid_at = case when p_paid then now() end,
    -- Freeze what was paid so a later rate change can't rewrite history.
    commission_paid_amount = case when p_paid
      then coalesce(j.commission_override, public.job_commission_calc(j.id)) end
  where id = p_job_id;
  perform set_config('amixos.commission_rpc', '', true);
end $$;
revoke all on function public.set_commission_paid(uuid, boolean) from public;
grant execute on function public.set_commission_paid(uuid, boolean) to authenticated;
