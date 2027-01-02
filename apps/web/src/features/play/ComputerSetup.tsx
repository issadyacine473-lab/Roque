'use client';

import { chess960Fen, CLASSICAL_INDEX, Position } from '@roque/chess-core';
import { PERSONA_ORDER, PERSONAS, type PersonaId } from '@roque/chess-engine';
import { Portrait } from '@roque/ui/portraits';
import { Check } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState, ViewTransition } from 'react';
import { flushSync } from 'react-dom';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Stage } from '@/components/ui/Stage';
import { Field, Input, Slider } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Segmented';
import { useLocale, useT } from '@/i18n';
import { personal } from '@/lib/personal';
import { rivalry } from '@/lib/standing';
import { flight } from '@/lib/flight';
import { ago } from '@/lib/time';
import { useStored } from '@/lib/useStored';
import { useSettings } from '@/stores/settings';
import { ColorPicker, ControlDialog } from './Controls';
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
  const persona = PERSONAS[id];
  const past = own ? rivalry(own.games, id) : null;
  const beaten = new Set(own ? PERSONA_ORDER.filter((p) => rivalry(own.games, p).wins > 0) : []);
  const rated = id !== 'architect' && options.control && options.variant === 'standard';
  const [settings, setSettings] = useState(false);
  const summary = [options.control ?? t.time.unlimited, r.side[color], options.variant === 'chess960' ? 'Chess960' : options.variant === 'custom' ? t.quick.position : null].filter(Boolean).join(', ');
  const facts = [[r.strengths, r.good[id]!], [r.weaknesses, r.bad[id]!], [r.history, past?.games ? [t.front.headToHead(past.wins, past.draws, past.losses), ...(past.last ? [`${r.lastOne} ${ago(t, locale, past.last.at)}`] : [])] : [r.none]]] as const;
  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-12 pt-5 min-[900px]:px-10 min-[900px]:pt-10">
      <h1 className="headline mb-5 text-[2.25rem] min-[900px]:mb-8 min-[900px]:text-display">{r.title}</h1>
      <div className="grid gap-5 min-[900px]:grid-cols-2 min-[900px]:gap-10">
        <ViewTransition name="foe-card" share="fly" default="none"><Stage className="h-[264px] rounded-xl min-[900px]:h-[440px]">
          <Portrait id={id} size="100%" bare relief className="foe-hero absolute -bottom-[6%] right-[-2%] !h-[92%] !w-auto min-[900px]:right-[-5%] min-[900px]:!h-[88%]" />
          <div className="relative flex h-full flex-col justify-between p-5 min-[900px]:p-8">
            <div><h2 className="headline max-w-[7ch] text-[2.25rem] min-[900px]:text-[3.25rem]">{persona.name}</h2><p className="mt-1 max-w-[12ch] text-ink-2 min-[900px]:max-w-none">{t.personas[id].style}</p></div>
            <p className="figure text-[2.25rem] min-[380px]:text-[2.75rem] min-[900px]:text-[3.5rem]"><span className="sr-only">{id === 'architect' ? t.computer.beyond : r.level} </span>{strength(t, id).replace('≈ ', '')}</p>
          </div>
        </Stage></ViewTransition>
        <div className="flex flex-col justify-center gap-5 min-[900px]:gap-6">
          <div role="radiogroup" aria-label={t.computer.choose} className="grid grid-cols-4 gap-2 min-[900px]:gap-3">
            {PERSONA_ORDER.map((key) => (
              <label key={key} data-on={key === id} className="tile relative grid cursor-pointer justify-items-center gap-1 rounded-lg p-1.5 pb-2 has-focus-visible:outline-2 has-focus-visible:outline-ink">
                <input type="radio" name="persona" className="absolute inset-0 z-10 cursor-pointer opacity-0" checked={key === id} onChange={(e) => { const from = e.target.parentElement!.querySelector('svg')!.getBoundingClientRect(); flushSync(() => set({ opponent: key })); const hero = document.querySelector<SVGElement>('.foe-hero'); flight(from, hero, hero?.parentElement ?? null); }} aria-label={`${PERSONAS[key].name}, ${t.personas[key].style}${beaten.has(key) ? `, ${r.beaten}` : ''}`} />
                <span className="relative w-full overflow-hidden rounded-md min-[900px]:max-w-[92px]"><Portrait id={key} size="100%" className="hue" tone={beaten.has(key) ? 'salmon' : 'silver'} /></span>
                <span className="flex max-w-full items-center gap-1 text-small font-semibold"><span className="truncate">{PERSONAS[key].name.replace('The ', '')}</span>{beaten.has(key) && <Check size={13} strokeWidth={3.4} className={key === id ? '' : 'text-accent'} />}</span>
              </label>
            ))}
          </div>
          <Button variant="primary" size="xl" disabled={options.invalid} onClick={() => { if (options.control) set({ control: options.control }); start({ persona: id, control: options.control, fen: options.startFen, chess960: options.chess960 }); }}>{r.defy} {persona.name}</Button>
          <button type="button" onClick={() => setSettings(true)} className="mx-auto rounded-sm py-1 font-medium text-ink-2 underline decoration-line-strong underline-offset-[6px] hover:text-ink">{options.invalid ? t.setup.invalidFen : summary}</button>
        </div>
      </div>
      <section className="mt-9 min-[900px]:mt-12">
        <p className="mb-5 max-w-prose text-[1.0625rem] leading-7">{t.personas[id].text}</p>
        <dl className="sheet grid !py-4 min-[900px]:grid-cols-3">{facts.map(([title, lines]) => <div key={title} className="grid content-start gap-1 py-2.5"><dt className="text-small text-ink-2">{title}</dt>{lines.map((line) => <dd key={line} className="font-medium">{line}</dd>)}</div>)}</dl>
      </section>
      <Dialog open={settings} onClose={() => setSettings(false)} title={r.setup} width={460}>
        <div className="grid gap-5">
          <div className="grid gap-1.5"><span className="text-small text-ink-2">{t.quick.color}</span><ColorPicker value={color} onChange={(c) => set({ color: c })} /></div>
          <StartOptions options={options} />
          <p className="text-small text-ink-2">{rated ? t.arenaPlay.counts : t.front.notCounted}</p>
          <Button variant="primary" size="xl" onClick={() => setSettings(false)}>{t.common.confirm}</Button>
        </div>
      </Dialog>
    </div>
  );
}
