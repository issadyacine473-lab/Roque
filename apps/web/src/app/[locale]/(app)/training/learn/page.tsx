import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Lessons } from '@/features/training/LessonView';
import { messagesFor } from '@/i18n/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return { title: (await messagesFor((await params).locale)).training.learn };
}

export default function Page() {
  return <Suspense><Lessons /></Suspense>;
}
