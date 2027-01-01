import type { Metadata } from 'next';
import { Home } from '@/features/home/Home';
import { messagesFor } from '@/i18n/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = await messagesFor((await params).locale);
  return { title: t.nav.home };
}

export default function Page() {
  return <Home />;
}
