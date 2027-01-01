import type { Metadata } from 'next';
import { Suspense } from 'react';
import { HistoryGames } from '@/features/training/HistoryView';
import { messagesFor } from '@/i18n/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return { title: (await messagesFor((await params).locale)).training.history };
}

export default function Page() {
  return <Suspense><HistoryGames /></Suspense>;
}
