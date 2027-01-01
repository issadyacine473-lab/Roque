'use client';

import { Position } from '@roque/chess-core';
import { PIECE_STYLES, PieceGlyph } from '@roque/ui/pieces';
import { THEME_IDS, THEMES } from '@roque/ui/themes';
import { useEffect, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { Slider, Switch } from '@/components/ui/Field';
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
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="min-w-0 scroll-mt-20">
      <h2 id={`${id}-title`} className="mb-3 px-1 text-section">{title}</h2>
      <Card>{children}</Card>
    </section>
  );
}
const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-6 gap-y-2 py-2">
    <span className="text-body">{label}</span>
    <div className="min-w-0 max-w-full">{children}</div>
  </div>
);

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
      <div className="grid gap-x-10 gap-y-8 min-[1100px]:grid-cols-[minmax(0,1fr)_360px]">
        <div className="order-2 grid min-w-0 gap-8 min-[1100px]:order-1">
          <Group id="display" title={l.display}>
            <div className="grid gap-1">
              <Row label={l.appearance}>
                <Segmented label={l.appearance} value={s.appearance} onChange={(appearance) => s.set({ appearance })} options={(['system', 'light', 'dark'] as const).map((value) => ({ value, label: l.appearances[value] }))} />
              </Row>
              <Row label={l.language}>
                <Segmented label={l.language} value={locale} onChange={setLocale} options={(['fr', 'en'] as const).map((value) => ({ value, label: LANGUAGES[value] }))} />
              </Row>
              <Switch label={l.motion} checked={s.reduceMotion} onChange={(reduceMotion) => s.set({ reduceMotion })} />
            </div>
          </Group>

          <Group id="board" title={l.board}>
            <div role="radiogroup" aria-label={l.theme} className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">
              {THEME_IDS.map((id) => {
                const theme = THEMES[id];
                const tones = theme.split;
                return (
                  <label key={id} className="group relative grid gap-2 rounded-lg has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-emerald">
                    <input type="radio" name="theme" className="absolute inset-0 z-10 opacity-0" checked={s.theme === id} onChange={() => s.set({ theme: id })} aria-label={t.themes[id]} />
                    <span className={cx('grid grid-cols-4 overflow-hidden rounded-md outline-2 outline-offset-2 transition-[outline-color] duration-150', s.theme === id ? 'outline-emerald' : 'outline-transparent group-hover:outline-line-strong')}>
                      {(['n', 'q', 'k', 'r'] as const).flatMap((type, i) => (['b', 'w'] as const).map((color, row) => (
                        <span key={type + color} style={{ gridRow: row + 1, gridColumn: i + 1, background: (i + row) % 2 ? theme.dark : theme.light, ...pieceVars(color, tones[color === 'w' ? 'white' : 'black'], color === 'w' ? theme.white : theme.black) }} className="aspect-square p-[4%]"><PieceGlyph color={color} type={type} look={s.pieces} /></span>
                      )))}
                    </span>
                    <span className="grid"><span className="text-body font-medium">{t.themes[id]}</span><span className="text-small text-ink-3">{t.themeNotes[id]}</span></span>
                  </label>
                );
              })}
            </div>
            <div className="mt-6 grid gap-1 border-t border-line pt-4">
              <Row label={l.pieces}><Segmented label={l.pieces} value={s.pieces} onChange={(pieces) => s.set({ pieces })} options={PIECE_STYLES.map((value) => ({ value, label: l.pieceStyles[value] }))} /></Row>
              <Row label={l.accent}><Segmented label={l.accent} value={s.accent} onChange={(accent) => s.set({ accent })} options={(['theme', 'emerald', 'gold', 'blue'] as const).map((value) => ({ value, label: l.accents[value] }))} /></Row>
              <Row label={l.animation}><Segmented label={l.animation} value={s.animation} onChange={(animation) => s.set({ animation })} options={(['none', 'fast', 'normal'] as const).map((value) => ({ value, label: l.animations[value] }))} /></Row>
              <Switch label={l.coordinates} checked={s.coordinates} onChange={(coordinates) => s.set({ coordinates })} />
              <Switch label={l.targets} checked={s.targets} onChange={(targets) => s.set({ targets })} />
            </div>
          </Group>

          <Group id="play" title={l.play}>
            <div className="grid gap-1">
              <Switch label={l.premoves} description={l.premovesHint} checked={s.premoves} onChange={(premoves) => s.set({ premoves })} />
              <Switch label={l.autoQueen} checked={s.autoQueen} onChange={(autoQueen) => s.set({ autoQueen })} />
              <Switch label={l.confirmResign} checked={s.confirmResign} onChange={(confirmResign) => s.set({ confirmResign })} />
              <Switch label={t.computer.reactions} checked={s.reactions} onChange={(reactions) => s.set({ reactions })} />
              {features.online && <Switch label={l.chat} description={l.chatHint} checked={s.chat} onChange={(chat) => s.set({ chat })} />}
              <Row label={l.panel}><Segmented label={l.panel} value={s.panel} onChange={(panel) => s.set({ panel })} options={(['left', 'right'] as const).map((value) => ({ value, label: l.panels[value] }))} /></Row>
            </div>
          </Group>

          <Group id="sound" title={l.sound}>
            <div className="grid gap-1">
              <Switch label={l.sounds} checked={s.sound} onChange={(sound) => { s.set({ sound }); if (sound) play('move'); }} />
              {s.sound && <div onPointerUp={() => play('move')}><Slider label={l.volume} value={Math.round(s.volume * 100)} min={0} max={100} step={5} onChange={(v) => s.set({ volume: v / 100 })} format={(v) => `${v} %`} /></div>}
              {can.haptics && <Switch label={l.haptics} checked={s.haptics} onChange={(haptics) => s.set({ haptics })} />}
            </div>
          </Group>

          <Group id="data" title={l.data}>
            <p className="mb-4 max-w-prose text-small text-ink-2">{l.exportHint}</p>
            <div className="flex flex-wrap gap-2.5"><Button onClick={() => void download()}>{l.exportData}</Button><Button variant="danger" onClick={() => setClearing(true)}>{l.clearData}</Button></div>
          </Group>
        </div>

        <div className="order-1 min-[1100px]:sticky min-[1100px]:top-9 min-[1100px]:order-2 min-[1100px]:self-start">
          <Card className="mx-auto w-full max-w-[360px] p-4">
            <div className="overflow-hidden rounded-lg">
              <PlayBoard position={SAMPLE} lastMove={{ from: 2, to: 29 }} />
            </div>
          </Card>
        </div>
      </div>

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
