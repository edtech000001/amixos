'use client';

import type { ReactNode } from 'react';
import { SplitSection } from '@/components/dashboard/SplitSection';
import ListPage from './InvoicesListPage';

export default function Layout({ children }: { children: ReactNode }) {
  return <SplitSection base="/dashboard/facturas" list={<ListPage />}>{children}</SplitSection>;
}
