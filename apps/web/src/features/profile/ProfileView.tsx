'use client';

import { DNA_MINIMUM } from '@roque/analysis';
import { isProvisional } from '@roque/ratings';
import { RATING_CATEGORIES, type RatingCategory } from '@roque/shared';
import { Icon, type IconName } from '@roque/ui/icons';
import { PieceGlyph } from '@roque/ui/pieces';
import { Pencil, Settings, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Button, ButtonLink, IconButton } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { Field, Input } from '@/components/ui/Field';
import { Empty, Page } from '@/components/ui/Page';
import { AVATAR_COLORS, AVATAR_PIECES, parseAvatar, PlayerAvatar, type AvatarColor } from '@/components/ui/PlayerAvatar';
import { Segmented } from '@/components/ui/Segmented';
import { toast } from '@/components/ui/Toast';
import { useLocale, useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { features } from '@/lib/env';
import { personal, playTime } from '@/lib/personal';
import { deleteGame } from '@/lib/storage';
import { ago } from '@/lib/time';
import { useStored } from '@/lib/useStored';
import { useIdentity } from '@/stores/identity';
import { useSettings } from '@/stores/settings';

type Filter = 'all' | 'computer' | 'online' | 'import';

const CATEGORY_ICON: Record<RatingCategory, IconName> = {
  bullet: 'bullet',
  blitz: 'blitz',
  rapid: 'rapid',
  classical: 'classical',
  correspondence: 'correspondence',
  chess960: 'chess960',
};

function EditProfileDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const s = useSettings();
  const parsed = parseAvatar(s.avatar, s.name || t.you.anonymous);
  const [name, setName] = useState(s.name);
  const [piece, setPiece] = useState(parsed.type);
  const [color, setColor] = useState<'w' | 'b'>(parsed.color);
  const [back, setBack] = useState<AvatarColor>(parsed.back);

  const previewAvatar = `${piece}.${color}.${back}`;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    s.set({ name: name.trim(), avatar: previewAvatar });
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} title={t.you.edit} width={440}>
      <form className="grid gap-5" onSubmit={submit}>
        <div className="flex justify-center py-1">
          <PlayerAvatar name={name || t.you.anonymous} avatar={previewAvatar} size={84} />
        </div>

        <Field label={t.you.name} hint={t.you.nameHint}>
          {({ id, describedBy }) => (
            <Input id={id} aria-describedby={describedBy} maxLength={40} placeholder={t.you.anonymous} value={name} onChange={(e) => setName(e.target.value)} />
          )}
        </Field>

        <div className="grid gap-2">
          <span className="text-small text-ink-2">{t.you.avatarPiece}</span>
          <div className="grid grid-cols-6 gap-2" role="radiogroup" aria-label={t.you.avatarPiece}>
            {AVATAR_PIECES.map((type) => (
              <button
                key={type}
                type="button"
                aria-pressed={piece === type}
                aria-label={t.board.pieces[type]}
                onClick={() => setPiece(type)}
                className={cx('grid aspect-square place-items-center rounded-lg p-1.5 transition-colors duration-100', piece === type ? 'bg-raised ring-2 ring-emerald' : 'bg-raised/60 hover:bg-hover')}
              >
                <span className="size-8"><PieceGlyph color={color} type={type} look="roque" /></span>
              </button>
            ))}
          </div>
          <Segmented
            size="sm"
            label={t.quick.color}
            value={color}
            onChange={setColor}
            options={[{ value: 'w', label: t.common.white }, { value: 'b', label: t.common.black }]}
          />
        </div>

        <div className="grid gap-2">
          <span className="text-small text-ink-2">{t.you.avatarColor}</span>
          <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label={t.you.avatarColor}>
            {(Object.keys(AVATAR_COLORS) as AvatarColor[]).map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={back === key}
                aria-label={key}
                onClick={() => setBack(key)}
                className={cx('size-9 rounded-full transition-transform duration-100 active:scale-95', back === key && 'ring-2 ring-emerald ring-offset-2 ring-offset-surface')}
                style={{ background: AVATAR_COLORS[key] }}
              />
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button onClick={onClose}>{t.common.cancel}</Button>
          <Button variant="primary" type="submit">{t.common.save}</Button>
        </div>
      </form>
    </Dialog>
  );
}

