import type { ReactNode } from 'react';
import { Boot } from '@/components/shell/Boot';
import { CommandPalette } from '@/components/shell/CommandPalette';
import { TabBar, TopBar } from '@/components/shell/MobileBars';
import { PageFade } from '@/components/shell/PageFade';
import { Sidebar } from '@/components/shell/Sidebar';
import { OnlineBridge } from '@/features/online/OnlineBridge';
import { features } from '@/lib/env';
import { Toaster } from '@/components/ui/Toast';
import { messagesFor } from '@/i18n/config';

export default async function AppLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const t = await messagesFor((await params).locale);
  return (
    <>
      <a href="#main" className="sr-only z-50 rounded-md bg-raised px-4 py-2 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">{t.common.skip}</a>
      <Boot />
      <Sidebar />
      <TopBar />
      <main id="main" tabIndex={-1} className="min-h-dvh pb-[var(--tabbar)] outline-none transition-[padding] duration-200 ease-out min-[900px]:pl-[var(--sidebar)]"><PageFade>{children}</PageFade></main>
      <TabBar />
      <CommandPalette />
      {features.online && <OnlineBridge />}
      <Toaster />
    </>
  );
}
