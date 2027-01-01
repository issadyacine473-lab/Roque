'use client';

import { parseTimeControl, speedOf } from '@roque/shared';
import { useState } from 'react';
import { Segmented } from '@/components/ui/Segmented';
import { useT } from '@/i18n';
import { ControlDialog } from './Controls';

const LIVE_CONTROLS = { bullet: ['1+0', '1+1', '2+1'], blitz: ['3+0', '3+2', '5+0'], rapid: ['10+0', '15+10', '30+0'] } as const;
const ALL_CONTROLS = { ...LIVE_CONTROLS, correspondence: ['1d', '3d', '7d'] } as const;
type Pace = keyof typeof ALL_CONTROLS;

/** A speed, its three usual clocks, and any other behind a dialog. */
export function Paces({ value, onChange, disabled, correspondence }: { value: string; onChange: (control: string) => void; disabled?: boolean; correspondence?: boolean }) {
  const t = useT();
  const [dialog, setDialog] = useState(false);
  const CONTROLS: Partial<Record<Pace, readonly string[]>> = correspondence ? ALL_CONTROLS : LIVE_CONTROLS;
  const speed = speedOf(parseTimeControl(value)!), pace: Pace | null = speed in CONTROLS ? (speed as Pace) : null;
  const shown = (CONTROLS[pace ?? 'blitz'] ?? LIVE_CONTROLS.blitz);
  const listed = pace !== null && shown.includes(value);
  const format = (c: string) => (c.endsWith('d') ? t.online.perMoveShort(Number(c.slice(0, -1))) : c);
  return (
    <div className="grid gap-5 min-[900px]:gap-7">
      <Segmented label={t.quick.control} value={pace ?? ('' as Pace)} disabled={disabled} onChange={(next) => onChange(CONTROLS[next]![1]!)} options={(Object.keys(CONTROLS) as Pace[]).map((v) => ({ value: v, label: t.time[v] }))} />
      <div className="grid grid-cols-3 gap-2 min-[900px]:gap-3">
        {shown.map((c) => <button key={c} type="button" disabled={disabled} aria-pressed={c === value} data-on={c === value} onClick={() => onChange(c)} className="tile figure h-20 rounded-lg text-[1.625rem] active:scale-[0.97] disabled:opacity-50 min-[900px]:h-28 min-[900px]:text-[2.125rem]">{format(c)}</button>)}
      </div>
      <button type="button" disabled={disabled} onClick={() => setDialog(true)} className="justify-self-center rounded-sm py-1 font-medium text-ink-2 hover:text-ink disabled:opacity-50">{listed ? t.arenaPlay.other : t.online.otherNow(format(value))}</button>
      <ControlDialog open={dialog} onClose={() => setDialog(false)} value={value} correspondence={correspondence} onChange={(c) => c && onChange(c)} />
    </div>
  );
}
