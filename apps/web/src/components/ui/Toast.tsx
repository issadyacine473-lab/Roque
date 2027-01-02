'use client';

import { create } from 'zustand';
import { cx } from '@/lib/cx';

interface Toast { id: number; text: string; tone: 'neutral' | 'danger'; action?: { label: string; run: () => void } }
const useToasts = create<{ list: Toast[] }>(() => ({ list: [] }));
let next = 1;

export function toast(text: string, options: { tone?: Toast['tone']; action?: Toast['action']; duration?: number } = {}) {
  const id = next++;
  useToasts.setState(({ list }) => ({ list: [...list.slice(-2), { id, text, tone: options.tone ?? 'neutral', action: options.action }] }));
  setTimeout(() => dismiss(id), options.duration ?? (options.action ? 9000 : 4000));
}
const dismiss = (id: number) => useToasts.setState(({ list }) => ({ list: list.filter((t) => t.id !== id) }));

export function Toaster() {
  const list = useToasts((s) => s.list);
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-[calc(max(var(--tabbar),var(--badge))+16px)] z-50 flex flex-col items-center gap-2 sm:items-end">
      {list.map((t) => (
        <div key={t.id} className="pop pointer-events-auto flex max-w-sm items-center gap-3 rounded-lg bg-tip px-4 py-3 text-body text-tip-ink shadow-pop">
          <span className={cx(t.tone === 'danger' && 'font-medium')}>{t.text}</span>
          {t.action && <button type="button" className="font-semibold underline underline-offset-4" onClick={() => { t.action!.run(); dismiss(t.id); }}>{t.action.label}</button>}
        </div>
      ))}
    </div>
  );
}
