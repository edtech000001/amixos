-- Migration 293: commission reads the invoice lines too.
--
-- Jobs are often priced on the INVOICE (Autoprice there), not on the job — so
-- job_items carry no price_item_id and commission came out $0. Invoice lines
-- now record the matched item (line_items[].price_item_id; older lines are
-- tagged by the app). A job's calculated commission is:
--   * its invoice's lines for this job that name a price item, when any do
--     (what was actually billed), else
--   * its own job_items linked to a price item (as before).
-- Line quantity: the pre-fee measured quantity (priceBasis.qty) when a flat
-- add-on was bundled into the line, else qty. Excluded lines don't count.
--
-- commission_rows also returns invoice_id (so the app can tag older lines).

create or replace function public.job_commission_calc(p_job_id uuid)
returns numeric language sql stable security definer set search_path = public, pg_temp as $$
  with inv_lines as (
    select l
    from jobs j
    join invoices i on i.id = j.invoice_id
    cross join lateral jsonb_array_elements(
      case when jsonb_typeof(i.line_items) = 'array' then i.line_items else '[]'::jsonb end) l
    where j.id = p_job_id
      and l->>'job_id' = p_job_id::text
      and coalesce(l->>'price_item_id', '') <> ''
      and coalesce((l->>'excluded')::boolean, false) = false
  ),
  from_invoice as (
    select sum(
      case p.commission_mode when 'flat' then p.commission_rate
           else coalesce(nullif(l->'priceBasis'->>'qty', '')::numeric, nullif(l->>'qty', '')::numeric, 0) * p.commission_rate end
    ) as amt
    from inv_lines
    join price_sheet_items p on p.id::text = l->>'price_item_id'
    where p.commission_rate is not null
  ),
  from_job as (
    select sum(
      case p.commission_mode when 'flat' then p.commission_rate
           else coalesce(ji.quantity, 0) * p.commission_rate end
    ) as amt
    from job_items ji
    join price_sheet_items p on p.id = ji.price_item_id
    where ji.job_id = p_job_id and p.commission_rate is not null
  )
  select coalesce(
    case when exists (select 1 from inv_lines) then (select amt from from_invoice) end,
    (select amt from from_job),
    0);
$$;
revoke all on function public.job_commission_calc(uuid) from public;

drop function if exists public.commission_rows(uuid);
create function public.commission_rows(p_business_id uuid default null)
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
  job_date date,
  invoice_id uuid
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
    coalesce(j.completed_date, j.scheduled_date, j.created_at::date),
    j.invoice_id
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

notify pgrst, 'reload schema';
