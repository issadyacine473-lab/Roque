import { Lost } from '@/components/ui/Lost';

/** One page for every unknown address: `cloudflare/worker.mjs` serves it. */
export const generateStaticParams = () => [{ rest: ['lost'] }];
export const dynamicParams = false;
export default function Missing() { return <Lost />; }
