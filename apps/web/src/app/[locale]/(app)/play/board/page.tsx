import type { Metadata } from 'next';
import { LocalGameView } from '@/features/play/LocalGameView';
import { messagesFor } from '@/i18n/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = await messagesFor((await params).locale);
  return { title: t.nav.play };
}

export default function Page() {
  return <LocalGameView />;
}
