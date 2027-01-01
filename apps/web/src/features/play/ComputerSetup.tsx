'use client';

import { chess960Fen, CLASSICAL_INDEX, Position } from '@roque/chess-core';
import calibration from '@roque/chess-engine/calibration';
import { PERSONA_ORDER, PERSONAS, type PersonaId } from '@roque/chess-engine';
import { Portrait } from '@roque/ui/portraits';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { cardClass } from '@/components/ui/Card';
import { Cover } from '@/components/ui/Cover';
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
  const params = useSearchParams();
  const initialFen = params.get('fen'), asked = params.get('opponent');
  const router = useRouter();
  const begin = useLocalGame((s) => s.begin);
  const { color, opponent: id, name, set } = useSettings();
  const me = name || t.common.you;
  const setId = (opponent: PersonaId) => set({ opponent });
  const options = useStartOptions(null);
  const [seeded, setSeeded] = useState(false);
  if (initialFen && !seeded) { setSeeded(true); options.setVariant('custom'); options.setFen(initialFen); }
  useEffect(() => { if (asked && asked in PERSONAS) set({ opponent: asked as PersonaId }); }, [asked, set]);
  const persona = PERSONAS[id];
  const estimate = estimates[id];

  const start = () => {
    const you = color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : color === 'white' ? 'w' : 'b';
    begin({ mode: 'computer', persona: id, you, fen: options.startFen, chess960: options.chess960, control: options.control, autoFlip: false },
      { you: me, white: you === 'w' ? me : persona.name, black: you === 'b' ? me : persona.name });
    router.push('/play/board');
  };

  return (
    <Page title={t.computer.title} width="lg">
      <div className="grid gap-4 min-[900px]:grid-cols-[1fr_340px] min-[900px]:gap-8">
        <div role="radiogroup" aria-label={t.computer.choose} className="grid grid-cols-4 content-start gap-2 min-[900px]:gap-4">
          {PERSONA_ORDER.map((key) => {
            const selected = key === id;
            return (
              <label key={key} className={cx('relative block overflow-hidden rounded-lg bg-surface text-center outline-[3px] outline-offset-2 transition-[outline-color] duration-100 min-[900px]:rounded-xl', selected ? 'outline-brand' : 'outline-transparent')}>
                <input type="radio" name="persona" className="absolute inset-0 z-10 opacity-0" checked={selected} onChange={() => setId(key)} aria-label={`${PERSONAS[key].name}, ${t.personas[key].style}`} />
                <Cover persona={key} className="aspect-square"><Portrait id={key} size="100%" bare className="absolute inset-0" /></Cover>
                <span className="grid px-1 py-2 min-[900px]:gap-0.5 min-[900px]:px-3 min-[900px]:pb-4 min-[900px]:pt-3">
                  <span className="truncate text-small font-semibold min-[900px]:text-section">{PERSONAS[key].name.replace('The ', '')}</span>
                  <span className="text-small text-ink-2 max-[899px]:hidden">{t.personas[key].style}</span>
                  <span className="tabular text-meta text-ink-2 min-[900px]:text-small min-[900px]:text-ink-3">{key === 'architect' ? '2800+' : strength(t, key)}</span>
                </span>
              </label>
            );
          })}
        </div>
        <div className={cx(cardClass, 'grid content-start gap-5 p-5 min-[900px]:sticky min-[900px]:top-8 min-[900px]:self-start')}>
          <div><h2 className="text-[1.5rem] leading-8">{persona.name}</h2><p className="font-medium text-emerald">{t.personas[id].style}</p><p className="mt-2 text-body text-ink-2">{t.personas[id].text}</p><p className="mt-1 text-small text-ink-3">{t.personas[id].openings}</p></div>
          <div className="grid gap-1.5"><span className="text-small text-ink-2">{t.quick.color}</span><ColorPicker value={color} onChange={(c) => set({ color: c })} /></div>
          <StartOptions options={options} />
          <Button variant="primary" size="xl" disabled={options.invalid} onClick={start}>{t.computer.start}</Button>
          {id !== 'architect' && estimate && <p className="text-meta text-ink-3">{t.computer.estimateHint(estimate.games)}</p>}
        </div>
      </div>
    </Page>
  );
}
