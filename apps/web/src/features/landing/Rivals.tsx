'use client';

import { PERSONA_ORDER, PERSONAS, type PersonaId } from '@roque/chess-engine';
import { Portrait } from '@roque/ui/portraits';
import { useState } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { Stage } from '@/components/ui/Stage';
import { strength } from '@/features/play/strength';
import { useT } from '@/i18n';

/** Meet them before playing: one in full, the others a tap away. */
export function Rivals() {
  const t = useT();
  const [id, setId] = useState<PersonaId>('viktor');
  return (
    <div className="duo">
      <Stage className="poster desk:!h-[560px]">
        <Portrait key={id} id={id} size="100%" bare relief className="rise stand" />
        <div className="relative flex h-full flex-col justify-between p-5 desk:p-8" aria-live="polite">
          <div><p className="headline max-w-[7ch] text-[2.25rem] desk:text-[3.25rem]">{PERSONAS[id].name}</p><p className="mt-1 text-ink-2">{t.personas[id].style}</p></div>
          <p className="figure text-[2.25rem] desk:text-[3.5rem]">{strength(t, id).replace('≈ ', '')}</p>
        </div>
      </Stage>
      <div className="flex flex-col justify-center gap-5 desk:gap-7">
        <div role="radiogroup" aria-label={t.computer.choose} className="grid grid-cols-4 gap-2 desk:gap-3">
          {PERSONA_ORDER.map((key) => (
            <label key={key} data-on={key === id} className="tile relative grid cursor-pointer justify-items-center gap-1 rounded-lg p-1.5 pb-2 has-focus-visible:outline-2 has-focus-visible:outline-ink">
              <input type="radio" name="rival" className="absolute inset-0 z-10 cursor-pointer opacity-0" checked={key === id} onChange={() => setId(key)} aria-label={`${PERSONAS[key].name}, ${t.personas[key].style}`} />
              <span className="w-full overflow-hidden rounded-md desk:max-w-[92px]"><Portrait id={key} size="100%" /></span>
              <span className="max-w-full truncate text-small font-semibold">{PERSONAS[key].name.replace('The ', '')}</span>
            </label>
          ))}
        </div>
        <p className="min-h-[4.5rem] text-[1.0625rem] leading-6 text-ink-2">{t.personas[id].text}</p>
        <ButtonLink href={`/play/computer?opponent=${id}`} variant="primary" size="xl">{t.landing.defy(PERSONAS[id].name)}</ButtonLink>
      </div>
    </div>
  );
}
