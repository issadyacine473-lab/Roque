import type { Metadata } from 'next';
import { RushView } from '@/features/training/RushView';
import { messagesFor } from '@/i18n/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return { title: (await messagesFor((await params).locale)).training.rush };
}

export default function Page() {
  return <RushView />;
}
