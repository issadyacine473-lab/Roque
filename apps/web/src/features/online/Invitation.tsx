'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Segmented';
import { BigPiece, Stage } from '@/components/ui/Stage';
import { toast } from '@/components/ui/Toast';
import { ColorPicker } from '@/features/play/Controls';
import { Paces } from '@/features/play/Paces';
import { useT } from '@/i18n';
import { useIdentity } from '@/stores/identity';
import { connect, send, useOnline } from '@/stores/online';
import { useSettings } from '@/stores/settings';
import { nameOf } from './keep';

/** One link, one game: the host makes it, the guest opens it. */
export function Invitation() {
  const t = useT(), f = t.friend, id = useSearchParams().get('id');
  const me = useIdentity((s) => s.me), status = useOnline((s) => s.status), outgoing = useOnline((s) => s.outgoing);
  const seen = useOnline((s) => (id ? s.viewed[id] : undefined)), missing = useOnline((s) => (id ? s.missing[id] : undefined));
  useEffect(() => { if (id) send({ t: 'watchChallenge', id }); else connect(); }, [id]);

  const own = id ? typeof seen === 'object' && seen.from.id === me?.id ? seen : null : outgoing;
  const gone = Boolean(id && (seen === 'gone' || missing));
  const received = id && !own && typeof seen === 'object' ? seen : null;
  const setup = own?.setup ?? received?.setup;
  const title = gone ? f.expired : received ? f.incoming(nameOf(t, received.from)) : own ? f.waiting : f.title;
  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-12 pt-5 min-[900px]:px-10 min-[900px]:pt-10">
      <h1 className="headline mb-5 max-w-[18ch] text-[2.25rem] min-[900px]:mb-8 min-[900px]:max-w-none min-[900px]:text-display">{title}</h1>
      <div className="grid gap-5 min-[900px]:grid-cols-2 min-[900px]:gap-10">
        <Stage cut={false} className="h-[264px] rounded-xl min-[900px]:h-[440px]">
          <BigPiece type="n" color="b" className="-bottom-[5%] left-[-12%] h-[70%] min-[900px]:left-[-10%]" /><BigPiece type="n" className="-bottom-[5%] right-[-4%] h-[86%]" />
          {setup && <div className="relative p-5 min-[900px]:p-8"><p className="figure text-[3rem] min-[900px]:text-[4rem]">{setup.timeControl}</p>{setup.variant === 'chess960' && <p className="text-ink-2">{t.online.chess960}</p>}</div>}
        </Stage>
        <div className="flex flex-col justify-center gap-5">
          {gone ? <><p className="text-ink-2">{f.expiredHint}</p><ButtonLink variant="primary" size="xl" href="/play">{t.front.play}</ButtonLink></>
            : received ? <Button variant="primary" size="xl" disabled={status !== 'online'} onClick={() => send({ t: 'acceptChallenge', id: received.id })}>{t.online.join}</Button>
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
  const me = useIdentity((s) => s.me);
  const canRate = Boolean(me && !me.guest);
  const [variant, setVariant] = useState<'standard' | 'chess960'>('standard');
  const [rated, setRated] = useState(false);
  return (
    <>
      <Paces value={control} correspondence onChange={(c) => set({ control: c })} />
      <Segmented label={t.quick.variant} value={variant} onChange={setVariant} options={[{ value: 'standard', label: t.quick.standard }, { value: 'chess960', label: t.online.chess960 }]} />
      {canRate && <Segmented label={t.online.mode} value={rated ? 'rated' : 'casual'} onChange={(v) => setRated(v === 'rated')} options={[{ value: 'casual', label: t.online.casual }, { value: 'rated', label: t.online.rated }]} />}
      <div className="flex items-center justify-between gap-4"><span>{t.online.color}</span><ColorPicker value={color} onChange={(c) => set({ color: c })} /></div>
      <Button variant="primary" size="xl" disabled={!ready} onClick={() => send({ t: 'challenge', setup: { timeControl: control, variant, rated: canRate && rated, color } })}>{t.friend.create}</Button>
    </>
  );
}

function Waiting({ id }: { id: string }) {
  const t = useT(), f = t.friend;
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
      <button type="button" onClick={() => send({ t: 'cancelChallenge', id })} className="justify-self-center rounded-sm py-1 font-medium text-ink-2 hover:text-ink">{f.cancel}</button>
    </>
  );
}
