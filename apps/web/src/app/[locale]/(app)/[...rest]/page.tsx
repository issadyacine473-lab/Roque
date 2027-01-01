import { notFound } from 'next/navigation';

export const dynamicParams = true;
/** Any address nothing else answers, so that the 404 keeps the navigation and the language. */
export default function Missing() { notFound(); }
