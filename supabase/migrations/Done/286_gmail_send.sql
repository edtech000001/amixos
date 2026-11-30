-- 286: Send invoices / proposals / reminders from the user's own Gmail.
-- The Google connection (user_oauth_credentials, one per user + business)
-- now also carries the gmail.send scope; these two columns support it:
--   google_email  — the Gmail address emails are sent from ("Sending from …").
--   contacts_sync — false when someone connected Google ONLY to send email, so
--                   Contacts sync stays off for them. Existing rows keep syncing.
-- Whether sending is allowed is read from the existing `scopes` array.
-- Run manually in the Supabase SQL Editor. Safe to re-run.

alter table public.user_oauth_credentials
  add column if not exists google_email text,
  add column if not exists contacts_sync boolean not null default true;
