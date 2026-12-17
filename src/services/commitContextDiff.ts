/**
 * commitContextDiff.ts
 *
 * App fix 8 (owner ruling, 2026-12-16): the customer and item data a Draft captured when it
 * was created (contextSnapshot) are compared with the Job as it is at Commit. When they
 * differ, the user chooses, field by field, which value goes on the certificate: no silent
 * refresh, no silent keep. Commit refuses while a difference has no choice.
 *
 * Only the fields commit did NOT already re-read from the Job are compared here (the
 * certificate number, dates, method, Serial / ID / Accessory, resolution, unit, Received
 * Date and Staff are already taken from the Job at commit by earlier phases).
 * Pure: no Firebase, no React.
 */
import type { Job, RecordContextSnapshot } from '../types';

export type ContextGroup = 'job' | 'item';
export type ContextSource = 'draft' | 'job';

export interface ContextField {
  group: ContextGroup;
  key: string;
  label: string;
}

export const COMPARED_CONTEXT_FIELDS: readonly ContextField[] = [
  { group: 'job', key: 'customerName', label: 'Customer name' },
  { group: 'job', key: 'customerAddress', label: 'Customer address' },
  { group: 'job', key: 'customerContact', label: 'Customer contact' },
  { group: 'job', key: 'customerEmail', label: 'Customer e-mail' },
  { group: 'job', key: 'customerPhone', label: 'Customer phone' },
  { group: 'item', key: 'name', label: 'Instrument name' },
  { group: 'item', key: 'manufacturer', label: 'Manufacturer' },
  { group: 'item', key: 'model', label: 'Model' },
  { group: 'item', key: 'machineLocation', label: 'Machine location' },
];

export interface ContextDifference extends ContextField {
  /** `${group}.${key}`, the key of its choice. */
  id: string;
  draftValue: string;
  jobValue: string;
}

/** Choices keyed by ContextDifference.id. */
export type ContextChoices = Record<string, ContextSource>;

const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const same = (a: string, b: string): boolean => a.trim() === b.trim();

type JobItem = NonNullable<Job['equipment']>[number];

/** Every compared field whose Draft value and Job value differ (spaces at the ends ignored). */
export function contextDifferences(
  snapshot: Pick<RecordContextSnapshot, 'job' | 'item'> | null | undefined,
  job: Job,
  item: JobItem,
): ContextDifference[] {
  const out: ContextDifference[] = [];
  for (const field of COMPARED_CONTEXT_FIELDS) {
    const draftValue = text((snapshot?.[field.group] as Record<string, unknown> | undefined)?.[field.key]);
    const jobValue = text(((field.group === 'job' ? job : item) as unknown as Record<string, unknown>)[field.key]);
    if (!same(draftValue, jobValue)) out.push({ ...field, id: `${field.group}.${field.key}`, draftValue, jobValue });
  }
  return out;
}

/** The differences that have no choice yet. */
export function unchosenDifferences(differences: readonly ContextDifference[], choices: ContextChoices | undefined): ContextDifference[] {
  return differences.filter((d) => choices?.[d.id] !== 'draft' && choices?.[d.id] !== 'job');
}

/** The value of each difference as chosen, grouped for the contextSnapshot write. */
export function chosenContextValues(
  differences: readonly ContextDifference[],
  choices: ContextChoices,
): { job: Record<string, string>; item: Record<string, string> } {
  const out = { job: {} as Record<string, string>, item: {} as Record<string, string> };
  for (const d of differences) {
    out[d.group][d.key] = choices[d.id] === 'job' ? d.jobValue.trim() : d.draftValue;
  }
  return out;
}

/** The issue commit gives while a difference has no choice. */
export function contextChoiceIssue(unchosen: readonly ContextDifference[]): string {
  return (
    `The Job's customer / item data changed after this Draft was made (${unchosen.map((d) => d.label).join(', ')}). ` +
    'Choose which value goes on the certificate for each, then commit again.'
  );
}
