import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PlayerPage } from '@/features/people/PlayerPage';
import { features } from '@/lib/env';

export async function generateMetadata({ params }: { params: Promise<{ locale: string; name: string }> }): Promise<Metadata> {
  return { title: decodeURIComponent((await params).name) };
}

export default function Page() {
  if (!features.online) notFound();
  return <Suspense><PlayerPage /></Suspense>;
}
