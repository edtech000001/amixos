'use client';

export const dynamic = 'force-dynamic';

// Payment history — every saved payroll check (permanent records).

import { useRouter } from 'next/navigation';
import { createSupabaseClient } from '@/lib/supabase';
import { useApp } from '@/lib/AppContext';
import {
  PayrollHistoryScreen,
  type PayrollHistoryEntry,
} from '@amixos/shared/screens/dashboard/PayrollHistoryScreen';
import { useSwr } from '@amixos/shared/lib/swrCache';
import { fetchPayrollHistory, loadPayrollBreakdown } from '@amixos/shared/lib/payrollHistory';
import { logAudit } from '@amixos/shared/lib/audit';

export default function NominaHistorialPage() {
  const router = useRouter();
  const supabase = createSupabaseClient();
  const { business } = useApp();
  // Cached between visits (stale-while-revalidate): reopening shows the list
  // instantly and refreshes it in the background.
  const bid = business?.id ?? null;
  const swr = useSwr<PayrollHistoryEntry[]>(
    bid ? `payroll_history_${bid}` : null,
    () => fetchPayrollHistory(supabase, bid!),
    { cacheKey: bid ? `payroll_history_${bid}` : null, resetKey: bid ?? '' },
  );

  const onDeleteEntries = async (ids: string[]) => {
    if (!business) return;
    for (let i = 0; i < ids.length; i += 100) {
      await supabase.from('payroll_payments').delete()
        .in('id', ids.slice(i, i + 100)).eq('business_id', business.id);
    }
    void logAudit(supabase, business.id, 'payroll.payments_cleared', 'payroll', null, { count: ids.length });
    void swr.refresh({ force: true });
  };

  return (
    <PayrollHistoryScreen
      loading={swr.loading}
      entries={swr.data ?? []}
      onBack={() => router.push('/dashboard/reportes/nomina')}
      onDeleteEntries={onDeleteEntries}
      payPeriod={{ frequency: business?.payroll_frequency, anchorDate: business?.payroll_anchor_date, customDays: (business as { payroll_custom_days?: number | null } | null)?.payroll_custom_days }}
      onLoadBreakdown={(h) => (business ? loadPayrollBreakdown(supabase, business.id, h) : Promise.resolve(null))}
      onJobPress={(id) => router.push(`/dashboard/trabajos/${id}`)}
      onRefresh={() => void swr.refresh({ force: true })}
      refreshing={swr.refreshing}
    />
  );
}
