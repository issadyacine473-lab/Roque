import type { Metadata } from 'next';
import { TrainingHub } from '@/features/training/TrainingHub';
import { messagesFor } from '@/i18n/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return { title: (await messagesFor((await params).locale)).training.title };
}

export default function Page() {
  return <TrainingHub />;
}
