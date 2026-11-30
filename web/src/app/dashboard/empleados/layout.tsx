'use client';

import type { ReactNode } from 'react';
import { SplitSection } from '@/components/dashboard/SplitSection';
import ListPage from './EmployeesListPage';

export default function Layout({ children }: { children: ReactNode }) {
  return <SplitSection base="/dashboard/empleados" list={<ListPage />}>{children}</SplitSection>;
}
