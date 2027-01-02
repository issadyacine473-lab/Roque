'use client';

import { Position } from '@roque/chess-core';
import { ButtonLink } from '@/components/ui/Button';
import { PlayBoard } from '@/features/game/PlayBoard';
import { PieceColors } from '@/features/game/QuickSettings';
import { useT } from '@/i18n';

const SAMPLE = Position.fromFen('r1bq1rk1/pp2bppp/2n1pn2/3p4/3P1B2/2NBPN2/PP3PPP/R2Q1RK1 b - - 0 10');

/** The real setting, tried on the spot. */
export function Colours() {
  const l = useT().landing;
  return (
    <div className="grid items-center gap-8 side:grid-cols-2 desk:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] desk:gap-16">
      <div className="grid content-center gap-8 hand:order-2 side:order-1">
        <div className="hand:hidden side:block"><Words /></div>
        <PieceColors />
        <ButtonLink href="/settings" variant="secondary" size="xl" className="justify-self-start max-sm:w-full">{l.boardGo}</ButtonLink>
      </div>
      <div className="grid gap-8 hand:order-1 side:order-2"><div className="side:hidden desk:hidden"><Words /></div><div className="w-full [--board-radius:10px]"><PlayBoard position={SAMPLE} orientation="b" /></div></div>
    </div>
  );
}
function Words() { const l = useT().landing; return <><h2 className="headline max-w-[12ch] text-[2.5rem] desk:text-[3.75rem]">{l.board}</h2><p className="mt-4 max-w-[46ch] text-[1.0625rem] leading-7 text-ink-2">{l.boardText}</p></>; }
