/**
 * The INTERNAL door of the journey port — authenticated, via LivingAppsService.
 * GENERATED: one lister and one creator per entity. Do not edit.
 *
 *   import { servicePort } from '@/services/journeyPort';
 *
 * Intent pages hand this to `useJourneySubmit` and to shared step blocks. It
 * exposes only list · create · ref — the public subset — so a step written
 * against it also runs on a public page. Undo, edit and delete stay on the
 * page itself (LivingAppsService), never inside a shared step.
 */
import { LivingAppsService, createRecordUrl, type RecordQuery } from '@/services/livingAppsService';
import { toWirePayload, type JourneyPort, type JourneyRecord } from '@/lib/journey/port';
import { buildSearchFilter } from '@/lib/journey/search';
import type { EntityKey } from '@/lib/journey/rules';

type RawRecord = { record_id: string; fields: Record<string, unknown>; createdat?: string | null };
type RawMutation = { record_id: string; fields?: Record<string, unknown>; created_at?: string | null };

const listers: Record<EntityKey, () => Promise<RawRecord[]>> = {
  'gaesteverwaltung': () => LivingAppsService.getGaesteverwaltung() as Promise<RawRecord[]>,
  'zimmerverwaltung': () => LivingAppsService.getZimmerverwaltung() as Promise<RawRecord[]>,
  'buchungsverwaltung': () => LivingAppsService.getBuchungsverwaltung() as Promise<RawRecord[]>,
  'buchungsanfragen': () => LivingAppsService.getBuchungsanfragen() as Promise<RawRecord[]>,
};

/** The query/count half — the REST parameters the plain listers never send. */
const queriers: Record<EntityKey, (q: RecordQuery) => Promise<RawRecord[]>> = {
  'gaesteverwaltung': q => LivingAppsService.queryGaesteverwaltung(q) as Promise<RawRecord[]>,
  'zimmerverwaltung': q => LivingAppsService.queryZimmerverwaltung(q) as Promise<RawRecord[]>,
  'buchungsverwaltung': q => LivingAppsService.queryBuchungsverwaltung(q) as Promise<RawRecord[]>,
  'buchungsanfragen': q => LivingAppsService.queryBuchungsanfragen(q) as Promise<RawRecord[]>,
};

const counters: Record<EntityKey, (filter?: string, signal?: AbortSignal) => Promise<number>> = {
  'gaesteverwaltung': (filter, signal) => LivingAppsService.countGaesteverwaltung(filter, signal),
  'zimmerverwaltung': (filter, signal) => LivingAppsService.countZimmerverwaltung(filter, signal),
  'buchungsverwaltung': (filter, signal) => LivingAppsService.countBuchungsverwaltung(filter, signal),
  'buchungsanfragen': (filter, signal) => LivingAppsService.countBuchungsanfragen(filter, signal),
};

const creators: Record<EntityKey, (fields: Record<string, unknown>) => Promise<RawMutation>> = {
  'gaesteverwaltung': fields => LivingAppsService.createGaesteverwaltungEntry(fields as never),
  'zimmerverwaltung': fields => LivingAppsService.createZimmerverwaltungEntry(fields as never),
  'buchungsverwaltung': fields => LivingAppsService.createBuchungsverwaltungEntry(fields as never),
  'buchungsanfragen': fields => LivingAppsService.createBuchungsanfragenEntry(fields as never),
};

function toJourneyRecord(r: RawRecord): JourneyRecord {
  return { id: r.record_id, fields: r.fields ?? {}, createdAt: r.createdat ?? null };
}

export const servicePort: JourneyPort = {
  door: 'internal',
  async list(entity, opts) {
    // No option beyond `limit` means the historic call: load everything, cut
    // locally. Every page written before this existed keeps that behaviour
    // byte for byte — the server path is only taken when someone asks for it.
    const usesQuery = !!opts && (opts.search !== undefined || opts.offset !== undefined
      || opts.orderby !== undefined || opts.fields !== undefined || opts.signal !== undefined);
    if (!usesQuery) {
      const rows = await listers[entity]();
      const limited = opts?.limit ? rows.slice(0, opts.limit) : rows;
      return limited.map(toJourneyRecord);
    }
    const filter = opts.search ? buildSearchFilter(opts.search.query, opts.search.fields) ?? undefined : undefined;
    const rows = await queriers[entity]({
      filter, orderby: opts.orderby, limit: opts.limit, offset: opts.offset, fields: opts.fields, signal: opts.signal,
    });
    return rows.map(toJourneyRecord);
  },
  async count(entity, opts) {
    const filter = opts?.search ? buildSearchFilter(opts.search.query, opts.search.fields) ?? undefined : undefined;
    return counters[entity](filter, opts?.signal);
  },
  async create(entity, values) {
    const r = await creators[entity](toWirePayload(entity, values, servicePort));
    return { id: r.record_id, fields: r.fields ?? {}, createdAt: r.created_at ?? null };
  },
  ref: (appId, recordId) => createRecordUrl(appId, recordId),
};
