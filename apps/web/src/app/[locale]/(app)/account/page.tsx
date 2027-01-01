import type { Metadata } from 'next';
import { AuthView } from '@/features/account/AuthView';
import { messagesFor } from '@/i18n/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return { title: (await messagesFor((await params).locale)).account.title };
}

export default function Page() {
  return <AuthView />;
}
