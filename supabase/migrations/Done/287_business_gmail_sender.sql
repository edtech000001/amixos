-- 287: One Gmail for the whole business.
-- The owner can make their connected Gmail the business's sending account:
-- everyone who may send invoices / estimates then sends FROM it (replies land
-- in the business inbox, not a member's personal one). Null = each member
-- sends from their own connected Gmail (286).
-- Set only through the API (PATCH /google-sync/business-sender, owner-only),
-- which also uses it in /send-email after checking the sender's permission.
-- Run manually in the Supabase SQL Editor. Safe to re-run.

alter table public.businesses
  add column if not exists gmail_sender_user_id uuid references auth.users(id) on delete set null;
