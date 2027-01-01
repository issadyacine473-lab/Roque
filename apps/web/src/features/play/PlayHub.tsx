'use client';

import { Bot, ChevronRight, Link2, Users } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Page } from '@/components/ui/Page';
import { useT } from '@/i18n';
import { features } from '@/lib/env';
import { hasSavedGame } from '@/stores/localGame';
import { QuickPlay } from './QuickPlay';

export function PlayHub() {
  const t = useT();
  const [saved, setSaved] = useState(false);
  useEffect(() => setSaved(hasSavedGame() !== null), []);
  const ways = [
    { href: '/play/computer', icon: Bot, title: t.quick.computer, hint: t.setup.computerHint },
    ...(features.online ? [{ href: '/play/friend', icon: Link2, title: t.quick.friend, hint: t.setup.friendHint }] : []),
    { href: '/play/local', icon: Users, title: t.quick.local, hint: t.setup.localHint },
  ];
  return (
    <Page title={t.setup.title} width="sm">
      <div className="grid max-w-md gap-8">
        {saved && (
          <Link href="/play/board" className="flex items-center justify-between rounded-lg bg-surface px-4 py-3 transition-colors duration-100 hover:bg-raised">
            <span className="text-body">{t.home.resume}</span><span className="text-body font-medium text-emerald">{t.home.resumeAction}</span>
          </Link>
        )}
        {features.online ? <QuickPlay /> : (
          <div className="grid">
            {ways.map(({ href, icon: Icon, title, hint }) => (
              <Link key={href} href={href} className="-mx-3 flex items-center gap-4 rounded-lg px-3 py-4 transition-colors duration-100 hover:bg-surface">
                <Icon size={20} strokeWidth={1.6} className="text-ink-3" />
                <span className="grid flex-1"><span className="text-section">{title}</span><span className="text-small text-ink-3">{hint}</span></span>
                <ChevronRight size={16} className="text-ink-3" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </Page>
  );
}
