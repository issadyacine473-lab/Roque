import type { Metadata } from 'next';
import { Welcome } from '@/features/home/Welcome';
import { messagesFor } from '@/i18n/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return { title: (await messagesFor((await params).locale)).welcome.title };
}

export default function Page() {
  return <Welcome />;
}
