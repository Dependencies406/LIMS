/**
 * validationDossierBuild.ts
 *
 * Phase 79A (ADR-018 D11, owner rulings R15, R16): the evidence a Validation
 * Dossier stores for one Recorder Template version, built from that version's
 * own snapshot and the Reference Cases run on it. Pure: no Firestore, no dates.
 *
 * Phase 79C (owner rulings R22, R23): it also holds the R6 statement stored with
 * a legacy-workbook case, and the pure checks signDossier and the screen share:
 * failedCasesWithoutDeviation, legacyCasesWithoutStatement, signatureDataRoom.
 *
 * WHERE EVERY VALUE COMES FROM. Per case, `runReferenceCase(snapshot, case)` -
 * the comparison (Phase 78). Per enabled direction of the case (the same
 * `enabledDirections` the comparison runs), `traceRecord` with the inputs the
 * record screen gives it for View calculation - env as DirectionPanel.tsx
 * handleViewCalculation builds it, names as RecordEntryPage.tsx traceNames,
 * formatDisplay as DirectionPanel.tsx - then `flattenRecordTrace` (one line per
 * formula). The builder computes no evidence value of its own. The only
 * numbers it makes are byte sizes (R16).
 *
 * ONE CHECK. A stored trace must show the working of the stored comparison:
 * every value the comparison read (a column cell or summary field that gave a
 * number or a text) must be the value of the same entry in that direction's
 * trace (===). Both come from the same evaluator, so they agree; if they ever
 * did not (for example the screen and Commit given different inputs), the
 * dossier would show one number and judge another, so nothing is built.
 */

import type { DigitalSignature, RecorderTemplate, RecorderTemplateVersion, TemplateDirection } from '../types';
import type {
  DossierCaseEvidence,
  DossierDeviation,
  DossierDirectionTrace,
  DossierSignature,
  ValidationDossier,
} from '../types/validationDossier';
import { runReferenceCase, type ReferenceCase, type ReferenceCaseRun } from './referenceCaseComparison';
import { traceRecord, type RecordTrace } from './recordCalculationTrace';
import { effectiveDirectionUuc, enabledDirections, environmentToEnvMap } from './recordEnvironment';
import { directionIds, recordCheckboxIds } from './recorderTemplateValidation';
import { formatColumnValueForDisplay } from './recordingGridDocument';
import { flattenRecordTrace, type DossierTrace } from './dossierTrace';

/**
 * R16: no dossier document may be larger than this, measured as the UTF-8
 * bytes of its JSON (`documentBytes`). Firestore's own limit is 1 MiB
 * (1,048,576 bytes); JSON writes every key and text in quotes and escapes the
 * quotes inside the stored JSON texts, so for these documents it counts more
 * bytes than Firestore does.
 */
export const MAX_DOSSIER_DOCUMENT_BYTES = 900_000;

/**
 * Owner ruling R6 (79B, Option C): a case from a legacy workbook shows only that
 * the application reproduces that workbook. Owner ruling R23 (79C): the sentence
 * is stored with the case's evidence (`sourceStatement`), so the signed dossier
 * itself says it. The text is the one 79B showed on screen, unchanged.
 */
export const LEGACY_WORKBOOK_STATEMENT =
  'This case comes from a legacy workbook. It shows only that the application reproduces that workbook; ' +
  'it does not show that the workbook is right (ADR-018 D6, owner ruling R6).';

/** UTF-8 bytes of the JSON of `value`: the measure R16's limit applies to. */
export function documentBytes(value: unknown): number {
  return utf8Bytes(JSON.stringify(value));
}

export interface DossierEvidenceSizes {
  /** documentBytes(snapshotJson): the field as it sits in the dossier document. */
  snapshotJson: number;
  /** documentBytes(cases). */
  cases: number;
  /** Per trace document id: documentBytes of that DossierDirectionTrace (each is a document of its own). */
  traces: Record<string, number>;
}

export interface DossierEvidence {
  snapshotJson: string;
  cases: DossierCaseEvidence[];
  traces: DossierDirectionTrace[];
  sizes: DossierEvidenceSizes;
}

/**
 * Runs every case on `version.snapshot` and returns what the dossier stores.
 * Throws (nothing is built) when `cases` is empty, when the snapshot is not the
 * version's own (`snapshot.id` / `snapshot.version`), when two cases share an
 * id, when the engine refuses a case, or when a trace cannot be cut or does not
 * show the comparison's values.
 */
