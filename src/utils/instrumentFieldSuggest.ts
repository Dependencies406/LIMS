/**
 * Phase 68G — which pop-up each instrument form field shows (R32, R38–R40).
 *
 * Pure: no Firebase, no React.
 * - Name, Manufacturer, Model, Type, Software name, Software version read the
 *   Pop-up List whose `field` they are (POPUP_LISTS, Phase 68F).
 * - Location is not a Pop-up List (R38): it offers the Locations of this
 *   customer's instruments — saved ones and ones known only from old jobs (R40).
 * - Dossier No., Serial No., Asset Tag/ID have no pop-up.
 * Pop-ups only suggest; any text can still be typed (R39).
 */
import { POPUP_LISTS } from '../services/popupLists';
import type { InstrumentFields, InstrumentListItem } from '../services/customerInstrumentList';

export type InstrumentFieldKey = keyof InstrumentFields;

/** Field → the Firestore collection of its Pop-up List. Fields without a list are absent. */
export const SUGGEST_LIST_FIELD: Readonly<Partial<Record<InstrumentFieldKey, string>>> = Object.freeze(
  Object.fromEntries(POPUP_LISTS.map((l) => [l.field, l.collection])) as Partial<Record<InstrumentFieldKey, string>>
);

/** The field whose pop-up shows the customer's own Locations (R38). */
export const LOCATION_FIELD: InstrumentFieldKey = 'location';

/** Names per list field, as loaded (a list not loaded or failed is missing or []). */
export type PopupNames = Partial<Record<InstrumentFieldKey, string[]>>;

const NONE: string[] = [];

/**
 * Distinct Locations of the given instruments (`display.location`): trimmed,
 * empties dropped, one per spelling ignoring case (the first seen), sorted A–Z.
 */
export function locationChoices(items: ReadonlyArray<Pick<InstrumentListItem, 'display'>>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const v = item.display?.location;
    if (typeof v !== 'string') continue;
    const t = v.trim();
    if (!t) continue;
    const key = t.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(t);
  }
  return out.sort((a, b) => a.localeCompare(b));
}

/**
 * Names containing the typed text, ignoring case — the same matching as the
 * Job form's Manufacturer / Model boxes (JobModal filterMasterListByQuery).
 */
export function filterSuggestions(names: string[], query: string, max = 25): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return names.filter((n) => n.toLowerCase().includes(q)).slice(0, max);
}

/** The names a field's pop-up draws from: its list, the Locations, or none. */
export function suggestionsFor(field: InstrumentFieldKey, names: PopupNames, locations: string[]): string[] {
  if (field === LOCATION_FIELD) return locations;
  if (!SUGGEST_LIST_FIELD[field]) return NONE;
  return names[field] ?? NONE;
}
