import Link from 'next/link';
import { Boot } from '@/components/shell/Boot';
import { ButtonLink } from '@/components/ui/Button';
import { Knight } from '@/components/ui/Knight';
import { Logo } from '@/components/ui/Logo';
import { Relief } from '@/components/ui/Relief';
import { Pair, Stage } from '@/components/ui/Stage';
import { Toaster } from '@/components/ui/Toast';
import { Colours } from '@/features/landing/Colours';
import { HeroPuzzle } from '@/features/landing/HeroPuzzle';
import { LocaleLink } from '@/features/landing/LocaleLink';
import { Moments } from '@/features/landing/Moments';
import { Rivals } from '@/features/landing/Rivals';
import { ENDGAMES } from '@/features/training/content/endgames';
import { CLASSICS } from '@/features/training/content/history';
import { LESSONS } from '@/features/training/content/lessons';
import { messagesFor } from '@/i18n/config';
import { features } from '@/lib/env';
import { cx } from '@/lib/cx';
import openings from '../../../public/data/openings.json';
import puzzles from '../../../public/data/puzzles/index.json';

const H2 = 'headline max-w-[14ch] text-[2.5rem] desk:text-[3.75rem]', P = 'mt-4 max-w-[46ch] text-[1.0625rem] leading-7 text-ink-2';
/** The whole set, as on a team photograph. */
const LINE = ['p', 'b', 'r', 'n', 'q', 'k'] as const;

