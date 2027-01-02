'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Segmented';
import { Pair, Stage } from '@/components/ui/Stage';
import { toast } from '@/components/ui/Toast';
import { ColorPicker } from '@/features/play/Controls';
import { Paces } from '@/features/play/Paces';
import { useT } from '@/i18n';
import { useIdentity } from '@/stores/identity';
import { connect, online, useOnline } from '@/stores/online';
import { useSettings } from '@/stores/settings';
import type { ChallengeView } from '@roque/shared';
import { controlText, nameOf } from '@/features/people/parts';

/** One link, one game: the host makes it, the guest opens it. */
export function Invitation() {
  const t = useT(), f = t.friend, id = useSearchParams().get('id');
  const me = useIdentity((s) => s.me), status = useOnline((s) => s.status), outgoing = useOnline((s) => s.outgoing);
  const [seen, setSeen] = useState<ChallengeView | 'gone' | null>(null), [joining, setJoining] = useState(false);
  useEffect(() => connect(), []);
  useEffect(() => { if (!id || status !== 'online') return; let here = true; online.look(id).then((c) => here && setSeen(c ?? 'gone')).catch(() => undefined); return () => { here = false; }; }, [id, status]);

  const shown = seen && seen !== 'gone' ? seen : null, own = id ? (shown && shown.from.id === me?.id ? shown : null) : outgoing?.to ? null : outgoing;
  const gone = Boolean(id && seen === 'gone');
  const received = own ? null : shown;
  const join = async () => { setJoining(true); if (!(await online.accept(received!.id))) setSeen('gone'); setJoining(false); };
  const setup = own?.setup ?? received?.setup;
  const title = gone ? f.expired : received ? f.incoming(nameOf(t, received.from)) : own ? f.waiting : f.title;
  return (
    <div className="col pb-12 pt-5 desk:pt-10">
      <h1 className="headline mb-5 max-w-[18ch] text-[2.25rem] desk:mb-8 desk:max-w-none desk:text-display">{title}</h1>
      <div className="grid gap-5 desk:grid-cols-2 desk:gap-10">
        <Stage className="h-[264px] rounded-xl desk:h-[440px]">
          <Pair type="n" low={Boolean(setup)} />
          {setup && <div className="relative p-5 desk:p-8"><p className="figure text-[3rem] desk:text-[4rem]">{controlText(t, setup.timeControl)}</p>{setup.variant === 'chess960' && <p className="text-ink-2">{t.online.chess960}</p>}</div>}
        </Stage>
        <div className="flex flex-col justify-center gap-5">
          {gone ? <><p className="text-ink-2">{f.expiredHint}</p><ButtonLink variant="primary" size="xl" href="/play">{t.front.play}</ButtonLink></>
            : received ? <Button variant="primary" size="xl" disabled={status !== 'online' || joining} onClick={() => void join()}>{t.online.join}</Button>
            : own ? <Waiting id={own.id} />
            : id ? <p role="status" className="text-ink-2">{status === 'offline' ? t.quick.offline : t.common.loading}</p>
            : <Create ready={status === 'online'} />}
          {!id && status === 'offline' && <p role="status" className="text-center text-small text-ink-2">{t.quick.offline}. {t.quick.offlineHint}</p>}
        </div>
      </div>
    </div>
  );
}

function Create({ ready }: { ready: boolean }) {
  const t = useT(), { control, color, set } = useSettings();
  const [variant, setVariant] = useState<'standard' | 'chess960'>('standard');
  return (
    <>
      <Paces value={control} onChange={(c) => set({ control: c })} />
      <Segmented label={t.quick.variant} value={variant} onChange={setVariant} options={[{ value: 'standard', label: t.quick.standard }, { value: 'chess960', label: t.online.chess960 }]} />
      <div className="flex items-center justify-between gap-4"><span>{t.online.color}</span><ColorPicker value={color} onChange={(c) => set({ color: c })} /></div>
      <Button variant="primary" size="xl" disabled={!ready} onClick={() => void online.invite({ timeControl: control, variant, rated: false, color })}>{t.friend.create}</Button>
    </>
  );
}

function Waiting({ id }: { id: string }) {
  const router = useRouter(), t = useT(), f = t.friend;
  const [link, setLink] = useState('');
  useEffect(() => setLink(`${location.origin}/play/friend?id=${id}`), [id]);
  const copy = async () => { await navigator.clipboard.writeText(link); toast(t.online.copied); };
  const share = async () => {
    // Phones have a share sheet; elsewhere the link is copied.
    if (!navigator.share || !matchMedia('(pointer: coarse)').matches) return copy();
    await navigator.share({ title: 'ROQUE', url: link }).catch(() => undefined);
  };
  return (
    <>
      <label className="grid gap-2"><span className="text-small text-ink-2">{f.link}</span><input readOnly value={link} onFocus={(e) => e.target.select()} className="h-14 w-full min-w-0 rounded-md bg-control px-4 font-mono text-small" /></label>
      <Button variant="primary" size="xl" onClick={() => void share()}><span className="pointer-coarse:hidden">{t.online.copy}</span><span className="hidden pointer-coarse:inline">{t.online.share}</span></Button>
      <p role="status" className="text-small text-ink-2">{f.waitingHint}</p>
      <button type="button" onClick={() => { online.cancel(id); router.push('/play'); }} className="justify-self-center rounded-sm py-1 font-medium text-ink-2 hover:text-ink">{f.cancel}</button>
    </>
  );
}
