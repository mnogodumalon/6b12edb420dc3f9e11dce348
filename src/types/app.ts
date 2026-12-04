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
/** A geo value as the REST API takes it on WRITE: `info` is required there
 *  (400 illegal_field_value "must contain the key 'info'" without it). A point
 *  nobody named — the device's position, a map click — is named by its
 *  coordinates. Every write path calls this (service, public client); anything
 *  that is not a point passes through untouched. */
export function geoForWire(v: unknown): unknown {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
  const g = v as { lat?: unknown; long?: unknown; info?: unknown };
  if (typeof g.lat !== 'number' || typeof g.long !== 'number') return v;
  if (typeof g.info === 'string' && g.info.trim()) return v;
  return { ...g, info: `${g.lat.toFixed(5)}, ${g.long.toFixed(5)}` };
}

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

export interface BaumeisterUndArchitekten {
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
    lebensdaten?: string;
    notiz?: string;
  };
}

export interface Denkmalobjekte {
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
    fuehrendes_objekt?: RecordUrl; // applookup -> URL zu 'Denkmalobjekte' Record
    objektname?: string;
    art?: LookupValue;
    epoche?: string;
    gemeinde?: string;
    standort?: string;
    geopos?: GeoLocation; // { lat, long, info }
    foto?: string;
    baumeister_architekten?: RecordUrl[];
    wikipedia_link?: string;
    letzte_pruefung?: string; // Format: YYYY-MM-DD oder ISO String
    privatbesitz?: boolean;
    eigentuemer_zustimmung?: boolean;
  };
}

export const APP_IDS = {
  BAUMEISTER_UND_ARCHITEKTEN: '6b12eda5e8526df8811c4cc8',
  DENKMALOBJEKTE: '6b12eda85a4dcb6b7315f777',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'denkmalobjekte': {
    art: [{ key: "baudenkmal", get label() { return lookupLabel('denkmalobjekte', 'art', "baudenkmal") ?? "Baudenkmal"; } }, { key: "wegkreuz", get label() { return lookupLabel('denkmalobjekte', 'art', "wegkreuz") ?? "Wegkreuz"; } }, { key: "grenzstein", get label() { return lookupLabel('denkmalobjekte', 'art', "grenzstein") ?? "Grenzstein"; } }, { key: "sonstiges", get label() { return lookupLabel('denkmalobjekte', 'art', "sonstiges") ?? "Sonstiges"; } }],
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
  'baumeister_und_architekten': {
    'vorname': 'string/text',
    'nachname': 'string/text',
    'lebensdaten': 'string/text',
    'notiz': 'string/textarea',
  },
  'denkmalobjekte': {
    'fuehrendes_objekt': 'applookup/select',
    'objektname': 'string/text',
    'art': 'lookup/select',
    'epoche': 'lookup/choice',
    'gemeinde': 'string/text',
    'standort': 'string/textarea',
    'geopos': 'geo',
    'foto': 'file',
    'baumeister_architekten': 'multipleapplookup/select',
    'wikipedia_link': 'string/url',
    'letzte_pruefung': 'date/datetimeminute',
    'privatbesitz': 'bool',
    'eigentuemer_zustimmung': 'bool',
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
export type CreateBaumeisterUndArchitekten = StripLookup<BaumeisterUndArchitekten['fields']>;
export type CreateDenkmalobjekte = StripLookup<Denkmalobjekte['fields']>;