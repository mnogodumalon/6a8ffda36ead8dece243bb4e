/**
 * Field rules — GENERATED from the app metadata. Do not edit.
 *
 * The mechanical truth about every field: what kind it is, whether the
 * platform's base view marks it required, which lookup keys exist, where an
 * applookup points, what the label is. `useStepForm` validates against these
 * rules and phrases its messages with the real labels; `toWirePayload` uses
 * them to shape the create payload; `SHAPES` tells a page which input FORM
 * fits the data (a date pair wants a calendar, not two fields) — it is a
 * signal, not a gate.
 */
import { appLabel, fieldLabel, lookupLabel } from '@/i18n';
import { LOOKUP_OPTIONS } from '@/types/app';

export type EntityKey = 'gaesteverwaltung' | 'zimmerverwaltung' | 'buchungsverwaltung' | 'buchungsanfragen';

export type FieldKind =
  | 'text'
  | 'textarea'
  | 'email'
  | 'tel'
  | 'url'
  | 'number'
  | 'bool'
  | 'date'
  | 'datetime'
  | 'lookup'
  | 'multilookup'
  | 'record'
  | 'multirecord'
  | 'file'
  | 'geo';

export interface FieldRule {
  key: string;
  fulltype: string;
  kind: FieldKind;
  /** From the app's base view. A public page may override this per field. */
  required: boolean;
  /** Build-time label — `labelOf()` prefers the runtime i18n bundle. */
  label: string;
  /** Whether a journey may write it (`file` is upload-only, never via a journey). */
  writable: boolean;
  maxLength?: number;
  /** lookup / multilookup: the ONLY valid write values. */
  options?: string[];
  /** record / multirecord: the target app (always) and its entity key (when inside this appgroup). */
  targetAppId?: string;
  targetEntity?: EntityKey;
  format?: 'currency';
  /** HTML autocomplete token derived from the field name (given-name, email, tel, …). */
  autoComplete?: string;
}

export interface EntityInfo {
  key: EntityKey;
  appId: string;
  label: string;
  /** PascalCase plural — `get<pascal>()` on the service. */
  pascal: string;
  /** The single-record suffix — `create<single>()` on the service. */
  single: string;
}

/** Input-form signals per entity: which data shape each field (pair) has.
 *  `range`  — two date fields that form a stay/period → AvailabilityRangePicker
 *  `choice` — a lookup with few options → ChoiceGroup pills instead of a select
 *  `record` — an applookup → EntitySelectStep with search, never a raw id field
 *  `stock`  — a quantity that has a stock/capacity counterpart → show it, warn on overshoot */
export type Shape =
  | { kind: 'range'; from: string; to: string }
  | { kind: 'choice'; field: string; count: number }
  | { kind: 'record'; field: string; targetEntity?: EntityKey }
  | { kind: 'stock'; field: string };

export const ENTITIES: Record<EntityKey, EntityInfo> = {
  "gaesteverwaltung": {
    "key": "gaesteverwaltung",
    "appId": "6a8ffd817326b30645e3d99e",
    "label": "Gästeverwaltung",
    "pascal": "Gaesteverwaltung",
    "single": "GaesteverwaltungEntry"
  },
  "zimmerverwaltung": {
    "key": "zimmerverwaltung",
    "appId": "6a8ffd857b317e2dcce8ccdd",
    "label": "Zimmerverwaltung",
    "pascal": "Zimmerverwaltung",
    "single": "ZimmerverwaltungEntry"
  },
  "buchungsverwaltung": {
    "key": "buchungsverwaltung",
    "appId": "6a8ffd86af0046ca95dcd83c",
    "label": "Buchungsverwaltung",
    "pascal": "Buchungsverwaltung",
    "single": "BuchungsverwaltungEntry"
  },
  "buchungsanfragen": {
    "key": "buchungsanfragen",
    "appId": "6a8ffd86f9fac14cb6636c55",
    "label": "Buchungsanfragen",
    "pascal": "Buchungsanfragen",
    "single": "BuchungsanfragenEntry"
  }
};

