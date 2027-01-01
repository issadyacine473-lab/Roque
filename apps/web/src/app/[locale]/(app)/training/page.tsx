import type { Metadata } from 'next';
import { Suspense } from 'react';
import { TrainingHub } from '@/features/training/TrainingHub';
import { messagesFor } from '@/i18n/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = await messagesFor((await params).locale);
  return { title: t.nav.training };
}

export default function Page() {
  return <Suspense><TrainingHub /></Suspense>;
}
