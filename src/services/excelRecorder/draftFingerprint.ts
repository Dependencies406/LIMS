/**
 * draftFingerprint.ts
 *
 * Phase 95B (X3/X12): the fingerprint of a Draft's content, written into an
 * Excel Recorder file at export and onto the Draft (`excelExport`). 95C/95D
 * compare it with the Draft at import: equal means the Draft was not changed
 * since the file was made, so the file may replace its content.
 *
 * Pure: no Firestore, no React, no clock.
 *
 * Only the content an import replaces (X21) takes part — environment, rows,
 * reporting unit, column units, record inputs, directions (rows, reporting
 * unit, UUC overrides, inputs, remark), temperature instrument and record
 * standards. Nothing else (status, ids, contextSnapshot, excelExport, summary,
 * snapshots, timestamps). It is normalised first, so two Drafts the record
 * page treats as the same give the same fingerprint (see
 * `draftContentForFingerprint`).
 */

import type { CalibrationRecord, RecordDirectionData, RecordRow, RecorderTemplate } from '../../types';
import { isRowEmpty } from '../recorderTemplateMockup';
import { sha256HexOf } from '../templateVerification/verificationEvidence';

/** A plain JSON value, as `canonicalJson` writes it. */
type PlainValue = string | number | boolean | null | PlainValue[] | { [key: string]: PlainValue };

/** The `${sectionId}_${columnId}` keys of the template's formula columns (evaluated, never typed). */
function formulaColumnKeys(template: RecorderTemplate): Set<string> {
  const keys = new Set<string>();
  for (const section of template.sections) {
    for (const column of section.columns) {
      if (column.type === 'formula') keys.add(`${section.id}_${column.id}`);
    }
  }
  return keys;
}

function isBlank(value: unknown): boolean {
  return value === null || value === undefined || value === '';
}

/**
 * Rows as the fingerprint sees them: EVERY trailing row that `isRowEmpty`
 * calls empty is dropped (unlike `trimTrailingEmptyRows`, which keeps one, so
 * `[]` and one blank row are the same here); a blank row between two data
 * rows stays. Inside a row, null / undefined / '' cells and formula cells are
 * dropped.
 */
function normaliseRows(template: RecorderTemplate, rows: RecordRow[] | undefined, formulaKeys: Set<string>): PlainValue[] {
  const list = rows ?? [];
  let last = -1;
  for (let i = 0; i < list.length; i++) {
    if (!isRowEmpty(template, list[i])) last = i;
  }
  return list.slice(0, last + 1).map((row) => {
    const out: Record<string, PlainValue> = {};
    for (const [key, value] of Object.entries(row ?? {})) {
      if (formulaKeys.has(key) || isBlank(value)) continue;
      out[key] = value as string | number;
    }
    return out;
  });
}

/** A string map without its '' / absent values; undefined when nothing is left. */
function nonBlankStringMap(map: Record<string, string> | undefined): Record<string, PlainValue> | undefined {
  if (!map) return undefined;
  const out: Record<string, PlainValue> = {};
  for (const [key, value] of Object.entries(map)) {
    if (!isBlank(value)) out[key] = value;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function normaliseDirection(
  template: RecorderTemplate,
  data: RecordDirectionData,
  formulaKeys: Set<string>,
): Record<string, PlainValue> | undefined {
  const out: Record<string, PlainValue> = { rows: normaliseRows(template, data.rows, formulaKeys) };
  if (!isBlank(data.reportUnit)) out.reportUnit = data.reportUnit as string;
  if (!isBlank(data.uucResolution)) out.uucResolution = data.uucResolution as string;
  if (!isBlank(data.uucUnit)) out.uucUnit = data.uucUnit as string;
  const inputs = nonBlankStringMap(data.inputs);
  if (inputs) out.inputs = inputs;
  if (!isBlank(data.remark)) out.remark = data.remark as string;
  // A direction holding nothing is the page's EMPTY_DIRECTION ({ rows: [] }),
  // which is what an absent direction shows as: the same content.
  const onlyEmptyRows = Object.keys(out).length === 1 && (out.rows as PlainValue[]).length === 0;
  return onlyEmptyRows ? undefined : out;
}

/**
 * The Draft content an import replaces (X21), normalised:
 *   - rows (record and per direction): see `normaliseRows`;
 *   - environment: sorted by roundIndex, each `{ roundIndex, temperatureC }` only;
 *   - recordInputs: false and '' dropped (absent = unticked / blank);
 *   - directions: absent / '' reportUnit, uucResolution, uucUnit, remark
 *     dropped; '' inputs dropped; a direction with nothing in it dropped;
 *   - environmentInstrumentId '' = absent; recordStandardIds '' entries
 *     dropped; reportUnit '' = absent; columnUnits '' entries dropped;
 *   - every empty map dropped.
 */
export function draftContentForFingerprint(
  template: RecorderTemplate,
  record: CalibrationRecord,
): Record<string, PlainValue> {
  const formulaKeys = formulaColumnKeys(template);
  const content: Record<string, PlainValue> = {
    environment: [...(record.environment ?? [])]
      .sort((a, b) => a.roundIndex - b.roundIndex)
      .map((round) => ({ roundIndex: round.roundIndex, temperatureC: round.temperatureC })),
    rows: normaliseRows(template, record.rows, formulaKeys),
  };

  if (!isBlank(record.reportUnit)) content.reportUnit = record.reportUnit as string;

  const columnUnits = nonBlankStringMap(record.columnUnits);
  if (columnUnits) content.columnUnits = columnUnits;

  if (record.recordInputs) {
    const inputs: Record<string, PlainValue> = {};
    for (const [id, value] of Object.entries(record.recordInputs)) {
      if (value === false || isBlank(value)) continue;
      inputs[id] = value;
    }
    if (Object.keys(inputs).length > 0) content.recordInputs = inputs;
  }

  if (record.directions) {
    const directions: Record<string, PlainValue> = {};
    for (const [id, data] of Object.entries(record.directions)) {
      const normalised = data ? normaliseDirection(template, data, formulaKeys) : undefined;
      if (normalised) directions[id] = normalised;
    }
    if (Object.keys(directions).length > 0) content.directions = directions;
  }

  if (!isBlank(record.environmentInstrumentId)) content.environmentInstrumentId = record.environmentInstrumentId as string;

  const recordStandardIds = nonBlankStringMap(record.recordStandardIds);
  if (recordStandardIds) content.recordStandardIds = recordStandardIds;

  return content;
}

/**
 * JSON with object keys sorted at every depth, `undefined` object values
 * dropped, arrays kept in order (an `undefined` array entry is `null`, as
 * JSON.stringify writes it).
 */
export function canonicalJson(value: unknown): string {
  if (value === null || value === undefined) return 'null';
  if (Array.isArray(value)) return `[${value.map((entry) => canonicalJson(entry)).join(',')}]`;
  if (typeof value === 'object') {
    const entries = Object.keys(value as Record<string, unknown>)
      .filter((key) => (value as Record<string, unknown>)[key] !== undefined)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonicalJson((value as Record<string, unknown>)[key])}`);
    return `{${entries.join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

/** SHA-256 (64 uppercase hex characters) of the UTF-8 bytes of the canonical normalised Draft content. */
export async function draftFingerprint(template: RecorderTemplate, record: CalibrationRecord): Promise<string> {
  const json = canonicalJson(draftContentForFingerprint(template, record));
  return sha256HexOf(new TextEncoder().encode(json));
}
