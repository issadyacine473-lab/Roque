'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cx } from '@/lib/cx';

export interface MenuItem { label: string; icon?: ReactNode; onSelect: () => void; danger?: boolean; disabled?: boolean; separated?: boolean; checked?: boolean }

/** Button-triggered menu with roving focus. Closes on choice, outside press, Escape or Tab. */
export function Menu({ trigger, items, align = 'end', side = 'bottom', label }: {
  trigger: (props: { onClick: () => void; 'aria-haspopup': 'menu'; 'aria-expanded': boolean }) => ReactNode; items: MenuItem[]; align?: 'start' | 'end'; side?: 'bottom' | 'top'; label: string;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    list.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
    const outside = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  const close = () => { setOpen(false); root.current?.querySelector<HTMLElement>('[aria-haspopup]')?.focus(); };
  return (
    <div ref={root} className="relative inline-flex">
      {trigger({ onClick: () => setOpen((v) => !v), 'aria-haspopup': 'menu', 'aria-expanded': open })}
      {open && (
        <div
          ref={list}
          role="menu"
          aria-label={label}
          className={cx('pop absolute z-50 w-max min-w-48 max-w-[calc(100vw-24px)] whitespace-nowrap rounded-lg bg-raised p-1.5 shadow-pop', align === 'end' ? 'right-0' : 'left-0', side === 'bottom' ? 'top-[calc(100%+6px)]' : 'bottom-[calc(100%+6px)]')}
          onKeyDown={(e) => {
            const buttons = [...list.current!.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
            const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
            const go = (i: number) => { e.preventDefault(); buttons[(i + buttons.length) % buttons.length]?.focus(); };
            if (e.key === 'ArrowDown') go(index + 1);
            else if (e.key === 'ArrowUp') go(index - 1);
            else if (e.key === 'Home') go(0);
            else if (e.key === 'End') go(-1);
            else if (e.key === 'Escape') { e.stopPropagation(); close(); }
            else if (e.key === 'Tab') setOpen(false);
          }}
        >
          {items.map((item) => (
            <div key={item.label} className={cx(item.separated && 'mt-1 border-t border-line pt-1')}>
              <button
                type="button"
                role={item.checked === undefined ? 'menuitem' : 'menuitemcheckbox'}
                aria-checked={item.checked}
                disabled={item.disabled}
                onClick={() => { close(); item.onSelect(); }}
                className={cx('flex h-10 w-full items-center gap-2.5 rounded-sm px-3 text-left text-body outline-none transition-colors duration-100 hover:bg-hover focus-visible:bg-hover disabled:opacity-40 max-sm:h-11', item.danger ? 'text-danger' : 'text-ink')}
              >
                {item.icon && <span className="text-ink-3">{item.icon}</span>}
                <span className="flex-1">{item.label}</span>
                {item.checked && <span className="size-1.5 rounded-full bg-ink" />}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
