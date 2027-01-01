import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AnalysisLists } from '@/features/analysis/AnalysisLists';
import { AnalysisView } from '@/features/analysis/AnalysisView';
import { messagesFor } from '@/i18n/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = await messagesFor((await params).locale);
  return { title: t.analysis.title };
}

export default function Page() {
  return <><Suspense><AnalysisView mode="free" /></Suspense><AnalysisLists /></>;
}
