-- Migration 294: commission rate changes only affect future jobs.
--
-- Every change to a price item's commission (rate or per-unit/flat) is kept in
-- price_item_commission_history with the day it takes effect (today; an item's
-- very first commission counts from the beginning). A job
-- uses the rate that was in effect on its job date (completed, else scheduled,
-- else created) — so raising a rate never rewrites older jobs, paid or not.
-- Rates already set before this migration count from the beginning of time.
--
-- job_commission_lines(job) is now the one place the per-line math lives; the
-- job card reads it for its breakdown and job_commission_calc sums it.

create table if not exists public.price_item_commission_history (
  id bigserial primary key,
  price_item_id uuid not null references public.price_sheet_items(id) on delete cascade,
  commission_rate numeric,          -- null = no commission from that day
  commission_mode text not null default 'per_unit',
  effective_on date not null default current_date,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid()
);
create index if not exists price_item_commission_history_item_idx
  on public.price_item_commission_history (price_item_id, effective_on desc, id desc);

-- Only the definer functions below read/write it.
alter table public.price_item_commission_history enable row level security;
revoke all on public.price_item_commission_history from anon, authenticated;

-- Existing rates apply to every job, past and future.
insert into public.price_item_commission_history (price_item_id, commission_rate, commission_mode, effective_on, created_by)
select p.id, p.commission_rate, p.commission_mode, date '1900-01-01', null
from public.price_sheet_items p
where p.commission_rate is not null
  and not exists (select 1 from public.price_item_commission_history h where h.price_item_id = p.id);

create or replace function public.price_items_commission_history_log()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if tg_op = 'INSERT' then
    if new.commission_rate is null then return new; end if;
  elsif new.commission_rate is not distinct from old.commission_rate
        and new.commission_mode is not distinct from old.commission_mode then
    return new;
  end if;
  -- An item's FIRST commission applies to all its jobs, past included (that's
  -- how existing work gets commission at all); every later change starts today.
  insert into price_item_commission_history (price_item_id, commission_rate, commission_mode, effective_on)
  values (new.id, new.commission_rate, new.commission_mode,
          case when exists (select 1 from price_item_commission_history h where h.price_item_id = new.id)
               then current_date else date '1900-01-01' end);
  return new;
end $$;
revoke all on function public.price_items_commission_history_log() from public, anon, authenticated;

drop trigger if exists price_items_commission_history_log on public.price_sheet_items;
create trigger price_items_commission_history_log
  after insert or update on public.price_sheet_items
  for each row execute function public.price_items_commission_history_log();

-- Per-line commission for one job, at the rates in effect on its job date.
-- Source lines: the job's invoice lines that name a price item (what was
-- billed), else its own job_items linked to a price item (migration 293).
create or replace function public.job_commission_lines_internal(p_job_id uuid)
returns table (line_key text, description text, quantity numeric, rate numeric, mode text, unit_label text, amount numeric)
language sql stable security definer set search_path = public, pg_temp as $$
  with j as (
    select id, invoice_id, coalesce(completed_date, scheduled_date, created_at::date) as d
    from jobs where id = p_job_id
  ),
  inv_lines as (
    select 'inv-' || (o.n - 1) as k, l->>'description' as descr,
           coalesce(nullif(l->'priceBasis'->>'qty', '')::numeric, nullif(l->>'qty', '')::numeric, 0) as qty,
           l->>'price_item_id' as pid
    from j
    join invoices i on i.id = j.invoice_id
    cross join lateral jsonb_array_elements(
      case when jsonb_typeof(i.line_items) = 'array' then i.line_items else '[]'::jsonb end) with ordinality o(l, n)
    where l->>'job_id' = p_job_id::text
      and coalesce(l->>'price_item_id', '') <> ''
      and coalesce((l->>'excluded')::boolean, false) = false
  ),
  job_lines as (
    select ji.id::text as k, ji.description as descr, coalesce(ji.quantity, 0) as qty, ji.price_item_id::text as pid
    from job_items ji
    where ji.job_id = p_job_id and ji.price_item_id is not null
  ),
  src as (
    select * from inv_lines
    union all
    select * from job_lines where not exists (select 1 from inv_lines)
  )
  select s.k, coalesce(nullif(s.descr, ''), p.name), s.qty, h.commission_rate, h.commission_mode, p.unit_label,
         case h.commission_mode when 'flat' then h.commission_rate else s.qty * h.commission_rate end
  from src s
  cross join j
  join price_sheet_items p on p.id::text = s.pid
  cross join lateral (
    select hh.commission_rate, hh.commission_mode
    from price_item_commission_history hh
    where hh.price_item_id = p.id and hh.effective_on <= j.d
    order by hh.effective_on desc, hh.id desc
    limit 1
  ) h
  where h.commission_rate is not null;
$$;
revoke all on function public.job_commission_lines_internal(uuid) from public, anon, authenticated;

-- Client-callable: members of the job's business only.
create or replace function public.job_commission_lines(p_job_id uuid)
returns table (line_key text, description text, quantity numeric, rate numeric, mode text, unit_label text, amount numeric)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not exists (select 1 from jobs where id = p_job_id and public.is_business_member(business_id)) then
    return;
  end if;
  return query select * from public.job_commission_lines_internal(p_job_id);
end $$;
revoke all on function public.job_commission_lines(uuid) from public, anon;
grant execute on function public.job_commission_lines(uuid) to authenticated;

create or replace function public.job_commission_calc(p_job_id uuid)
returns numeric language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(sum(amount), 0) from public.job_commission_lines_internal(p_job_id);
$$;
revoke all on function public.job_commission_calc(uuid) from public;

notify pgrst, 'reload schema';
