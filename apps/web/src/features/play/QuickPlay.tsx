'use client';

import { CORRESPONDENCE_DAYS, parseTimeControl, QUICK_CONTROLS, TIME_CONTROLS, type GameSetup } from '@roque/shared';
import { PERSONA_ORDER, PERSONAS } from '@roque/chess-engine';
import { PieceGlyph } from '@roque/ui/pieces';
import { Shuffle, SlidersHorizontal, Users } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Slider } from '@/components/ui/Field';
import { PlayerAvatar } from '@/components/ui/PlayerAvatar';
import { Segmented } from '@/components/ui/Segmented';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { features } from '@/lib/env';
import { useIdentity } from '@/stores/identity';
import { connect, online, useOnline } from '@/stores/online';
import { useLocalGame } from '@/stores/localGame';
import { useSettings } from '@/stores/settings';

/** Nine controls in a quiet bg-raised grid. */
export function ControlGrid({ value, onChange }: { value: string; onChange: (control: string) => void }) {
  const t = useT();
  return (
    <div role="radiogroup" aria-label={t.quick.control} className="grid gap-1.5 rounded-lg bg-raised p-1.5">
      {QUICK_CONTROLS.map(([speed, controls]) => (
        <div key={speed} className="grid grid-cols-[4.5rem_1fr_1fr_1fr] items-center gap-1.5">
          <span className="pl-2 text-small font-medium text-ink-3">{t.time[speed]}</span>
          {controls.map((control) => (
            <label
              key={control}
              className={cx(
                'relative flex h-10 items-center justify-center rounded-sm font-mono text-body tracking-[-0.02em] transition-colors duration-100 has-focus-visible:z-10 has-focus-visible:outline-2 has-focus-visible:outline-emerald',
                value === control ? 'bg-surface font-semibold text-ink shadow-[0_1px_3px_rgb(0_0_0/0.12)]' : 'text-ink-2 hover:bg-hover hover:text-ink',
              )}
            >
              <input type="radio" name="quick-control" className="absolute inset-0 opacity-0" checked={value === control} onChange={() => onChange(control)} aria-label={`${t.time[speed]} ${control}`} />
              {control}
              {value === control && <span className="absolute inset-x-3 bottom-1 h-0.5 rounded-full bg-emerald" />}
            </label>
          ))}
        </div>
      ))}
    </div>
  );
}