export function buildDossierEvidence(version: RecorderTemplateVersion, cases: ReferenceCase[]): DossierEvidence {
  const snapshot = version.snapshot;
  const name = `Template version '${version.templateId}' v${version.version}`;
  if (cases.length === 0) throw new Error(`${name}: no reference case given. A validation record needs at least one.`);
  if (snapshot.id !== version.templateId) {
    throw new Error(`${name}: its snapshot is of template '${snapshot.id}', not '${version.templateId}'.`);
  }
  if (snapshot.version !== version.version) {
    throw new Error(`${name}: its snapshot says version ${snapshot.version}, not ${version.version}.`);
  }
  const seen = new Set<string>();
  for (const referenceCase of cases) {
    if (seen.has(referenceCase.id)) throw new Error(`${name}: reference case '${referenceCase.id}' is given twice.`);
    seen.add(referenceCase.id);
  }

  const evidence: DossierCaseEvidence[] = [];
  const traces: DossierDirectionTrace[] = [];
  for (const referenceCase of cases) {
    const run = runReferenceCase(snapshot, referenceCase);
    const caseTraces = enabledDirections(snapshot, referenceCase.inputs.recordInputs).map((direction) =>
      traceDocument(snapshot, referenceCase, direction, run),
    );
    evidence.push({
      caseId: referenceCase.id,
      caseTitle: referenceCase.title,
      source: referenceCase.source,
      sourceStatement: referenceCase.source === 'legacy-workbook' ? LEGACY_WORKBOOK_STATEMENT : null,
      passed: run.passed,
      counts: { stored: { ...run.counts.stored }, reported: { ...run.counts.reported } },
      referenceCaseJson: JSON.stringify(referenceCase),
      runJson: JSON.stringify(run),
      traceDocIds: caseTraces.map((trace) => trace.id),
    });
    traces.push(...caseTraces);
  }

  const traceIds = new Set<string>();
  for (const trace of traces) {
    if (traceIds.has(trace.id)) throw new Error(`${name}: two trace documents would have the id '${trace.id}'.`);
    traceIds.add(trace.id);
  }

  const snapshotJson = JSON.stringify(snapshot);
  return {
    snapshotJson,
    cases: evidence,
    traces,
    sizes: {
      snapshotJson: documentBytes(snapshotJson),
      cases: documentBytes(evidence),
      traces: Object.fromEntries(traces.map((trace): [string, number] => [trace.id, documentBytes(trace)])),
    },
  };
}

/** One direction's trace document: traceRecord as the record screen calls it, cut to one line per formula. */
function traceDocument(
  template: RecorderTemplate,
  referenceCase: ReferenceCase,
  direction: TemplateDirection,
  run: ReferenceCaseRun,
): DossierDirectionTrace {
  const flat = flattenRecordTrace(template, caseDirectionTrace(template, referenceCase, direction));
  const mismatches = traceRunMismatches(run, direction.id, flat);
  if (mismatches.length > 0) {
    throw new Error(
      `Reference case '${referenceCase.id}', direction '${direction.label}' (${direction.id}): the trace does not show ` +
        `the values the comparison judged (${mismatches.length}): ${mismatches.slice(0, 5).join('; ')}.`,
    );
  }
  return {
    id: `${referenceCase.id}__${direction.id}`,
    caseId: referenceCase.id,
    directionId: direction.id,
    directionLabel: direction.label,
    traceJson: JSON.stringify(flat),
  };
}

/**
 * The full (expanded) Calculation Trace of one direction of a case: `traceRecord`
 * with the inputs the record screen gives it for View calculation. Exported so
 * the tests can hold the cut trace against the whole one.
 */
export function caseDirectionTrace(
  template: RecorderTemplate,
  referenceCase: ReferenceCase,
  direction: TemplateDirection,
): RecordTrace {
  const { inputs } = referenceCase;
  const data = inputs.directions[direction.id];
  // DirectionPanel.tsx: a draft's UUC values (the override when non-blank, else the Job item's).
  const uuc = effectiveDirectionUuc({ uucResolution: inputs.uucResolution, uucUnit: inputs.uucUnit }, data);
  const declaredInputs = template.directionInputs ?? [];
  // RecordEntryPage.tsx: the ids go to the panel joined with ','.
  const directionIdsKey = directionIds(template).join(',');

  return traceRecord({
    template,
    rows: data.rows,
    // DirectionPanel.tsx handleViewCalculation, argument for argument. Its sixth
    // argument, the per-record standards, is undefined for a template that
    // declares none - and runReferenceCase refuses a template that declares any.
    env: environmentToEnvMap(
      inputs.environment,
      data.reportUnit,
      uuc,
      { checkboxIds: recordCheckboxIds(template), values: inputs.recordInputs },
      {
        directionIds: directionIdsKey ? directionIdsKey.split(',') : [],
        current: direction.id,
        ...(declaredInputs.length > 0
          ? { inputs: { ids: declaredInputs.map((input) => input.id), values: data.inputs } }
          : {}),
      },
    ),
    // The case's standards hold coefficients and constants, not equipment identity,
    // so reference-standard nodes carry `standard: null`.
    standardsById: inputs.standards,
    names: traceNames(template),
    formatDisplay: (label, value) => {
      if (typeof value !== 'number') return null;
      const column = template.sections
        .flatMap((s) => s.columns.map((c) => ({ key: `${s.id}_${c.id}`, column: c })))
        .find((c) => c.key === label)?.column;
      if (!column) return null;
      return formatColumnValueForDisplay(value, column) || null;
    },
  });
}

