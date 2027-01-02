'use client';

import { Position } from '@roque/chess-core';
import { PIECE_STYLES, PieceGlyph } from '@roque/ui/pieces';
import { PALETTE_BOARDS, PALETTE_IDS, pieceVars, THEME_IDS, THEMES, themeVars } from '@roque/ui/themes';
import Link from 'next/link';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Slider, Switch } from '@/components/ui/Field';
import { Page } from '@/components/ui/Page';
import { Segmented } from '@/components/ui/Segmented';
import { toast } from '@/components/ui/Toast';
import { AccountSettings } from '@/features/account/AccountSettings';
import { PlayBoard } from '@/features/game/PlayBoard';
import { PieceColors } from '@/features/game/QuickSettings';
import { useLocale, useT } from '@/i18n';
import { LOCALE_COOKIE } from '@/i18n/config';
import { cx } from '@/lib/cx';
import { features } from '@/lib/env';
import { play } from '@/lib/sound';
import { hasAccount, rpc } from '@/lib/supabase';
import { eraseEverything, exportEverything } from '@/lib/storage';
import { useSettings } from '@/stores/settings';

/** A middlegame with every piece type, a last move and both colours on both shades. */
const SAMPLE = Position.fromFen('r1bq1rk1/pp2bppp/2n1pn2/3p4/3P1B2/2NBPN2/PP3PPP/R2Q1RK1 w - - 0 10');
const LANGUAGES = { fr: 'Français', en: 'English' } as const;

function Group({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-20"><h2 id={`${id}-title`} className="headline mb-3 text-[1.375rem] leading-7 desk:text-[1.5rem]">{title}</h2><div className="sheet">{children}</div></section>;
}
const Row = ({ label, children }: { label: string; children: ReactNode }) => <div className="flex min-h-11 items-center justify-between gap-x-6 gap-y-2 py-2 max-sm:flex-col max-sm:items-stretch"><span className="text-body">{label}</span>{children}</div>;

export function setLocale(locale: string) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
  location.reload();
}

