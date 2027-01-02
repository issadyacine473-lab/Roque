import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Notices } from '@/features/people/Notices';
import { messagesFor } from '@/i18n/config';
import { features } from '@/lib/env';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return { title: (await messagesFor((await params).locale)).notices.title };
}

export default function Page() {
  if (!features.online) notFound();
  return <Suspense><Notices /></Suspense>;
}
