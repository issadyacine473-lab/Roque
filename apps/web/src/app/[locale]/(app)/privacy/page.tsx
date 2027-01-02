import type { Metadata } from 'next';
import { Page } from '@/components/ui/Page';
import { messagesFor } from '@/i18n/config';
import { CONTACT, HOST } from '@/lib/env';

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await messagesFor((await params).locale)).legal.title };
}

export default async function Privacy({ params }: Props) {
  const { legal: l } = await messagesFor((await params).locale);
  return (
    <Page title={l.title} back="/settings" width="sm" lead={l.lead}>
      <div className="grid gap-9">
        {l.sections.map(([title, text]) => <section key={title}><h2 className="headline mb-2 text-[1.375rem] desk:text-[1.5rem]">{title}</h2><div className="grid max-w-[62ch] gap-3 leading-7 text-ink-2">{text.map((p) => <p key={p}>{p.replace('{host}', HOST)}</p>)}</div></section>)}
        {CONTACT && <section><h2 className="headline mb-2 text-[1.375rem] desk:text-[1.5rem]">{l.contact}</h2><p className="leading-7 text-ink-2">{l.contactText} <a href={CONTACT.includes('://') ? CONTACT : `mailto:${CONTACT}`} className="font-medium text-ink underline underline-offset-4">{CONTACT}</a></p></section>}
      </div>
    </Page>
  );
}
