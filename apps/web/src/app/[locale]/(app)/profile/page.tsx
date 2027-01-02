import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ProfileView } from '@/features/profile/ProfileView';
import { messagesFor } from '@/i18n/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = await messagesFor((await params).locale);
  return { title: t.nav.profile };
}

export default function Page() {
  return <Suspense><ProfileView /></Suspense>;
}
