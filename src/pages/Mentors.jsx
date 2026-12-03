import { useMemo, useState } from 'react';
import { Radio, Star, Users, Clock, CalendarDays, PlayCircle, Video, Crown } from 'lucide-react';
import { Button, Card, PageHeader, Badge, Modal, Segmented, Empty } from '../components/ui';
import Checkout from '../components/Checkout';
import ChatView from '../components/ChatView';
import { useI18n } from '../i18n';
import { useHub } from '../context/HubContext';
import { fmtSum, PRO_LESSON_DISCOUNT } from '../lib/commerce';

const STREAM_BASE = import.meta.env.VITE_STREAM_BASE_URL || 'https://meet.jit.si';

export const Avatar = ({ name, color, size = 'h-10 w-10 text-sm' }) => (
  <div className={`flex shrink-0 items-center justify-center rounded-full font-bold text-white ${size}`} style={{ background: color || '#0f2a4a' }}>{name.split(' ').map((x) => x[0]).join('').slice(0, 2)}</div>
);

export default function Mentors() {
  const { t, tr, fmtDate } = useI18n();
  const { catalog, enrollments, enroll, lessonPrice, isPro } = useHub();
  const [tab, setTab] = useState('lessons');
  const [buy, setBuy] = useState(null);
  const [live, setLive] = useState(null);
  const mentor = (id) => catalog.mentors.find((m) => m.id === id) || { name: '—' };
  const enrolled = useMemo(() => new Set(enrollments.map((e) => e.lessonId)), [enrollments]);
  const now = Date.now();
  const list = tab === 'mine' ? catalog.lessons.filter((l) => enrolled.has(l.id)) : catalog.lessons;

  const status = (l) => (l.recording && l.start < now ? 'recording' : now >= l.start - 15 * 60000 && now <= l.start + l.duration * 60000 ? 'live' : l.start > now ? 'upcoming' : 'ended');

  return (
    <div>
      <PageHeader title={t('mentors.title')} subtitle={t('mentors.subtitle')}
        action={<Segmented value={tab} onChange={setTab} options={[{ value: 'lessons', label: t('mentors.lessons') }, { value: 'mentors', label: t('mentors.mentors') }, { value: 'mine', label: t('mentors.mine', { n: enrolled.size }) }]} />} />

      {!isPro && tab !== 'mentors' && (
        <Card className="mb-4 flex items-center gap-3 border-amber-200 bg-amber-50/60 p-3 text-sm text-amber-900"><Crown className="h-4 w-4 shrink-0" />{t('mentors.proHint', { pct: PRO_LESSON_DISCOUNT * 100 })}</Card>
      )}

      {tab === 'mentors' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {catalog.mentors.map((m) => (
            <Card key={m.id} className="p-5">
              <div className="flex items-center gap-3"><Avatar name={m.name} color={m.color} size="h-12 w-12" /><div className="min-w-0"><p className="font-semibold text-ink-900">{m.name}</p><p className="truncate text-sm text-ink-500">{tr(m.role)} · {m.org}</p></div></div>
              <div className="mt-3 flex gap-3 text-sm text-ink-600"><span className="flex items-center gap-1"><Star className="h-4 w-4 fill-gold-400 text-gold-400" />{m.rating}</span><span className="flex items-center gap-1"><Users className="h-4 w-4" />{m.students.toLocaleString()}</span></div>
              <div className="mt-3 flex flex-wrap gap-1.5">{m.skills.map((s) => <Badge key={s}>{s}</Badge>)}</div>
              <p className="mt-3 text-xs text-ink-400">{t('mentors.lessonsCount', { n: catalog.lessons.filter((l) => l.mentorId === m.id).length })}</p>
            </Card>
          ))}
        </div>
      ) : list.length === 0 ? <Empty icon={Video} title={t('mentors.noneMine')} /> : (
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((l) => {
            const m = mentor(l.mentorId); const st = status(l); const isIn = enrolled.has(l.id); const price = lessonPrice(l);
            return (
              <Card key={l.id} className="flex flex-col p-5">
                <div className="flex items-center justify-between">
                  {st === 'live' ? <Badge color="red"><Radio className="h-3 w-3 animate-pulse" />LIVE</Badge> : st === 'recording' ? <Badge color="violet"><PlayCircle className="h-3 w-3" />{t('mentors.recording')}</Badge> : st === 'ended' ? <Badge>{t('mentors.ended')}</Badge> : <Badge color="brand"><CalendarDays className="h-3 w-3" />{fmtDate(l.start, { dateStyle: 'medium', timeStyle: 'short' })}</Badge>}
                  <span className="font-bold text-ink-900">{l.price === 0 ? t('common.free') : <>{fmtSum(price)} <span className="text-xs font-normal text-ink-500">{t('career.sum')}</span>{price < l.price && <span className="ml-1 text-xs font-normal text-ink-400 line-through">{fmtSum(l.price)}</span>}</>}</span>
                </div>
                <h3 className="mt-3 font-serif text-lg font-bold leading-snug text-ink-900">{tr(l.title)}</h3>
                <div className="mt-2 flex items-center gap-2"><Avatar name={m.name} color={m.color} size="h-7 w-7 text-[10px]" /><span className="text-sm text-ink-600">{m.name} · {m.org}</span></div>
                <div className="mt-3 flex flex-wrap gap-1.5">{(l.skills || []).map((s) => <Badge key={s} color="green">{s}</Badge>)}<Badge><Clock className="h-3 w-3" />{l.duration} {t('common.min')}</Badge></div>
                <div className="mt-3"><div className="h-1.5 rounded-full bg-ink-100"><div className="h-1.5 rounded-full bg-brand-600" style={{ width: `${Math.min(100, (l.enrolled / l.seats) * 100)}%` }} /></div><p className="mt-1 text-xs text-ink-400">{t('mentors.seats', { n: l.enrolled, max: l.seats })}</p></div>
                <div className="mt-4 flex flex-wrap gap-2 pt-1">
                  {isIn ? (
                    <Button variant={st === 'live' ? 'danger' : 'brand'} onClick={() => setLive(l)}><Video className="h-4 w-4" />{st === 'recording' ? t('mentors.watch') : t('mentors.join')}</Button>
                  ) : (
                    <Button onClick={() => setBuy(l)} disabled={st === 'ended' || (!l.recording && l.enrolled >= l.seats)}>{l.price === 0 ? t('mentors.enrollFree') : t('mentors.buy')}</Button>
                  )}
                  {isIn && <Badge color="green" className="self-center">{t('mentors.enrolled')}</Badge>}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {buy && (
        <Checkout open onClose={() => setBuy(null)} title={tr(buy.title)} amount={lessonPrice(buy)} original={buy.price}
          note={isPro ? t('mentors.proApplied') : ''} successText={t('mentors.enrolledText')} onPay={(method) => enroll(buy, method)} />
      )}

      <Modal open={!!live} onClose={() => setLive(null)} title={live ? tr(live.title) : ''} wide>
        {live && (
          <div className="grid gap-3 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <div className="aspect-video overflow-hidden rounded-lg bg-ink-950">
                <iframe title="stream" src={`${STREAM_BASE}/uzedex-lesson-${live.id}#config.prejoinPageEnabled=false`} allow="camera; microphone; fullscreen; display-capture" className="h-full w-full" />
              </div>
              <p className="mt-2 text-xs text-ink-400">{t('mentors.streamNote')}</p>
            </div>
            <div className="flex h-[420px] flex-col overflow-hidden rounded-lg border border-ink-100">
              <p className="border-b border-ink-100 px-3 py-2 text-sm font-semibold text-ink-900">{t('mentors.liveChat')}</p>
              <ChatView roomId={`live-${live.id}`} className="flex-1" compact />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
