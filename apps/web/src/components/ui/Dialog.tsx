'use client';

import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { useT } from '@/i18n';
import { IconButton } from './Button';

/** Native modal dialog: focus trap, Escape and inertness are the browser's own. Becomes a bottom sheet on phones. */
export function Dialog({ open, onClose, title, children, footer, width = 420, hideTitle, bleed }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; width?: number; hideTitle?: boolean; /** Content runs to the edges and brings its own title. */ bleed?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const t = useT();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onCancel={onClose}
      onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="pop max-h-[85dvh] w-[calc(100vw-32px)] overflow-hidden on-card rounded-xl bg-surface shadow-pop max-sm:mb-0 max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none max-sm:pb-[env(safe-area-inset-bottom)]"
      style={{ maxWidth: width }}
    >
      {open ? (
        <div className="flex max-h-[85dvh] flex-col">
          {!hideTitle && !bleed && (
            <header className="flex items-center justify-between gap-4 py-3 pl-5 pr-3">
              <h2 className="headline text-[1.25rem]">{title}</h2>
              <IconButton label={t.common.close} size="sm" side="bottom" onClick={onClose}><X size={16} strokeWidth={1.75} /></IconButton>
            </header>
          )}
          <div className={cx('scroll-slim min-h-0 flex-1 overflow-y-auto', !bleed && 'px-5 pb-5', hideTitle && 'pt-5')}>{children}</div>
          {footer && <footer className="flex justify-end gap-2 border-t border-line px-5 py-3">{footer}</footer>}
        </div>
      ) : null}
    </dialog>
  );
}
