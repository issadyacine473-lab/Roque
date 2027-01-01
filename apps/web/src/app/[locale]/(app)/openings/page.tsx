import type { Metadata } from 'next';
import { Suspense } from 'react';
import { OpeningsView } from '@/features/openings/OpeningsView';
import { messagesFor } from '@/i18n/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = await messagesFor((await params).locale);
  return { title: t.explorer.title };
}

export default function Page() {
  return <Suspense><OpeningsView /></Suspense>;
}
