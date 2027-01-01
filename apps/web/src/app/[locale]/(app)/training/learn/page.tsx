import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Lessons } from '@/features/training/LessonView';
import { messagesFor } from '@/i18n/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = await messagesFor((await params).locale);
  return { title: t.training.learn };
}

export default function Page() {
  return <Suspense><Lessons /></Suspense>;
}
