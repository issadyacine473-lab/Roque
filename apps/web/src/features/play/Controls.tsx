'use client';

import { CORRESPONDENCE_DAYS, parseTimeControl, TIME_CONTROLS } from '@roque/shared';
import { PieceGlyph } from '@roque/ui/pieces';
import { Shuffle } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Slider } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Segmented';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';

export function ControlDialog({ open, onClose, value, onChange, correspondence, unlimited }: { open: boolean; onClose: () => void; value: string | null; onChange: (control: string | null) => void; correspondence?: boolean; unlimited?: boolean }) {
  const t = useT();
  const parsed = value ? parseTimeControl(value) : null;
  const [minutes, setMinutes] = useState(parsed?.initial ? parsed.initial / 60 : 10);
  const [increment, setIncrement] = useState(parsed?.increment ?? 0);
  const custom = `${minutes}+${increment}`;
  const valid = parseTimeControl(custom) !== null;
  const pick = (control: string | null) => { onChange(control); onClose(); };
  const chip = (control: string, label = control) => (
    <button key={control} type="button" aria-pressed={value === control} onClick={() => pick(control)} className={cx('h-11 min-w-16 rounded-md px-3.5 text-body font-medium tabular transition-colors duration-100', value === control ? 'bg-brand font-semibold text-brand-ink' : 'bg-control text-ink hover:bg-hover')}>{label}</button>
  );
  return (
    <Dialog open={open} onClose={onClose} title={t.quick.control} width={460}>
      <div className="grid gap-5">
        {(Object.keys(TIME_CONTROLS) as (keyof typeof TIME_CONTROLS)[]).map((speed) => (
          <div key={speed} className="grid grid-cols-[5.5rem_1fr] items-center gap-2">
            <span className="text-small text-ink-3">{t.time[speed]}</span>
            <div className="flex flex-wrap gap-2">{TIME_CONTROLS[speed].map((c) => chip(c))}</div>
          </div>
        ))}
        {correspondence && (
          <div className="grid grid-cols-[5.5rem_1fr] items-center gap-2">
            <span className="text-small text-ink-3">{t.time.correspondence}</span>
            <div className="flex flex-wrap gap-2">{CORRESPONDENCE_DAYS.map((d) => chip(`${d}d`, `${d} ${t.time.perMove(d).split(' ')[1]}`))}</div>
          </div>
        )}
        {unlimited && <button type="button" onClick={() => pick(null)} className={cx('h-11 justify-self-start rounded-md px-4 text-body font-medium', value === null ? 'bg-brand font-semibold text-brand-ink' : 'bg-control hover:bg-hover')}>{t.time.unlimited}</button>}
        <div className="border-t border-line pt-4">
          <p className="mb-1 text-body">{t.quick.customControl}</p>
          <Slider label={t.quick.minutes} value={minutes} min={0} max={60} step={minutes < 2 ? 0.5 : 1} onChange={setMinutes} />
          <Slider label={t.quick.increment} value={increment} min={0} max={60} onChange={setIncrement} format={(s) => `${s} s`} />
          <div className="mt-3 flex items-center justify-between gap-4">
            <span className={cx('text-small', valid ? 'text-ink-3' : 'text-danger')}>{valid ? <span className="font-mono">{custom}</span> : t.quick.invalidControl}</span>
            <Button variant="primary" disabled={!valid} onClick={() => pick(custom)}>{t.common.confirm}</Button>
          </div>
        </div>
      </div>
    </Dialog>
  );
}

export function ColorPicker({ value, onChange }: { value: 'white' | 'black' | 'random'; onChange: (value: 'white' | 'black' | 'random') => void }) {
  const t = useT();
  return (
    <Segmented label={t.quick.color} value={value} onChange={onChange} options={[
      { value: 'white', title: t.common.white, label: <span className="size-5"><PieceGlyph color="w" type="k" simple /></span> },
      { value: 'random', title: t.common.random, label: <Shuffle size={15} strokeWidth={1.6} /> },
      { value: 'black', title: t.common.black, label: <span className="size-5 rounded-full"><PieceGlyph color="b" type="k" simple /></span> },
    ]} />
  );
}
