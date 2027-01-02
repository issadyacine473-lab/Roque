'use client';

import { useT } from '@/i18n';
import { Button, ButtonLink } from './Button';
import { BigPiece, Stage } from './Stage';

/** A page that does not exist, or one that failed: what happened, and the way out. */
export function Lost({ retry, title }: { retry?: () => void; /** What is missing, when it is not a page. */ title?: string }) {
  const t = useT();
  return (
    <Stage className="grid min-h-[calc(100dvh-var(--tabbar)-56px)] items-end min-[900px]:min-h-dvh">
      <BigPiece type={retry ? 'r' : 'n'} className="absolute right-[var(--pad)] top-[8%] h-[42%] w-auto min-[900px]:right-[8%] min-[900px]:top-1/2 min-[900px]:h-[64%] min-[900px]:-translate-y-1/2" />
      <div className="relative grid gap-5 p-5 pb-10 min-[900px]:p-14">
        <h1 className="headline max-w-[12ch] text-[2.75rem] min-[900px]:text-[5rem]">{retry ? t.common.failed : title ?? t.common.notFound}</h1>
        <p className="max-w-[40ch] text-ink-2">{retry ? t.common.failedHint : t.common.notFoundHint}</p>
        <div className="flex gap-2">{retry && <Button variant="primary" size="xl" onClick={retry}>{t.common.retry}</Button>}<ButtonLink href="/home" variant={retry ? 'secondary' : 'primary'} size="xl">{t.common.goHome}</ButtonLink></div>
      </div>
    </Stage>
  );
}
