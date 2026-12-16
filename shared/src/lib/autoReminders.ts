// Automatic payment-reminder emails (migration 289). The rules live here so
// the daily sender (web /api/cron/invoice-reminders), the Settings card and
// the per-invoice switch in the reminders card all agree.

import { addDaysISO } from './format';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Supa = any;

export interface AutoReminderSettings {
  enabled: boolean;
  /** Invoices due on/after this date are chased by default (YYYY-MM-DD). */
  since: string | null;
  sender: string | null;
  firstDays: number;
  everyDays: number;
  max: number;
  error: string | null;
  errorAt: string | null;
}

export const AUTO_REMINDER_DEFAULTS = { firstDays: 3, everyDays: 7, max: 4 } as const;

const SETTINGS_SELECT =
  'auto_reminders_enabled, auto_reminders_since, auto_reminders_sender, auto_reminder_first_days, auto_reminder_every_days, auto_reminder_max, auto_reminders_error, auto_reminders_error_at';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function settingsFromRow(r: any): AutoReminderSettings {
  return {
    enabled: !!r?.auto_reminders_enabled,
    since: r?.auto_reminders_since ?? null,
    sender: r?.auto_reminders_sender ?? null,
    firstDays: r?.auto_reminder_first_days ?? AUTO_REMINDER_DEFAULTS.firstDays,
    everyDays: r?.auto_reminder_every_days ?? AUTO_REMINDER_DEFAULTS.everyDays,
    max: r?.auto_reminder_max ?? AUTO_REMINDER_DEFAULTS.max,
    error: r?.auto_reminders_error ?? null,
    errorAt: r?.auto_reminders_error_at ?? null,
  };
}

/** null = migration 289 not run yet (or no access) — callers hide the feature. */
export async function fetchAutoReminderSettings(supabase: Supa, businessId: string): Promise<AutoReminderSettings | null> {
  try {
    const { data, error } = await supabase.from('businesses').select(SETTINGS_SELECT).eq('id', businessId).maybeSingle();
    if (error || !data) return null;
    return settingsFromRow(data);
  } catch {
    return null;
  }
}

export const AUTO_REMINDERS_SELECT_COLUMNS = SETTINGS_SELECT;

export type AutoReminderReason = 'billed_through' | 'turned_off' | 'before_start' | null;

/** Whether this invoice gets automatic reminders, and why not. */
export function autoReminderState(opts: {
  /** invoices.auto_reminders: null = follow the business rule. */
  setting: boolean | null;
  dueDate: string | null;
  since: string | null;
  billedThrough: boolean;
}): { on: boolean; reason: AutoReminderReason } {
  // Billed through another company: the client pays THAT invoice — never chase this one.
  if (opts.billedThrough) return { on: false, reason: 'billed_through' };
  if (opts.setting === false) return { on: false, reason: 'turned_off' };
  if (opts.setting === true) return { on: true, reason: null };
  if (opts.since && (!opts.dueDate || opts.dueDate < opts.since)) return { on: false, reason: 'before_start' };
  return { on: true, reason: null };
}

/** Is a reminder due today? Dates are YYYY-MM-DD. */
export function autoReminderDue(opts: {
  today: string;
  dueDate: string | null;
  /** Latest reminder of ANY kind (manual ones push the next automatic one back). */
  lastRemindedOn: string | null;
  autoCount: number;
  firstDays: number;
  everyDays: number;
  max: number;
}): boolean {
  if (!opts.dueDate) return false;
  if (opts.autoCount >= opts.max) return false;
  if (opts.today < addDaysISO(opts.dueDate, opts.firstDays)) return false;
  if (opts.lastRemindedOn && opts.today < addDaysISO(opts.lastRemindedOn, opts.everyDays)) return false;
  return true;
}

export async function setInvoiceAutoReminders(supabase: Supa, invoiceId: string, on: boolean): Promise<void> {
  const { error } = await supabase.from('invoices').update({ auto_reminders: on }).eq('id', invoiceId);
  if (error) throw error;
}

export interface InvoiceAutoReminder {
  cfg: AutoReminderSettings;
  setting: boolean | null;
  dueDate: string | null;
  /** Business the invoice is billed through, or null. */
  billedThroughName: string | null;
}

/** For the reminders card's switch. null = feature off for the business, or
 *  migration 289 not run — the card shows no switch. */
export async function fetchInvoiceAutoReminder(supabase: Supa, businessId: string, invoiceId: string): Promise<InvoiceAutoReminder | null> {
  const cfg = await fetchAutoReminderSettings(supabase, businessId);
  if (!cfg?.enabled) return null;
  try {
    const { data, error } = await supabase.from('invoices')
      .select('auto_reminders, due_date, billed_through').eq('id', invoiceId).maybeSingle();
    if (error || !data) return null;
    const links = Array.isArray(data.billed_through) ? data.billed_through.filter((b: { invoice_id?: string }) => b?.invoice_id) : [];
    return {
      cfg,
      setting: data.auto_reminders ?? null,
      dueDate: data.due_date ?? null,
      billedThroughName: links.length ? String(links[0].business_name ?? '') || '—' : null,
    };
  } catch {
    return null;
  }
}
