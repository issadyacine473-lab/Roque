import type { Metadata } from 'next';
import { DnaView } from '@/features/profile/DnaView';
import { messagesFor } from '@/i18n/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return { title: (await messagesFor((await params).locale)).dna.title };
}

export default function Page() {
  return <DnaView />;
}
