'use client';

import type { ReactNode } from 'react';
import { SplitSection } from '@/components/dashboard/SplitSection';
import ListPage from './JobsListPage';

export default function Layout({ children }: { children: ReactNode }) {
  return <SplitSection base="/dashboard/trabajos" list={<ListPage />}>{children}</SplitSection>;
}