export default async function Landing({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await messagesFor(locale), l = t.landing;
  const count = (n: number) => n.toLocaleString(locale);
  const learn = [
    [l.puzzles, puzzles.buckets.reduce((sum, b) => sum + b.count, 0), '/training/tactics'], [l.openings, openings.length, '/openings'], [l.lessons, LESSONS.length, '/training/learn'],
    [l.endgames, ENDGAMES.length, '/training/endgames'], [l.classics, CLASSICS.length, '/training/history'],
  ] as const;
  const foot = [
    [l.footer.play, [[l.computer, '/play/computer'], [l.local, '/play/local'], [l.nav.board, '/settings']]],
    [l.footer.learn, [[t.nav.training, '/training'], [t.nav.openings, '/openings'], [t.nav.analysis, '/analysis']]],
    [l.footer.more, [[t.method.title, '/method'], [t.legal.title, '/privacy'], [l.source, '/licences'], [l.settings, '/settings']]],
  ] as const;
  return (
    <div className="landing">
      <Boot />
      <header className="landing-bar sticky top-0 z-30">
        <div className="col flex h-16 items-center gap-2 pt-[env(safe-area-inset-top)] desk:h-20">
          <Link href="/" aria-label="ROQUE" className="mr-auto rounded-sm"><Logo size={30} height={16} className="gap-2.5" /></Link>
          <nav aria-label={l.menu} className="mr-4 flex gap-1 hand:hidden">{(['play', 'review', 'learn', 'board'] as const).map((id) => <a key={id} href={`#${id}`} className="flex h-10 items-center rounded-full px-4 font-medium text-ink-2 transition-colors duration-100 hover:text-ink">{l.nav[id]}</a>)}</nav>
          <LocaleLink to={l.otherLocale} className="h-11 rounded-full px-3 font-medium text-ink-2 hover:text-ink max-[379px]:hidden">{l.other}</LocaleLink>
          <ButtonLink href="/home" variant="secondary">{l.enter}</ButtonLink>
        </div>
      </header>
      <main>
        <section className="landing-hero col">
          <div className="landing-words"><div className="grid gap-6 desk:flex desk:items-end desk:justify-between desk:gap-10">
            <h1 className="headline max-w-[8ch]">{l.slogan}</h1>
            <div className="grid gap-6 side:flex side:items-center side:justify-between desk:w-64 desk:shrink-0"><p className="max-w-[34ch] text-[1.125rem] leading-7 text-ink-2">{l.text}</p><ButtonLink href="/start" variant="primary" size="xl" className="max-sm:w-full desk:w-full">{l.play}</ButtonLink></div>
          </div></div>
          <div aria-hidden="true" className="landing-set">{LINE.map((type, i) => <Relief key={type} type={type} color={type === 'n' ? 'b' : 'w'} className="rise" style={{ animationDelay: `${i * 50}ms` }} />)}</div>
        </section>
        <div className="col grid gap-24 pb-24 pt-20 desk:gap-44 desk:pb-44 desk:pt-36">
          <section className="grid items-center gap-8 side:grid-cols-2 desk:grid-cols-[minmax(0,1fr)_minmax(0,520px)] desk:gap-16">
            <div><h2 className={H2}>{l.puzzle}</h2><p className={P}>{l.puzzleText}</p></div>
            <HeroPuzzle />
          </section>
          <section id="play" className="scroll-mt-24"><div className="mb-8 desk:mb-12"><h2 className={cx(H2, 'max-w-[18ch]')}>{l.rivals}</h2><p className={P}>{l.rivalsText}</p></div><Rivals /></section>
          {features.online && (
            <section className="duo items-center">
              <Stage className="poster"><Pair type="n" /></Stage>
              <div className="grid justify-items-start gap-8"><div><h2 className={H2}>{l.people}</h2><p className={P}>{l.peopleText}</p></div><div className="flex flex-wrap gap-2 max-sm:grid max-sm:w-full"><ButtonLink href="/play/friend" variant="secondary" size="xl">{l.peopleGo}</ButtonLink><ButtonLink href="/account" variant="secondary" size="xl">{t.account.create}</ButtonLink></div></div>
            </section>
          )}
          <section id="review" className="scroll-mt-24"><Moments classic={CLASSICS.find((c) => c.id === 'opera')!} /></section>
          <section id="learn" className="grid scroll-mt-24 items-center gap-8 side:grid-cols-2 desk:grid-cols-2 desk:gap-16">
            <div className="grid justify-items-start gap-8"><div><h2 className={H2}>{l.learn}</h2><p className={P}>{l.learnText}</p></div><ButtonLink href="/training" variant="secondary" size="xl" className="max-sm:w-full">{l.learnGo}</ButtonLink></div>
            <ul className="sheet">{learn.map(([name, n, href]) => <li key={href}><Link href={href} className="flex min-h-[72px] items-center justify-between gap-4 transition-colors duration-100 hover:bg-raised desk:min-h-[84px]"><span className="text-[1.0625rem] font-semibold">{name}</span><span className="figure text-[1.75rem] desk:text-[2.25rem]">{count(n)}</span></Link></li>)}</ul>
          </section>
          <section id="board" className="scroll-mt-24"><Colours /></section>
          <section className="rounded-xl bg-brand p-6 py-10 text-brand-ink desk:p-16">
            <h2 className="headline text-[3rem] desk:text-[6rem]">{l.free}</h2>
            <dl className="mt-10 grid gap-6 desk:mt-16 desk:grid-cols-3 desk:gap-10">{l.freePoints.map(([name, text]) => <div key={name}><dt className="text-[1.25rem] font-bold tracking-[-0.02em]">{name}</dt><dd className="mt-1 max-w-[36ch] text-[1.0625rem] leading-7">{text}</dd></div>)}</dl>
          </section>
        </div>
        <Stage as="section" cut>
          <div className="landing-last col relative"><div className="relative grid justify-items-start gap-8"><h2 className="headline max-w-[7ch] text-[3.5rem] desk:text-[7rem]">{l.last}</h2><ButtonLink href="/start" variant="primary" size="xl" className="desk:min-w-64">{l.play}</ButtonLink></div><Knight className="landing-knight" /></div>
        </Stage>
      </main>
      <footer className="col grid gap-10 pb-[calc(32px+env(safe-area-inset-bottom)+var(--badge))] pt-12 desk:grid-cols-[1fr_auto] desk:pt-16">
        <div className="grid content-between justify-items-start gap-6"><Logo size={30} height={16} className="gap-2.5" /><LocaleLink to={l.otherLocale} className="-ml-3 h-11 rounded-full px-3 font-medium text-ink-2 hover:text-ink">{l.other}</LocaleLink></div>
        <div className="grid grid-cols-2 gap-x-12 gap-y-8 sm:grid-cols-3 desk:gap-x-20">{foot.map(([title, links]) => <nav key={title} aria-label={title}><p className="mb-2 font-semibold">{title}</p><ul>{links.map(([name, href]) => <li key={name}><Link href={href} className="inline-flex min-h-9 items-center text-ink-2 hover:text-ink">{name}</Link></li>)}</ul></nav>)}</div>
      </footer>
      <Toaster />
    </div>
  );
}
