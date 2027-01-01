import type { Metadata } from 'next';
import { ReviewView } from '@/features/training/ReviewView';
import { messagesFor } from '@/i18n/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return { title: (await messagesFor((await params).locale)).training.review };
}

export default function Page() {
  return <ReviewView />;
}
