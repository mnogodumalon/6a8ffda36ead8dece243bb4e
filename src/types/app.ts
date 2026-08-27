import { lookupLabel } from '@/i18n';

// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
/** A raw record URL (applookup reference). NEVER render this directly
 *  in JSX — it is a URL, not a display value. Show the enriched `*Name`
 *  field or resolve it via the entity map instead. Assignable to/from
 *  string everywhere; the `& {}` keeps the alias NAME visible in tsc
 *  error messages (a plain primitive alias gets normalized away). */
export type RecordUrl = string & {};
export type GeoLocation = { lat: number; long: number; info?: string };

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface Gaesteverwaltung {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    vorname?: string;
    nachname?: string;
    email?: string;
    telefon?: string;
    strasse?: string;
    hausnummer?: string;
    plz?: string;
    ort?: string;
    notizen?: string;
  };
}

export interface Zimmerverwaltung {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    zimmernummer?: string;
    bezeichnung?: string;
    zimmertyp?: LookupValue;
    max_personen?: number;
    preis_pro_nacht?: number;
    beschreibung?: string;
  };
}

export interface Buchungsverwaltung {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    gast?: RecordUrl; // applookup -> URL zu 'Gaesteverwaltung' Record
    zimmer?: RecordUrl; // applookup -> URL zu 'Zimmerverwaltung' Record
    anreise?: string; // Format: YYYY-MM-DD oder ISO String
    abreise?: string; // Format: YYYY-MM-DD oder ISO String
    anzahl_personen?: number;
    buchungsstatus?: LookupValue;
    anreise_heute?: boolean;
    abreise_heute?: boolean;
    buchungsnotizen?: string;
  };
}

export interface Buchungsanfragen {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    anfrage_vorname?: string;
    anfrage_nachname?: string;
    anfrage_email?: string;
    anfrage_telefon?: string;
    anfrage_personen?: number;
    anfrage_anreise?: string; // Format: YYYY-MM-DD oder ISO String
    anfrage_abreise?: string; // Format: YYYY-MM-DD oder ISO String
    anfrage_zimmertyp?: LookupValue;
    anfrage_nachricht?: string;
  };
}

export const APP_IDS = {
  GAESTEVERWALTUNG: '6a8ffd817326b30645e3d99e',
  ZIMMERVERWALTUNG: '6a8ffd857b317e2dcce8ccdd',
  BUCHUNGSVERWALTUNG: '6a8ffd86af0046ca95dcd83c',
  BUCHUNGSANFRAGEN: '6a8ffd86f9fac14cb6636c55',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'zimmerverwaltung': {
    zimmertyp: [{ key: "einzelzimmer", get label() { return lookupLabel('zimmerverwaltung', 'zimmertyp', "einzelzimmer") ?? "Einzelzimmer"; } }, { key: "doppelzimmer", get label() { return lookupLabel('zimmerverwaltung', 'zimmertyp', "doppelzimmer") ?? "Doppelzimmer"; } }, { key: "familienzimmer", get label() { return lookupLabel('zimmerverwaltung', 'zimmertyp', "familienzimmer") ?? "Familienzimmer"; } }, { key: "suite", get label() { return lookupLabel('zimmerverwaltung', 'zimmertyp', "suite") ?? "Suite"; } }],
  },
  'buchungsverwaltung': {
    buchungsstatus: [{ key: "ausstehend", get label() { return lookupLabel('buchungsverwaltung', 'buchungsstatus', "ausstehend") ?? "Ausstehend"; } }, { key: "storniert", get label() { return lookupLabel('buchungsverwaltung', 'buchungsstatus', "storniert") ?? "Storniert"; } }, { key: "eingecheckt", get label() { return lookupLabel('buchungsverwaltung', 'buchungsstatus', "eingecheckt") ?? "Eingecheckt"; } }, { key: "ausgecheckt", get label() { return lookupLabel('buchungsverwaltung', 'buchungsstatus', "ausgecheckt") ?? "Ausgecheckt"; } }, { key: "bestaetigt", get label() { return lookupLabel('buchungsverwaltung', 'buchungsstatus', "bestaetigt") ?? "Bestätigt"; } }],
  },
  'buchungsanfragen': {
    anfrage_zimmertyp: [{ key: "einzelzimmer", get label() { return lookupLabel('buchungsanfragen', 'anfrage_zimmertyp', "einzelzimmer") ?? "Einzelzimmer"; } }, { key: "doppelzimmer", get label() { return lookupLabel('buchungsanfragen', 'anfrage_zimmertyp', "doppelzimmer") ?? "Doppelzimmer"; } }, { key: "familienzimmer", get label() { return lookupLabel('buchungsanfragen', 'anfrage_zimmertyp', "familienzimmer") ?? "Familienzimmer"; } }, { key: "suite", get label() { return lookupLabel('buchungsanfragen', 'anfrage_zimmertyp', "suite") ?? "Suite"; } }, { key: "keine_praeferenz", get label() { return lookupLabel('buchungsanfragen', 'anfrage_zimmertyp', "keine_praeferenz") ?? "Keine Präferenz"; } }],
  },
};

// Optimistic LookupValue writes: never re-type a label — resolve the schema
// option instead (its label is a locale-aware getter; falls back to the key).
// WRONG: status: { key: 'offen', label: 'Offen' }   (frozen in one language)
// RIGHT: status: lookupOption('<appKey>', 'status', 'offen')
export function lookupOption(app: string, field: string, key: string): LookupValue {
  return LOOKUP_OPTIONS[app]?.[field]?.find(o => o.key === key) ?? { key, label: key };
}

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'gaesteverwaltung': {
    'vorname': 'string/text',
    'nachname': 'string/text',
    'email': 'string/email',
    'telefon': 'string/tel',
    'strasse': 'string/text',
    'hausnummer': 'string/text',
    'plz': 'string/text',
    'ort': 'string/text',
    'notizen': 'string/textarea',
  },
  'zimmerverwaltung': {
    'zimmernummer': 'string/text',
    'bezeichnung': 'string/text',
    'zimmertyp': 'lookup/select',
    'max_personen': 'number',
    'preis_pro_nacht': 'number',
    'beschreibung': 'string/textarea',
  },
  'buchungsverwaltung': {
    'gast': 'applookup/select',
    'zimmer': 'applookup/select',
    'anreise': 'date/date',
    'abreise': 'date/date',
    'anzahl_personen': 'number',
    'buchungsstatus': 'lookup/select',
    'anreise_heute': 'bool',
    'abreise_heute': 'bool',
    'buchungsnotizen': 'string/textarea',
  },
  'buchungsanfragen': {
    'anfrage_vorname': 'string/text',
    'anfrage_nachname': 'string/text',
    'anfrage_email': 'string/email',
    'anfrage_telefon': 'string/tel',
    'anfrage_personen': 'number',
    'anfrage_anreise': 'date/date',
    'anfrage_abreise': 'date/date',
    'anfrage_zimmertyp': 'lookup/select',
    'anfrage_nachricht': 'string/textarea',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateGaesteverwaltung = StripLookup<Gaesteverwaltung['fields']>;
export type CreateZimmerverwaltung = StripLookup<Zimmerverwaltung['fields']>;
export type CreateBuchungsverwaltung = StripLookup<Buchungsverwaltung['fields']>;
export type CreateBuchungsanfragen = StripLookup<Buchungsanfragen['fields']>;