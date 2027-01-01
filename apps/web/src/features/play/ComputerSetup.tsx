'use client';

import { chess960Fen, CLASSICAL_INDEX, Position } from '@roque/chess-core';
import calibration from '@roque/chess-engine/calibration';
import { PERSONA_ORDER, PERSONAS, type PersonaId } from '@roque/chess-engine';
import { Portrait } from '@roque/ui/portraits';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Page } from '@/components/ui/Page';
import { Field, Input, Slider } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Segmented';
import { useT } from '@/i18n';
import type { Messages } from '@/i18n/messages/index';
import { cx } from '@/lib/cx';
import { useLocalGame } from '@/stores/localGame';
import { useSettings } from '@/stores/settings';
import { ColorPicker, ControlDialog } from './QuickPlay';

type Variant = 'standard' | 'chess960' | 'custom';
const estimates = calibration.opponents as Partial<Record<PersonaId, { elo: number; margin: number; games: number }>>;
/** Measured strength, or nothing: an opponent that was not calibrated gets no number. */
export const strength = (t: Messages, id: PersonaId): string => (id === 'architect' ? t.computer.beyond : estimates[id] ? t.computer.estimate(estimates[id].elo) : '');

/** Shared by the computer and local setups: clock, variant, starting position. */
export function useStartOptions(initialControl: string | null) {
  const [control, setControl] = useState<string | null>(initialControl);
  const [variant, setVariant] = useState<Variant>('standard');
  const [index, setIndex] = useState(() => Math.floor(Math.random() * 960));
  const [fen, setFen] = useState('');
  const invalid = variant === 'custom' && !Position.tryFen(fen);
  return { control, setControl, variant, setVariant, index, setIndex, fen, setFen, invalid, startFen: variant === 'chess960' ? chess960Fen(index) : variant === 'custom' ? fen.trim() : null, chess960: variant === 'chess960' };
}

export function StartOptions({ options }: { options: ReturnType<typeof useStartOptions> }) {
  const t = useT();
  const [dialog, setDialog] = useState(false);
  const { control, setControl, variant, setVariant, index, setIndex, fen, setFen, invalid } = options;
  return (
    <div className="grid gap-4">
      <div className="grid gap-1.5">
        <span className="text-small text-ink-2">{t.quick.control}</span>
        <Button className="w-full justify-between" onClick={() => setDialog(true)}><span>{control ? <span className="font-mono">{control}</span> : t.time.unlimited}</span><span className="text-small text-ink-3">{t.quick.more}</span></Button>
      </div>
      <div className="grid gap-1.5">
        <span className="text-small text-ink-2">{t.quick.variant}</span>
        <Segmented label={t.quick.variant} value={variant} onChange={setVariant} options={[{ value: 'standard', label: t.quick.standard }, { value: 'chess960', label: 'Chess960' }, { value: 'custom', label: t.quick.position }]} />
      </div>
      {variant === 'chess960' && <Slider label={t.setup.positionNumber} value={index} min={0} max={959} onChange={setIndex} format={(n) => (n === CLASSICAL_INDEX ? `${n} (${t.quick.standard})` : String(n))} />}
      {variant === 'custom' && (
        <Field label={t.setup.customFen} error={fen && invalid ? t.setup.invalidFen : null}>
          {({ id, describedBy, invalid: bad }) => <Input id={id} aria-describedby={describedBy} aria-invalid={bad} value={fen} onChange={(e) => setFen(e.target.value)} spellCheck={false} autoComplete="off" className="font-mono" placeholder="8/8/8/8/8/8/8/8 w - - 0 1" />}
        </Field>
      )}
      <ControlDialog open={dialog} onClose={() => setDialog(false)} value={control} onChange={setControl} unlimited />
    </div>
  );
}

export function ComputerSetup() {
  const t = useT();
  const initialFen = useSearchParams().get('fen');
  const router = useRouter();
  const begin = useLocalGame((s) => s.begin);
  const { color, opponent: id, set } = useSettings();
  const setId = (opponent: PersonaId) => set({ opponent });
  const options = useStartOptions(null);
  const [seeded, setSeeded] = useState(false);
  if (initialFen && !seeded) { setSeeded(true); options.setVariant('custom'); options.setFen(initialFen); }
  const persona = PERSONAS[id];
  const estimate = estimates[id];

  const start = () => {
    const you = color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : color === 'white' ? 'w' : 'b';
    begin({ mode: 'computer', persona: id, you, fen: options.startFen, chess960: options.chess960, control: options.control, autoFlip: false },
      { you: t.common.you, white: you === 'w' ? t.common.you : persona.name, black: you === 'b' ? t.common.you : persona.name });
    router.push('/play/board');
  };

  return (
    <Page title={t.computer.title} lead={t.computer.lead} width="lg">
      <div className="grid gap-x-12 gap-y-8 min-[900px]:grid-cols-[1fr_320px]">
        <div role="radiogroup" aria-label={t.computer.choose} className="grid content-start sm:grid-cols-2 sm:gap-x-8">
          {PERSONA_ORDER.map((key) => {
            const p = PERSONAS[key];
            const selected = key === id;
            return (
              <label key={key} className={cx('relative -mx-3 flex items-center gap-4 rounded-lg px-3 py-3 transition-colors duration-100 has-focus-visible:outline-2 has-focus-visible:outline-emerald', selected ? 'bg-raised' : 'hover:bg-surface')}>
                <input type="radio" name="persona" className="absolute inset-0 opacity-0" checked={selected} onChange={() => setId(key)} aria-label={`${p.name}, ${t.personas[key].style}`} />
                <Portrait id={key} size={64} />
                <span className="grid min-w-0 gap-0.5">
                  <span className="text-section font-medium">{p.name}</span>
                  <span className="text-small text-ink-2">{t.personas[key].style}</span>
                  <span className="tabular font-mono text-meta text-ink-3">{strength(t, key)}</span>
                </span>
                {selected && <span className="absolute inset-y-3 left-0 w-0.5 rounded-full bg-emerald" />}
              </label>
            );
          })}
        </div>
        <div className="grid content-start gap-6 min-[900px]:sticky min-[900px]:top-10">
          <div className="grid gap-2">
            <p className="text-body text-ink-2">{t.personas[id].text}</p>
            <p className="text-small text-ink-3">{t.personas[id].openings}</p>
          </div>
          <div className="grid gap-1.5"><span className="text-small text-ink-2">{t.quick.color}</span><ColorPicker value={color} onChange={(c) => set({ color: c })} /></div>
          <StartOptions options={options} />
          <Button variant="primary" size="lg" disabled={options.invalid} onClick={start}>{t.computer.start}</Button>
          {id !== 'architect' && estimate && <p className="text-meta text-ink-3">{t.computer.estimateHint(estimate.games)}</p>}
        </div>
      </div>
    </Page>
  );
}
