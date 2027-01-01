import { Portrait } from '@roque/ui/portraits';
import { BigPiece, Cover } from '@/components/ui/Cover';
import { cx } from '@/lib/cx';

/** How it ended, in the colours of whoever sat across. */
export function ResultBanner({ title, detail, persona, won }: { title: string; detail: string; persona?: string | null; won: boolean }) {
  const dark = !won && persona === 'architect';
  return (
    <div role="status" className="relative overflow-hidden rounded-[20px]">
      <Cover persona={won || !persona ? undefined : persona} tone={won ? 'emerald' : 'sun'} className="h-28">
        {persona && !won ? <Portrait id={persona} size={108} bare className="absolute bottom-0 right-3" /> : <BigPiece color={won ? 'w' : 'b'} type="k" className="-bottom-3 right-2 w-32" />}
      </Cover>
      <div className={cx('absolute inset-y-0 left-5 right-32 grid content-center', dark ? 'text-white' : 'text-[#15201b]')}><p className="text-[1.625rem] font-semibold leading-8 tracking-[-0.02em]">{title}</p><p className="font-medium">{detail}</p></div>
    </div>
  );
}
