import type { Metadata } from 'next';
import { Suspense } from 'react';
import { OnlineGameView } from '@/features/online/OnlineGameView';
import { messagesFor } from '@/i18n/config';
import { features } from '@/lib/env';
import { notFound } from 'next/navigation';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = await messagesFor((await params).locale);
  return { title: t.nav.play };
}

export default function Page() {
  if (!features.online) notFound();
  return <Suspense><OnlineGameView /></Suspense>;
}
