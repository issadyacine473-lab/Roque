import { PERSONA_ORDER, PERSONAS } from '@roque/chess-engine';
import { Logo } from '@roque/ui/brand';
import { Portrait } from '@roque/ui/portraits';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { cardClass } from '@/components/ui/Card';
import { BigPiece, Cover, type ToneName } from '@/components/ui/Cover';
import { HeroPuzzle } from '@/features/landing/HeroPuzzle';
import { messagesFor } from '@/i18n/config';
import { cx } from '@/lib/cx';

function Feature({ tone, title, text, href, children }: { tone: ToneName; title: string; text: string; href: string; children: ReactNode }) {
  return (
    <Link href={href} className={cx(cardClass, 'block overflow-hidden transition-transform duration-100 active:scale-[0.99]')}>
      <Cover tone={tone} className="h-52">{children}</Cover>
      <span className="grid gap-1.5 p-5"><span className="text-[1.25rem] font-semibold leading-7 tracking-[-0.01em]">{title}</span><span className="text-ink-2">{text}</span></span>
    </Link>
  );
}

export default async function Landing({ params }: { params: Promise<{ locale: string }> }) {
  const t = await messagesFor((await params).locale);
  const l = t.landing;
  return (
    <div className="mx-auto w-full max-w-[1160px] px-4 pb-10 min-[900px]:px-8">
      <header className="flex h-[72px] items-center justify-between min-[900px]:h-24"><Logo height={32} className="text-ink" /><ButtonLink href="/home" variant="secondary">{l.enter}</ButtonLink></header>
      <main className="grid grid-cols-[minmax(0,1fr)] gap-16 min-[900px]:gap-24">
        <section className="grid grid-cols-[minmax(0,1fr)] items-center gap-10 pt-4 min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] min-[900px]:gap-16 min-[900px]:pt-2">
          <div className="grid justify-items-start gap-5">
            <h1 className="max-w-[11ch] text-display min-[900px]:text-[4rem] min-[900px]:leading-[1.04] min-[900px]:tracking-[-0.03em]">{l.slogan}</h1>
            <p className="max-w-[34ch] text-[1.1875rem] leading-7 text-ink-2">{l.text}</p>
            <ButtonLink href="/play" variant="primary" size="xl" className="mt-2 max-sm:w-full min-[900px]:min-w-64">{l.play}</ButtonLink>
          </div>
          <HeroPuzzle />
        </section>
        <section>
          <h2 className="mb-5 text-page min-[900px]:text-[2rem] min-[900px]:leading-10">{t.computer.lead.replace(/\.$/, '')}</h2>
          <ul className="grid grid-cols-4 gap-2 min-[900px]:grid-cols-8 min-[900px]:gap-3">
            {PERSONA_ORDER.map((id) => <li key={id}><Link href={`/play/computer?opponent=${id}`} className="block text-center transition-transform duration-100 active:scale-95"><Cover persona={id} className="aspect-square rounded-lg min-[900px]:rounded-xl"><Portrait id={id} size="100%" bare className="absolute inset-0" /></Cover><span className="mt-2 block truncate text-small font-semibold min-[900px]:text-body">{PERSONAS[id].name.replace('The ', '')}</span></Link></li>)}
          </ul>
        </section>
        <section className="grid grid-cols-[minmax(0,1fr)] gap-3 min-[900px]:grid-cols-3">
          <Feature tone="sky" title={l.analysis} text={l.analysisText} href="/analysis"><BigPiece color="w" type="q" className="-bottom-6 right-3 w-52" /><BigPiece color="b" type="b" className="-bottom-4 left-3 w-40" /></Feature>
          <Feature tone="forest" title={l.dna} text={l.dnaText} href="/profile/dna"><BigPiece color="b" type="n" className="-bottom-8 left-1/2 w-64 -translate-x-1/2" /></Feature>
          <Feature tone="sun" title={t.training.history} text={t.training.historyNote} href="/training/history"><BigPiece color="b" type="r" className="-bottom-4 right-4 w-40" /><BigPiece color="w" type="k" className="-bottom-8 left-4 w-52" /></Feature>
        </section>
      </main>
      <footer className="mt-16 flex flex-wrap gap-x-6 gap-y-2 text-small text-ink-2"><Link href="/licences" className="hover:text-ink">{l.source}</Link><Link href="/method" className="hover:text-ink">{t.method.title}</Link></footer>
    </div>
  );
}
