-- 285: Void payroll checks instead of deleting them.
-- A voided check stays in Payment history (dimmed, "Voided") but no longer
-- counts as paid anywhere: the Payroll screen, history totals and Compare
-- skip rows with voided_at set (filtered client-side; payroll_period_ledger
-- (186) still returns them and the apps drop them).
-- Its linked loan/advance rows (employee_loans.payroll_payment_id) are deleted
-- by the app when voiding, exactly as a delete did, so loan balances stay right.

alter table public.payroll_payments
  add column if not exists voided_at timestamptz,
  add column if not exists voided_by uuid references auth.users(id) on delete set null;