export function ControlDialog({ open, onClose, value, onChange, correspondence, unlimited }: { open: boolean; onClose: () => void; value: string | null; onChange: (control: string | null) => void; correspondence?: boolean; unlimited?: boolean }) {
  const t = useT();
  const parsed = value ? parseTimeControl(value) : null;
  const [minutes, setMinutes] = useState(parsed?.initial ? parsed.initial / 60 : 10);
  const [increment, setIncrement] = useState(parsed?.increment ?? 0);
  const custom = `${minutes}+${increment}`;
  const valid = parseTimeControl(custom) !== null;
  const pick = (control: string | null) => { onChange(control); onClose(); };
  const chip = (control: string, label = control) => (
    <button
      key={control}
      type="button"
      aria-pressed={value === control}
      onClick={() => pick(control)}
      className={cx(
        'h-10 rounded-md px-3.5 font-mono text-body transition-colors duration-100',
        value === control ? 'bg-emerald-soft font-semibold text-ink ring-2 ring-emerald' : 'bg-raised text-ink-2 hover:bg-hover hover:text-ink',
      )}
    >
      {label}
    </button>
  );
  return (
    <Dialog open={open} onClose={onClose} title={t.quick.control} width={460}>
      <div className="grid gap-5">
        {(Object.keys(TIME_CONTROLS) as (keyof typeof TIME_CONTROLS)[]).map((speed) => (
          <div key={speed} className="grid grid-cols-[5.5rem_1fr] items-baseline gap-2">
            <span className="text-small text-ink-3">{t.time[speed]}</span>
            <div className="flex flex-wrap gap-2">{TIME_CONTROLS[speed].map((c) => chip(c))}</div>
          </div>
        ))}
        {correspondence && (
          <div className="grid grid-cols-[5.5rem_1fr] items-baseline gap-2">
            <span className="text-small text-ink-3">{t.time.correspondence}</span>
            <div className="flex flex-wrap gap-2">{CORRESPONDENCE_DAYS.map((d) => chip(`${d}d`, `${d} ${t.time.perMove(d).split(' ')[1]}`))}</div>
          </div>
        )}
        {unlimited && (
          <button type="button" onClick={() => pick(null)} className={cx('h-10 justify-self-start rounded-md px-3.5 text-body transition-colors duration-100', value === null ? 'bg-emerald-soft font-semibold text-ink ring-2 ring-emerald' : 'bg-raised text-ink-2 hover:bg-hover hover:text-ink')}>
            {t.time.unlimited}
          </button>
        )}
        <div className="border-t border-line pt-4">
          <p className="mb-1 text-body font-medium">{t.quick.customControl}</p>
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
  const look = useSettings((s) => s.pieces);
  return (
    <Segmented label={t.quick.color} value={value} onChange={onChange} options={[
      { value: 'white', title: t.common.white, label: <span className="size-5"><PieceGlyph color="w" type="k" look={look} simple /></span> },
      { value: 'random', title: t.common.random, label: <Shuffle size={15} strokeWidth={1.7} /> },
      { value: 'black', title: t.common.black, label: <span className="size-5"><PieceGlyph color="b" type="k" look={look} simple /></span> },
    ]} />
  );
}

/** Ticks without re-rendering its parent. */
function Elapsed({ since }: { since: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(id); }, []);
  const s = Math.max(0, Math.floor((now - since) / 1000));
  return <span className="tabular font-mono text-small text-ink-3">{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</span>;
}

export function QuickPlay() {
  const t = useT();
  const { control, rated, color, set } = useSettings();
  const me = useIdentity((s) => s.me);
  const seeking = useOnline((s) => s.seeking);
  const status = useOnline((s) => s.status);
  const [dialog, setDialog] = useState(false);
  const listed = QUICK_CONTROLS.some(([, list]) => list.includes(control));
  const mayRate = Boolean(me && !me.guest);
  useEffect(() => { if (features.online) connect(); }, []);

  const start = (chosen = control) => {
    const setup: GameSetup = { timeControl: chosen, variant: 'standard', rated: rated && mayRate, color: rated && mayRate ? 'random' : color };
    online.seek(setup);
  };

  if (!features.online) return <ComputerQuick />;
  if (seeking) {
    return (
      <div className="grid gap-4" role="status">
        <div className="flex items-baseline justify-between"><p className="text-section">{t.quick.searching}</p><Elapsed since={seeking.since} /></div>
        <div className="h-1 overflow-hidden rounded-full bg-raised"><div className="seek-bar h-full w-1/3 rounded-full bg-emerald" /></div>
        <p className="text-small text-ink-2"><span className="font-mono text-ink">{seeking.setup.timeControl}</span> {seeking.setup.rated ? t.quick.rated : t.quick.casual}. {t.quick.searchingHint}</p>
        <Button onClick={online.unseek}>{t.quick.searchStop}</Button>
      </div>
    );
  }
  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <ControlGrid value={control} onChange={(c) => set({ control: c })} />
        <button type="button" onClick={() => setDialog(true)} className="flex h-9 items-center justify-between rounded-md px-3 text-small text-ink-2 transition-colors duration-100 hover:bg-raised hover:text-ink">
          {t.quick.more}{!listed && <span className="font-mono text-ink">{control}</span>}
        </button>
      </div>
      <div className={cx('grid gap-2.5', !(rated && mayRate) && 'sm:grid-cols-2')}>
        <Segmented size="md" label={t.quick.mode} value={rated && mayRate ? 'rated' : 'casual'} onChange={(v) => set({ rated: v === 'rated' })} options={[
          { value: 'casual', label: t.quick.casual }, { value: 'rated', label: t.quick.rated, disabled: !mayRate, title: mayRate ? undefined : t.quick.ratedNeedsAccount },
        ]} />
        {!(rated && mayRate) && <ColorPicker value={color} onChange={(c) => set({ color: c })} />}
      </div>
      <Button variant="primary" size="lg" className="w-full" disabled={status !== 'online'} onClick={() => start()}>
        {t.quick.play}<span className="font-mono text-small opacity-80">{control}</span>
      </Button>
      {status === 'offline' && <p role="status" className="text-small text-ink-2"><span className="font-medium text-warn">{t.quick.offline}.</span> {t.quick.offlineHint}</p>}
      <div className="flex flex-wrap gap-2 pt-1">
        <Link href="/play/local" className="inline-flex h-9 items-center gap-2 rounded-md px-3 text-small text-ink-2 transition-colors duration-100 hover:bg-raised hover:text-ink">
          <Users size={15} strokeWidth={1.7} />{t.quick.local}
        </Link>
      </div>
      <ControlDialog open={dialog} onClose={() => setDialog(false)} value={control} onChange={(c) => c && set({ control: c })} correspondence />
    </div>
  );
}

