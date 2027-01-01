import type { Metadata } from 'next';
import { Suspense } from 'react';
import { DailyView } from '@/features/training/TacticsView';
import { messagesFor } from '@/i18n/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = await messagesFor((await params).locale);
  return { title: t.training.daily };
}

export default function Page() {
  return <Suspense><DailyView /></Suspense>;
}
