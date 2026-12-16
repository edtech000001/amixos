-- 289_auto_invoice_reminders.sql
-- Automatic payment-reminder emails (Ajustes → Correos → Automatic reminders).
--
-- Each morning pg_cron asks the WEB app (/api/cron/invoice-reminders) to send
-- them: the web route builds the email + PDF with the same shared code as a
-- manual "Send reminder", then sends through the API's Gmail send (business
-- sending account from 287, else the member who switched this on).
--
-- ONE-TIME SETUP (run separately in the SQL editor, NOT committed). Reuses the
-- existing `cron_secret` vault entry (270) — that value must also be set as
-- CRON_SECRET in Vercel's environment variables:
--   select vault.create_secret('https://<your web app domain>', 'web_app_url');
-- Until it exists the daily call is a silent no-op.

-- ── Business settings ──────────────────────────────────────────────────────
alter table public.businesses
  add column if not exists auto_reminders_enabled boolean not null default false,
  -- Only invoices due on/after this date are chased by default (old unpaid
  -- invoices aren't suddenly emailed when the feature is switched on).
  add column if not exists auto_reminders_since date,
  -- Whose Gmail sends them when no business sending account (287) is set.
  add column if not exists auto_reminders_sender uuid references auth.users(id) on delete set null,
  add column if not exists auto_reminder_first_days int not null default 3,
  add column if not exists auto_reminder_every_days int not null default 7,
  add column if not exists auto_reminder_max int not null default 4,
  -- Last failure (Gmail disconnected …), shown in Settings; cleared on success.
  add column if not exists auto_reminders_error text,
  add column if not exists auto_reminders_error_at timestamptz;

alter table public.businesses drop constraint if exists businesses_auto_reminder_ranges;
alter table public.businesses add constraint businesses_auto_reminder_ranges check (
  auto_reminder_first_days between 0 and 365
  and auto_reminder_every_days between 1 and 365
  and auto_reminder_max between 1 and 20
);

-- The sender can only ever be the member making the change: otherwise an admin
-- could point it at another member's Gmail and send mail as them.
create or replace function public.businesses_guard_auto_reminder_sender()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  if current_user in ('authenticated', 'anon')
     and new.auto_reminders_sender is distinct from old.auto_reminders_sender
     and new.auto_reminders_sender is not null then
    new.auto_reminders_sender := auth.uid();
  end if;
  return new;
end;
$$;
drop trigger if exists businesses_guard_auto_reminder_sender on public.businesses;
create trigger businesses_guard_auto_reminder_sender
  before update on public.businesses
  for each row execute function public.businesses_guard_auto_reminder_sender();
revoke execute on function public.businesses_guard_auto_reminder_sender() from public, anon, authenticated;

-- ── Per invoice ────────────────────────────────────────────────────────────
-- null = follow the business rule (on for invoices due since the start date)
-- true = on (opt an older invoice in) · false = never (e.g. a write-off)
alter table public.invoices add column if not exists auto_reminders boolean;

-- ── Reminder log ───────────────────────────────────────────────────────────
alter table public.invoice_reminders add column if not exists automatic boolean not null default false;

-- ── Daily kick ─────────────────────────────────────────────────────────────
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create or replace function public.auto_reminders_kick()
returns void language plpgsql security definer set search_path = public as $$
declare web_url text; secret text;
begin
  select decrypted_secret into web_url from vault.decrypted_secrets where name = 'web_app_url';
  select decrypted_secret into secret  from vault.decrypted_secrets where name = 'cron_secret';
  if web_url is null or secret is null then return; end if;
  perform net.http_post(
    url := rtrim(web_url, '/') || '/api/cron/invoice-reminders',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', secret),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  );
exception when others then
  raise warning 'auto_reminders_kick: %', sqlerrm;
end;
$$;

revoke execute on function public.auto_reminders_kick() from public, anon, authenticated;

-- Hourly 15:00–20:00 UTC (from 9 AM Central). Each run sends a small batch
-- (the web route has a time limit); later runs pick up whatever is still due —
-- an invoice reminded today is never due again today.
select cron.schedule('amixos-auto-invoice-reminders', '0 15-20 * * *', $$select public.auto_reminders_kick()$$);
