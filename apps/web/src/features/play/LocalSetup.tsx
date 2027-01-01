'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Field';
import { BigPiece, Stage } from '@/components/ui/Stage';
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
    <div className="mx-auto max-w-[1180px] px-4 pb-12 pt-5 min-[900px]:px-10 min-[900px]:pt-10">
      <h1 className="headline mb-5 text-[2.25rem] min-[900px]:mb-8 min-[900px]:text-display">{t.local.short}</h1>
      <div className="grid gap-5 min-[900px]:grid-cols-2 min-[900px]:gap-10">
        <Stage cut={false} className="h-[264px] rounded-xl min-[900px]:h-[440px]">
          <BigPiece type="k" color="b" className="-bottom-[5%] left-[-3%] h-[80%] min-[900px]:left-[-6%] min-[900px]:h-[76%]" /><BigPiece type="k" className="-bottom-[5%] right-[-3%] h-[80%] min-[900px]:right-[-6%] min-[900px]:h-[76%]" />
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
