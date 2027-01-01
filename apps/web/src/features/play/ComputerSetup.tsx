'use client';

import { chess960Fen, CLASSICAL_INDEX, Position } from '@roque/chess-core';
import { PERSONA_ORDER, PERSONAS, type PersonaId } from '@roque/chess-engine';
import { Portrait } from '@roque/ui/portraits';
import { Check, Minus, Plus } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Stage } from '@/components/ui/Stage';
import { Field, Input, Slider } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Segmented';
import { useLocale, useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { personal } from '@/lib/personal';
import { rivalry } from '@/lib/standing';
import { ago } from '@/lib/time';
import { useStored } from '@/lib/useStored';
import { useSettings } from '@/stores/settings';
import { ColorPicker, ControlDialog } from './QuickPlay';
import { strength } from './strength';
import { useStart } from './useStart';

type Variant = 'standard' | 'chess960' | 'custom';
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

/** The ladder on one side, the opponent in full on the other. */
export function ComputerSetup() {
  const t = useT(), r = t.rivals, locale = useLocale();
  const params = useSearchParams();
  const initialFen = params.get('fen'), asked = params.get('opponent'), setup = params.get('setup');
  const start = useStart();
  const own = useStored(personal);
  const { color, control, opponent: id, set } = useSettings();
  const options = useStartOptions(setup === 'untimed' ? null : control);
  const [seeded, setSeeded] = useState(false);
  if (!seeded) { setSeeded(true); if (initialFen) { options.setVariant('custom'); options.setFen(initialFen); options.setControl(null); } else if (setup === 'chess960') options.setVariant('chess960'); }
  useEffect(() => { if (asked && asked in PERSONAS) set({ opponent: asked as PersonaId }); }, [asked, set]);
  const persona = PERSONAS[id], step = PERSONA_ORDER.indexOf(id) + 1;
  const past = own ? rivalry(own.games, id) : null;
  const beaten = new Set(own ? PERSONA_ORDER.filter((p) => rivalry(own.games, p).wins > 0) : []);
  const next = PERSONA_ORDER.find((p) => !beaten.has(p));
  const rated = id !== 'architect' && options.control && options.variant === 'standard';
  return (
    <div className="page pt-5 min-[900px]:pt-10">
      <header className="mb-6 grid gap-2"><h1 className="headline text-[2rem] min-[900px]:text-display">{r.title}</h1><p className="text-ink-2">{r.lead}</p></header>
      <div className="grid gap-8 min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] min-[1160px]:grid-cols-[300px_minmax(0,1fr)_320px] min-[1160px]:gap-10">
        <div role="radiogroup" aria-label={t.computer.choose} className="max-[899px]:order-2 min-[900px]:lines min-[900px]:self-start min-[900px]:border-y min-[900px]:border-line max-[899px]:grid max-[899px]:grid-cols-4 max-[899px]:gap-2">
          {PERSONA_ORDER.map((key) => {
            const on = key === id;
            return (
              <label key={key} className={cx('relative flex items-center gap-3 transition-colors duration-100 has-focus-visible:outline-2 has-focus-visible:outline-ink max-[899px]:flex-col max-[899px]:gap-1 max-[899px]:rounded-md max-[899px]:border max-[899px]:p-1.5 min-[900px]:px-3 min-[900px]:py-2', on ? 'bg-raised max-[899px]:border-ink' : 'hover:bg-raised max-[899px]:border-line')}>
                <input type="radio" name="persona" className="absolute inset-0 z-10 opacity-0" checked={on} onChange={() => set({ opponent: key })} aria-label={`${PERSONAS[key].name}, ${t.personas[key].style}`} />
                {on && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-0.5 bg-ink max-[899px]:hidden" />}
                <span className="relative max-[899px]:w-full"><Portrait id={key} size="100%" className="min-[900px]:!size-12" />{beaten.has(key) && <span title={r.beaten} className="absolute -bottom-1 -right-1 grid size-5 place-items-center rounded-sm bg-emerald text-emerald-ink"><Check size={13} strokeWidth={3.4} /></span>}</span>
                <span className="grid min-w-0 flex-1 max-[899px]:justify-items-center"><span className="max-w-full truncate font-semibold max-[899px]:text-small">{PERSONAS[key].name.replace('The ', '')}</span><span className="text-small text-ink-2 max-[899px]:hidden">{key === next ? r.next : beaten.has(key) ? r.beaten : t.personas[key].style}</span></span>
                <span className="figure text-[1.25rem] max-[899px]:text-[0.9375rem] max-[899px]:text-ink-2">{strength(t, key).replace('≈ ', '')}</span>
              </label>
            );
          })}
        </div>
        <div className="grid content-start gap-6 max-[899px]:contents">
          <Stage className="-mx-4 max-[899px]:order-1 min-[700px]:-mx-7 min-[900px]:mx-0 min-[900px]:rounded-xl">
            <Portrait key={id} id={id} size="100%" bare className="cut-in absolute bottom-0 right-[-6%] !h-[94%] !w-auto min-[900px]:right-[-15%]" />
            <div className="relative grid h-[340px] content-between p-4 min-[700px]:p-7 min-[900px]:h-[440px]">
              <div className="grid gap-1.5"><p className="text-small text-ink-2">{r.step(step, PERSONA_ORDER.length)}</p><h2 className="headline max-w-[7ch] text-[2.75rem] min-[900px]:text-[3.5rem]">{persona.name}</h2><p className="max-w-[18ch] font-medium">{t.personas[id].style}</p></div>
              <div><p className="figure text-[3.5rem] min-[900px]:text-[4.5rem]">{strength(t, id).replace('≈ ', '')}</p><p className="mt-2 text-small text-ink-2">{id === 'architect' ? t.computer.beyond : r.level}</p></div>
            </div>
          </Stage>
          <div className="grid gap-6 max-[899px]:order-4">
            <p className="max-w-prose text-[1.0625rem] leading-6">{t.personas[id].text}</p>
            <div className="grid gap-6 border-t border-line pt-5 min-[500px]:grid-cols-2">
              {([[r.strengths, r.good[id]!, Plus, 'text-emerald'], [r.weaknesses, r.bad[id]!, Minus, 'text-ink-3']] as const).map(([title, list, Sign, tone]) => <div key={title}><h3 className="mb-2 text-small text-ink-2">{title}</h3><ul className="grid gap-1.5">{list.map((x) => <li key={x} className="flex gap-2.5 leading-5"><Sign size={16} strokeWidth={2.6} className={cx('mt-0.5 shrink-0', tone)} />{x}</li>)}</ul></div>)}
            </div>
            <dl className="lines border-y border-line">
              <div className="grid gap-0.5 py-3"><dt className="text-small text-ink-2">{r.openings}</dt><dd className="font-medium">{t.personas[id].openings}</dd></div>
              <div className="grid gap-0.5 py-3"><dt className="text-small text-ink-2">{r.history}</dt><dd className="font-medium">{past?.games ? <>{t.front.headToHead(past.wins, past.draws, past.losses)}{past.last && <span className="block text-small font-normal text-ink-2">{r.lastOne} {ago(t, locale, past.last.at)}{past.quickest ? `. ${r.quickest(past.quickest)}` : ''}</span>}</> : r.none}</dd></div>
            </dl>
          </div>
        </div>
        <div className="grid content-start gap-5 max-[899px]:order-3 min-[900px]:max-[1159px]:col-span-2 min-[1160px]:sticky min-[1160px]:top-8 min-[1160px]:self-start">
          <h2 className="text-section font-semibold">{r.setup}</h2>
          <div className="grid gap-1.5"><span className="text-small text-ink-2">{t.quick.color}</span><ColorPicker value={color} onChange={(c) => set({ color: c })} /></div>
          <StartOptions options={options} />
          <Button variant="primary" size="xl" disabled={options.invalid} onClick={() => { if (options.control) set({ control: options.control }); start({ persona: id, control: options.control, fen: options.startFen, chess960: options.chess960 }); }}>{r.defy} {persona.name}</Button>
          <p className="text-small text-ink-2">{rated ? t.arenaPlay.counts : t.front.notCounted}</p>
        </div>
      </div>
    </div>
  );
}
