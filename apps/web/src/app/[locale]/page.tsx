import { PERSONA_ORDER, PERSONAS } from '@roque/chess-engine';
import { Symbol, Wordmark } from '@roque/ui/brand';
import { Portrait } from '@roque/ui/portraits';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { ButtonLink } from '@/components/ui/Button';
import { BigPiece, Stage } from '@/components/ui/Stage';
import { HeroPuzzle } from '@/features/landing/HeroPuzzle';
import { strength } from '@/features/play/strength';
import { messagesFor } from '@/i18n/config';

export default async function Landing({ params }: { params: Promise<{ locale: string }> }) {
  const t = await messagesFor((await params).locale);
  const l = t.landing;
  const features = [
    { href: '/analysis', title: l.analysis, text: l.analysisText, piece: 'q' },
    { href: '/profile/dna', title: l.dna, text: l.dnaText, piece: 'b' },
    { href: '/training/history', title: t.training.history, text: t.training.historyNote, piece: 'k' },
  ] as const;
  return (
    <>
      <Stage as="section" className="!bg-base">
        <div className="mx-auto w-full max-w-[1320px] px-4 min-[900px]:px-10">
          <header className="flex h-[72px] items-center justify-between min-[900px]:h-24"><span role="img" aria-label="ROQUE" className="flex items-center gap-2.5"><Symbol size={32} tone="mono" /><Wordmark height={17} /></span><ButtonLink href="/home" variant="secondary">{l.enter}</ButtonLink></header>
          <div className="relative grid gap-10 pb-12 pt-6 min-[900px]:min-h-[calc(100dvh-96px)] min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,460px)] min-[900px]:items-center min-[900px]:gap-16 min-[900px]:pb-20">
            <div className="relative grid justify-items-start gap-6">
              <h1 className="headline max-w-[9ch] text-[3.5rem] min-[560px]:text-[5rem] min-[1100px]:text-[7rem]">{l.slogan}</h1>
              <p className="max-w-[34ch] text-[1.125rem] leading-7 text-ink-2">{l.text}</p>
              <ButtonLink href="/start" variant="primary" size="xl" className="max-sm:w-full min-[900px]:min-w-64">{l.play}</ButtonLink>
            </div>
            <HeroPuzzle />
          </div>
        </div>
      </Stage>
      <main className="mx-auto grid w-full max-w-[1320px] gap-16 px-4 py-14 min-[900px]:gap-24 min-[900px]:px-10 min-[900px]:py-24">
        <section>
          <h2 className="headline mb-6 max-w-[18ch] text-[2rem] min-[900px]:text-display">{t.rivals.lead.replace(/\.$/, '')}</h2>
          <ul className="grid grid-cols-4 gap-x-2 gap-y-5 min-[900px]:grid-cols-8 min-[900px]:gap-3">
            {PERSONA_ORDER.map((id) => <li key={id}><Link href={`/play/computer?opponent=${id}`} className="group block"><Portrait id={id} size="100%" /><span className="mt-2 block truncate text-small font-semibold group-hover:underline min-[900px]:text-body">{PERSONAS[id].name.replace('The ', '')}</span><span className="figure text-[1rem] text-ink-2 min-[900px]:text-[1.25rem]">{strength(t, id).replace('≈ ', '')}</span></Link></li>)}
          </ul>
        </section>
        <section className="grid gap-4 min-[900px]:grid-cols-3">
          {features.map((f) => (
            <Link key={f.href} href={f.href} className="group block"><Stage className="h-64 rounded-lg min-[900px]:h-96 min-[900px]:rounded-xl">
              <BigPiece type={f.piece} className="stand [--tall:0.58]" />
              <span className="relative grid gap-2 p-5 min-[900px]:p-8"><span className="headline text-[1.75rem]">{f.title}</span><span className="text-small text-ink-2">{f.text}</span></span>
              <ArrowRight size={22} className="absolute bottom-[var(--pad)] left-[var(--pad)] transition-transform duration-150 group-hover:translate-x-1" aria-hidden="true" />
            </Stage></Link>
          ))}
        </section>
      </main>
      <footer className="mx-auto flex w-full max-w-[1320px] flex-wrap gap-x-6 gap-y-2 border-t border-line px-4 pb-[calc(32px+var(--badge))] pt-8 text-small text-ink-2 min-[900px]:px-10"><Link href="/licences" className="hover:text-ink">{l.source}</Link><Link href="/method" className="hover:text-ink">{t.method.title}</Link></footer>
    </>
  );
}
