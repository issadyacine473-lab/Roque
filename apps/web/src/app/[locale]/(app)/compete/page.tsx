import type { Metadata } from 'next';
import { Compete } from '@/features/compete/Compete';
import { messagesFor } from '@/i18n/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = await messagesFor((await params).locale);
  return { title: t.nav.compete, description: t.compete.lead };
}

export default function Page() {
  return <Compete />;
}
