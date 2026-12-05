// Payment history — every saved payroll check (permanent records).

import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useRefreshOnRefocus } from '@/lib/useRefreshOnRefocus';
import { markSectionVisitor } from '@/lib/sectionEntry';
import { createSupabaseClient } from '@/lib/supabase';
import { useApp } from '@/lib/AppContext';
import {
  PayrollHistoryScreen,
  type PayrollHistoryEntry,
} from '@amixos/shared/screens/dashboard/PayrollHistoryScreen';
import { useSwr } from '@amixos/shared/lib/swrCache';
import { fetchPayrollHistory, loadPayrollBreakdown } from '@amixos/shared/lib/payrollHistory';
import { logAudit } from '@amixos/shared/lib/audit';

export default function NominaHistorialScreen() {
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
  useRefreshOnRefocus(() => swr.refresh());

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      <PayrollHistoryScreen
        loading={swr.loading}
        entries={swr.data ?? []}
        onRefresh={() => void swr.refresh({ force: true })}
        refreshing={swr.refreshing}
        // Native pop back to Payroll (both live in the Más stack); a deep
        // link with nothing beneath opens Payroll instead.
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/dashboard/mas/nomina' as never))}
        onDeleteEntries={async (ids) => {
          if (!business) return;
          for (let i = 0; i < ids.length; i += 100) {
            await supabase.from('payroll_payments').delete()
              .in('id', ids.slice(i, i + 100)).eq('business_id', business.id);
          }
          void logAudit(supabase, business.id, 'payroll.payments_cleared', 'payroll', null, { count: ids.length });
          void swr.refresh({ force: true });
        }}
        payPeriod={{ frequency: business?.payroll_frequency, anchorDate: business?.payroll_anchor_date, customDays: (business as { payroll_custom_days?: number | null } | null)?.payroll_custom_days }}
        onLoadBreakdown={(h) => (business ? loadPayrollBreakdown(supabase, business.id, h) : Promise.resolve(null))}
        onJobPress={(id) => {
          markSectionVisitor('trabajos');
          router.push(`/dashboard/trabajos/${id}` as never);
        }}
      />
    </SafeAreaView>
  );
}
