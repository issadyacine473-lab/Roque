import type { Metadata } from 'next';
import { ComputerSetup } from '@/features/play/ComputerSetup';
import { messagesFor } from '@/i18n/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = await messagesFor((await params).locale);
  return { title: t.computer.title };
}

export default function Page() {
  return <ComputerSetup />;
}
