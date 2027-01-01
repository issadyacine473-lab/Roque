'use client';

import { Lost } from '@/components/ui/Lost';

export default function Failed({ reset }: { error: Error; reset: () => void }) { return <Lost retry={reset} />; }