/** RecordEntryPage.tsx traceNames: column key -> label, `SUMMARY_<id>` -> label (the id when blank). */
function traceNames(template: RecorderTemplate): Record<string, string> {
  const names: Record<string, string> = {};
  for (const section of template.sections) {
    for (const column of section.columns) names[`${section.id}_${column.id}`] = column.label || column.id;
  }
  for (const field of template.summaryFields) names[`SUMMARY_${field.id}`] = field.label || field.id;
  return names;
}

/**
 * Every stored line of `direction` in `run` whose app value is a number or a
 * text, and whose trace entry (the same row and key, or the same summary field)
 * is missing or holds another value - described in words; [] when they agree.
 */
export function traceRunMismatches(run: ReferenceCaseRun, direction: string, trace: DossierTrace): string[] {
  const mismatches: string[] = [];
  for (const line of run.lines) {
    if (line.direction !== direction || line.check !== 'stored' || line.actual === null) continue;
    if (line.kind !== 'column' && line.kind !== 'summary') continue;
    const holder = line.kind === 'column' ? trace.rows[line.row ?? -1] : trace.summary;
    const entry = holder !== undefined && Object.hasOwn(holder, line.key) ? holder[line.key] : undefined;
    const where = line.kind === 'column' ? `row ${line.row}, ${line.key}` : `summary field ${line.key}`;
    if (entry === undefined) mismatches.push(`${where}: no trace entry`);
    else if (entry.value !== line.actual) mismatches.push(`${where}: trace ${String(entry.value)}, comparison ${String(line.actual)}`);
  }
  return mismatches;
}

// -- Signing (Phase 79C) --------------------------------------------------------------

/**
 * Owner ruling R22: the ids of the cases that did not pass and that no deviation
 * names - a case is named when a deviation's `appliesTo` contains its caseId.
 * signDossier refuses while this is not empty; the screen gives the same reason.
 */
export function failedCasesWithoutDeviation(cases: DossierCaseEvidence[], deviations: DossierDeviation[]): string[] {
  return cases
    .filter((c) => c.passed === false && !deviations.some((d) => d.appliesTo !== null && d.appliesTo.includes(c.caseId)))
    .map((c) => c.caseId);
}

/**
 * Owner ruling R23: the ids of the legacy-workbook cases whose stored evidence
 * has no R6 statement (a draft stored before 79C). Running the cases again
 * stores it. signDossier refuses while this is not empty.
 */
export function legacyCasesWithoutStatement(cases: DossierCaseEvidence[]): string[] {
  return cases.filter((c) => c.source === 'legacy-workbook' && c.sourceStatement === null).map((c) => c.caseId);
}

const MEASURED_UPDATED_AT = new Date('2026-01-01T00:00:00.000Z');

/**
 * The largest `signatureData` length, in characters, whose signed document stays
 * at or under MAX_DOSSIER_DOCUMENT_BYTES: the signed dossier measured with
 * documentBytes exactly as signDossier measures it ({ ...dossier, status 'signed',
 * signature, updatedAt now, updatedBy uid }), with an empty signatureData.
 *
 * The rest of the signature (signer name, position, date) is a parameter because
 * it is part of the measured document: a longer name, or a Thai one (3 bytes a
 * letter), leaves less room (owner ruling, 79C Task 1d, Option A). Any
 * signatureData the signature holds is ignored. The count is in characters of a
 * data URL, one byte each (base64 and its prefix are ASCII and JSON escapes none
 * of them); a text outside ASCII takes more bytes, which signDossier still refuses.
 * 0 when even an empty signature does not fit.
 */
export function signatureDataRoom(
  dossier: ValidationDossier,
  uid: string,
  signature: Omit<DigitalSignature, 'signatureData'> & { signatureData?: string },
): number {
  const signed: DossierSignature = { ...signature, signatureData: '', signedByUid: uid };
  // signDossier measures with updatedAt = now. Any Date of the years 0-9999 is the same
  // 24 characters of JSON, so a fixed one measures the same and keeps this file free of "now".
  const bytes = documentBytes({ ...dossier, status: 'signed', signature: signed, updatedAt: MEASURED_UPDATED_AT, updatedBy: uid });
  return Math.max(0, MAX_DOSSIER_DOCUMENT_BYTES - bytes);
}

/** UTF-8 length of a JS string: a surrogate pair is 4 bytes, a lone surrogate 3 (as TextEncoder writes U+FFFD). */
function utf8Bytes(text: string): number {
  let bytes = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 0x80) bytes += 1;
    else if (code < 0x800) bytes += 2;
    else if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length && (text.charCodeAt(i + 1) & 0xfc00) === 0xdc00) {
      bytes += 4;
      i++;
    } else bytes += 3;
  }
  return bytes;
}
