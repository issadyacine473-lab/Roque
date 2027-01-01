import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PublicPlayerView } from '@/features/account/PublicPlayerView';
import { messagesFor } from '@/i18n/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return { title: (await messagesFor((await params).locale)).me.title };
}

export default function Page() {
  return (
    <Suspense>
      <PublicPlayerView />
    </Suspense>
  );
}
