'use client';

import { isProvisional } from '@roque/ratings';
import { Icon, type IconName } from '@roque/ui/icons';
import Link from 'next/link';
import { Card } from '@/components/ui/Card';
import { Page, RowLink, Section } from '@/components/ui/Page';
import { useT } from '@/i18n';
import { dayKey } from '@/lib/puzzles';
import { database } from '@/lib/storage';
import { progress } from '@/lib/training';
import { useStored } from '@/lib/useStored';

interface ExerciseTile { href: string; icon: IconName; title: string; note: string; meta?: string; accent?: boolean }

export function TrainingHub() {
  const t = useT();
  const stats = useStored(progress);
  const dailyDone = useStored(async () => (await (await database()).getAll('attempts')).find((a) => a.kind === 'daily' && a.ref === dayKey()));

  const bestRush = stats ? Math.max(0, ...Object.values(stats.best)) : 0;
  const ratingText = stats ? `${Math.round(stats.rating.rating)}${isProvisional(stats.rating) ? '?' : ''}` : '–';

  const tiles: ExerciseTile[] = [
    { href: '/training/daily', icon: 'flame', title: t.training.daily, note: dailyDone ? (dailyDone.solved ? t.training.dailyDone : t.training.dailyMissed) : t.training.dailyNote, accent: !dailyDone },
    { href: '/training/tactics', icon: 'puzzle', title: t.training.tactics, note: t.training.tacticsNote, meta: ratingText },
    { href: '/training/rush', icon: 'blitz', title: t.training.rush, note: t.training.rushNote, meta: bestRush > 0 ? t.playSheet.rushBest(bestRush) : undefined },
    { href: '/training/review', icon: 'coach', title: t.training.review, note: t.training.reviewNote, meta: stats && stats.due > 0 ? t.training.due(stats.due) : undefined },
    { href: '/training/endgames', icon: 'training', title: t.training.endgames, note: t.training.endgamesNote },
    { href: '/training/learn', icon: 'openings', title: t.training.learn, note: t.training.learnNote },
    { href: '/training/history', icon: 'classical', title: t.training.history, note: t.training.historyNote },
  ];

  const weakThemes = stats
    ? [...stats.themes.entries()]
        .filter(([k, v]) => t.puzzleThemes[k] && v.tried >= 3 && !['short', 'long', 'veryLong', 'opening', 'middlegame', 'endgame'].includes(k))
        .map(([k, v]) => ({ key: k, rate: Math.round((v.solved / v.tried) * 100), tried: v.tried }))
        .sort((a, b) => a.rate - b.rate)
        .slice(0, 5)
    : [];

  return (
    <Page title={t.training.title} lead={t.training.lead} width="md">
      <div className="grid gap-8">
        {stats && (
          <Card className="grid grid-cols-3 gap-2.5 sm:gap-3">
            <div className="grid gap-1 rounded-lg bg-raised p-3 sm:p-3.5">
              <span className="truncate text-meta text-ink-3">{t.training.strength}</span>
              <span className="tabular font-mono text-body font-semibold text-ink sm:text-section">{ratingText}</span>
            </div>
            <div className="grid gap-1 rounded-lg bg-raised p-3 sm:p-3.5">
              <span className="truncate text-meta text-ink-3">{t.training.review}</span>
              <span className="tabular font-mono text-body font-semibold text-ink sm:text-section">{stats.due}</span>
            </div>
            <div className="grid gap-1 rounded-lg bg-raised p-3 sm:p-3.5">
              <span className="truncate text-meta text-ink-3">{t.you.medalNames.streak}</span>
              <span className="tabular font-mono text-body font-semibold text-ink sm:text-section">{stats.streak}</span>
            </div>
          </Card>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          {tiles.map((tile) => (
            <Link key={tile.href} href={tile.href} className="group flex flex-col justify-between gap-3 rounded-xl bg-surface p-5 transition-[background-color,transform] duration-100 hover:bg-raised active:scale-[0.99]">
              <div className="flex items-start justify-between gap-3">
                <Icon name={tile.icon} size={30} className={tile.accent ? 'text-emerald' : 'text-ink'} />
                {tile.meta && <span className="tabular rounded-md bg-raised px-2.5 py-1 font-mono text-meta font-medium text-ink-2">{tile.meta}</span>}
              </div>
              <div className="grid gap-0.5">
                <span className="text-section font-semibold text-ink">{tile.title}</span>
                <span className="text-small text-ink-2">{tile.note}</span>
              </div>
            </Link>
          ))}
        </div>

        {weakThemes.length > 0 && (
          <Section title={t.training.weakest}>
            {weakThemes.map((theme) => (
              <RowLink key={theme.key} href={`/training/tactics?theme=${theme.key}`} chevron>
                <span className="flex-1 font-medium">{t.puzzleThemes[theme.key]}</span>
                <span className="tabular font-mono text-small text-ink-3">{t.training.successRate(theme.rate, theme.tried)}</span>
              </RowLink>
            ))}
          </Section>
        )}
      </div>
    </Page>
  );
}
