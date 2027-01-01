import type { ReactNode } from 'react';
import { Portrait } from '@roque/ui/portraits';
import { BigPiece, Stage } from '@/components/ui/Stage';
import { parseAvatar } from '@/components/ui/PlayerAvatar';

export interface Corner { name: string; note: string; avatar?: string | null; persona?: string | null }

/** Both players, parted by the cut, for a little over a second. It never holds the game up: the board below already answers. */
export function Versus({ you, them, control, meeting, label }: { you: Corner; them: Corner; control: string; meeting: string; label: string }) {
  const look = parseAvatar(you.avatar, you.name);
  return (
    <div role="status" aria-label={label} className="versus fixed inset-0 z-50">
      <Stage cut={false} className="h-full">
        <div className="absolute inset-0 bg-stage-2" style={{ clipPath: 'polygon(0 0, 100% 0, 100% 36%, 0 58%)' }}>
          <div className="from-r absolute inset-0"><Portrait id={them.persona ?? 'architect'} size="100%" bare relief className="absolute right-[4%] top-[9%] !h-[36%] !w-auto min-[900px]:right-[14%] min-[900px]:top-[5%] min-[900px]:!h-[44%]" /><Name corner={them} className="left-5 top-[calc(24px+env(safe-area-inset-top))] min-[900px]:left-[14%] min-[900px]:top-[12%]" /></div>
        </div>
        <div className="absolute inset-0" style={{ clipPath: 'polygon(0 60.5%, 100% 38.5%, 100% 100%, 0 100%)' }}>
          <div className="from-l absolute inset-0"><BigPiece type={look.type} color={look.color} className="bottom-[7%] left-[2%] h-[38%] min-[900px]:bottom-[4%] min-[900px]:left-[13%] min-[900px]:h-[44%]" /><Name corner={you} className="bottom-[calc(28px+env(safe-area-inset-bottom))] right-5 text-right min-[900px]:bottom-[12%] min-[900px]:right-[14%]" /></div>
        </div>
        <div className="absolute right-5 top-[46%] grid justify-items-end gap-1.5 text-right min-[900px]:right-[14%]"><span className="figure text-[3rem] min-[900px]:text-[4.5rem]">{control}</span><span className="text-small text-ink-2">{meeting}</span></div>
      </Stage>
    </div>
  );
}
const Name = ({ corner, className }: { corner: Corner; className: string }): ReactNode => <div className={`absolute grid max-w-[60%] gap-1 ${className}`}><span className="headline truncate text-[2.25rem] leading-10 min-[900px]:text-[3.5rem] min-[900px]:leading-[3.75rem]">{corner.name}</span><span className="tabular text-ink-2">{corner.note}</span></div>;
