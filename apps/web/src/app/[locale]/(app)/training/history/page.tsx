import type { Metadata } from 'next';
import { Suspense } from 'react';
import { HistoryGames } from '@/features/training/HistoryView';
import { messagesFor } from '@/i18n/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = await messagesFor((await params).locale);
  return { title: t.training.history };
}

export default function Page() {
  return <Suspense><HistoryGames /></Suspense>;
}
