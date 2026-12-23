'use client';

// "Mark commission paid" modal: the amount, the paid date (today by default),
// Save. The date is set once here — Undo is how a mistake gets fixed.

import { useEffect, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { useLang } from '@/i18n/LangProvider';
import { formatCommissionMoney, paidDateISO } from '@amixos/shared/lib/commissions';

export function PaidDateModal({ open, amount, saveLabel, onClose, onSave }: {
  open: boolean;
  amount: number;
  saveLabel: string;
  onClose: () => void;
  onSave: (day: string) => void;
}) {
  const { t: full } = useLang();
  const t = full.dashboard.commissions;
  const [day, setDay] = useState(paidDateISO(null));
  useEffect(() => { if (open) setDay(paidDateISO(null)); }, [open]);

  return (
    <Modal open={open} onClose={onClose} title={t.markPaidTitle} size="sm">
      <p className="text-3xl font-bold text-ink">{formatCommissionMoney(amount)}</p>
      <label className="block text-sm font-semibold text-ink mt-5 mb-1.5">{t.paidOnLabel}</label>
      <input type="date" value={day} max={paidDateISO(null)} onChange={e => setDay(e.target.value || day)}
        className="w-full rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary" />
      <div className="flex justify-end gap-2 mt-6">
        <button type="button" onClick={onClose}
          className="px-4 py-2.5 rounded-xl text-sm font-semibold text-muted hover:bg-surface">{full.common.buttons.cancel}</button>
        <button type="button" onClick={() => onSave(day)}
          className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-primary text-white hover:opacity-90">{saveLabel}</button>
      </div>
    </Modal>
  );
}
