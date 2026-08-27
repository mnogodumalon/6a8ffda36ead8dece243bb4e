import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { tx, appLabel } from '@/i18n';
import { dateFnsLocale } from '@/i18n';
import { formatDate, formatCurrency, lookupKey } from '@/lib/formatters';
import { useClock, gruss, namen, undoToast } from '@/lib/polish';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { DashboardGrid } from '@/components/DashboardGrid';
import { WorkList } from '@/components/WorkList';
import { HeroBanner } from '@/components/HeroBanner';
import {
  ResourceTimeline,
  type ResourceEvent,
  type ResourceGroup,
  type ResourceTone,
} from '@/components/widgets/ResourceTimeline';
import { APP_IDS, LOOKUP_OPTIONS, lookupOption } from '@/types/app';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import { format, parseISO, isWithinInterval, startOfMonth, endOfMonth, differenceInDays } from 'date-fns';
import { useMemo, useState } from 'react';
import {
  IconBed,
  IconCalendar,
  IconArrowRight,
  IconUsers,
  IconAlertCircle,
  IconPlus,
  IconCheck,
  IconClipboardList,
} from '@tabler/icons-react';

const EVENT_PREFIX = 'buchung';
function buchungIdOf(id: string): string {
  return id.split(':')[1] ?? '';
}

function toneForBuchung(status: string | undefined): ResourceTone {
  if (status === 'eingecheckt') return 'success';
  if (status === 'bestaetigt') return 'primary';
  if (status === 'storniert') return 'destructive';
  if (status === 'ausstehend') return 'warning';
  return 'default';
}

