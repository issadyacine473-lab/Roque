import type { Metadata } from 'next';
import { SettingsView } from '@/features/settings/SettingsView';
import { messagesFor } from '@/i18n/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = await messagesFor((await params).locale);
  return { title: t.settings.title };
}

export default function Page() {
  return <SettingsView />;
}
