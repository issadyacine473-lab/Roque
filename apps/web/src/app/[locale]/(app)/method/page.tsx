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
    <Page title={t.method.title} lead={t.method.lead} width="sm">
      <div className="grid gap-10">
        {t.method.sections.map(([title, text, limit]) => (
          <section key={title} className="grid gap-2 border-t border-line pt-5">
            <h2 className="text-section font-medium">{title}</h2>
            <p className="text-[15px] leading-relaxed text-ink-2">{text}</p>
            <p className="text-body text-ink-3"><span className="text-ink-2">{t.method.limits} : </span>{limit}</p>
          </section>
        ))}
      </div>
    </Page>
  );
}