export const FIELD_RULES: Record<EntityKey, Record<string, FieldRule>> = {
  "gaesteverwaltung": {
    "vorname": {
      "key": "vorname",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Vorname",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "given-name"
    },
    "nachname": {
      "key": "nachname",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Nachname",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "family-name"
    },
    "email": {
      "key": "email",
      "fulltype": "string/email",
      "kind": "email",
      "required": false,
      "label": "E-Mail-Adresse",
      "writable": true,
      "autoComplete": "email"
    },
    "telefon": {
      "key": "telefon",
      "fulltype": "string/tel",
      "kind": "tel",
      "required": false,
      "label": "Telefon",
      "writable": true,
      "autoComplete": "tel"
    },
    "strasse": {
      "key": "strasse",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Straße",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "address-line1"
    },
    "hausnummer": {
      "key": "hausnummer",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Hausnummer",
      "writable": true,
      "maxLength": 4000
    },
    "plz": {
      "key": "plz",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Postleitzahl",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "postal-code"
    },
    "ort": {
      "key": "ort",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Ort",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "address-level2"
    },
    "notizen": {
      "key": "notizen",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Notizen zum Gast",
      "writable": true
    }
  },
  "zimmerverwaltung": {
    "zimmernummer": {
      "key": "zimmernummer",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Zimmernummer",
      "writable": true,
      "maxLength": 4000
    },
    "bezeichnung": {
      "key": "bezeichnung",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Zimmerbezeichnung",
      "writable": true,
      "maxLength": 4000
    },
    "zimmertyp": {
      "key": "zimmertyp",
      "fulltype": "lookup/select",
      "kind": "lookup",
      "required": true,
      "label": "Zimmertyp",
      "writable": true,
      "options": [
        "einzelzimmer",
        "doppelzimmer",
        "familienzimmer",
        "suite"
      ]
    },
    "max_personen": {
      "key": "max_personen",
      "fulltype": "number",
      "kind": "number",
      "required": true,
      "label": "Maximale Personenanzahl",
      "writable": true
    },
    "preis_pro_nacht": {
      "key": "preis_pro_nacht",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Preis pro Nacht (€)",
      "writable": true,
      "format": "currency"
    },
    "beschreibung": {
      "key": "beschreibung",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Zimmerbeschreibung",
      "writable": true
    }
  },
  "buchungsverwaltung": {
    "gast": {
      "key": "gast",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Gast",
      "writable": true,
      "targetAppId": "6a8ffd817326b30645e3d99e",
      "targetEntity": "gaesteverwaltung"
    },
    "zimmer": {
      "key": "zimmer",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Zimmer",
      "writable": true,
      "targetAppId": "6a8ffd857b317e2dcce8ccdd",
      "targetEntity": "zimmerverwaltung"
    },
    "anreise": {
      "key": "anreise",
      "fulltype": "date/date",
      "kind": "date",
      "required": true,
      "label": "Anreisedatum",
      "writable": true
    },
    "abreise": {
      "key": "abreise",
      "fulltype": "date/date",
      "kind": "date",
      "required": true,
      "label": "Abreisedatum",
      "writable": true
    },
    "anzahl_personen": {
      "key": "anzahl_personen",
      "fulltype": "number",
      "kind": "number",
      "required": true,
      "label": "Anzahl Personen",
      "writable": true
    },
    "buchungsstatus": {
      "key": "buchungsstatus",
      "fulltype": "lookup/select",
      "kind": "lookup",
      "required": true,
      "label": "Buchungsstatus",
      "writable": true,
      "options": [
        "ausstehend",
        "storniert",
        "eingecheckt",
        "ausgecheckt",
        "bestaetigt"
      ]
    },
    "anreise_heute": {
      "key": "anreise_heute",
      "fulltype": "bool",
      "kind": "bool",
      "required": false,
      "label": "Reist heute an",
      "writable": true
    },
    "abreise_heute": {
      "key": "abreise_heute",
      "fulltype": "bool",
      "kind": "bool",
      "required": false,
      "label": "Reist heute ab",
      "writable": true
    },
    "buchungsnotizen": {
      "key": "buchungsnotizen",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Notizen zur Buchung",
      "writable": true
    }
  },
  "buchungsanfragen": {
    "anfrage_vorname": {
      "key": "anfrage_vorname",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Vorname",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "given-name"
    },
    "anfrage_nachname": {
      "key": "anfrage_nachname",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Nachname",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "family-name"
    },
    "anfrage_email": {
      "key": "anfrage_email",
      "fulltype": "string/email",
      "kind": "email",
      "required": true,
      "label": "E-Mail-Adresse",
      "writable": true,
      "autoComplete": "email"
    },
    "anfrage_telefon": {
      "key": "anfrage_telefon",
      "fulltype": "string/tel",
      "kind": "tel",
      "required": true,
      "label": "Telefon",
      "writable": true,
      "autoComplete": "tel"
    },
    "anfrage_personen": {
      "key": "anfrage_personen",
      "fulltype": "number",
      "kind": "number",
      "required": true,
      "label": "Anzahl Personen",
      "writable": true
    },
    "anfrage_anreise": {
      "key": "anfrage_anreise",
      "fulltype": "date/date",
      "kind": "date",
      "required": true,
      "label": "Gewünschtes Anreisedatum",
      "writable": true
    },
    "anfrage_abreise": {
      "key": "anfrage_abreise",
      "fulltype": "date/date",
      "kind": "date",
      "required": true,
      "label": "Gewünschtes Abreisedatum",
      "writable": true
    },
    "anfrage_zimmertyp": {
      "key": "anfrage_zimmertyp",
      "fulltype": "lookup/select",
      "kind": "lookup",
      "required": false,
      "label": "Gewünschter Zimmertyp",
      "writable": true,
      "options": [
        "einzelzimmer",
        "doppelzimmer",
        "familienzimmer",
        "suite",
        "keine_praeferenz"
      ]
    },
    "anfrage_nachricht": {
      "key": "anfrage_nachricht",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Nachricht / Sonderwünsche",
      "writable": true
    }
  }
};

