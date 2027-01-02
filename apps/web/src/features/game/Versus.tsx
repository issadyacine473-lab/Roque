import type { ReactNode } from 'react';
import { Portrait } from '@roque/ui/portraits';
import { BigPiece, Stage } from '@/components/ui/Stage';
import { parseAvatar } from '@/components/ui/PlayerAvatar';

export interface Corner { name: string; note: string; avatar?: string | null; persona?: string | null }

/** Both players, parted by the cut, for a little over a second. It never holds the game up: the board below already answers. */
export function Versus({ you, them, control, meeting, label, lifted }: { you: Corner; them: Corner; control: string; meeting: string; label: string; /** Leaving; `flown` once the opponent is on its way to the board. */ lifted?: 'flown' | 'faded' | null }) {
  const look = parseAvatar(you.avatar, you.name);
  return (
    <div role="status" aria-label={label} data-lifted={Boolean(lifted)} className="versus fixed inset-0 z-50">
      <Stage className="h-full !bg-base">
        <div className="absolute inset-0 bg-stage-2" style={{ clipPath: 'polygon(0 0, 100% 0, 100% 36%, 0 58%)' }}>
          <div className="from-l absolute inset-0"><Portrait id={them.persona ?? 'architect'} size="100%" bare relief className={`versus-foe absolute bottom-[58%] left-[var(--pad)] !h-[29%] !w-auto min-[900px]:bottom-[54%] min-[900px]:left-[14%] min-[900px]:!h-[38%] ${lifted === 'flown' ? 'invisible' : ''}`} /><Name corner={them} className="right-[var(--pad)] top-[calc(24px+env(safe-area-inset-top))] justify-items-end text-right min-[900px]:right-[14%] min-[900px]:top-[10%]" /></div>
        </div>
        <div className="absolute inset-0 bg-[var(--duel,var(--color-accent))] text-accent-ink" style={{ clipPath: 'polygon(0 60.5%, 100% 38.5%, 100% 100%, 0 100%)' }}>
          <div className="from-r absolute inset-0"><BigPiece type={look.type} color={look.color} className="absolute bottom-[calc(28px+env(safe-area-inset-bottom))] right-[var(--pad)] h-[31%] w-auto min-[900px]:bottom-[10%] min-[900px]:right-[14%] min-[900px]:h-[40%]" /><div className="absolute left-[var(--pad)] top-[63%] grid gap-1 min-[900px]:left-[14%]"><span className={/\d/.test(control) ? 'figure text-[3rem] min-[900px]:text-[4.5rem]' : 'font-semibold min-[900px]:text-[1.5rem]'}>{control}</span><span className="max-w-[14ch] text-small">{meeting}</span></div><Name corner={you} className="bottom-[calc(28px+env(safe-area-inset-bottom))] left-[var(--pad)] min-[900px]:bottom-[10%] min-[900px]:left-[14%]" /></div>
        </div>
      </Stage>
    </div>
  );
}
const Name = ({ corner, className }: { corner: Corner; className: string }): ReactNode => <div className={`absolute grid max-w-[70%] gap-1 ${className}`}><span className="headline truncate text-[2.25rem] leading-10 min-[900px]:text-[3.5rem] min-[900px]:leading-[3.75rem]">{corner.name}</span><span className="tabular">{corner.note}</span></div>;
