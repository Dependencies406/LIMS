/**
 * Phase 68F — the Pop-up Lists an Admin curates in Settings (rulings R33–R37).
 *
 * Pure: no Firebase, no React. Says which lists exist, where each is stored,
 * which register values are candidates for a list, and which of those are
 * not yet in the list (and not hidden).
 *
 * Manufacturers and Models are the SAME collections the Job form and Service
 * Request already read (R35). The other four are new.
 */
import type { InstrumentFields } from './customerInstrumentList';
import type { CustomerEquipmentRow } from './customerEquipmentHistory';
import type { Equipment, ServiceInformation } from '../types';

export type PopupListKey =
  | 'manufacturers'
  | 'models'
  | 'equipmentName'
  | 'equipmentType'
  | 'softwareName'
  | 'softwareVersion';

export interface PopupListDef {
  key: PopupListKey;
  /** Tab label (R34). */
  label: string;
  /** Singular wording used in the list's buttons and messages. */
  itemLabel: string;
  /** Firestore collection holding `{ name, createdAt, updatedAt }` documents. */
  collection: string;
  /** The instrument field whose values are candidates for this list. */
  field: keyof InstrumentFields;
  /** True when rows built from old jobs are candidates too (R36: manufacturer / model only). */
  fromJobRows: boolean;
}

export const POPUP_LISTS: PopupListDef[] = [
  { key: 'manufacturers', label: 'Manufacturers', itemLabel: 'Manufacturer', collection: 'manufacturerList', field: 'manufacturer', fromJobRows: true },
  { key: 'models', label: 'Models', itemLabel: 'Model', collection: 'modelList', field: 'model', fromJobRows: true },
  { key: 'equipmentName', label: 'Machine/Equipment Name', itemLabel: 'Machine/Equipment Name', collection: 'equipmentNameList', field: 'name', fromJobRows: false },
  { key: 'equipmentType', label: 'Type', itemLabel: 'Type', collection: 'equipmentTypeList', field: 'type', fromJobRows: false },
  { key: 'softwareName', label: 'Software Name', itemLabel: 'Software Name', collection: 'softwareNameList', field: 'softwareName', fromJobRows: false },
  { key: 'softwareVersion', label: 'Software Version', itemLabel: 'Software Version', collection: 'softwareVersionList', field: 'softwareVersion', fromJobRows: false },
];

export function getPopupList(key: PopupListKey): PopupListDef {
  const def = POPUP_LISTS.find((l) => l.key === key);
  if (!def) throw new Error(`Unknown pop-up list: ${key}`);
  return def;
}

/** Job-row fields that can feed a list. A row's equipmentName is the calibration type, never a candidate. */
type RowCandidateField = 'manufacturer' | 'model';

/**
 * Raw candidate values for a list, in the order seen: saved instruments first,
 * then (manufacturer / model only) rows built from old jobs. Not trimmed,
 * de-duplicated or filtered — findUnlistedValues does that.
 */
export function popupCandidates(
  listKey: PopupListKey,
  instruments: ReadonlyArray<Partial<InstrumentFields>>,
  rows: ReadonlyArray<Partial<Pick<CustomerEquipmentRow, RowCandidateField>>>
): string[] {
  const def = getPopupList(listKey);
  const out: string[] = [];
  for (const inst of instruments) {
    const v = inst[def.field];
    if (typeof v === 'string') out.push(v);
  }
  if (def.fromJobRows) {
    const rowField = def.field as RowCandidateField;
    for (const r of rows) {
      const v = r[rowField];
      if (typeof v === 'string') out.push(v);
    }
  }
  return out;
}

// ── Phase 70A — lists whose found values come from jobs (rulings R3, R7, R10) ──

export type JobPopupListKey = 'unit' | 'accessories' | 'socRequirement' | 'decisionRule';

