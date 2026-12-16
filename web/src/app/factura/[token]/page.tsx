'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useRef, useState } from 'react';
import { SkeletonCard } from '@amixos/shared/ui/Skeleton';
import { useSearchParams } from 'next/navigation';
import { createSupabaseClient } from '@/lib/supabase';
import { useLang } from '@/i18n/LangProvider';
import { InvoiceDocument } from '@amixos/shared/screens/dashboard/InvoiceDocument';
import { installPrintFooterPin } from '@/lib/pinPrintFooter';
import { sharedInvoiceViewModel, type SharedInvoiceRaw as RawInvoice } from '@amixos/shared/lib/sharedInvoiceDoc';

export default function PublicInvoicePage({ params }: { params: { token: string } }) {
  const { token } = params;
  const { t: full } = useLang();
  const tInv = full.dashboard.invoices;
  const searchParams = useSearchParams();
  const autoPrint = searchParams.get('print') === '1';

  const [raw, setRaw] = useState<RawInvoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const load = async () => {
      const supabase = createSupabaseClient();
      // Token-gated RPC (061): anon has no direct read on invoices — the
      // function returns only the one record matching this token, shaped to
      // match the previous embed (clients / invoice_clients / businesses).
      const { data } = await supabase.rpc('get_shared_invoice', { p_token: token });
      if (!data) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      setRaw(data as unknown as RawInvoice);
      setLoading(false);
    };
    void load();
  }, [token]);

  // The browser uses document.title as the default "Save as PDF" filename, so
  // name the tab after the invoice number (e.g. INV-258643 → INV-258643.pdf)
  // instead of the site title. Restore the previous title on unmount.
  useEffect(() => {
    const num = (raw?.invoice_number ?? '').trim();
    if (!num) return;
    const prev = document.title;
    document.title = num;
    return () => { document.title = prev; };
  }, [raw]);

  useEffect(() => {
    if (!loading && raw && autoPrint) {
      const id = setTimeout(() => window.print(), 500);
      return () => clearTimeout(id);
    }
  }, [loading, raw, autoPrint]);

  // Pin the footer to the bottom of the last printed page (@page margin = 10mm).
  const printRootRef = useRef<HTMLDivElement>(null);
  useEffect(() => installPrintFooterPin(() => printRootRef.current, 10), []);

  if (loading)
    return (
      <div className="min-h-screen bg-surface py-10 px-4" aria-busy="true">
        <div className="max-w-3xl mx-auto flex flex-col gap-4">
          <SkeletonCard lines={3} />
          <SkeletonCard lines={10} />
          <SkeletonCard lines={3} />
        </div>
      </div>
    );

  if (notFound || !raw)
    return (
      <main className="flex items-center justify-center min-h-screen">
        <h1 className="text-lg font-semibold text-gray-900">{tInv.notFound}</h1>
      </main>
    );

  const vm = sharedInvoiceViewModel(raw);

  return (
    <main className="min-h-screen bg-gray-50 print:bg-white">
      <h1 className="sr-only">{raw.invoice_number}</h1>
      {/* Full-bleed on print: drop the @page margin and the on-screen max width
          so the letter-ratio page fills the sheet edge-to-edge — otherwise the
          corner decoration stops short of the paper's bottom-right corner. */}
      <style>{'@media print{html,body{background:#fff!important;color-scheme:light!important}@page{margin:10mm}.inv-doc-page{aspect-ratio:auto!important;overflow:visible!important;display:block!important}.inv-doc-page>*{flex:0 0 auto!important}}'}</style>
      <div className="max-w-3xl mx-auto py-10 px-6 print:py-0 print:px-0 print:max-w-none">
        <div ref={printRootRef} className="bg-white rounded-2xl print:rounded-none border border-gray-100 print:border-0 shadow-sm print:shadow-none overflow-hidden">
          <InvoiceDocument vm={vm} />
        </div>
        <div className="text-center print:hidden mt-8">
          <button
            onClick={() => window.print()}
            className="px-6 py-2.5 bg-gray-900 text-white text-sm font-semibold rounded-xl hover:bg-gray-800 transition-colors"
          >
            {tInv.print}
          </button>
        </div>
      </div>
    </main>
  );
}
