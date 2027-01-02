'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Field';
import { PageHead } from '@/components/ui/Page';
import { Pair, Stage } from '@/components/ui/Stage';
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
    <div className="col pb-12 pt-5 desk:pt-10">
      <PageHead title={t.local.short} back="/play" />
      <div className="duo">
        <Stage className="poster">
          <Pair type="k" />
        </Stage>
        <div className="flex flex-col justify-center gap-5">
          <StartOptions options={options} />
          <Switch label={t.local.autoFlip} checked={autoFlip} onChange={setAutoFlip} />
          <Button variant="primary" size="xl" disabled={options.invalid} onClick={start}>{t.front.play}</Button>
        </div>
      </div>
    </div>
  );
}
