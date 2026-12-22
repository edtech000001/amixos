-- 290_contact_cc_insurance.sql
-- "CC this person on" becomes checkboxes: Invoices · Insurance · All emails.
-- cc_insurance puts the contact on insurance emails (COI / workers' comp
-- requests to the agent list them as where to send the certificate), on its
-- own or together with "Invoices". "All emails" already includes insurance.
--
-- Run manually in the Supabase SQL Editor. Idempotent / safe to re-run.

alter table public.client_contacts
  add column if not exists cc_insurance boolean not null default false;

comment on column public.client_contacts.cc_insurance is
  'CC on insurance (COI / workers comp) emails, independent of cc_on_invoices.';
