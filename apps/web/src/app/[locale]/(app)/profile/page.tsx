import type { Metadata } from 'next';
import { ProfileView } from '@/features/profile/ProfileView';
import { messagesFor } from '@/i18n/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = await messagesFor((await params).locale);
  return { title: t.you.title };
}

export default function Page() {
  return <ProfileView />;
}
