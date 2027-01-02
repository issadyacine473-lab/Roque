'use client';

import { Position } from '@roque/chess-core';
import { PIECE_STYLES, PieceGlyph } from '@roque/ui/pieces';
import { PALETTE_BOARDS, PALETTE_IDS, THEME_IDS, THEMES } from '@roque/ui/themes';
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Select, Slider, Switch } from '@/components/ui/Field';
import { Page } from '@/components/ui/Page';
import { Segmented } from '@/components/ui/Segmented';
import { toast } from '@/components/ui/Toast';
import { PlayBoard } from '@/features/game/PlayBoard';
import { useLocale, useT } from '@/i18n';
import { LOCALE_COOKIE } from '@/i18n/config';
import { cx } from '@/lib/cx';
import { features } from '@/lib/env';
import { play } from '@/lib/sound';
import { eraseEverything, exportEverything } from '@/lib/storage';
import { useSettings } from '@/stores/settings';

/** A middlegame with every piece type, a last move and both colours on both shades. */
const SAMPLE = Position.fromFen('r1bq1rk1/pp2bppp/2n1pn2/3p4/3P1B2/2NBPN2/PP3PPP/R2Q1RK1 w - - 0 10');
const LANGUAGES = { fr: 'Français', en: 'English' } as const;

function Group({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-20"><h2 id={`${id}-title`} className="headline mb-3 text-[1.375rem] leading-7 min-[900px]:text-[1.5rem]">{title}</h2><div className="sheet">{children}</div></section>;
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
    const blob = new Blob([JSON.stringify(await exportEverything())], { type: 'application/json' });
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
    <Page title={l.title} width="lg">
      <Segmented label={l.title} value={tab} onChange={setTab} options={(['board', 'display', 'play', 'data'] as const).map((value) => ({ value, label: l[value] }))} className="mb-6 min-[900px]:mb-9 min-[900px]:max-w-xl" />
      {tab !== 'board' ? (
        <div className="grid max-w-3xl gap-8">
          {tab === 'display' && <Group id="display" title={l.display}>
            <Row label={l.appearance}><Segmented label={l.appearance} value={s.appearance} onChange={(appearance) => s.set(appearance === 'mono' && s.theme === 'original' ? { appearance, theme: 'competition' } : appearance !== 'mono' && s.appearance === 'mono' && s.theme === 'competition' ? { appearance, theme: 'original' } : { appearance })} options={(['dark', 'light', 'mono', 'system'] as const).map((value) => ({ value, label: l.appearances[value] }))} /></Row>
            {s.appearance !== 'mono' && <Row label={l.palette}><Segmented label={l.palette} value={s.palette} onChange={(palette) => s.set({ palette })} options={PALETTE_IDS.map((value) => ({ value, label: l.palettes[value] }))} /></Row>}
            <Row label={l.language}><Segmented label={l.language} value={locale} onChange={setLocale} options={(['fr', 'en'] as const).map((value) => ({ value, label: LANGUAGES[value] }))} /></Row>
            <Switch label={l.motion} checked={s.reduceMotion} onChange={(reduceMotion) => s.set({ reduceMotion })} />
          </Group>}
          {tab === 'play' && <><Group id="play" title={l.play}>
            <Switch label={l.premoves} description={l.premovesHint} checked={s.premoves} onChange={(premoves) => s.set({ premoves })} />
            <Switch label={l.autoQueen} checked={s.autoQueen} onChange={(autoQueen) => s.set({ autoQueen })} />
            <Switch label={l.confirmResign} checked={s.confirmResign} onChange={(confirmResign) => s.set({ confirmResign })} />
            <Switch label={t.computer.reactions} checked={s.reactions} onChange={(reactions) => s.set({ reactions })} />
            {features.community && <Switch label={l.chat} description={l.chatHint} checked={s.chat} onChange={(chat) => s.set({ chat })} />}
            <Row label={l.panel}><Segmented label={l.panel} value={s.panel} onChange={(panel) => s.set({ panel })} options={(['left', 'right'] as const).map((value) => ({ value, label: l.panels[value] }))} /></Row>
          </Group><Group id="sound" title={l.sound}>
            <Switch label={l.sounds} checked={s.sound} onChange={(sound) => { s.set({ sound }); if (sound) play('move'); }} />
            {s.sound && <div onPointerUp={() => play('move')}><Slider label={l.volume} value={Math.round(s.volume * 100)} min={0} max={100} step={5} onChange={(v) => s.set({ volume: v / 100 })} format={(v) => `${v} %`} /></div>}
            {can.haptics && <Switch label={l.haptics} checked={s.haptics} onChange={(haptics) => s.set({ haptics })} />}
          </Group></>}
          {tab === 'data' && <Group id="data" title={l.data}>
            <p className="max-w-prose py-4 text-small text-ink-2">{l.exportHint}</p>
            <div className="flex flex-wrap gap-2 py-4"><Button onClick={() => void download()}>{l.exportData}</Button><Button variant="danger" onClick={() => setClearing(true)}>{l.clearData}</Button></div>
            <p className="py-4 text-small"><Link href="/licences" className="text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink">{l.licences}</Link></p>
          </Group>}
        </div>
      ) : (
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-8 min-[1100px]:grid-cols-[minmax(0,1fr)_380px]">
        <div className="order-2 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-8 min-[1100px]:order-1">
          <section id="board" aria-labelledby="board-title" className="scroll-mt-20">
            <h2 id="board-title" className="sr-only">{l.board}</h2>
            <div role="radiogroup" aria-label={l.theme} className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">
              {THEME_IDS.map((id) => {
                const theme = id === 'original' ? PALETTE_BOARDS[s.palette] : THEMES[id];
                const tones = theme.split;
                return (
                  <label key={id} className="group relative grid content-start gap-2 rounded-lg has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-ink">
                    <input type="radio" name="theme" className="absolute inset-0 z-10 opacity-0" checked={s.theme === id} onChange={() => s.set({ theme: id })} aria-label={t.themes[id]} />
                    <span className={cx('grid grid-cols-4 overflow-hidden rounded-md outline-2 outline-offset-2 transition-[outline-color] duration-150', s.theme === id ? 'outline-ink' : 'outline-transparent group-hover:outline-line-strong')}>
                      {(['n', 'q', 'k', 'r'] as const).flatMap((type, i) => (['b', 'w'] as const).map((color, row) => (
                        <span key={type + color} style={{ gridRow: row + 1, gridColumn: i + 1, background: (i + row) % 2 ? theme.dark : theme.light, ...pieceVars(color, tones[color === 'w' ? 'white' : 'black'], color === 'w' ? theme.white : theme.black) }} className="aspect-square p-[4%]"><PieceGlyph color={color} type={type} look={s.pieces} /></span>
                      )))}
                    </span>
                    <span className="grid"><span className="text-body">{t.themes[id]}</span><span className="text-small text-ink-3">{t.themeNotes[id]}</span></span>
                  </label>
                );
              })}
            </div>
            <div className="sheet mt-8 !px-2 !py-2">
              <Row label={l.tones}><Select value={s.tones} className="w-full sm:w-56 [&>select]:w-full" aria-label={l.tones} onChange={(e) => s.set({ tones: e.target.value as typeof s.tones })}><option value="board">{l.tonesBoard}</option>{THEME_IDS.map((id) => <option key={id} value={id}>{t.themes[id]}</option>)}</Select></Row>
              <Row label={l.pieces}><Segmented label={l.pieces} value={s.pieces} onChange={(pieces) => s.set({ pieces })} options={PIECE_STYLES.map((value) => ({ value, label: l.pieceStyles[value] }))} /></Row>
              <Row label={l.accent}><Segmented label={l.accent} value={s.accent} onChange={(accent) => s.set({ accent })} options={(['theme', 'salmon', 'gold', 'blue'] as const).map((value) => ({ value, label: l.accents[value] }))} /></Row>
              <Row label={l.animation}><Segmented label={l.animation} value={s.animation} onChange={(animation) => s.set({ animation })} options={(['none', 'fast', 'normal'] as const).map((value) => ({ value, label: l.animations[value] }))} /></Row>
              <Switch label={l.coordinates} checked={s.coordinates} onChange={(coordinates) => s.set({ coordinates })} />
              <Switch label={l.targets} checked={s.targets} onChange={(targets) => s.set({ targets })} />
            </div>
          </section>
        </div>
        <div className="order-1 min-[1100px]:sticky min-[1100px]:top-10 min-[1100px]:order-2 min-[1100px]:self-start">
          <div className="mx-auto w-full max-w-[380px] [--board-radius:6px]"><PlayBoard position={SAMPLE} lastMove={{ from: 2, to: 29 }} /></div>
        </div>
      </div>
      )}
      <Dialog open={clearing} onClose={() => setClearing(false)} title={l.clearTitle} footer={<><Button onClick={() => setClearing(false)}>{t.common.cancel}</Button><Button variant="danger" onClick={() => void erase()}>{t.common.delete}</Button></>}>
        <p className="text-body text-ink-2">{l.clearText}</p>
      </Dialog>
    </Page>
  );
}

function pieceVars(color: 'w' | 'b', tone: { body: string; bodyHi: string; foot: string; footHi: string; edge: string; glint: string; footGlint: string }, plain: { fill: string; line: string; mark: string }): Record<string, string> {
  const v = color === 'w' ? '--wp' : '--bp';
  return { [`${v}-body`]: tone.body, [`${v}-body-hi`]: tone.bodyHi, [`${v}-foot`]: tone.foot, [`${v}-foot-hi`]: tone.footHi, [`${v}-edge`]: tone.edge, [`${v}-glint`]: tone.glint, [`${v}-foot-glint`]: tone.footGlint, [`${v}-fill`]: plain.fill, [`${v}-line`]: plain.line, [`${v}-mark`]: plain.mark };
}
