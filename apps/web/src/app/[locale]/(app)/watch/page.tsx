import type { Metadata } from 'next';
import { WatchView } from '@/features/online/WatchView';
import { messagesFor } from '@/i18n/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return { title: (await messagesFor((await params).locale)).watch.title };
}

export default function Page() {
  return <WatchView />;
}
