'use client';

import { CORRESPONDENCE_DAYS } from '@roque/shared';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Switch } from '@/components/ui/Field';
import { toast } from '@/components/ui/Toast';
import { ColorPicker } from '@/features/play/Controls';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { online } from '@/stores/online';
import { useSettings } from '@/stores/settings';

const USUAL = ['1+0', '3+2', '5+0', '10+0', '15+10', '30+20'];

/** An invitation to one person. The game opens by itself once they accept. */
export function ChallengeDialog({ to, onClose }: { to: { id: string; name: string } | null; onClose: () => void }) {
  const t = useT(), { control, color, set } = useSettings();
  const [picked, pick] = useState(control), [rated, setRated] = useState(true), [busy, setBusy] = useState(false);
  const chip = (c: string, label = c) => <button key={c} type="button" aria-pressed={picked === c} onClick={() => pick(c)} className={cx('h-11 min-w-16 rounded-md px-3.5 font-medium tabular transition-colors duration-100', picked === c ? 'bg-brand font-semibold text-brand-ink' : 'bg-control hover:bg-hover')}>{label}</button>;
  const send = async () => {
    setBusy(true);
    const sent = await online.invite({ timeControl: picked, variant: 'standard', rated, color }, to!.id);
    setBusy(false);
    if (sent) { toast(t.people.sent(to!.name)); onClose(); }
  };
  return (
    <Dialog open={to !== null} onClose={onClose} title={to ? t.people.challengeTitle(to.name) : ''} width={460} footer={<><Button onClick={onClose}>{t.common.cancel}</Button><Button variant="primary" disabled={busy} onClick={() => void send()}>{t.people.send}</Button></>}>
      <div className="grid gap-5">
        <div role="group" aria-label={t.quick.control} className="flex flex-wrap gap-2">{[...new Set([...USUAL, control])].map((c) => chip(c))}{CORRESPONDENCE_DAYS.filter((d) => [1, 3, 7].includes(d)).map((d) => chip(`${d}d`, t.slow.days(d)))}</div>
        <div><Switch label={t.quick.rated} checked={rated} onChange={setRated} /><div className="flex min-h-11 items-center justify-between gap-4 py-2"><span>{t.online.color}</span><ColorPicker value={color} onChange={(c) => set({ color: c })} /></div></div>
      </div>
    </Dialog>
  );
}
