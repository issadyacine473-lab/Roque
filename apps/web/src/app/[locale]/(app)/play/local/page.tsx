import type { Metadata } from 'next';
import { LocalSetup } from '@/features/play/LocalSetup';
import { messagesFor } from '@/i18n/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = await messagesFor((await params).locale);
  return { title: t.local.title };
}

export default function Page() {
  return <LocalSetup />;
}