export function ProfileView() {
  const t = useT();
  const locale = useLocale();
  const me = useIdentity((s) => s.me);
  const name = useSettings((s) => s.name);
  const avatar = useSettings((s) => s.avatar);
  const data = useStored(personal);
  const [editing, setEditing] = useState(false);
  const [period, setPeriod] = useState<'week' | 'month'>('week');
  const [filter, setFilter] = useState<Filter>('all');

  const displayName = me && !me.guest ? me.name : name || t.you.anonymous;
  const pt = useMemo(() => (data ? playTime(data.time, period) : null), [data, period]);

  const byCategory = useMemo(() => {
    if (!data) return [];
    const counts = new Map<RatingCategory, { total: number; wins: number }>();
    for (const g of data.games) {
      if (!g.category) continue;
      const row = counts.get(g.category) ?? { total: 0, wins: 0 };
      row.total++;
      if (g.you !== null && g.result !== '*' && g.result !== '1/2-1/2' && (g.result === '1-0') === (g.you === 'w')) row.wins++;
      counts.set(g.category, row);
    }
    return RATING_CATEGORIES.filter((c) => counts.has(c)).map((c) => ({ category: c, ...counts.get(c)! }));
  }, [data]);

  const filteredGames = useMemo(() => {
    if (!data) return [];
    if (filter === 'all') return data.games;
    return data.games.filter((g) => g.source === filter);
  }, [data, filter]);

  const hasOnlineGames = data?.games.some((g) => g.source === 'online') ?? false;
  const bestRush = data ? Math.max(0, ...Object.values(data.progress.best)) : 0;
  const earnedMedals = data?.medals.filter((m) => m.level > 0).length ?? 0;

  const remove = async (id: string) => {
    await deleteGame(id);
    toast(t.you.removed);
  };

  const formatDelta = (current: number, previous: number) => {
    const diff = Math.round((current - previous) / 60);
    if (diff === 0) return '0 min';
    const sign = diff > 0 ? '+' : '−';
    return `${sign}${t.you.duration(Math.abs(diff))}`;
  };

  const maxDaySeconds = pt ? Math.max(60, ...pt.days.map((d) => d.seconds)) : 60;

  return (
    <Page
      title={t.you.title}
      width="md"
      actions={
        <>
          <Button size="sm" variant="secondary" icon={<Pencil size={15} strokeWidth={1.75} />} onClick={() => setEditing(true)}>
            {t.you.edit}
          </Button>
          <ButtonLink href="/settings" size="sm" variant="quiet" icon={<Settings size={15} strokeWidth={1.75} />}>
            {t.you.settings}
          </ButtonLink>
        </>
      }
    >
      <div className="grid gap-8">
        {/* Identity header */}
        <Card className="flex flex-wrap items-center gap-5">
          <PlayerAvatar name={displayName} avatar={avatar} size={72} />
          <div className="grid min-w-0 flex-1 gap-1">
            <h2 className="truncate text-page font-semibold">{displayName}</h2>
            <p className="text-small text-ink-2">{me && !me.guest ? me.name : t.you.local}</p>
            {data && (
              <div className="mt-1 flex flex-wrap gap-3 text-small text-ink-2">
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="flame" size={16} className={data.progress.streak > 0 ? 'text-emerald' : 'text-ink-3'} />
                  {t.hub.streakLabel(data.progress.streak)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="medal" size={16} className={earnedMedals > 0 ? 'text-gold' : 'text-ink-3'} />
                  {t.hub.medalsLabel(earnedMedals)}
                </span>
              </div>
            )}
          </div>
        </Card>

        {/* Numbers + category ratings */}
        <section aria-labelledby="numbers-heading">
          <h2 id="numbers-heading" className="mb-3 px-1 text-section">{t.you.numbers}</h2>
          <Card className="grid gap-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="grid gap-1 rounded-lg bg-raised p-4">
                <span className="flex items-center gap-1.5 text-small text-ink-2"><Icon name="puzzle" size={16} className="text-emerald" />{t.you.puzzles}</span>
                <span className="tabular font-mono text-page font-semibold text-ink">
                  {data ? `${Math.round(data.progress.rating.rating)}${isProvisional(data.progress.rating) ? '?' : ''}` : '–'}
                </span>
              </div>
              <div className="grid gap-1 rounded-lg bg-raised p-4">
                <span className="flex items-center gap-1.5 text-small text-ink-2"><Icon name="blitz" size={16} className="text-ink-3" />{t.you.rush}</span>
                <span className="tabular font-mono text-page font-semibold text-ink">{bestRush > 0 ? bestRush : '–'}</span>
              </div>
              <div className="grid gap-1 rounded-lg bg-raised p-4">
                <span className="flex items-center gap-1.5 text-small text-ink-2"><Icon name="analysis" size={16} className="text-ink-3" />{t.you.accuracy}</span>
                <span className="tabular font-mono text-page font-semibold text-ink">
                  {data?.averageAccuracy !== null && data?.averageAccuracy !== undefined ? `${Math.round(data.averageAccuracy)} %` : '–'}
                </span>
              </div>
              <div className="grid gap-1 rounded-lg bg-raised p-4">
                <span className="flex items-center gap-1.5 text-small text-ink-2"><Icon name="trophy" size={16} className="text-ink-3" />{t.you.games}</span>
                <span className="tabular font-mono text-page font-semibold text-ink">{data ? data.games.length : '–'}</span>
              </div>
            </div>

            {byCategory.length > 0 && (
              <div className="grid gap-2 pt-1">
                <p className="text-small font-medium text-ink-2">{t.you.ratings}</p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {byCategory.map(({ category, total, wins }) => (
                    <div key={category} className="flex items-center gap-3 rounded-lg bg-raised px-3.5 py-3">
                      <Icon name={CATEGORY_ICON[category]} size={22} className="shrink-0 text-emerald" />
                      <div className="min-w-0">
                        <p className="truncate text-body font-semibold text-ink">{t.time[category]}</p>
                        <p className="text-meta text-ink-3">{t.common.games(total)}{wins > 0 ? ` · ${wins} ${t.common.win.toLowerCase()}` : ''}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </section>

        {/* Playing style (ROQUE DNA) */}
        <section aria-labelledby="dna-heading">
          <h2 id="dna-heading" className="mb-3 px-1 text-section">{t.you.dna}</h2>
          <Card className="flex flex-wrap items-center justify-between gap-4">
            <div className="grid gap-1">
              <p className="text-body font-medium text-ink">{t.dna.title}</p>
              <p className="text-small text-ink-2">
                {data && data.analysed >= DNA_MINIMUM
                  ? t.dna.games(data.analysed)
                  : t.you.dnaNeed(Math.max(1, DNA_MINIMUM - (data?.analysed ?? 0)))}
              </p>
            </div>
            <ButtonLink href="/profile/dna" variant={data && data.analysed >= DNA_MINIMUM ? 'primary' : 'soft'} size="sm">
              {t.you.dnaOpen}
            </ButtonLink>
          </Card>
        </section>

        {/* Medals */}
        <section aria-labelledby="medals-heading">
          <div className="mb-3 flex items-baseline justify-between px-1">
            <h2 id="medals-heading" className="text-section">{t.you.medals}</h2>
            {data && <span className="tabular font-mono text-small text-ink-3">{earnedMedals}/{data.medals.length}</span>}
          </div>
          <Card className="grid gap-4">
            {data && earnedMedals === 0 && (
              <div className="rounded-lg bg-raised px-4 py-3">
                <p className="text-body font-medium text-ink">{t.you.medalsNone}</p>
                <p className="text-small text-ink-2">{t.you.medalsNoneHint}</p>
              </div>
            )}
            <div className="grid gap-2.5 sm:grid-cols-2">
              {(data?.medals ?? []).map((medal) => {
                const earned = medal.level > 0;
                return (
                  <div key={medal.id} className="flex items-start gap-3.5 rounded-lg bg-raised p-3.5">
                    <span className={cx('grid size-10 shrink-0 place-items-center rounded-md bg-surface', earned ? 'text-gold' : 'text-ink-3 opacity-60')}>
                      <Icon name={medal.icon} size={22} />
                    </span>
                    <div className="grid min-w-0 flex-1 gap-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className={cx('truncate text-body font-semibold', earned ? 'text-ink' : 'text-ink-2')}>
                          {t.you.medalNames[medal.id]}
                        </span>
                        <span className="flex gap-1" aria-label={`${medal.level}/3`}>
                          {[1, 2, 3].map((step) => (
                            <span key={step} className={cx('size-1.5 rounded-full', step <= medal.level ? 'bg-gold' : 'bg-line-strong')} />
                          ))}
                        </span>
                      </div>
                      <p className="text-meta text-ink-3">{t.you.medalText[medal.id]}</p>
                      <p className={cx('tabular mt-1 font-mono text-meta', earned ? 'text-gold' : 'text-ink-3')}>
                        {medal.next === null ? t.you.medalDone : t.you.medalProgress(medal.value, medal.next)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </section>

        {/* Time played */}
        <section aria-labelledby="time-heading">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-1">
            <h2 id="time-heading" className="text-section">{t.you.time}</h2>
            <Segmented
              size="sm"
              label={t.you.time}
              value={period}
              onChange={setPeriod}
              options={[{ value: 'week', label: t.you.week }, { value: 'month', label: t.you.month }]}
            />
          </div>
          <Card className="grid gap-5">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div>
                <p className="text-small text-ink-2">{period === 'week' ? t.you.totalWeek : t.you.totalMonth}</p>
                <p className="tabular font-mono text-page font-semibold text-ink">
                  {pt && pt.total >= 60 ? t.you.duration(Math.round(pt.total / 60)) : t.you.timeNone}
                </p>
              </div>
              {pt && (pt.total > 0 || pt.previous > 0) && (
                <div className="text-right">
                  <p className="text-meta text-ink-3">{period === 'week' ? t.you.sinceWeek : t.you.sinceMonth}</p>
                  <p className="tabular font-mono text-small font-medium text-ink-2">{formatDelta(pt.total, pt.previous)}</p>
                </div>
              )}
            </div>

            {pt && (
              <div className="grid gap-1.5" aria-label={t.you.time}>
                <div className="flex h-24 items-end gap-1 rounded-lg bg-raised p-3">
                  {pt.days.map((day) => {
                    const pct = day.seconds > 0 ? Math.max(8, Math.round((day.seconds / maxDaySeconds) * 100)) : 0;
                    const label = new Date(day.at).toLocaleDateString(locale, { weekday: 'short', day: 'numeric' });
                    return (
                      <div key={day.at} title={`${label} · ${t.you.duration(Math.round(day.seconds / 60))}`} className="flex h-full flex-1 flex-col justify-end">
                        <div className={cx('w-full rounded-sm transition-[height] duration-200', pct > 0 ? 'bg-emerald' : 'bg-line')} style={{ height: pct > 0 ? `${pct}%` : '4px' }} />
                      </div>
                    );
                  })}
                </div>
                {period === 'week' && (
                  <div className="flex gap-1 px-3 text-center text-meta text-ink-3">
                    {pt.days.map((day) => (
                      <span key={day.at} className="flex-1 truncate">
                        {new Date(day.at).toLocaleDateString(locale, { weekday: 'narrow' })}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </Card>
        </section>

        {/* Game history */}
        <section aria-labelledby="history-heading">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-1">
            <h2 id="history-heading" className="text-section">{t.you.history}</h2>
            <Segmented
              size="sm"
              label={t.you.history}
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: t.you.filter.all },
                { value: 'computer', label: t.you.filter.computer },
                ...(features.online || hasOnlineGames ? [{ value: 'online' as const, label: t.you.filter.online }] : []),
                { value: 'import', label: t.you.filter.import },
              ]}
            />
          </div>
          <Card className="p-2">
            {data === undefined ? (
              <div className="h-28" />
            ) : filteredGames.length === 0 ? (
              <Empty title={t.you.none} action={<ButtonLink href="/play" variant="primary" size="sm">{t.nav.play}</ButtonLink>}>
                {t.you.noneHint}
              </Empty>
            ) : (
              <ul className="grid gap-0.5">
                {filteredGames.map((game) => {
                  const opponent = game.you === 'w' ? game.black : game.you === 'b' ? game.white : null;
                  const outcome = game.result === '1/2-1/2' ? 'draw' : game.result === '*' ? null : game.you === null ? null : (game.result === '1-0') === (game.you === 'w') ? 'win' : 'loss';
                  return (
                    <li key={game.id} className="flex items-center gap-1 rounded-md pr-1 transition-colors duration-100 hover:bg-raised">
                      <Link href={`/analysis/game?id=${game.id}`} className="grid min-h-14 flex-1 grid-cols-[36px_1fr_auto] items-center gap-x-3 px-3 py-2 sm:grid-cols-[36px_minmax(0,1fr)_88px_120px_84px]">
                        <PlayerAvatar name={opponent?.name ?? game.white.name} persona={opponent?.persona ?? null} size={36} />
                        <span className="truncate text-body font-medium text-ink">{opponent?.name ?? `${game.white.name}, ${game.black.name}`}</span>
                        <span className={cx('text-body font-semibold', outcome === 'win' ? 'text-emerald' : outcome === 'loss' ? 'text-ink' : 'text-ink-2')}>
                          {outcome ? t.common[outcome] : game.result}
                        </span>
                        <span className="hidden truncate text-small text-ink-3 sm:block">{game.reason && game.reason !== 'aborted' ? t.end[game.reason] : ''}</span>
                        <span className="hidden text-right text-small text-ink-3 sm:block">{ago(t, locale, game.playedAt)}</span>
                      </Link>
                      <IconButton label={t.you.remove} size="sm" onClick={() => void remove(game.id)}>
                        <Trash2 size={15} strokeWidth={1.7} />
                      </IconButton>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </section>
      </div>

      <EditProfileDialog open={editing} onClose={() => setEditing(false)} />
    </Page>
  );
}
