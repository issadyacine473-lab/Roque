import type { Metadata } from 'next';
import { Suspense } from 'react';
import { TacticsView } from '@/features/training/TacticsView';
import { messagesFor } from '@/i18n/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return { title: (await messagesFor((await params).locale)).training.tactics };
}

export default function Page() {
  return <Suspense><TacticsView /></Suspense>;
}