export const SHAPES: Record<EntityKey, Shape[]> = {
  "gaesteverwaltung": [],
  "zimmerverwaltung": [
    {
      "kind": "choice",
      "field": "zimmertyp",
      "count": 4
    }
  ],
  "buchungsverwaltung": [
    {
      "kind": "range",
      "from": "anreise",
      "to": "abreise"
    },
    {
      "kind": "choice",
      "field": "buchungsstatus",
      "count": 5
    },
    {
      "kind": "record",
      "field": "gast",
      "targetEntity": "gaesteverwaltung"
    },
    {
      "kind": "record",
      "field": "zimmer",
      "targetEntity": "zimmerverwaltung"
    }
  ],
  "buchungsanfragen": [
    {
      "kind": "range",
      "from": "anfrage_anreise",
      "to": "anfrage_abreise"
    },
    {
      "kind": "choice",
      "field": "anfrage_zimmertyp",
      "count": 5
    }
  ]
};

export function ruleOf(entity: EntityKey, key: string): FieldRule | undefined {
  return FIELD_RULES[entity]?.[key];
}

/** The field label as the user sees it — runtime bundle first, generated label second. */
export function labelOf(entity: EntityKey, key: string): string {
  const fromBundle = fieldLabel(entity, key);
  if (fromBundle !== key) return fromBundle;
  return ruleOf(entity, key)?.label ?? key;
}

export function entityLabel(entity: EntityKey): string {
  const fromBundle = appLabel(entity);
  if (fromBundle !== entity) return fromBundle;
  return ENTITIES[entity]?.label ?? entity;
}

/** Lookup options with runtime labels — the only legitimate source of `{key,label}` pairs. */
export function optionsOf(entity: EntityKey, key: string): Array<{ key: string; label: string }> {
  const generated = (LOOKUP_OPTIONS as Record<string, Record<string, Array<{ key: string; label: string }>>>)[entity]?.[key];
  if (generated && generated.length) return generated.map(o => ({ key: o.key, label: o.label }));
  const keys = ruleOf(entity, key)?.options ?? [];
  return keys.map(k => ({ key: k, label: lookupLabel(entity, key, k) ?? k }));
}

export function isEmptyValue(v: unknown): boolean {
  if (v === undefined || v === null) return true;
  if (typeof v === 'string') return v.trim() === '';
  if (Array.isArray(v)) return v.length === 0;
  if (typeof v === 'object' && 'from' in (v as object) && 'to' in (v as object)) {
    const r = v as { from: unknown; to: unknown };
    return isEmptyValue(r.from) && isEmptyValue(r.to);
  }
  return false;
}