export interface JobPopupListDef {
  key: JobPopupListKey;
  /** Tab label. */
  label: string;
  /** Singular wording used in the list's buttons and messages. */
  itemLabel: string;
  /** Firestore collection holding `{ name, createdAt, updatedAt }` documents. */
  collection: string;
  /** True when entries may span several lines (R10): add / edit in a multi-line box, shown with line breaks. */
  multiline: boolean;
}

export const JOB_POPUP_LISTS: JobPopupListDef[] = [
  { key: 'unit', label: 'Unit', itemLabel: 'Unit', collection: 'unitList', multiline: false },
  { key: 'accessories', label: 'Accessories', itemLabel: 'Accessories', collection: 'accessoriesList', multiline: false },
  { key: 'socRequirement', label: 'SoC requirements', itemLabel: 'SoC requirement', collection: 'socRequirementList', multiline: true },
  { key: 'decisionRule', label: 'Decision rule', itemLabel: 'Decision rule', collection: 'decisionRuleList', multiline: true },
];

/** True for a Phase 70A job list (its values are found in jobs, not in the Register). */
export function isJobPopupList(def: PopupListDef | JobPopupListDef): def is JobPopupListDef {
  return 'multiline' in def;
}

/** The job fields jobPopupCandidates reads. A full `Job` fits. */
export interface JobPopupSource {
  equipment?: ReadonlyArray<Partial<Pick<Equipment, 'unit' | 'accessories'>> | null | undefined> | null;
  serviceInformation?: Partial<Pick<ServiceInformation, 'statementOfConformityRequirements' | 'decisionRule'>> | null;
}

/**
 * Raw candidate values for a job list, in the order seen: Unit / Accessories
 * from every equipment item of every job; SoC requirements / Decision rule
 * from each job's service information. Strings only, as typed (line breaks
 * kept) — findUnlistedValues trims, merges and drops empties.
 */
export function jobPopupCandidates(
  listKey: JobPopupListKey,
  jobs: ReadonlyArray<JobPopupSource | null | undefined>
): string[] {
  const out: string[] = [];
  const push = (v: unknown) => {
    if (typeof v === 'string') out.push(v);
  };
  for (const job of jobs) {
    if (!job) continue;
    if (listKey === 'unit' || listKey === 'accessories') {
      if (!Array.isArray(job.equipment)) continue;
      for (const item of job.equipment) {
        if (item) push(item[listKey]);
      }
    } else {
      const info = job.serviceInformation;
      if (!info) continue;
      push(listKey === 'socRequirement' ? info.statementOfConformityRequirements : info.decisionRule);
    }
  }
  return out;
}

/**
 * A list's item label for use mid-sentence: lower case, except words with a
 * capital after a small letter (e.g. "SoC"), which keep their capitals.
 * "Software Name" → "software name"; "SoC requirement" → "SoC requirement".
 */
export function itemLabelInSentence(itemLabel: string): string {
  return itemLabel
    .split(' ')
    .map((word) => (/[a-z][A-Z]/.test(word) ? word : word.toLowerCase()))
    .join(' ');
}

/** The comparison key: outer spaces removed, case ignored. */
export function popupValueKey(value: string): string {
  return value.trim().toLowerCase();
}

/**
 * Candidates that are not in the list and not hidden, compared ignoring case
 * and outer spaces. Spellings that differ only that way are one entry (the
 * first seen, trimmed). Empty values are dropped. Sorted A–Z.
 */
export function findUnlistedValues(
  candidates: ReadonlyArray<string>,
  listNames: ReadonlyArray<string>,
  hiddenValues: ReadonlyArray<string>
): string[] {
  const excluded = new Set<string>();
  for (const n of listNames) excluded.add(popupValueKey(n));
  for (const h of hiddenValues) excluded.add(popupValueKey(h));

  const seen = new Set<string>();
  const out: string[] = [];
  for (const c of candidates) {
    if (typeof c !== 'string') continue;
    const trimmed = c.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (excluded.has(key) || seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out.sort((a, b) => a.localeCompare(b));
}
