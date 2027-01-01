'use client';

import { useT } from '@/i18n';
import { Button, ButtonLink } from './Button';
import { BigPiece, Stage } from './Stage';

/** A page that does not exist, or one that failed: what happened, and the way out. */
export function Lost({ retry }: { retry?: () => void }) {
  const t = useT();
  return (
    <Stage className="grid min-h-[calc(100dvh-var(--tabbar)-56px)] items-end min-[900px]:min-h-dvh">
      <BigPiece type={retry ? 'r' : 'n'} className="-right-[22%] top-[2%] w-[105%] max-w-[860px] min-[900px]:-right-[4%]" />
      <div className="relative grid gap-5 p-5 pb-10 min-[900px]:p-14">
        <h1 className="headline max-w-[12ch] text-[2.75rem] min-[900px]:text-[5rem]">{retry ? t.common.failed : t.common.notFound}</h1>
        <p className="max-w-[40ch] text-ink-2">{retry ? t.common.failedHint : t.common.notFoundHint}</p>
        <div className="flex gap-2">{retry && <Button variant="primary" size="xl" onClick={retry}>{t.common.retry}</Button>}<ButtonLink href="/home" variant={retry ? 'secondary' : 'primary'} size="xl">{t.common.goHome}</ButtonLink></div>
      </div>
    </Stage>
  );
}
