import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Editor } from '@/features/analysis/Editor';
import { messagesFor } from '@/i18n/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = await messagesFor((await params).locale);
  return { title: t.editor.title };
}

export default function Page() {
  return <Suspense><Editor /></Suspense>;
}