// Check if a booking overlaps a given date range (excluding storniert)
function isRoomOccupied(
  buchungen: DashboardData['buchungsverwaltung'],
  zimmerId: string,
  anreise: string,
  abreise: string,
  excludeId?: string,
): boolean {
  const from = parseISO(anreise);
  const to = parseISO(abreise);
  return buchungen.some(b => {
    if (b.record_id === excludeId) return false;
    if (lookupKey(b.fields.buchungsstatus) === 'storniert') return false;
    const rId = extractRecordId(b.fields.zimmer);
    if (rId !== zimmerId) return false;
    if (!b.fields.anreise || !b.fields.abreise) return false;
    const bFrom = parseISO(b.fields.anreise);
    const bTo = parseISO(b.fields.abreise);
    // Overlap: not (bTo <= from || bFrom >= to)
    return !(bTo <= from || bFrom >= to);
  });
}

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const {
    gaesteverwaltung,
    zimmerverwaltung,
    buchungsverwaltung,
    buchungsanfragen,
    fetchAll,
    setBuchungsverwaltung,
  } = data;

  const clock = useClock();
  const today = format(clock, 'yyyy-MM-dd');

  const crud = useEntityCrud(data, {
    footer: (top) => {
      if (top.type === 'buchungsverwaltung') {
        const status = lookupKey(top.record.fields.buchungsstatus);
        if (status === 'bestaetigt') {
          return {
            label: tx('Einchecken'),
            onClick: () => advanceBuchung(top.record.record_id, 'eingecheckt', top.record.fields.buchungsstatus),
          };
        }
        if (status === 'eingecheckt') {
          return {
            label: tx('Auschecken'),
            onClick: () => advanceBuchung(top.record.record_id, 'ausgecheckt', top.record.fields.buchungsstatus),
          };
        }
        if (status === 'ausstehend') {
          return {
            label: tx('Bestätigen'),
            onClick: () => advanceBuchung(top.record.record_id, 'bestaetigt', top.record.fields.buchungsstatus),
          };
        }
      }
      return undefined;
    },
  });

  const enrichedBuchungsverwaltung = crud.enriched.buchungsverwaltung;

  // --- Advance booking status ---
  async function advanceBuchung(id: string, newStatus: string, oldStatus: unknown) {
    const prev = buchungsverwaltung.map(b =>
      b.record_id === id ? { ...b, fields: { ...b.fields, buchungsstatus: lookupOption('buchungsverwaltung', 'buchungsstatus', newStatus) } } : b
    );
    setBuchungsverwaltung(prev);
    undoToast(
      newStatus === 'eingecheckt' ? tx('Eingecheckt') :
      newStatus === 'ausgecheckt' ? tx('Ausgecheckt') : tx('Bestätigt'),
      () => {
        const reverted = buchungsverwaltung.map(b =>
          b.record_id === id ? { ...b, fields: { ...b.fields, buchungsstatus: oldStatus as any } } : b
        );
        setBuchungsverwaltung(reverted);
        void LivingAppsService.updateBuchungsverwaltungEntry(id, { buchungsstatus: lookupKey(oldStatus) }).catch(fetchAll);
      }
    );
    try {
      await LivingAppsService.updateBuchungsverwaltungEntry(id, { buchungsstatus: newStatus });
    } catch {
      fetchAll();
    }
  }

  // --- ResourceTimeline setup ---
  const groups = useMemo<ResourceGroup[]>(
    () => zimmerverwaltung
      .sort((a, b) => {
        const na = parseInt(a.fields.zimmernummer ?? '0');
        const nb = parseInt(b.fields.zimmernummer ?? '0');
        return na - nb;
      })
      .map(z => ({
        key: z.record_id,
        label: `${tx('Zimmer')} ${z.fields.zimmernummer ?? ''} – ${z.fields.bezeichnung ?? ''}`.trim(),
      })),
    [zimmerverwaltung],
  );

  const events = useMemo<ResourceEvent[]>(
    () =>
      buchungsverwaltung
        .filter(b => !!b.fields.anreise)
        .map(b => {
          const status = lookupKey(b.fields.buchungsstatus);
          const enriched = enrichedBuchungsverwaltung.find(e => e.record_id === b.record_id);
          return {
            id: `${EVENT_PREFIX}:${b.record_id}`,
            start: b.fields.anreise!,
            end: b.fields.abreise,
            allDay: true,
            title: enriched?.gastName || tx('Gast'),
            subtitle: enriched?.zimmerName,
            tone: toneForBuchung(status),
            group: extractRecordId(b.fields.zimmer) ?? '',
          };
        }),
    [buchungsverwaltung, enrichedBuchungsverwaltung],
  );

  // Occupancy % per room for current month
  const occupancyByRoom = useMemo(() => {
    const start = startOfMonth(clock);
    const end = endOfMonth(clock);
    const daysInMonth = end.getDate();
    const counts = new Map<string, number>();
    for (const b of buchungsverwaltung) {
      if (lookupKey(b.fields.buchungsstatus) === 'storniert') continue;
      const roomId = extractRecordId(b.fields.zimmer);
      if (!roomId || !b.fields.anreise) continue;
      const from = parseISO(b.fields.anreise);
      const to = b.fields.abreise ? parseISO(b.fields.abreise) : from;
      let occupied = 0;
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        if (isWithinInterval(d, { start: from, end: to })) occupied += 1;
      }
      counts.set(roomId, (counts.get(roomId) ?? 0) + occupied);
    }
    const pct = new Map<string, number>();
    for (const [roomId, occ] of counts) {
      pct.set(roomId, Math.round((occ / daysInMonth) * 100));
    }
    return pct;
  }, [buchungsverwaltung, clock]);

  // --- Drag: reschedule ---
  const handleEventDrop = async (id: string, newStart: string, newEnd?: string, newGroup?: string) => {
    const rid = buchungIdOf(id);
    if (!rid) return;
    // Overlap check
    const targetRoom = newGroup ?? extractRecordId(buchungsverwaltung.find(b => b.record_id === rid)?.fields.zimmer ?? '');
    if (targetRoom && newEnd) {
      const conflict = isRoomOccupied(buchungsverwaltung, targetRoom, newStart, newEnd, rid);
      if (conflict) return tx('Zimmer ist in diesem Zeitraum bereits belegt');
    }
    const zimmerPatch = newGroup ? { zimmer: createRecordUrl(APP_IDS.ZIMMERVERWALTUNG, newGroup) } : {};
    const snapshot = [...buchungsverwaltung];
    setBuchungsverwaltung(prev =>
      prev.map(b =>
        b.record_id === rid
          ? { ...b, fields: { ...b.fields, anreise: newStart, ...(newEnd ? { abreise: newEnd } : {}), ...zimmerPatch } }
          : b
      )
    );
    undoToast(tx('Buchung verschoben'), () => {
      setBuchungsverwaltung(snapshot);
      void LivingAppsService.updateBuchungsverwaltungEntry(rid, {
        anreise: snapshot.find(b => b.record_id === rid)?.fields.anreise,
        abreise: snapshot.find(b => b.record_id === rid)?.fields.abreise,
      }).catch(fetchAll);
    });
    try {
      await LivingAppsService.updateBuchungsverwaltungEntry(rid, {
        anreise: newStart,
        ...(newEnd ? { abreise: newEnd } : {}),
        ...zimmerPatch,
      });
    } catch {
      fetchAll();
    }
  };

  const handleEventResize = async (id: string, newStart: string, newEnd: string) => {
    const rid = buchungIdOf(id);
    if (!rid) return;
    const targetRoom = extractRecordId(buchungsverwaltung.find(b => b.record_id === rid)?.fields.zimmer ?? '');
    if (targetRoom) {
      const conflict = isRoomOccupied(buchungsverwaltung, targetRoom, newStart, newEnd, rid);
      if (conflict) return tx('Zimmer ist in diesem Zeitraum bereits belegt');
    }
    const snapshot = [...buchungsverwaltung];
    setBuchungsverwaltung(prev =>
      prev.map(b => b.record_id === rid ? { ...b, fields: { ...b.fields, anreise: newStart, abreise: newEnd } } : b)
    );
    undoToast(tx('Aufenthalt geändert'), () => {
      setBuchungsverwaltung(snapshot);
      void LivingAppsService.updateBuchungsverwaltungEntry(rid, { anreise: newStart, abreise: newEnd }).catch(fetchAll);
    });
    try {
      await LivingAppsService.updateBuchungsverwaltungEntry(rid, { anreise: newStart, abreise: newEnd });
    } catch {
      fetchAll();
    }
  };

  // --- KPI derivations ---
  const anreisenHeute = useMemo(
    () => buchungsverwaltung.filter(b => b.fields.anreise === today && lookupKey(b.fields.buchungsstatus) !== 'storniert'),
    [buchungsverwaltung, today]
  );
  const abreisenHeute = useMemo(
    () => buchungsverwaltung.filter(b => b.fields.abreise === today && lookupKey(b.fields.buchungsstatus) !== 'storniert'),
    [buchungsverwaltung, today]
  );
  const currentlyOccupied = useMemo(
    () => buchungsverwaltung.filter(b => {
      const s = lookupKey(b.fields.buchungsstatus);
      return s === 'eingecheckt';
    }),
    [buchungsverwaltung]
  );
  const pendingAnfragen = useMemo(
    () => buchungsanfragen.filter(() => true), // all requests are pending until manually handled
    [buchungsanfragen]
  );
  const ausstehend = useMemo(
    () => buchungsverwaltung.filter(b => lookupKey(b.fields.buchungsstatus) === 'ausstehend'),
    [buchungsverwaltung]
  );
  const totalZimmer = zimmerverwaltung.length;
  const freieZimmerHeute = totalZimmer - currentlyOccupied.length;

  // --- Filter state ---
  const [filterMode, setFilterMode] = useState<'anreise' | 'abreise' | null>(null);

  // --- Hero: unbestätigte Buchungen ---
  const neuesteAnfrage = pendingAnfragen[0];

  // --- Context line ---
  const anreisenNamen = namen(
    anreisenHeute.map(b => {
      const e = enrichedBuchungsverwaltung.find(e => e.record_id === b.record_id);
      return e?.gastName ?? '';
    })
  );
  const contextLine = anreisenHeute.length > 0
    ? tx`Heute reisen ${anreisenNamen} an. ${freieZimmerHeute} von ${totalZimmer} Zimmern frei.`
    : abreisenHeute.length > 0
    ? tx`Heute ${abreisenHeute.length === 1 ? tx('reist 1 Gast ab') : tx`reisen ${abreisenHeute.length} Gäste ab`}. ${freieZimmerHeute} Zimmer frei.`
    : totalZimmer === 0
    ? tx('Lege zuerst deine Zimmer an.')
    : tx`${freieZimmerHeute} von ${totalZimmer} Zimmern aktuell frei.`;

  // --- WorkList: today's arrivals ---
  const anreisenItems = anreisenHeute.map(b => {
    const e = enrichedBuchungsverwaltung.find(e => e.record_id === b.record_id);
    const status = lookupKey(b.fields.buchungsstatus);
    const statusLabel = status === 'bestaetigt' ? tx('Bestätigt') : status === 'ausstehend' ? tx('Ausstehend') : status === 'eingecheckt' ? tx('Eingecheckt') : tx('Unbekannt');
    const color = status === 'eingecheckt' ? 'text-emerald-600' : status === 'bestaetigt' ? 'text-blue-600' : 'text-amber-600';
    return {
      id: b.record_id,
      title: e?.gastName || tx('Gast'),
      secondLine: (
        <>
          <span className={`font-medium ${color}`}>{statusLabel}</span>
          <span className="text-muted-foreground"> · {tx('Zimmer')} {e?.zimmerName ?? '?'}</span>
        </>
      ),
      action: status === 'bestaetigt' || status === 'ausstehend'
        ? { label: tx('Einchecken'), onClick: () => advanceBuchung(b.record_id, 'eingecheckt', b.fields.buchungsstatus) }
        : undefined,
    };
  });

  // --- WorkList: today's departures ---
  const abreisenItems = abreisenHeute.map(b => {
    const e = enrichedBuchungsverwaltung.find(e => e.record_id === b.record_id);
    const status = lookupKey(b.fields.buchungsstatus);
    const color = status === 'ausgecheckt' ? 'text-muted-foreground' : 'text-emerald-600';
    return {
      id: b.record_id,
      title: e?.gastName || tx('Gast'),
      secondLine: (
        <>
          <span className={`font-medium ${color}`}>{status === 'ausgecheckt' ? tx('Ausgecheckt') : tx('Noch da')}</span>
          <span className="text-muted-foreground"> · {tx('Zimmer')} {e?.zimmerName ?? '?'}</span>
        </>
      ),
      action: status === 'eingecheckt'
        ? { label: tx('Auschecken'), onClick: () => advanceBuchung(b.record_id, 'ausgecheckt', b.fields.buchungsstatus) }
        : undefined,
    };
  });

  // --- WorkList: pending requests ---
  const anfragenItems = pendingAnfragen.map(a => ({
    id: a.record_id,
    title: `${a.fields.anfrage_vorname ?? ''} ${a.fields.anfrage_nachname ?? ''}`.trim() || tx('Anfrage'),
    secondLine: (
      <>
        <span className="font-medium text-amber-600">{tx('Anfrage')}</span>
        <span className="text-muted-foreground">
          {' · '}
          {a.fields.anfrage_anreise && a.fields.anfrage_abreise
            ? `${formatDate(a.fields.anfrage_anreise)} – ${formatDate(a.fields.anfrage_abreise)}`
            : a.fields.anfrage_anreise ? formatDate(a.fields.anfrage_anreise) : ''}
        </span>
      </>
    ),
    action: {
      label: tx('Buchung anlegen'),
      onClick: () => {
        crud.buchungsverwaltung.openCreate({
          buchungsstatus: 'bestaetigt',
          anreise: a.fields.anfrage_anreise,
          abreise: a.fields.anfrage_abreise,
          anzahl_personen: a.fields.anfrage_personen,
        });
      },
    },
  }));

  // --- Empty state ---
  if (totalZimmer === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="mt-1 text-muted-foreground">{tx('Richte zuerst deine Zimmer ein, dann kannst du mit Buchungen starten.')}</p>
        </div>
        <div className="rounded-2xl border border-dashed p-12 flex flex-col items-center gap-4 text-center">
          <IconBed size={48} className="text-muted-foreground" stroke={1.5} />
          <div>
            <p className="font-semibold text-foreground">{tx('Noch keine Zimmer angelegt')}</p>
            <p className="text-sm text-muted-foreground mt-1">{tx('Lege deine Zimmer an, damit du Buchungen verwalten kannst.')}</p>
          </div>
          <button
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
            onClick={() => crud.zimmerverwaltung.openCreate({})}
          >
            <IconPlus size={16} />
            {tx('Erstes Zimmer anlegen')}
          </button>
        </div>
        {crud.surfaces}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{contextLine}</p>
        </div>
        <button
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors shrink-0"
          onClick={() => crud.buchungsverwaltung.openCreate({ buchungsstatus: 'bestaetigt', anreise: today })}
        >
          <IconPlus size={16} />
          {tx('Neue Buchung')}
        </button>
      </div>

      <DashboardGrid
        variant="wide"
        hero={
          neuesteAnfrage ? (
            <HeroBanner
              icon={<IconClipboardList size={18} />}
              action={{
                label: tx('Buchung anlegen'),
                onClick: () => crud.buchungsverwaltung.openCreate({
                  buchungsstatus: 'bestaetigt',
                  anreise: neuesteAnfrage.fields.anfrage_anreise,
                  abreise: neuesteAnfrage.fields.anfrage_abreise,
                  anzahl_personen: neuesteAnfrage.fields.anfrage_personen,
                }),
              }}
            >
              {(() => {
                const name = `${neuesteAnfrage.fields.anfrage_vorname ?? ''} ${neuesteAnfrage.fields.anfrage_nachname ?? ''}`.trim();
                const count = pendingAnfragen.length;
                return count > 1
                  ? tx`${name} und ${count - 1} weitere haben eine Buchungsanfrage gestellt.`
                  : tx`${name} hat eine Buchungsanfrage gestellt.`;
              })()}
            </HeroBanner>
          ) : ausstehend.length > 0 ? (
            <HeroBanner
              icon={<IconAlertCircle size={18} />}
              action={{
                label: tx('Bestätigen'),
                onClick: () => advanceBuchung(ausstehend[0].record_id, 'bestaetigt', ausstehend[0].fields.buchungsstatus),
              }}
            >
              {(() => {
                const e = enrichedBuchungsverwaltung.find(e => e.record_id === ausstehend[0].record_id);
                const n = namen(ausstehend.map(b => enrichedBuchungsverwaltung.find(e => e.record_id === b.record_id)?.gastName ?? ''));
                return ausstehend.length === 1
                  ? tx`Buchung von ${e?.gastName ?? tx('Gast')} ist noch unbestätigt — Anreise ${formatDate(ausstehend[0].fields.anreise)}.`
                  : tx`${n}: ${ausstehend.length} Buchungen sind noch unbestätigt.`;
              })()}
            </HeroBanner>
          ) : undefined
        }
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Heute anreisend')}
              value={anreisenHeute.length}
              icon={<IconArrowRight size={16} />}
              tone={anreisenHeute.length > 0 ? 'primary' : 'default'}
              onClick={() => setFilterMode(f => f === 'anreise' ? null : 'anreise')}
              active={filterMode === 'anreise'}
            />
            <StatStripItem
              title={tx('Heute abreisend')}
              value={abreisenHeute.length}
              icon={<IconCalendar size={16} />}
              tone={abreisenHeute.length > 0 ? 'warning' : 'default'}
              onClick={() => setFilterMode(f => f === 'abreise' ? null : 'abreise')}
              active={filterMode === 'abreise'}
            />
            <StatStripItem
              title={tx('Eingecheckt')}
              value={currentlyOccupied.length}
              icon={<IconBed size={16} />}
              tone={currentlyOccupied.length > 0 ? 'success' : 'default'}
            />
            <StatStripItem
              title={tx('Offene Anfragen')}
              value={pendingAnfragen.length}
              icon={<IconUsers size={16} />}
              tone={pendingAnfragen.length > 0 ? 'destructive' : 'default'}
              onClick={() => crud.buchungsanfragen.openCreate({})}
            />
          </StatStrip>
        }
        primary={
          <ResourceTimeline
            events={events}
            groups={groups}
            axis="day"
            defaultRange="2weeks"
            defaultDate={clock}
            locale={dateFnsLocale()}
            onEventClick={ev => {
              const rid = buchungIdOf(ev.id);
              const rec = buchungsverwaltung.find(b => b.record_id === rid);
              if (rec) crud.buchungsverwaltung.openDetail(rec);
            }}
            onEventDrop={handleEventDrop}
            onEventResize={handleEventResize}
            onRangeCreate={(start, end, group) => {
              crud.buchungsverwaltung.openCreate({
                anreise: format(start, 'yyyy-MM-dd'),
                abreise: format(end, 'yyyy-MM-dd'),
                zimmer: group ? createRecordUrl(APP_IDS.ZIMMERVERWALTUNG, group) : undefined,
                buchungsstatus: 'bestaetigt',
              });
            }}
            onEmptyClick={(date, group) => {
              crud.buchungsverwaltung.openCreate({
                anreise: format(date, 'yyyy-MM-dd'),
                zimmer: group ? createRecordUrl(APP_IDS.ZIMMERVERWALTUNG, group) : undefined,
                buchungsstatus: 'bestaetigt',
              });
            }}
            renderGroupHeader={group => {
              const zimmer = zimmerverwaltung.find(z => z.record_id === group.key);
              const occ = occupancyByRoom.get(group.key) ?? 0;
              return (
                <div className="flex w-full flex-col gap-0.5">
                  <span className="truncate text-sm font-medium text-foreground">
                    {zimmer?.fields.zimmernummer ?? ''} {zimmer?.fields.bezeichnung ?? ''}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-muted-foreground">{occ}%</span>
                    <div className="h-1 flex-1 overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-primary/60 transition-all"
                        style={{ width: `${occ}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            }}
          />
        }
        aside={
          <>
            <WorkList
              title={tx('Heute anreisend')}
              items={anreisenItems}
              onItemClick={id => {
                const rec = buchungsverwaltung.find(b => b.record_id === id);
                if (rec) crud.buchungsverwaltung.openDetail(rec);
              }}
              empty={{
                text: tx('Keine Anreisen heute — nächste Anreise planmäßig morgen.'),
                action: { label: tx('Neue Buchung'), onClick: () => crud.buchungsverwaltung.openCreate({ anreise: today, buchungsstatus: 'bestaetigt' }) },
              }}
            />
            <WorkList
              title={tx('Heute abreisend')}
              items={abreisenItems.length > 0 ? abreisenItems : anfragenItems}
              onItemClick={id => {
                const buchung = buchungsverwaltung.find(b => b.record_id === id);
                if (buchung) { crud.buchungsverwaltung.openDetail(buchung); return; }
                const anfrage = buchungsanfragen.find(a => a.record_id === id);
                if (anfrage) crud.buchungsanfragen.openDetail(anfrage);
              }}
              empty={
                abreisenItems.length === 0
                  ? {
                      text: tx('Keine Abreisen und keine offenen Anfragen heute.'),
                      action: { label: tx('Buchungsanfrage anlegen'), onClick: () => crud.buchungsanfragen.openCreate({}) },
                    }
                  : { text: tx('Alle Gäste eingecheckt.') }
              }
            />
          </>
        }
      />

      {crud.surfaces}
    </div>
  );
}
