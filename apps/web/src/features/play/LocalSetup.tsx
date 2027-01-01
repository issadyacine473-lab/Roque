'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Switch } from '@/components/ui/Field';
import { Page } from '@/components/ui/Page';
import { useT } from '@/i18n';
import { useLocalGame } from '@/stores/localGame';
import { StartOptions, useStartOptions } from './ComputerSetup';

export function LocalSetup() {
  const t = useT();
  const router = useRouter();
  const begin = useLocalGame((s) => s.begin);
  const options = useStartOptions('10+5');
  const [autoFlip, setAutoFlip] = useState(false);
  const start = () => {
    begin({ mode: 'local', persona: null, you: null, fen: options.startFen, chess960: options.chess960, control: options.control, autoFlip }, { you: t.common.you, white: t.common.white, black: t.common.black });
    router.push('/play/board');
  };
  return (
    <Page title={t.local.title} lead={t.local.lead} width="sm">
      <Card className="grid max-w-md gap-5">
        <StartOptions options={options} />
        <Switch label={t.local.autoFlip} checked={autoFlip} onChange={setAutoFlip} />
        <Button variant="primary" size="lg" className="w-full" disabled={options.invalid} onClick={start}>{t.local.start}</Button>
      </Card>
    </Page>
  );
}
