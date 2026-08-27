import type { EnrichedBuchungsverwaltung } from '@/types/enriched';
import type { Buchungsverwaltung, Gaesteverwaltung, Zimmerverwaltung } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface BuchungsverwaltungMaps {
  gaesteverwaltungMap: Map<string, Gaesteverwaltung>;
  zimmerverwaltungMap: Map<string, Zimmerverwaltung>;
}

export function enrichBuchungsverwaltung(
  buchungsverwaltung: Buchungsverwaltung[],
  maps: BuchungsverwaltungMaps
): EnrichedBuchungsverwaltung[] {
  return buchungsverwaltung.map(r => ({
    ...r,
    gastName: resolveDisplay(r.fields.gast, maps.gaesteverwaltungMap, 'vorname', 'nachname'),
    zimmerName: resolveDisplay(r.fields.zimmer, maps.zimmerverwaltungMap, 'zimmernummer'),
  }));
}
