import type { Metadata } from 'next';
import { Card } from '@/components/ui/Card';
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
      <div className="grid gap-6">
        {t.method.sections.map(([title, text, limit]) => (
          <section key={title}>
            <h2 className="mb-3 px-1 text-section">{title}</h2>
            <Card className="grid gap-3">
              <p className="text-body text-ink-2">{text}</p>
              <p className="rounded-lg bg-raised px-3.5 py-2.5 text-small text-ink-3"><span className="font-medium text-ink-2">{t.method.limits} : </span>{limit}</p>
            </Card>
          </section>
        ))}
      </div>
    </Page>
  );
}
