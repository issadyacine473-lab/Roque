import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Community } from '@/features/people/Community';
import { messagesFor } from '@/i18n/config';
import { features } from '@/lib/env';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return { title: (await messagesFor((await params).locale)).nav.community };
}

export default function Page() {
  if (!features.online) notFound();
  return <Suspense><Community /></Suspense>;
}
