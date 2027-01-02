import { ArrowUpRight } from 'lucide-react';
import type { Metadata } from 'next';
import { Section, rowClass, Page } from '@/components/ui/Page';
import { messagesFor } from '@/i18n/config';
import { cx } from '@/lib/cx';

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await messagesFor((await params).locale)).settings.licences };
}

const DATA = [['Lichess puzzles', 'CC0', 'https://database.lichess.org/#puzzles'], ['lichess-org/chess-openings', 'CC0', 'https://github.com/lichess-org/chess-openings']] as const;
const CODE = [
  ['Next.js', 'MIT', 'https://github.com/vercel/next.js'], ['React', 'MIT', 'https://github.com/facebook/react'], ['Tailwind CSS', 'MIT', 'https://github.com/tailwindlabs/tailwindcss'], ['Motion', 'MIT', 'https://github.com/motiondivision/motion'],
  ['Zustand', 'MIT', 'https://github.com/pmndrs/zustand'], ['idb', 'ISC', 'https://github.com/jakearchibald/idb'], ['Supabase', 'MIT', 'https://github.com/supabase/supabase-js'], ['Lucide', 'ISC', 'https://lucide.dev/license'], ['Geist', 'OFL 1.1', 'https://github.com/vercel/geist-font'], ['Space Grotesk', 'OFL 1.1', 'https://github.com/floriankarsten/space-grotesk'],
] as const;

function Rows({ items }: { items: readonly (readonly [string, string, string])[] }) {
  return <ul>{items.map(([name, licence, url]) => <li key={name}><a href={url} rel="noreferrer" target="_blank" className={cx(rowClass, 'hover:bg-raised')}><span className="min-w-0 flex-1 truncate font-medium">{name}</span><span className="text-small text-ink-2">{licence}</span><ArrowUpRight size={18} className="text-ink-3" aria-hidden="true" /></a></li>)}</ul>;
}

export default async function Licences({ params }: Props) {
  const t = await messagesFor((await params).locale);
  const l = t.licences;
  return (
    <Page title={t.settings.licences} width="lg">
      <div className="gap-10 min-[1000px]:columns-2 [&>*]:mb-8 [&>*]:break-inside-avoid">
        <Section title={l.engine}>
          <p className="px-3 pb-2 pt-1 text-ink-2">{l.engineText}</p>
          <Rows items={[['Stockfish', 'GPL-3.0', 'https://github.com/nmrugg/stockfish.js'], [l.engineCopy, 'GPL-3.0', '/engine/COPYING.txt']]} />
        </Section>
        <Section title={l.data}><Rows items={DATA} /></Section>
        <Section title={l.code}><Rows items={CODE} /></Section>
      </div>
    </Page>
  );
}
