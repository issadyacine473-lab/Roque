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
    <Page title={t.method.title} lead={t.method.lead} width="lg">
      <div className="grid gap-x-14 border-t border-line min-[1000px]:grid-cols-2">
        {t.method.sections.map(([title, text, limit]) => (
          <section key={title} className="grid content-start gap-2 border-b border-line py-6">
            <h2 className="headline text-[1.375rem]">{title}</h2>
            <p className="text-[15px] leading-relaxed text-ink-2">{text}</p>
            <p className="text-body text-ink-2"><span className="font-semibold text-ink">{t.method.limits} : </span>{limit}</p>
          </section>
        ))}
      </div>
    </Page>
  );
}
