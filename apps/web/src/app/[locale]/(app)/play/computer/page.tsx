import type { Metadata } from 'next';
import { ComputerSetup } from '@/features/play/ComputerSetup';
import { Suspense } from 'react';
import { messagesFor } from '@/i18n/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return { title: (await messagesFor((await params).locale)).computer.title };
}

export default function Page() {
  return <Suspense><ComputerSetup /></Suspense>;
}
