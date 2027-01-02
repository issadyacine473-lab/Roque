import type { Metadata } from 'next';
import { Suspense } from 'react';
import { GamesView } from '@/features/profile/GamesView';
import { messagesFor } from '@/i18n/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = await messagesFor((await params).locale);
  return { title: t.you.historyAll };
}

export default function Page() {
  return <Suspense><GamesView /></Suspense>;
}