export function SettingsView() {
  const t = useT();
  const locale = useLocale();
  const s = useSettings();
  const [clearing, setClearing] = useState(false);
  const [can, setCan] = useState({ haptics: false });
  useEffect(() => setCan({ haptics: 'vibrate' in navigator && matchMedia('(pointer: coarse)').matches }), []);
  const l = t.settings;
  const [tab, setTab] = useState<'board' | 'display' | 'play' | 'data'>('board');

  const download = async () => {
    const blob = new Blob([JSON.stringify({ ...(await exportEverything()), ...(hasAccount() && { account: await Promise.all([rpc('my_profile'), rpc('friends')]).then(([profile, follows]) => ({ profile, follows })).catch(() => null) }) })], { type: 'application/json' });
    const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `roque-${new Date().toISOString().slice(0, 10)}.json` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  const erase = async () => {
    await eraseEverything();
    setClearing(false);
    toast(l.cleared);
    setTimeout(() => location.assign('/home'), 600);
  };

  return (
    <Page title={l.title} back="/profile">
      <Segmented label={l.title} value={tab} onChange={setTab} options={(['board', 'display', 'play', 'data'] as const).map((value) => ({ value, label: l[value] }))} className="mb-6 desk:mb-9 desk:max-w-xl" />
      {tab !== 'board' ? (
        <div className="grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-8">
          {tab === 'display' && <Group id="display" title={l.display}>
            <Row label={l.appearance}><Segmented label={l.appearance} value={s.appearance} onChange={(appearance) => s.set({ appearance })} options={(['dark', 'light', 'system'] as const).map((value) => ({ value, label: l.appearances[value] }))} /></Row>
            <fieldset className="px-3 py-3"><legend className="float-left mb-3 w-full text-body">{l.palette}</legend>
              <div className="clear-both grid grid-cols-3 gap-3 sm:grid-cols-5">{PALETTE_IDS.map((id) => (
                <label key={id} className="group relative grid gap-2 rounded-md text-center text-small has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-ink">
                  <input type="radio" name="palette" className="absolute inset-0 z-10 cursor-pointer opacity-0" checked={s.palette === id} onChange={() => s.set({ palette: id })} aria-label={l.palettes[id]} />
                  <span aria-hidden="true" className={cx('block h-12 rounded-md outline-2 outline-offset-2 transition-[outline-color] duration-150', s.palette === id ? 'outline-ink' : 'outline-transparent group-hover:outline-line-strong')} style={{ background: `linear-gradient(151deg, ${PALETTE_BOARDS[id].light} 50%, ${PALETTE_BOARDS[id].black.fill} 50.5%)` }} />
                  <span className={cx('truncate', s.palette === id ? 'font-semibold' : 'text-ink-2')}>{l.palettes[id]}</span>
                </label>))}</div>
            </fieldset>
            <Row label={l.language}><Segmented label={l.language} value={locale} onChange={setLocale} options={(['fr', 'en'] as const).map((value) => ({ value, label: LANGUAGES[value] }))} /></Row>
            <Switch label={l.motion} checked={s.reduceMotion} onChange={(reduceMotion) => s.set({ reduceMotion })} />
          </Group>}
          {tab === 'play' && <><Group id="play" title={l.play}>
            <Switch label={l.premoves} description={l.premovesHint} checked={s.premoves} onChange={(premoves) => s.set({ premoves })} />
            <Switch label={l.autoQueen} checked={s.autoQueen} onChange={(autoQueen) => s.set({ autoQueen })} />
            <Switch label={l.confirmResign} checked={s.confirmResign} onChange={(confirmResign) => s.set({ confirmResign })} />
            <Switch label={t.computer.reactions} checked={s.reactions} onChange={(reactions) => s.set({ reactions })} />
            <Row label={l.panel}><Segmented label={l.panel} value={s.panel} onChange={(panel) => s.set({ panel })} options={(['left', 'right'] as const).map((value) => ({ value, label: l.panels[value] }))} /></Row>
          </Group><Group id="sound" title={l.sound}>
            <Switch label={l.sounds} checked={s.sound} onChange={(sound) => { s.set({ sound }); if (sound) play('move'); }} />
            {s.sound && <div onPointerUp={() => play('move')}><Slider label={l.volume} value={Math.round(s.volume * 100)} min={0} max={100} step={5} onChange={(v) => s.set({ volume: v / 100 })} format={(v) => `${v} %`} /></div>}
            {can.haptics && <Switch label={l.haptics} checked={s.haptics} onChange={(haptics) => s.set({ haptics })} />}
          </Group></>}
          {tab === 'data' && <>{features.online && <Group id="account" title={l.account}><AccountSettings /></Group>}<Group id="data" title={l.data}>
            <p className="max-w-prose py-4 text-small text-ink-2">{l.exportHint}</p>
            <div className="flex flex-wrap gap-2 py-4"><Button onClick={() => void download()}>{l.exportData}</Button><Button variant="danger" onClick={() => setClearing(true)}>{l.clearData}</Button></div>
            <p className="py-4 text-small"><Link href="/licences" className="text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink">{l.licences}</Link><Link href="/privacy" className="ml-5 text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink">{t.legal.title}</Link></p>
          </Group></>}
        </div>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-9 side:grid-cols-[minmax(0,1fr)_260px] desk:grid-cols-[minmax(0,1fr)_minmax(320px,38%)]">
          <div className="side:sticky side:top-20 side:order-2 side:self-start desk:sticky desk:top-10 desk:order-2 desk:self-start"><div className="mx-auto w-full max-w-[460px] [--board-radius:6px]"><PlayBoard position={SAMPLE} lastMove={{ from: 2, to: 29 }} /></div></div>
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-10">
            <section aria-labelledby="tones-title"><h2 id="tones-title" className="headline text-[1.375rem] leading-7 desk:text-[1.5rem]">{l.tones}</h2><p className="mb-5 mt-1 text-small text-ink-2">{l.tonesHint}</p><PieceColors className="desk:grid-cols-6" /></section>
            <section aria-labelledby="squares-title"><h2 id="squares-title" className="headline mb-5 text-[1.375rem] leading-7 desk:text-[1.5rem]">{l.squares}</h2>
              <div role="radiogroup" aria-label={l.theme} className="grid grid-cols-3 gap-x-3 gap-y-4 desk:grid-cols-5">
                {THEME_IDS.map((id) => {
                  const theme = id === 'original' ? PALETTE_BOARDS[s.palette] : THEMES[id];
                  return (
                    <label key={id} title={t.themeNotes[id]} className="group relative grid content-start gap-2 rounded-md text-center text-small has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-ink" style={{ ...themeVars(theme), ...(s.tones !== 'board' && pieceVars(s.tones)) } as CSSProperties}>
                      <input type="radio" name="theme" className="absolute inset-0 z-10 cursor-pointer opacity-0" checked={s.theme === id} onChange={() => s.set({ theme: id })} aria-label={`${t.themes[id]}, ${t.themeNotes[id]}`} />
                      <span className={cx('grid grid-cols-2 overflow-hidden rounded-md outline-2 outline-offset-2 transition-[outline-color] duration-150', s.theme === id ? 'outline-ink' : 'outline-transparent group-hover:outline-line-strong')}>
                        {(['w', 'b'] as const).map((color, i) => <span key={color} className="aspect-square p-[5%]" style={{ background: i ? 'var(--sq-dark)' : 'var(--sq-light)' }}><PieceGlyph color={color} type={i ? 'n' : 'q'} look={s.pieces} /></span>)}
                      </span>
                      <span className={cx('truncate', s.theme === id ? 'font-semibold' : 'text-ink-2')}>{t.themes[id]}</span>
                    </label>
                  );
                })}
              </div>
            </section>
            <Group id="details" title={l.details}>
              <Row label={l.pieces}><Segmented label={l.pieces} value={s.pieces} onChange={(pieces) => s.set({ pieces })} options={PIECE_STYLES.map((value) => ({ value, label: l.pieceStyles[value] }))} /></Row>
              <Row label={l.accent}><Segmented label={l.accent} value={s.accent} onChange={(accent) => s.set({ accent })} options={(['theme', 'salmon', 'gold', 'blue'] as const).map((value) => ({ value, label: l.accents[value] }))} /></Row>
              <Row label={l.animation}><Segmented label={l.animation} value={s.animation} onChange={(animation) => s.set({ animation })} options={(['none', 'fast', 'normal'] as const).map((value) => ({ value, label: l.animations[value] }))} /></Row>
              <Switch label={l.coordinates} checked={s.coordinates} onChange={(coordinates) => s.set({ coordinates })} />
              <Switch label={l.targets} checked={s.targets} onChange={(targets) => s.set({ targets })} />
            </Group>
          </div>
        </div>
      )}
      <Dialog open={clearing} onClose={() => setClearing(false)} title={l.clearTitle} footer={<><Button onClick={() => setClearing(false)}>{t.common.cancel}</Button><Button variant="danger" onClick={() => void erase()}>{t.common.delete}</Button></>}>
        <p className="text-body text-ink-2">{l.clearText}</p>
      </Dialog>
    </Page>
  );
}

