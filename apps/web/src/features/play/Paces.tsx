'use client';

import { parseTimeControl, speedOf } from '@roque/shared';
import { useState } from 'react';
import { useT } from '@/i18n';
import { ControlDialog } from './Controls';

const USUAL = { bullet: '1+0', blitz: '3+2', rapid: '10+0' } as const;
type Pace = keyof typeof USUAL;

/** One clock per speed. Any other opens in a dialog, then takes the place of its speed. */
export function Paces({ value, onChange, disabled }: { value: string; onChange: (control: string) => void; disabled?: boolean }) {
  const t = useT();
  const [dialog, setDialog] = useState(false);
  const speed = speedOf(parseTimeControl(value)!), listed = speed in USUAL;
  return (
    <div className="grid gap-4 min-[900px]:gap-6">
      <div role="group" aria-label={t.quick.control} className="grid grid-cols-3 gap-2 min-[900px]:gap-3">
        {(Object.keys(USUAL) as Pace[]).map((pace) => {
          const on = pace === speed, control = on ? value : USUAL[pace];
          return <button key={pace} type="button" disabled={disabled} aria-pressed={on} data-on={on} onClick={() => onChange(control)} className="tile grid h-24 content-center justify-items-center gap-1.5 rounded-lg active:scale-[0.97] disabled:opacity-50 min-[900px]:h-32"><span className="figure text-[1.75rem] min-[900px]:text-[2.25rem]">{control}</span><span className="text-small font-medium">{t.time[pace]}</span></button>;
        })}
      </div>
      <button type="button" disabled={disabled} onClick={() => setDialog(true)} className="justify-self-center rounded-sm py-1 font-medium text-ink-2 hover:text-ink disabled:opacity-50">{listed ? t.arenaPlay.other : t.online.otherNow(value)}</button>
      <ControlDialog open={dialog} onClose={() => setDialog(false)} value={value} onChange={(c) => c && onChange(c)} />
    </div>
  );
}
