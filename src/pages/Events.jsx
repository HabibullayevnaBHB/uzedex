import { useState } from 'react';
import { CalendarDays, MapPin, Users, Ticket, Building2 } from 'lucide-react';
import { Button, Card, PageHeader, Badge, Modal, Segmented } from '../components/ui';
import Checkout from '../components/Checkout';
import { useI18n } from '../i18n';
import { useHub } from '../context/HubContext';
import { fmtSum, EVENT_COMMISSION } from '../lib/commerce';

function TicketCode({ code }) {
  // deterministic pseudo-QR pattern from the ticket code (visual only)
  let h = 0; const cells = [];
  for (let i = 0; i < 121; i++) { h = (h * 31 + code.charCodeAt(i % code.length) + i) % 9973; cells.push(h % 3 === 0); }
  return (
    <svg viewBox="0 0 11 11" className="h-32 w-32" shapeRendering="crispEdges">
      {cells.map((on, i) => on && <rect key={i} x={i % 11} y={Math.floor(i / 11)} width="1" height="1" fill="#0f2a4a" />)}
      {[[0, 0], [8, 0], [0, 8]].map(([x, y]) => <g key={`${x}${y}`}><rect x={x} y={y} width="3" height="3" fill="#0f2a4a" /><rect x={x + 1} y={y + 1} width="1" height="1" fill="#fff" /></g>)}
    </svg>
  );
}

export default function Events() {
  const { t, tr, fmtDate } = useI18n();
  const { catalog, orgName, registrations, registerEvent } = useHub();
  const [filter, setFilter] = useState('all');
  const [buy, setBuy] = useState(null);
  const [ticket, setTicket] = useState(null);
  const reg = Object.fromEntries(registrations.map((r) => [r.eventId, r]));
  const list = catalog.events.filter((e) => filter === 'all' || e.type === filter);

  return (
    <div>
      <PageHeader title={t('events.title')} subtitle={t('events.subtitle')}
        action={<Segmented value={filter} onChange={setFilter} options={['all', 'hiring', 'hackathon', 'bootcamp', 'career'].map((v) => ({ value: v, label: v === 'all' ? t('common.all') : t(`events.type.${v}`) }))} />} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((e) => {
          const full = e.registered >= e.capacity; const r = reg[e.id];
          return (
            <Card key={e.id} className="flex flex-col overflow-hidden">
              <div className="bg-ink-900 px-5 py-4 text-white">
                <Badge color="gold">{t(`events.type.${e.type}`)}</Badge>
                <h3 className="mt-2 font-serif text-lg font-bold leading-snug">{tr(e.title)}</h3>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <ul className="space-y-1.5 text-sm text-ink-600">
                  <li className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-ink-400" />{fmtDate(e.start, { dateStyle: 'medium', timeStyle: 'short' })}</li>
                  <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-ink-400" />{e.city}</li>
                  <li className="flex items-center gap-2"><Building2 className="h-4 w-4 text-ink-400" />{orgName(e.orgId, e.orgName)}</li>
                  <li className="flex items-center gap-2"><Users className="h-4 w-4 text-ink-400" />{t('events.places', { n: e.registered, max: e.capacity })}</li>
                </ul>
                <div className="mt-3 flex flex-wrap gap-1.5">{(e.skills || []).map((s) => <Badge key={s}>{s}</Badge>)}</div>
                <div className="mt-auto flex items-center justify-between pt-4">
                  <span className="text-lg font-bold text-ink-900">{e.price === 0 ? t('common.free') : `${fmtSum(e.price)} ${t('career.sum')}`}</span>
                  {r ? <Button size="sm" variant="outline" onClick={() => setTicket({ e, r })}><Ticket className="h-4 w-4" />{t('events.myTicket')}</Button>
                    : <Button size="sm" disabled={full} onClick={() => setBuy(e)}>{full ? t('events.full') : t('events.register')}</Button>}
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {buy && <Checkout open onClose={() => setBuy(null)} title={tr(buy.title)} amount={buy.price}
        note={buy.price > 0 ? t('events.feeNote', { pct: EVENT_COMMISSION * 100 }) : ''} successText={t('events.registered')}
        onPay={async (m) => { const r = await registerEvent(buy, m); setTicket({ e: buy, r }); }} />}

      <Modal open={!!ticket && !buy} onClose={() => setTicket(null)} title={t('events.myTicket')}>
        {ticket && (
          <div className="flex flex-col items-center text-center">
            <p className="font-serif text-lg font-bold text-ink-900">{tr(ticket.e.title)}</p>
            <p className="text-sm text-ink-500">{fmtDate(ticket.e.start, { dateStyle: 'medium', timeStyle: 'short' })} · {ticket.e.city}</p>
            <div className="my-4 rounded-xl border border-ink-100 p-3"><TicketCode code={ticket.r.ticket} /></div>
            <p className="font-mono text-sm font-semibold text-ink-800">{ticket.r.ticket}</p>
            <p className="mt-2 text-xs text-ink-400">{t('events.ticketHint')}</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
