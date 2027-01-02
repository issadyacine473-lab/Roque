import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PlayerPage } from '@/features/people/PlayerPage';

/** One page for every player: `cloudflare/worker.mjs` serves it, and the name is read in the address. */
export const generateStaticParams = () => [{ name: '_' }];
export const dynamicParams = false;
export const metadata: Metadata = { title: 'ROQUE' };
export default function Page() { return <Suspense><PlayerPage /></Suspense>; }
