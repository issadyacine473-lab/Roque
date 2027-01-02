import type { Metadata } from 'next';
import { Page } from '@/components/ui/Page';
import { messagesFor } from '@/i18n/config';

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await messagesFor((await params).locale)).method.title };
}

export default async function Method({ params }: Props) {
  const t = await messagesFor((await params).locale);
  return (
    <Page title={t.method.title} back="/profile" lead={t.method.lead} width="sm">
      <div className="grid gap-4 min-[1000px]:grid-cols-2">
        {t.method.sections.map(([title, text, limit]) => (
          <section key={title} className="sheet grid content-start gap-2 !p-6">
            <h2 className="headline text-[1.375rem]">{title}</h2>
            <p className="!px-0 text-[15px] leading-relaxed text-ink-2">{text}</p>
            <p className="!px-0 text-body text-ink-2"><span className="font-semibold text-ink">{t.method.limits} </span>{limit}</p>
          </section>
        ))}
      </div>
    </Page>
  );
}
