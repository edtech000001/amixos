-- 288_email_templates.sql
-- Custom subject/body for the emails Amixos writes besides the invoice one
-- (Ajustes → Correos): payment reminder, past-due reminder, proposal, price
-- sheet, insurance policy request. Shape:
--   { "reminder": {"subject": "...", "body": "..."}, "reminder_overdue": {...},
--     "proposal": {...}, "price_sheet": {...}, "policy": {...} }
-- A missing/blank subject or body = the app's standard localized text. The
-- invoice email keeps its own columns (invoice_email_subject / _body, 113).
--
-- Idempotent / safe to re-run. Run manually in the Supabase SQL Editor.

alter table public.businesses
  add column if not exists email_templates jsonb not null default '{}'::jsonb;
