'use client';

import { useT } from '@/i18n';
import { Button, ButtonLink } from './Button';
import { Card } from './Card';
import { BigPiece, Cover } from './Cover';

/** A page that does not exist, or one that failed: what happened, and the way out. */
export function Lost({ retry }: { retry?: () => void }) {
  const t = useT();
  return (
    <div className="mx-auto grid min-h-[70dvh] w-full max-w-md content-center px-4">
      <Card tight>
        <Cover tone={retry ? 'coral' : 'sky'} className="h-48 rounded-lg"><BigPiece color="w" type={retry ? 'r' : 'n'} className="-bottom-6 left-1/2 w-56 -translate-x-1/2" /></Cover>
        <div className="grid gap-4 p-2 pt-5"><div><h1 className="text-page">{retry ? t.common.failed : t.common.notFound}</h1><p className="mt-1 text-ink-2">{retry ? t.common.failedHint : t.common.notFoundHint}</p></div>
          <div className="flex gap-2">{retry && <Button variant="primary" size="bar" className="flex-1" onClick={retry}>{t.common.retry}</Button>}<ButtonLink href="/home" variant={retry ? 'secondary' : 'primary'} size="bar" className="flex-1">{t.common.goHome}</ButtonLink></div></div>
      </Card>
    </div>
  );
}