/** Without a game server, the same gesture starts a game against the computer. */
function ComputerQuick() {
  const t = useT();
  const router = useRouter();
  const begin = useLocalGame((s) => s.begin);
  const { control, color, opponent, set } = useSettings();
  const [dialog, setDialog] = useState(false);
  const listed = QUICK_CONTROLS.some(([, list]) => list.includes(control));
  const start = () => {
    const you = color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : color === 'white' ? 'w' : 'b';
    const name = PERSONAS[opponent].name;
    begin({ mode: 'computer', persona: opponent, you, fen: null, chess960: false, control, autoFlip: false }, { you: t.common.you, white: you === 'w' ? t.common.you : name, black: you === 'b' ? t.common.you : name });
    router.push('/play/board');
  };
  return (
    <div className="grid gap-5">
      <div className="grid gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-small font-medium text-ink-2">{t.playSheet.opponent}</span>
          <Link href="/play/computer" className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-small text-ink-2 transition-colors duration-100 hover:bg-raised hover:text-ink">
            <SlidersHorizontal size={14} strokeWidth={1.75} />{t.playSheet.options}
          </Link>
        </div>
        <div role="radiogroup" aria-label={t.computer.choose} className="grid grid-cols-8 gap-1.5">
          {PERSONA_ORDER.map((id) => (
            <label key={id} title={PERSONAS[id].name} className={cx('relative grid justify-self-center place-items-center rounded-full p-0.5 transition-opacity duration-100 has-focus-visible:outline-2 has-focus-visible:outline-emerald', opponent === id ? 'ring-2 ring-emerald' : 'opacity-65 hover:opacity-100')}>
              <input type="radio" name="quick-opponent" className="absolute inset-0 opacity-0" checked={opponent === id} onChange={() => set({ opponent: id })} aria-label={`${PERSONAS[id].name}, ${t.personas[id].style}`} />
              <PlayerAvatar name={PERSONAS[id].name} persona={id} size={38} />
            </label>
          ))}
        </div>
        <p className="text-body font-medium text-ink">
          {PERSONAS[opponent].name}
          <span className="ml-2 text-small font-normal text-ink-2">{t.personas[opponent].style}</span>
        </p>
      </div>

      <div className="grid gap-2">
        <ControlGrid value={control} onChange={(c) => set({ control: c })} />
        <button type="button" onClick={() => setDialog(true)} className="flex h-9 items-center justify-between rounded-md px-3 text-small text-ink-2 transition-colors duration-100 hover:bg-raised hover:text-ink">
          {t.quick.more}{!listed && <span className="font-mono text-ink">{control}</span>}
        </button>
      </div>

      <ColorPicker value={color} onChange={(c) => set({ color: c })} />

      <Button variant="primary" size="lg" className="w-full" onClick={start}>
        {t.quick.play}<span className="font-mono text-small opacity-80">{control}</span>
      </Button>

      <ControlDialog open={dialog} onClose={() => setDialog(false)} value={control} onChange={(c) => c && set({ control: c })} />
    </div>
  );
}
