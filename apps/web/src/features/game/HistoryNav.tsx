'use client';

import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight } from 'lucide-react';
import { IconButton } from '@/components/ui/Button';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';

export function HistoryNav({ ply, last, go, className }: { ply: number; last: number; go: (ply: number) => void; className?: string }) {
  const t = useT();
  const icon = { size: 18, strokeWidth: 1.6 };
  return (
    <div className={cx('flex', className)}>
      <IconButton label={t.game.first} disabled={ply === 0} onClick={() => go(0)}><ChevronFirst {...icon} /></IconButton>
      <IconButton label={t.common.previous} disabled={ply === 0} onClick={() => go(ply - 1)}><ChevronLeft {...icon} /></IconButton>
      <IconButton label={t.common.next} disabled={ply === last} onClick={() => go(ply + 1)}><ChevronRight {...icon} /></IconButton>
      <IconButton label={t.game.last} side="end" disabled={ply === last} onClick={() => go(last)}><ChevronLast {...icon} /></IconButton>
    </div>
  );
}
