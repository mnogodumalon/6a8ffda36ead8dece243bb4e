import type { Buchungsverwaltung } from './app';

export type EnrichedBuchungsverwaltung = Buchungsverwaltung & {
  gastName: string;
  zimmerName: string;
};
