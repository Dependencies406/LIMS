/**
 * Calibration Record Service
 *
 * Records live in their own top-level `records` collection (ADR-002) — never
 * inline on the Job document. Four-state lifecycle plus Superseded (ADR-005):
 * Draft (editable, no number) -> Committed (immutable data, number allocated)
 * -> Reviewed -> Approved. A correction never mutates a committed record; it
 * creates a linked Revision.
 *
 * Evaluation reuses recorderTemplateMockup's evaluateMockup — which itself
 * calls only the Phase 3 interpreter (src/modules/recorder/formula) — so
 * commit-time evaluation and the template author's "test with sample data"
 * panel share one code path. Nothing here parses or evaluates an expression
 * directly.
 */

import {
  db,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  query,
  where,
  serverTimestamp,
  Timestamp,
  runTransaction,
} from './firebase';
import type {
  CalibrationRecord,
  ConversionCellSnapshot,
  ConversionRule,
  DigitalSignature,
  EnvironmentInstrumentSnapshot,
  EquipmentRecord,
  ExcelExportInfo,
  Job,
  RecordContextSnapshot,
  RecordDirectionData,
  RecordRow,
  RecordStandardSnapshot,
  RecorderTemplate,
  ReferenceStandardSnapshot,
  RoundEnvironment,
} from '../types';
import { recorderTemplateService } from './recorderTemplateService';
import { certificateNumberConfigService } from './certificateNumberConfigService';
import {
  evaluateMockup,
  findStandardColumnKey,
  isRowEmpty,
  type MockupResult,
  type StandardsById,
} from './recorderTemplateMockup';
import {
  effectiveDirectionUuc,
  enabledDirections,
  environmentRoundName,
  environmentToEnvMap,
  parseDirectionInput,
  parseRecordNumberInput,
  recordStandardEnvFromSnapshots,
  requiredRoundIndexes,
  withRecordNumberInputs,
  type RecordStandardEnv,
  type UucItemText,
} from './recordEnvironment';
import { recordCheckboxIds, recordNumberInputIds } from './recorderTemplateValidation';
import { loadEquipmentConstants, resolveStandardsByKeys } from './standardResolutionService';
import { toStandardSnapshot, type EquipmentConstantValues } from './referenceStandardVariables';
import { equipmentControlService } from './equipmentControlService';
import { toEnvironmentInstrumentSnapshot, toRecordStandardSnapshot } from './certificateStandards';
import { resolveColumnUnitMap } from './recordingGridDocument';
import { convertColumnDisplayValue } from './columnConversion';
import { unitConversionRuleService } from './unitConversionRuleService';
import { findUnresolvedMarkers, normaliseRemark, textBlocksUseRemark, unresolvedMarker } from './reportBlockText';
import { matchUserFromAssignedStaffValue, userService } from './userService';
import { draftStartingRows } from './draftStartingRows';
import {
  chosenContextValues,
  contextChoiceIssue,
  contextDifferences,
  unchosenDifferences,
  type ContextChoices,
  type ContextDifference,
} from './commitContextDiff';

/**
 * Firestore cannot store `undefined`, and snapshot dates must go in as Timestamps.
 * Phase 49H: also writes the frozen temperature instrument, which has the same shape rules.
 */
function standardSnapshotToDocument(snapshot: ReferenceStandardSnapshot | EnvironmentInstrumentSnapshot): any {
  const out: any = {};
  for (const [key, value] of Object.entries(snapshot)) {
    if (value === undefined) continue;
    out[key] = value instanceof Date ? Timestamp.fromDate(value) : value;
  }
  return out;
}

/**
 * Phase 21 Task 2: `defaultRowCount` is the template author's stated
 * intended row count, but seeding that many BLANK rows verbatim on every
 * new draft produces a wall of unusable rows for a template where it's set
 * large (the reported symptom). A NEW draft now starts with at most this
 * many rows — a template whose author set a smaller `defaultRowCount` still
 * gets exactly that (unchanged behaviour), but nothing is ever seeded with
 * more than this, regardless of the template's setting. The technician
 * grows from there with `addRow` and shrinks with Task 3's delete;
 * `defaultRowCount` is otherwise unused for display — RecordingGrid now
 * seeds exactly `rows.length` (see its own file), never padding a shorter
 * record back up to `defaultRowCount`.
 */
// Phase 88C4: DRAFT_STARTING_ROW_CAP (5) and draftStartingRows() now live in ./draftStartingRows (imported above),
// shared with the builder's Test Data tab (owner ruling G4).

/**
 * Phase 22 Task 3: trims TRAILING wholly-empty rows down to the last row
 * that actually holds data, with a minimum of 1 — existing records made
 * before `DRAFT_STARTING_ROW_CAP` existed can still carry a large
 * `defaultRowCount`'s worth of blank rows, and the grid now faithfully
 * shows every one of them (Phase 21 Task 2 stopped padding short records
 * UP, but never trimmed a long one down).
 *
 * "Wholly empty" reuses Phase 21's `isRowEmpty` — no second definition.
 * Only a run of blank rows at the very END is dropped: a blank row BETWEEN
 * two rows that hold data is deliberate spacing or a skipped calibration
 * point, and is left exactly as recorded, whatever its position.
 *
 * Pure and status-blind by itself — `trimDraftRows` below is the ADR-005
 * gate; call THAT from application code, not this directly, so the
 * draft-only rule lives in exactly one place and cannot be forgotten by a
 * future caller.
 */
export function trimTrailingEmptyRows(template: RecorderTemplate, rows: RecordRow[]): RecordRow[] {
  let lastNonEmptyIndex = -1;
  for (let i = 0; i < rows.length; i++) {
    if (!isRowEmpty(template, rows[i])) lastNonEmptyIndex = i;
  }
  const keep = Math.max(lastNonEmptyIndex + 1, 1);
  return rows.slice(0, keep);
}

/**
 * Phase 22 Task 3 — the ADR-005 gate: a no-op for anything other than a
 * draft (`removedCount: 0`, the SAME rows array back, not a copy), so a
 * committed/reviewed/approved/superseded record's data can never be
 * touched by this feature no matter what a caller passes in. Still pure —
 * no Firestore write here; the caller persists via the existing
 * `updateDraftRecord` when `removedCount > 0`.
 */
export function trimDraftRows(
  status: CalibrationRecord['status'],
  template: RecorderTemplate,
  rows: RecordRow[],
): { rows: RecordRow[]; removedCount: number } {
  if (status !== 'draft') return { rows, removedCount: 0 };
  const trimmed = trimTrailingEmptyRows(template, rows);
  return { rows: trimmed, removedCount: rows.length - trimmed.length };
}

/**
 * ADR-016 D1/D3/D4 — the ONE shared filter every record LISTING must pass
 * through, so a future query cannot forget to exclude voided records. Only
 * a fetch-by-known-id (`getRecordById`) is exempt — that's a deliberate
 * "get exactly this document" operation, needed to view or restore a
 * SPECIFIC voided record from the recycle bin, not a listing.
 *
 * Applied CLIENT-SIDE, after the query returns, rather than as a
 * `where('status','!=','voided')` Firestore clause: combining that
 * inequality with either of this file's existing query's equality filters
 * (jobId+itemId, or templateId) would need a new Firestore composite index
 * that cannot be deployed from this environment — and both queries already
 * return small, bounded result sets (one item's records, one template's
 * records), so filtering after the read costs nothing meaningful. See
 * `getRecordsForItem`/`getRecordCountByTemplateId` for the two call sites.
 */
export function excludeVoided(records: CalibrationRecord[]): CalibrationRecord[] {
  return records.filter((r) => r.status !== 'voided');
}

/**
 * Phase 23 Task 3 — mirrors `firestore.rules`' committed -> reviewed clause
 * EXACTLY (permission AND `request.auth.uid != resource.data.createdBy`),
 * so the UI can refuse to even OFFER Review rather than letting a
 * technician draw a signature only to have Confirm fail. Pure: the caller
 * supplies `canReview` from its own permission check (this function has no
 * way to read roles itself).
 */
export function reviewBlockedReason(
  canReview: boolean,
  currentUserId: string | undefined,
  createdBy: string,
): string | null {
  if (!canReview) return "You don't have permission to review records.";
  if (currentUserId === createdBy) {
    return 'A record must be reviewed by someone other than the person who recorded it.';
  }
  return null;
}

/**
 * Mirrors the reviewed -> approved clause. ADR-005 originally required
 * `approver != reviewedBy`; relaxed 2026-08-19 (the ADR's own named
 * revisit condition) — reviewer and approver may be the same person. Kept
 * as a function, not inlined at the call site, so firestore.rules stays
 * the single source of truth this mirrors — permission-only today, but
 * still the one place to update if that ever changes again.
 */
export function approveBlockedReason(
  canApprove: boolean,
): string | null {
  if (!canApprove) return "You don't have permission to approve records.";
  return null;
}

/**
 * Phase 50D2 (owner decision D3): why a record's certificate text stops
 * Approve, or null when it does not. A sentence that could not be filled at
 * commit carries an `[unresolved: …]` marker; that never blocks commit or
 * review, but it blocks Approve, the last step before the certificate leaves
 * the laboratory. Reads only the text frozen ON the record — the record's own
 * and every direction's — never the template, so a marker that reached the
 * record by any route stops it, and a record committed before 50D2 (no
 * reportText) has none.
 *
 * One line per marker: the direction's label first (`directionLabels`, from
 * the pinned template, in its order; a direction it does not name is called
 * by its id), none for the record's own text. approveRecord throws this and
 * the record page shows it under the Approve button, so the two say the same.
 */
export function unresolvedTextReason(
  record: Pick<CalibrationRecord, 'reportText' | 'directions'>,
  directionLabels: Record<string, string>,
): string | null {
  const lines: string[] = [];
  const collect = (reportText: Record<string, string> | undefined, label: string | null) => {
    for (const text of Object.values(reportText ?? {})) {
      for (const expression of findUnresolvedMarkers(text)) {
        const marker = unresolvedMarker(expression);
        lines.push(label === null ? marker : `${label}: ${marker}`);
      }
    }
  };
  collect(record.reportText, null);
  const directions = record.directions ?? {};
  const ids = [
    ...Object.keys(directionLabels).filter((id) => id in directions),
    ...Object.keys(directions).filter((id) => !(id in directionLabels)),
  ];
  for (const id of ids) collect(directions[id]?.reportText, directionLabels[id] ?? id);
  return lines.length === 0
    ? null
    : `This record cannot be approved: certificate text could not be filled — ${lines.join('\n')}`;
}

/** Mirrors `standardSnapshotToDocument` — same Firestore Timestamp conversion, for ADR-015 D7's per-cell conversion snapshot. */
function conversionSnapshotToDocument(snapshot: ConversionCellSnapshot): any {
  return { ...snapshot, capturedAt: Timestamp.fromDate(snapshot.capturedAt) };
}

/**
 * A whole `conversionSnapshots` map for Firestore, and back. Phase 49F: shared
 * by the record's own map and each direction's, so the two are converted the
 * same way by construction.
 */
function conversionSnapshotsToDocument(snapshots: Record<string, ConversionCellSnapshot>): any {
  return Object.fromEntries(
    Object.entries(snapshots).map(([key, snap]) => [key, conversionSnapshotToDocument(snap)]),
  );
}

function conversionSnapshotsFromDocument(data: any): Record<string, ConversionCellSnapshot> | undefined {
  return data
    ? Object.fromEntries(
        Object.entries(data as Record<string, any>).map(([key, snap]) => [
          key,
          { ...snap, capturedAt: snap.capturedAt?.toDate?.() || new Date() } as ConversionCellSnapshot,
        ]),
      )
    : undefined;
}

/**
 * Phase 49F: one direction's data as read from Firestore. A field the document
 * does not have stays absent, so writing the result straight back (as a screen
 * saving its directions map does) never sends Firestore an `undefined`.
 */
function directionFromDocument(data: any): RecordDirectionData {
  const direction: RecordDirectionData = { rows: (data?.rows || []) as RecordRow[] };
  if (data?.reportUnit != null) direction.reportUnit = data.reportUnit;
  if (data?.uucResolution != null) direction.uucResolution = data.uucResolution;
  if (data?.uucUnit != null) direction.uucUnit = data.uucUnit;
  if (data?.inputs != null) direction.inputs = data.inputs;
  if (data?.summary != null) direction.summary = data.summary;
  // Phase 50D2: absent on a direction committed before 50D2, or without a text block.
  if (data?.reportText != null) direction.reportText = data.reportText;
  // Phase 50D3: absent when no remark was typed, or the template does not print one.
  if (data?.remark != null) direction.remark = data.remark;
  const conversionSnapshots = conversionSnapshotsFromDocument(data?.conversionSnapshots);
  if (conversionSnapshots) direction.conversionSnapshots = conversionSnapshots;
  return direction;
}

/**
 * Phase 49F: one direction's data for Firestore. Undefined fields are left out
 * (Firestore refuses them, inside a transaction too) and conversion snapshot
 * dates become Timestamps, exactly as for the record's own snapshots.
 */
function directionToDocument(direction: RecordDirectionData): any {
  const docData: any = { rows: direction.rows };
  if (direction.reportUnit !== undefined) docData.reportUnit = direction.reportUnit;
  if (direction.uucResolution !== undefined) docData.uucResolution = direction.uucResolution;
  if (direction.uucUnit !== undefined) docData.uucUnit = direction.uucUnit;
  if (direction.inputs !== undefined) docData.inputs = direction.inputs;
  if (direction.summary !== undefined) docData.summary = direction.summary;
  if (direction.reportText !== undefined) docData.reportText = direction.reportText;
  if (direction.remark !== undefined) docData.remark = direction.remark;
  if (direction.conversionSnapshots !== undefined) {
    docData.conversionSnapshots = conversionSnapshotsToDocument(direction.conversionSnapshots);
  }
  return docData;
}

export function directionsToDocument(directions: Record<string, RecordDirectionData>): any {
  return Object.fromEntries(Object.entries(directions).map(([id, direction]) => [id, directionToDocument(direction)]));
}

/**
 * Phase 49F: the directions a revision draft starts with — each direction's
 * rows (a fresh copy of every row, so editing the revision can never reach
 * back into the committed original), reporting unit, and UUC overrides.
 * Phase 49G2: and its direction input text (a plain string map, so one
 * spread is a full copy).
 * Phase 50D3 (R3): and its free remark, as commit froze it.
 * Summary, report text (Phase 50D2: refilled at the revision's own commit)
 * and conversion snapshots are dropped, the same way the revision's own
 * summary starts as {}.
 *
 * Owner ruling (2026-10-09, in the 49F session): commit freezes the EFFECTIVE
 * UUC values on each direction, so only a value that differs from the Job
 * item's value frozen on the original (`frozenJobItem`, its
 * contextSnapshot.item) was a real override and is copied. A value equal to it
 * came from the Job and is left out, so the revision follows the Job item as
 * it is now — a Job correction reaches the revision, exactly as for a record
 * without directions (49B decision D1).
 */
function directionsForRevision(
  directions: Record<string, RecordDirectionData>,
  frozenJobItem: { resolution: string; unit: string },
): Record<string, RecordDirectionData> {
  return Object.fromEntries(
    Object.entries(directions).map(([id, direction]) => {
      const copy: RecordDirectionData = { rows: direction.rows.map((row) => ({ ...row })) };
      if (direction.reportUnit !== undefined) copy.reportUnit = direction.reportUnit;
      if (direction.uucResolution !== undefined && direction.uucResolution !== frozenJobItem.resolution) {
        copy.uucResolution = direction.uucResolution;
      }
      if (direction.uucUnit !== undefined && direction.uucUnit !== frozenJobItem.unit) {
        copy.uucUnit = direction.uucUnit;
      }
      if (direction.inputs !== undefined) copy.inputs = { ...direction.inputs };
      if (direction.remark !== undefined) copy.remark = direction.remark;
      return [id, copy];
    }),
  );
}

/**
 * ADR-015 D7: one snapshot per cell where conversion was actually APPLIED at
 * commit (never for a cell where conversion failed, or wasn't enabled — D6's
 * failure is a display-time-only concern with nothing to freeze). Computed
 * from the record's already-evaluated RAW rows (D1: conversion never touches
 * what recalculation itself produces) and the conversion rule library as it
 * stood at the moment of commit — frozen here so editing or deactivating a
 * rule afterward can never move an already-issued certificate's numbers.
 */
function buildConversionSnapshots(
  template: RecorderTemplate,
  evaluatedRows: RecordRow[],
  columnUnits: Record<string, string> | undefined,
  conversionRules: ConversionRule[],
  capturedAt: Date,
): Record<string, ConversionCellSnapshot> {
  const unitByKey = resolveColumnUnitMap(template, columnUnits ?? {});
  const snapshots: Record<string, ConversionCellSnapshot> = {};
  for (const section of template.sections) {
    for (const column of section.columns) {
      if (column.type !== 'formula' || !column.conversionEnabled) continue;
      const columnKey = `${section.id}_${column.id}`;
      const targetUnit = unitByKey[columnKey];
      evaluatedRows.forEach((row, rowIndex) => {
        const rawValue = row[columnKey];
        if (typeof rawValue !== 'number') return;
        const result = convertColumnDisplayValue({ rawValue, column, targetUnit, rules: conversionRules });
        if (!result.applied) return; // no rule, or a failure — nothing to freeze (D6, not D7)
        snapshots[`${rowIndex}:${columnKey}`] = {
          ruleId: result.applied.rule.id,
          ruleName: result.applied.rule.name,
          expression: result.applied.rule.expression,
          sourceUnit: result.applied.sourceUnit,
          targetUnit: result.applied.targetUnit,
          rawValue: result.applied.rawValue,
          convertedValue: result.displayValue,
          capturedAt,
        };
      });
    }
  }
  return snapshots;
}

/** Every distinct standard id referenced by the record's rows, in the row order they first appear. */
function collectStandardIds(rows: RecordRow[], standardColumnKey: string | null): string[] {
  if (!standardColumnKey) return [];
  const ids: string[] = [];
  for (const row of rows) {
    const value = row[standardColumnKey];
    if (typeof value === 'string' && value && !ids.includes(value)) ids.push(value);
  }
  return ids;
}

/**
 * Phase 49F: the rows a commit reads — the record's own rows when the template
 * has no directions (exactly as before), else the rows of every ENABLED
 * direction. A disabled direction's rows stay in the draft but are never read
 * at commit (F4), so a standard used only there is not needed.
 */
function rowsToCommit(
  template: Pick<RecorderTemplate, 'directions'>,
  record: Pick<CalibrationRecord, 'rows' | 'directions' | 'recordInputs'>,
): RecordRow[] {
  if ((template.directions ?? []).length === 0) return record.rows;
  return enabledDirections(template, record.recordInputs).flatMap(
    (direction) => record.directions?.[direction.id]?.rows ?? [],
  );
}

/**
 * Phase 50D2 (D7): does the pinned template have a report TEXT block? Only
 * then does commit store `reportText`, so a template without one commits
 * exactly what it did before 50D2.
 */
function hasTextBlock(snapshot: RecorderTemplate): boolean {
  return (snapshot.reportBlocks ?? []).some((block) => block.kind === 'text');
}

/** Phase 50D2 (D2): each text block's filled sentence, as commit freezes it — a marker included. */
function frozenReportText(texts: MockupResult['texts']): Record<string, string> {
  return Object.fromEntries(Object.entries(texts ?? {}).map(([blockId, filled]) => [blockId, filled.text]));
}

/**
 * Phase 49F — commit-time evaluation for a template WITH directions. Each
 * ENABLED direction (F4) is evaluated on its own, as commitRecord evaluates a
 * record without directions: its unused rows dropped, then its own rows
 * against its own reporting unit, its effective UUC values (F3) and DIR_IS_*.
 * Every issue starts with the direction's label ("Tension: Row 2, …"). A
 * ticked direction with no point entered is refused (F5, Phase 49F2).
 * Phase 49G2 (owner decision G2-1): so is a ticked direction with a blank
 * or unparsable direction input box; its DIR_IN_* reach the env map.
 *
 * Returns what commit freezes for each enabled direction, except the
 * conversion snapshots, which need the commit time (added by commitRecord).
 * A direction that is not ticked is absent from the result, so it is never
 * written into the committed record.
 */
function evaluateDirectionsForCommit(
  snapshot: RecorderTemplate,
  record: CalibrationRecord,
  jobItemUuc: UucItemText,
  standardSnapshots: Record<string, ReferenceStandardSnapshot>,
  issues: string[],
  // Phase 67B: RSTD_<ID>_K<n> from the snapshots frozen by evaluateForCommit.
  recordStandards?: RecordStandardEnv,
): Record<string, RecordDirectionData> {
  const templateDirections = snapshot.directions ?? [];
  const enabled = enabledDirections(snapshot, record.recordInputs);
  if (enabled.length === 0) {
    const boxLabels = templateDirections.map(
      (direction) =>
        (snapshot.recordInputs ?? []).find((field) => field.id === direction.enabledBy)?.label?.trim() ||
        direction.enabledBy,
    );
    const listed = [...new Set(boxLabels)].map((label) => `'${label}'`).join(', ');
    issues.push(`No direction is ticked. Tick at least one of: ${listed}.`);
    return {};
  }

  const standardColumnKey = findStandardColumnKey(snapshot);
  const allDirectionIds = templateDirections.map((direction) => direction.id);
  // Phase 49G2: `snapshot` is raw version data, so a version published
  // before 49G2 has no directionInputs.
  const declaredInputs = snapshot.directionInputs ?? [];
  const textBlocks = hasTextBlock(snapshot);
  // Phase 50D3: a remark is frozen only when the pinned template prints it.
  const usesRemark = textBlocksUseRemark(snapshot.reportBlocks);
  const committed: Record<string, RecordDirectionData> = {};

  for (const direction of enabled) {
    const prefix = `${direction.label}: `;
    const data = record.directions?.[direction.id];
    const rows = data?.rows ?? [];

    // The same fail-closed check commitRecord makes for a record's own rows.
    for (const standardId of collectStandardIds(rows, standardColumnKey)) {
      if (!standardSnapshots[standardId]) {
        issues.push(
          `${prefix}A row references reference standard '${standardId}', which could not be loaded. Reopen the record and re-select it.`,
        );
      }
    }

    const uuc = effectiveDirectionUuc(jobItemUuc, data);
    const envMap = environmentToEnvMap(
      record.environment,
      data?.reportUnit,
      uuc,
      withRecordNumberInputs(
        { checkboxIds: recordCheckboxIds(snapshot), values: record.recordInputs },
        recordNumberInputIds(snapshot),
      ),
      {
        directionIds: allDirectionIds,
        current: direction.id,
        inputs: { ids: declaredInputs.map((input) => input.id), values: data?.inputs },
      },
      recordStandards,
    );

    // Phase 49G2 (owner decision G2-1): every direction input box of a ticked
    // direction must hold a number. A blank box is "not read yet", never 0.
    for (const input of declaredInputs) {
      const inputLabel = input.label?.trim() || input.id;
      const text = data?.inputs?.[input.id];
      if (typeof text !== 'string' || text.trim() === '') {
        issues.push(`${prefix}${inputLabel} has no value.`);
      } else if (parseDirectionInput(text) === null) {
        issues.push(`${prefix}${inputLabel} is not a number.`);
      }
    }

    const nonEmptyRows = rows
      .map((row, originalIndex) => ({ row, originalIndex }))
      .filter(({ row }) => !isRowEmpty(snapshot, row));
    // Phase 49F2 (owner decision F5): a ticked direction must hold at least one
    // calibration point. Its summary is not evaluated, so this is its only issue.
    if (nonEmptyRows.length === 0) {
      issues.push(`${prefix}no calibration point entered.`);
      continue;
    }
    // Phase 50D3 (R3): the remark as frozen and printed — line breaks made
    // spaces, ends trimmed; "" when there is none.
    const remark = normaliseRemark(data?.remark ?? '');
    const evaluation = evaluateMockup(
      snapshot,
      nonEmptyRows.map((r) => r.row),
      envMap,
      standardSnapshots as StandardsById,
      {},
      // Phase 50D2 (D1): what this direction's sentences call DIR_NAME,
      // DIR_UNIT and UUC_UNIT — its label in the pinned snapshot, its own
      // reporting unit, and the effective UUC unit frozen below. Never put in
      // envMap, so no column or summary formula sees them. Phase 50D3: and
      // REMARK, this direction's free remark.
      { DIR_NAME: direction.label, DIR_UNIT: data?.reportUnit ?? null, UUC_UNIT: uuc.uucUnit, REMARK: remark },
    );

    const evaluatedRows: RecordRow[] = [];
    for (const [filteredIndex, row] of evaluation.rows.entries()) {
      const originalRowNumber = nonEmptyRows[filteredIndex].originalIndex + 1;
      const evaluatedRow: RecordRow = {};
      for (const [key, cell] of Object.entries(row)) {
        if (cell.error) {
          issues.push(`${prefix}Row ${originalRowNumber}, ${key}: ${cell.error.message}`);
        } else {
          evaluatedRow[key] = cell.value as string | number | null;
        }
      }
      evaluatedRows.push(evaluatedRow);
    }

    const evaluatedSummary: Record<string, string | number | null> = {};
    for (const [fieldId, cell] of Object.entries(evaluation.summary)) {
      if (cell.error) {
        issues.push(`${prefix}Summary SUMMARY_${fieldId}: ${cell.error.message}`);
      } else {
        evaluatedSummary[fieldId] = cell.value as string | number | null;
      }
    }

    committed[direction.id] = {
      rows: evaluatedRows,
      ...(data?.reportUnit !== undefined ? { reportUnit: data.reportUnit } : {}),
      // Frozen: the values this direction was just evaluated with.
      uucResolution: uuc.uucResolution,
      uucUnit: uuc.uucUnit,
      // Phase 49G2: the text each declared box held, as typed — only when the
      // template has direction inputs, so a direction without them is unchanged.
      ...(declaredInputs.length > 0 ? { inputs: frozenDirectionInputs(declaredInputs, data?.inputs) } : {}),
      summary: evaluatedSummary,
      // Phase 50D2 (D2, D3): this direction's sentences, frozen — only when the
      // template has a text block (D7). A marker is never a commit issue; it
      // stops Approve instead (unresolvedTextReason).
      ...(textBlocks ? { reportText: frozenReportText(evaluation.texts) } : {}),
      // Phase 50D3 (R2): the remark, frozen — only when the template prints
      // REMARK and there is one, so every other direction is unchanged.
      ...(usesRemark && remark !== '' ? { remark } : {}),
    };
  }

  return committed;
}

/** Phase 49G2: a committed direction's `inputs` — the declared ids only, each as typed. */
function frozenDirectionInputs(
  declared: Array<{ id: string }>,
  values: Record<string, string> | undefined,
): Record<string, string> {
  const frozen: Record<string, string> = {};
  for (const { id } of declared) {
    const text = values?.[id];
    if (typeof text === 'string') frozen[id] = text;
  }
  return frozen;
}

/**
 * Phase 50C2: what commitRecord reads before its transaction. Every read but
 * the conversion rule library is for a draft only; for anything else those
 * fields stay empty, so an already-committed record keeps its idempotent
 * retry and never touches the Job.
 */
interface CommitInputs {
  standardSnapshots: Record<string, ReferenceStandardSnapshot>;
  /**
   * App fix 8 (owner, 2026-12-16): the customer / item fields whose Draft value differs from the
   * Job now (commitContextDiff.ts). Empty when none; empty when the pre-read was not a draft.
   */
  contextDiffs: ContextDifference[];
  /** App fix 26 (owner, 2026-12-16): the row standards (keys) whose equipment is Retired. */
  retiredStandards: { key: string; label: string }[];
  instrumentPreRead: { id: string | undefined; equipment: EquipmentRecord | null } | null;
  /**
   * Phase 67A: each per-record standard the draft names, keyed by its
   * template id, read like the temperature instrument. A key with no pick is
   * absent. Null when the pre-read was not a draft.
   */
  recordStandardPreRead: Record<
    string,
    { id: string; equipment: EquipmentRecord | null; constants: EquipmentConstantValues }
  > | null;
  conversionRules: ConversionRule[];
  currentItemUuc: { uucResolution: string; uucUnit: string } | null;
  currentItemCertificate: {
    certificateNumber: string;
    calibrationDate: string;
    calibrationMethods: string;
    serialNumber: string;
    assetTag: string;
    accessories: string;
  } | null;
  /** Phase 50H3: the Job's Received Date as it is now (jobReceivedDate). */
  currentJobReceivedDate: string | null;
  /** Phase 54A: the Job's Staff as it is now, and its printable name (resolveStaffName). */
  currentJobStaff: { assignedStaff: string; assignedStaffName: string } | null;
}

/**
 * Phase 50C2: commitRecord's pre-reads, lifted out unchanged so the draft
 * preview reads the same things the same way. Commit passes its pre-read of
 * the stored record; the preview passes the screen's draft.
 */
async function readCommitInputs(preRead: CalibrationRecord | null): Promise<CommitInputs> {
  // ── Freeze this record's reference standards (ADR-013 D6) ────────────
  // Done BEFORE the transaction: Firestore transactions cannot query, and
  // cannot fetch a variable set of documents discovered mid-transaction.
  // Same constraint that put job/item resolution ahead of the transaction
  // in createRevision.
  //
  // The window this opens — a draft edited between this pre-read and the
  // transaction — is closed inside the transaction, which re-reads the
  // record authoritatively and refuses to commit if any row names a
  // standard this pre-fetch did not capture. It fails closed.
  let standardSnapshots: Record<string, ReferenceStandardSnapshot> = {};
  const retiredStandards: { key: string; label: string }[] = [];
  if (preRead && preRead.status === 'draft') {
    const preVersion = await recorderTemplateService.getVersion(preRead.templateId, preRead.templateVersion);
    const preStandardColumnKey = preVersion ? findStandardColumnKey(preVersion.snapshot) : null;
    // Phase 49F: with directions, the rows of every ENABLED direction.
    const referencedIds = collectStandardIds(
      preVersion ? rowsToCommit(preVersion.snapshot, preRead) : preRead.rows,
      preStandardColumnKey,
    );
    if (referencedIds.length > 0) {
      // ADR-014: each key names an (equipment, equation) pair, and the
      // snapshot freezes the CANONICAL ASCENDING coefficients that
      // toStandardSnapshot produces — never the stored descending form.
      const live = await resolveStandardsByKeys(referencedIds);
      for (const [key, { equipment, equation }] of Object.entries(live)) {
        if (equipment.status === 'retired') retiredStandards.push({ key, label: `${equipment.id} — ${equation.name}` });
      }
      standardSnapshots = Object.fromEntries(
        Object.entries(live).map(([key, { equipment, equation }]) => [
          key,
          toStandardSnapshot(equipment, equation),
        ]),
      );
    }
  }

  // Phase 49H: the picked temperature instrument, read here beside the
  // standards for the same reason. The transaction re-reads the record and
  // refuses if the pick changed after this point (fails closed).
  let instrumentPreRead: { id: string | undefined; equipment: EquipmentRecord | null } | null = null;
  if (preRead && preRead.status === 'draft') {
    const instrumentId = preRead.environmentInstrumentId;
    instrumentPreRead = {
      id: instrumentId,
      equipment: instrumentId ? await equipmentControlService.getEquipmentById(instrumentId) : null,
    };
  }

  // Phase 67A: each picked per-record standard (e.g. the stopwatch), read
  // here for the same reason, with its constants from the same reader STD_K*
  // uses (owner ruling R1). Only picks are read: a record with none (every
  // Force/Displacement record) makes no extra read. The transaction refuses
  // if a pick changed after this point (fails closed).
  let recordStandardPreRead: CommitInputs['recordStandardPreRead'] = null;
  if (preRead && preRead.status === 'draft') {
    recordStandardPreRead = {};
    for (const [standardId, equipmentId] of Object.entries(preRead.recordStandardIds ?? {})) {
      if (!equipmentId) continue;
      const equipment = await equipmentControlService.getEquipmentById(equipmentId);
      recordStandardPreRead[standardId] = {
        id: equipmentId,
        equipment,
        constants: equipment ? await loadEquipmentConstants(equipmentId) : {},
      };
    }
  }

  // ADR-015 D7: same "transactions cannot query" constraint as the
  // standard-snapshot pre-fetch above — the conversion rule library is
  // read once here, and whatever it says at THIS moment is what gets
  // frozen into conversionSnapshots by evaluateForCommit. An edit to a rule
  // after this point (even mid-transaction) cannot affect this commit.
  const conversionRules = await unitConversionRuleService.getAll();

  // Phase 49B (owner decision D1): UUC_RES / UUC_TO_N come from the item's
  // resolution and unit on the Job AS IT IS NOW, not the draft's
  // contextSnapshot — a correction made on the Job after the draft was
  // created must reach the certificate. Read here, before the
  // transaction, for the same reason as the two pre-reads above. Only for
  // a draft: an already-committed record keeps its idempotent retry and
  // never touches the Job.
  let currentItemUuc: { uucResolution: string; uucUnit: string } | null = null;
  // Phase 50C (D4): the certificate number, calibration date and method,
  // from the same item lookup and for the same reason. Kept apart from
  // currentItemUuc, which feeds the env map and the direction evaluation.
  let currentItemCertificate: {
    certificateNumber: string;
    calibrationDate: string;
    calibrationMethods: string;
    serialNumber: string;
    assetTag: string;
    accessories: string;
  } | null = null;
  // Phase 50H3 (owner decision 4): the Received Date, from the same Job read
  // and for the same reason — a date entered after the draft was created
  // must reach the certificate.
  let currentJobReceivedDate: string | null = null;
  // Phase 54A: the Staff, from the same Job read and for the same reason —
  // a Staff chosen after the draft was created must reach the record.
  let currentJobStaff: { assignedStaff: string; assignedStaffName: string } | null = null;
  let contextDiffs: ContextDifference[] = [];
  if (preRead && preRead.status === 'draft') {
    const job = await getJobOrThrow(preRead.jobId);
    const item = (job.equipment || []).find((eq) => eq.id === preRead.itemId);
    if (!item) {
      throw new Error(
        `This record's item is no longer on job ${job.jobId || preRead.jobId}, so its resolution and unit cannot be read. Restore the item on the Job before committing.`,
      );
    }
    // Normalised exactly as buildContextSnapshot does at draft creation.
    currentItemUuc = { uucResolution: item.resolution || '', uucUnit: item.unit || '' };
    currentItemCertificate = {
      certificateNumber: (item.certificateNumber || '').trim(),
      calibrationDate: (item.calibrationDate || '').trim(),
      calibrationMethods: (item.calibrationMethods || '').trim(),
      // Phase 69A (R7): Serial / ID / Accessory as on the Job now.
      serialNumber: item.serialNumber || '',
      assetTag: item.assetTag || '',
      accessories: item.accessories || '',
    };
    currentJobReceivedDate = jobReceivedDate(job).trim();
    // App fix 8: what the Draft captured against the Job as it is now.
    contextDiffs = contextDifferences(preRead.contextSnapshot, job, item);
    const assignedStaff = (job.assignedStaff || '').trim();
    currentJobStaff = { assignedStaff, assignedStaffName: await resolveStaffName(assignedStaff) };
  }

  return {
    standardSnapshots,
    contextDiffs,
    retiredStandards,
    instrumentPreRead,
    recordStandardPreRead,
    conversionRules,
    currentItemUuc,
    currentItemCertificate,
    currentJobReceivedDate,
    currentJobStaff,
  };
}

/** Phase 50C2: what commitRecord freezes, worked out from the record and its pre-read values. */
interface CommitEvaluation {
  /** Why the record cannot commit, in commit's words and order. Empty when it can. */
  issues: string[];
  /** The used rows, evaluated; a cell with an error is left out. Empty with directions. */
  rows: RecordRow[];
  /** A field with an error is left out. Empty with directions. */
  summary: Record<string, string | number | null>;
  /** Only the ticked directions, each with its conversion snapshots. Null without directions. */
  directions: Record<string, RecordDirectionData> | null;
  /**
   * Phase 50D2: the record's own certificate sentences, for a template
   * WITHOUT directions that has a text block. Null otherwise (with directions
   * each direction carries its own), and then nothing new is written.
   */
  reportText: Record<string, string> | null;
  /** Null when the record names no temperature instrument, or it was not found. */
  environmentInstrument: EnvironmentInstrumentSnapshot | null;
  /**
   * Phase 67A: one frozen snapshot per declared per-record standard. Null when
   * the pinned template declares none, and then nothing new is written.
   */
  recordStandardSnapshots: Record<string, RecordStandardSnapshot> | null;
  conversionSnapshots: Record<string, ConversionCellSnapshot>;
  /**
   * Phase 88A: the record's inputs with every number input as the number
   * itself. Null when the pinned template has no number inputs, and then
   * nothing new is written (the Draft's recordInputs stay as they are).
   */
  recordInputs: CalibrationRecord['recordInputs'] | null;
  /** The Job item values the record was evaluated with, frozen on contextSnapshot.item (49B, 50C). */
  itemUuc: { uucResolution: string; uucUnit: string };
  itemCertificate: {
    certificateNumber: string;
    calibrationDate: string;
    calibrationMethods: string;
    serialNumber: string;
    assetTag: string;
    accessories: string;
  };
  /** Phase 50H3: the Job's Received Date, frozen on contextSnapshot.job.receivedDate. */
  jobReceivedDate: string;
  /** Phase 54A: the Job's Staff and its name, frozen on contextSnapshot.job.assignedStaff / assignedStaffName. */
  jobStaff: { assignedStaff: string; assignedStaffName: string };
}

/**
 * Phase 50C2: commitRecord's completeness checks and evaluation, lifted out
 * unchanged so the draft preview runs the same code. No Firestore access.
 *   - `snapshot`: the pinned version's snapshot as stored (raw version data,
 *     not run through the template converter), as the transaction reads it
 *   - `record`: the transaction's authoritative re-read at commit; the
 *     screen's draft for a preview
 *   - `inputs`: readCommitInputs' result
 *   - `now`: stamps the conversion snapshots; commit numbers with the same one
 *
 * The fail-closed checks (temperature instrument changed, a standard the
 * pre-read did not capture, no pre-read at all) stay here in their place in
 * the issue order (owner ruling 2026-10-12). A preview pre-reads and
 * evaluates the same record, so the first and last cannot happen there, and
 * the standard check then means the standard cannot be loaded, which commit
 * refuses too.
 */
function evaluateForCommit(
  snapshot: RecorderTemplate,
  record: CalibrationRecord,
  inputs: CommitInputs,
  now: Date,
): CommitEvaluation {
  const {
    standardSnapshots,
    retiredStandards,
    instrumentPreRead,
    recordStandardPreRead,
    conversionRules,
    currentItemUuc,
    currentItemCertificate,
    currentJobReceivedDate,
    currentJobStaff,
  } = inputs;

  // ── Completeness checks (ADR-006 §4 invariant, ADR-010 strict empty semantics) ──
  const issues: string[] = [];

  // Phase 49E: which rounds this record needs comes from the pinned
  // snapshot and the record's own ticks — the same helper the screen
  // and the Commit button use. `snapshot` is raw version data here, so
  // a version published before 49E has no environmentRounds, which
  // requiredRoundIndexes reads as "every round required".
  const requiredRounds = requiredRoundIndexes(snapshot, record.recordInputs);
  const savedRounds = new Set(record.environment.map((round) => round.roundIndex));
  for (const roundIndex of requiredRounds) {
    if (!savedRounds.has(roundIndex)) {
      issues.push(`Environment: '${environmentRoundName(snapshot, roundIndex)}' has no temperature.`);
    }
  }
  for (const round of record.environment) {
    if (!requiredRounds.includes(round.roundIndex)) {
      issues.push(
        `Environment: '${environmentRoundName(snapshot, round.roundIndex)}' has a temperature, but its box is not ticked. Reopen the record and try again.`,
      );
    }
  }

  // Phase 49H (H2): a record with a required temperature round must name
  // its temperature instrument. A picked instrument that cannot be found
  // refuses even with no required round: the technician chose it.
  let environmentInstrument: EnvironmentInstrumentSnapshot | null = null;
  const instrumentId = record.environmentInstrumentId;
  if (instrumentPreRead && instrumentPreRead.id !== instrumentId) {
    issues.push('Environment: Temperature instrument changed while committing. Reopen the record and try again.');
  } else if (instrumentId) {
    if (instrumentPreRead?.equipment) {
      environmentInstrument = toEnvironmentInstrumentSnapshot(instrumentPreRead.equipment);
      // App fix 26 (owner, 2026-12-16): a Retired instrument cannot be used.
      if (instrumentPreRead.equipment.status === 'retired') {
        issues.push(`Environment: Temperature instrument ${instrumentId} is Retired in Equipment Control and cannot be used. Choose another instrument.`);
      }
    } else {
      issues.push(`Environment: Temperature instrument ${instrumentId} was not found in Equipment Control.`);
    }
  } else if (requiredRounds.length > 0) {
    issues.push('Environment: Temperature instrument has not been selected.');
  }

  // Phase 67A: every per-record standard the pinned template declares must be
  // picked (owner ruling 2), and is frozen with its constants. Overdue only
  // warns on the record page; it never refuses here (owner ruling 3). A
  // template declaring none leaves this null and writes nothing new.
  const declaredStandards = snapshot.recordStandards ?? [];
  let recordStandardSnapshots: Record<string, RecordStandardSnapshot> | null = null;
  if (declaredStandards.length > 0) {
    recordStandardSnapshots = {};
    for (const entry of declaredStandards) {
      // "" is a cleared pick, the same as none.
      const pickedId = record.recordStandardIds?.[entry.id] || undefined;
      const preReadPick = recordStandardPreRead?.[entry.id];
      if (recordStandardPreRead && preReadPick?.id !== pickedId) {
        issues.push(`${entry.label} changed while committing. Reopen the record and try again.`);
      } else if (!pickedId) {
        issues.push(`Select the ${entry.label} before committing.`);
      } else if (preReadPick?.equipment) {
        recordStandardSnapshots[entry.id] = toRecordStandardSnapshot(preReadPick.equipment, preReadPick.constants);
        // App fix 26 (owner, 2026-12-16): a Retired standard cannot be used.
        if (preReadPick.equipment.status === 'retired') {
          issues.push(`${entry.label} ${pickedId} is Retired in Equipment Control and cannot be used. Choose another.`);
        }
      } else {
        issues.push(`${entry.label} ${pickedId} was not found in Equipment Control.`);
      }
    }
  }

  // Every standard a row names must have been captured above. If not,
  // the draft changed underneath us — refuse rather than evaluate the
  // row as "no standard selected", which would read as missing data.
  const standardColumnKey = findStandardColumnKey(snapshot);
  for (const standardId of collectStandardIds(record.rows, standardColumnKey)) {
    if (!standardSnapshots[standardId]) {
      issues.push(
        `A row references reference standard '${standardId}', which could not be loaded. Reopen the record and re-select it.`,
      );
    }
  }
  // App fix 26 (owner, 2026-12-16): a Retired reference standard cannot be used (overdue ones still only warn).
  for (const { label } of retiredStandards) {
    issues.push(`Reference standard ${label} is Retired in Equipment Control and cannot be used. Choose another standard in its rows.`);
  }

  // A draft here whose pre-read was not a draft changed underneath us;
  // fail closed rather than evaluate UUC_* without the Job's values.
  if (!currentItemUuc || !currentItemCertificate || currentJobReceivedDate === null || !currentJobStaff) {
    throw new Error('The record changed while committing. Reopen it and try again.');
  }

  // Phase 50C (D5, D6): the certificate prints both, so a blank one on
  // the Job item refuses the commit. A blank method does not (D7).
  if (!currentItemCertificate.certificateNumber) {
    issues.push('Certificate number is blank on the Job item. Fill it in on the Job, then commit again.');
  }
  if (!currentItemCertificate.calibrationDate) {
    issues.push('Calibration date is blank on the Job item. Fill it in on the Job, then commit again.');
  }
  // Phase 50H3 (owner decision 5): the certificate prints it too.
  if (!currentJobReceivedDate) {
    issues.push('Received Date on the Job is blank. Enter it on the Job, save, then commit again.');
  }
  // Phase 54A (owner decision 2): the record PDF prints it as "Recorded by".
  if (!currentJobStaff.assignedStaff) {
    issues.push('Staff is blank on the Job. Choose the Staff on the Job, save, then commit again.');
  }

  // Phase 67B: RSTD_<ID>_K<n> read the constants just frozen above, never
  // live data — so the draft preview and commit see the same numbers the
  // record keeps. A pick that was refused above has no snapshot and reads
  // awaiting-input. Undefined for a template declaring none.
  const recordStandardEnv = recordStandardEnvFromSnapshots(snapshot, recordStandardSnapshots ?? undefined);

  const envMap = environmentToEnvMap(
    record.environment,
    record.reportUnit,
    currentItemUuc,
    withRecordNumberInputs(
      { checkboxIds: recordCheckboxIds(snapshot), values: record.recordInputs },
      recordNumberInputIds(snapshot),
    ),
    undefined,
    recordStandardEnv,
  );

  // Phase 49D (R3): an unticked "must be ticked" inspection check means
  // the machine's condition is Abnormal — work stops and the record must
  // not commit. A text field never blocks.
  for (const field of snapshot.recordInputs ?? []) {
    if (field.type === 'checkbox' && field.mustBeTicked && record.recordInputs?.[field.id] !== true) {
      issues.push(`Machine condition Abnormal: '${field.label}' is not ticked. This record cannot be committed.`);
    }
  }

  // Phase 88A: every number record input must hold a number (owner ruling
  // X13), the same rule as a direction input box (:519-527) — blank is "not
  // entered yet", never 0. The committed record keeps the number itself,
  // frozen with the other record inputs. Null for a template without number
  // inputs, which then writes nothing new.
  let committedRecordInputs: CalibrationRecord['recordInputs'] | null = null;
  for (const field of snapshot.recordInputs ?? []) {
    if (field.type !== 'number') continue;
    const value = parseRecordNumberInput(record.recordInputs?.[field.id]);
    if (value === null) {
      issues.push(`Record input '${field.label?.trim() || field.id}' needs a number.`);
    } else {
      committedRecordInputs = { ...(committedRecordInputs ?? record.recordInputs ?? {}), [field.id]: value };
    }
  }

  // Phase 49F: a template with directions is evaluated once per ENABLED
  // direction (see evaluateDirectionsForCommit); its record-level rows
  // and summary stay empty. Null for a template without directions,
  // which leaves everything below exactly as before.
  const committedDirections =
    (snapshot.directions ?? []).length > 0
      ? evaluateDirectionsForCommit(snapshot, record, currentItemUuc, standardSnapshots, issues, recordStandardEnv)
      : null;

  // Phase 21 Task 1a: a row where every INPUT column is blank is a row
  // the technician never used — draft creation seeds `defaultRowCount`
  // blank rows (Task 2), and without this, every one of them fails
  // completeness ("STD_C1 has no value") and blocks commit. Dropped
  // entirely here — never evaluated, never stored, never contributing
  // to a `col_*` summary aggregate — rather than kept as empty rows a
  // certificate would then have to know not to print. `originalIndex`
  // is kept only so an issue about a REAL (non-empty, but incomplete)
  // row still names the row number the technician sees in the grid.
  const nonEmptyRows = record.rows
    .map((row, originalIndex) => ({ row, originalIndex }))
    .filter(({ row }) => !isRowEmpty(snapshot, row));

  // Evaluated against the FROZEN snapshots (ADR-013 D6), never the live
  // standard documents — so recalibrating a transducer can never move
  // the numbers on an already-issued certificate.
  //
  // Phase 49F: with directions there is nothing to evaluate here, so the
  // record-level rows and summary below come out empty.
  const evaluation: Pick<MockupResult, 'rows' | 'summary' | 'texts'> = committedDirections
    ? { rows: [], summary: {}, texts: {} }
    : evaluateMockup(
        snapshot,
        nonEmptyRows.map((r) => r.row),
        envMap,
        standardSnapshots as StandardsById,
        {},
        // Phase 50D2: without directions DIR_UNIT is the record's reporting
        // unit and UUC_UNIT the Job item's unit (frozen on contextSnapshot
        // below); there is no DIR_NAME.
        { DIR_UNIT: record.reportUnit ?? null, UUC_UNIT: currentItemUuc.uucUnit },
      );

  const evaluatedRows: RecordRow[] = [];
  for (const [filteredIndex, row] of evaluation.rows.entries()) {
    const originalRowNumber = nonEmptyRows[filteredIndex].originalIndex + 1;
    const evaluatedRow: RecordRow = {};
    for (const [key, cell] of Object.entries(row)) {
      if (cell.error) {
        issues.push(`Row ${originalRowNumber}, ${key}: ${cell.error.message}`);
      } else {
        evaluatedRow[key] = cell.value as string | number | null;
      }
    }
    evaluatedRows.push(evaluatedRow);
  }

  const evaluatedSummary: Record<string, string | number | null> = {};
  for (const [fieldId, cell] of Object.entries(evaluation.summary)) {
    if (cell.error) {
      issues.push(`Summary SUMMARY_${fieldId}: ${cell.error.message}`);
    } else {
      evaluatedSummary[fieldId] = cell.value as string | number | null;
    }
  }

  // ADR-015 D7: freeze each converted cell now, from the RAW evaluated
  // rows above and the rule library as pre-fetched before this
  // transaction — see buildConversionSnapshots' own doc comment.
  const conversionSnapshots = buildConversionSnapshots(
    snapshot,
    evaluatedRows,
    record.columnUnits,
    conversionRules,
    now,
  );
  // Phase 49F: the same, per committed direction, from its own rows.
  for (const direction of Object.values(committedDirections ?? {})) {
    direction.conversionSnapshots = buildConversionSnapshots(
      snapshot,
      direction.rows,
      record.columnUnits,
      conversionRules,
      now,
    );
  }

  // Phase 50D2 (D1, D2, D7): the record's own sentences, frozen like its
  // summary — only for a template without directions that has a text block.
  const reportText = !committedDirections && hasTextBlock(snapshot) ? frozenReportText(evaluation.texts) : null;

  return {
    issues,
    rows: evaluatedRows,
    summary: evaluatedSummary,
    directions: committedDirections,
    reportText,
    environmentInstrument,
    recordStandardSnapshots,
    conversionSnapshots,
    recordInputs: committedRecordInputs,
    itemUuc: currentItemUuc,
    itemCertificate: currentItemCertificate,
    jobReceivedDate: currentJobReceivedDate,
    jobStaff: currentJobStaff,
  };
}

const RECORDS_COLLECTION = 'records';
const COUNTERS_COLLECTION = 'recordNumberCounters';

/** Thrown by commitRecord when the record is not ready to commit. */
export class RecordNotCommittableError extends Error {
  readonly issues: string[];

  constructor(issues: string[]) {
    super(`Record has ${issues.length} issue(s) and cannot be committed: ${issues.join('; ')}`);
    this.name = 'RecordNotCommittableError';
    this.issues = issues;
  }
}

/**
 * App fix 8 (owner, 2026-12-16): thrown by commitRecord while a customer / item field differs
 * between the Draft and the Job and no value was chosen for it. Nothing was written.
 */
export class ContextChoiceRequiredError extends RecordNotCommittableError {
  readonly differences: ContextDifference[];

  constructor(differences: ContextDifference[]) {
    super([contextChoiceIssue(differences)]);
    this.name = 'ContextChoiceRequiredError';
    this.differences = differences;
  }
}

// ── Firestore <-> domain conversion ─────────────────────────────────────────

export const documentToRecord = (docData: any, docId: string): CalibrationRecord => {
  return {
    id: docId,
    recordNumber: docData.recordNumber ?? undefined,
    jobId: docData.jobId,
    itemId: docData.itemId,
    equipmentTypeId: docData.equipmentTypeId,
    templateId: docData.templateId,
    templateVersion: docData.templateVersion,
    contextSnapshot: {
      job: { ...docData.contextSnapshot.job },
      item: {
        ...docData.contextSnapshot.item,
        // Phase 50C: absent on a record committed before 50C.
        calibrationDate: docData.contextSnapshot.item?.calibrationDate ?? '',
        calibrationMethods: docData.contextSnapshot.item?.calibrationMethods ?? '',
      },
      capturedAt: docData.contextSnapshot.capturedAt?.toDate() || new Date(),
    },
    environment: (docData.environment || []) as RoundEnvironment[],
    rows: (docData.rows || []) as RecordRow[],
    reportUnit: docData.reportUnit ?? undefined,
    columnUnits: docData.columnUnits ?? undefined,
    recordInputs: docData.recordInputs ?? undefined,
    // Phase 49F: absent on every record whose template has no directions.
    directions: docData.directions
      ? Object.fromEntries(
          Object.entries(docData.directions as Record<string, any>).map(([id, data]) => [id, directionFromDocument(data)]),
        )
      : undefined,
    standardSnapshots: docData.standardSnapshots
      ? Object.fromEntries(
          Object.entries(docData.standardSnapshots as Record<string, any>).map(([key, snap]) => [
            key,
            {
              ...snap,
              calibrationDate: snap.calibrationDate?.toDate?.() || undefined,
              dueDate: snap.dueDate?.toDate?.() || undefined,
              capturedAt: snap.capturedAt?.toDate?.() || new Date(),
            } as ReferenceStandardSnapshot,
          ]),
        )
      : undefined,
    // Phase 49H. A cleared pick is stored as "" and reads back as absent.
    environmentInstrumentId: docData.environmentInstrumentId || undefined,
    environmentInstrument: docData.environmentInstrument
      ? ({
          ...docData.environmentInstrument,
          calibrationDate: docData.environmentInstrument.calibrationDate?.toDate?.() || undefined,
          dueDate: docData.environmentInstrument.dueDate?.toDate?.() || undefined,
          capturedAt: docData.environmentInstrument.capturedAt?.toDate?.() || new Date(),
        } as EnvironmentInstrumentSnapshot)
      : undefined,
    // Phase 67A: absent stays absent (a template without recordStandards).
    ...(docData.recordStandardIds ? { recordStandardIds: { ...docData.recordStandardIds } as Record<string, string> } : {}),
    ...(docData.recordStandardSnapshots
      ? {
          recordStandardSnapshots: Object.fromEntries(
            Object.entries(docData.recordStandardSnapshots as Record<string, any>).map(([id, snap]) => [
              id,
              {
                ...snap,
                calibrationDate: snap.calibrationDate?.toDate?.() || undefined,
                dueDate: snap.dueDate?.toDate?.() || undefined,
                capturedAt: snap.capturedAt?.toDate?.() || new Date(),
              } as RecordStandardSnapshot,
            ]),
          ),
        }
      : {}),
    conversionSnapshots: conversionSnapshotsFromDocument(docData.conversionSnapshots),
    summary: docData.summary || {},
    // Phase 50D2: absent stays absent (a template with directions, or without
    // a text block, or a record committed before 50D2).
    ...(docData.reportText ? { reportText: docData.reportText as Record<string, string> } : {}),
    status: docData.status,
    supersedes: docData.supersedes ?? undefined,
    supersededBy: docData.supersededBy ?? undefined,
    revisionReason: docData.revisionReason ?? undefined,
    createdAt: docData.createdAt?.toDate() || new Date(),
    createdBy: docData.createdBy || '',
    committedAt: docData.committedAt?.toDate() || undefined,
    committedBy: docData.committedBy ?? undefined,
    reviewedAt: docData.reviewedAt?.toDate() || undefined,
    reviewedBy: docData.reviewedBy ?? undefined,
    reviewerSignature: docData.reviewerSignature
      ? { ...docData.reviewerSignature, signedDate: docData.reviewerSignature.signedDate?.toDate() || new Date() }
      : undefined,
    approvedAt: docData.approvedAt?.toDate() || undefined,
    approvedBy: docData.approvedBy ?? undefined,
    approverSignature: docData.approverSignature
      ? { ...docData.approverSignature, signedDate: docData.approverSignature.signedDate?.toDate() || new Date() }
      : undefined,
    voidedAt: docData.voidedAt?.toDate() || undefined,
    voidedBy: docData.voidedBy ?? undefined,
    voidReason: docData.voidReason ?? undefined,
    statusBeforeVoid: docData.statusBeforeVoid ?? undefined,
    // Phase 95B: absent stays absent (a record never exported to Excel).
    ...(docData.excelExport ? { excelExport: { ...docData.excelExport } as ExcelExportInfo } : {}),
    // Phase 95D1: absent stays absent (a Draft never imported). Each entry and
    // its jobItemChanges are copied, so no array is shared with the document.
    ...(docData.excelImports
      ? {
          excelImports: (docData.excelImports as any[]).map((entry) => ({
            ...entry,
            jobItemChanges: ((entry.jobItemChanges ?? []) as any[]).map((change) => ({ ...change })),
          })),
        }
      : {}),
  };
};

const recordToDocument = (record: Omit<CalibrationRecord, 'id'>): any => {
  const docData: any = {
    jobId: record.jobId,
    itemId: record.itemId,
    equipmentTypeId: record.equipmentTypeId,
    templateId: record.templateId,
    templateVersion: record.templateVersion,
    contextSnapshot: {
      job: { ...record.contextSnapshot.job },
      item: { ...record.contextSnapshot.item },
      capturedAt: Timestamp.fromDate(record.contextSnapshot.capturedAt),
    },
    environment: record.environment,
    rows: record.rows,
    summary: record.summary,
    status: record.status,
    createdBy: record.createdBy,
  };

  if (record.recordNumber !== undefined) docData.recordNumber = record.recordNumber;
  if (record.reportUnit !== undefined) docData.reportUnit = record.reportUnit;
  if (record.columnUnits !== undefined) docData.columnUnits = record.columnUnits;
  if (record.recordInputs !== undefined) docData.recordInputs = record.recordInputs;
  if (record.directions !== undefined) docData.directions = directionsToDocument(record.directions);
  if (record.reportText !== undefined) docData.reportText = record.reportText;
  if (record.standardSnapshots) {
    docData.standardSnapshots = Object.fromEntries(
      Object.entries(record.standardSnapshots).map(([key, snap]) => [key, standardSnapshotToDocument(snap)]),
    );
  }
  if (record.conversionSnapshots) {
    docData.conversionSnapshots = conversionSnapshotsToDocument(record.conversionSnapshots);
  }
  if (record.environmentInstrumentId !== undefined) docData.environmentInstrumentId = record.environmentInstrumentId;
  if (record.environmentInstrument) docData.environmentInstrument = standardSnapshotToDocument(record.environmentInstrument);
  if (record.recordStandardIds !== undefined) docData.recordStandardIds = record.recordStandardIds;
  if (record.recordStandardSnapshots) {
    docData.recordStandardSnapshots = Object.fromEntries(
      Object.entries(record.recordStandardSnapshots).map(([id, snap]) => [id, standardSnapshotToDocument(snap)]),
    );
  }
  if (record.supersedes !== undefined) docData.supersedes = record.supersedes;
  if (record.supersededBy !== undefined) docData.supersededBy = record.supersededBy;
  if (record.revisionReason !== undefined) docData.revisionReason = record.revisionReason;
  if (record.createdAt) docData.createdAt = Timestamp.fromDate(record.createdAt);
  if (record.committedAt) docData.committedAt = Timestamp.fromDate(record.committedAt);
  if (record.committedBy !== undefined) docData.committedBy = record.committedBy;
  if (record.reviewedAt) docData.reviewedAt = Timestamp.fromDate(record.reviewedAt);
  if (record.reviewedBy !== undefined) docData.reviewedBy = record.reviewedBy;
  if (record.reviewerSignature) {
    docData.reviewerSignature = {
      ...record.reviewerSignature,
      signedDate: Timestamp.fromDate(record.reviewerSignature.signedDate),
    };
  }
  if (record.approvedAt) docData.approvedAt = Timestamp.fromDate(record.approvedAt);
  if (record.approvedBy !== undefined) docData.approvedBy = record.approvedBy;
  if (record.approverSignature) {
    docData.approverSignature = {
      ...record.approverSignature,
      signedDate: Timestamp.fromDate(record.approverSignature.signedDate),
    };
  }

  return docData;
};

// ── Record number formatting (mirrors certificateNumberGeneratorService's
// approach, adapted for RecorderTemplate.recordNumberFormat's shape) ────────

interface RecordNumberCounterState {
  currentNumber: number;
  currentYear: number;
  lastResetAt?: Date;
}

function formatRecordNumber(
  format: RecorderTemplate['recordNumberFormat'],
  number: number,
  year: number,
): string {
  const parts = [...format.parts];
  const padded = String(number).padStart(format.numberPadding, '0');
  if (format.includeYear) {
    const yearStr = String(year).slice(-format.yearDigits);
    parts.push(yearStr + padded);
  } else {
    parts.push(padded);
  }
  return parts.join(format.separator);
}

/** Evaluates the reset policy the same way certificateNumberGeneratorService does (ADR-008). */
function shouldResetCounter(
  format: RecorderTemplate['recordNumberFormat'],
  counter: RecordNumberCounterState,
  now: Date,
): boolean {
  if (format.resetPolicy === 'yearly') {
    return counter.currentYear !== now.getFullYear();
  }
  if (format.resetPolicy === 'monthly') {
    return (
      !counter.lastResetAt ||
      counter.lastResetAt.getFullYear() !== now.getFullYear() ||
      counter.lastResetAt.getMonth() !== now.getMonth()
    );
  }
  return false;
}

// ── Context snapshot capture ────────────────────────────────────────────────

/**
 * Phase 50H3 (owner decisions 1, 2): the certificate's "Received Date" is the
 * Job's Start Date — the day the lab received the item, or the day the team
 * arrived on site. The old `receivedDate` key, which the Job form never
 * wrote, is only a fallback.
 */
function jobReceivedDate(job: Job): string {
  return job.startDate || job.receivedDate || '';
}

/**
 * Phase 54A (owner decision 1): the Staff's printable name, printed as
 * "Recorded by". The Job stores a uid (older Jobs an email or a typed name),
 * so it is resolved with the Job card's rule (JobCardView's staffDisplay):
 * displayName, else "first last", else email, else the value as typed.
 * users/{value} is read first; the whole directory only when there is no such
 * document. A value that matches no user prints as typed.
 */
export async function resolveStaffName(assignedStaff: string): Promise<string> {
  if (!assignedStaff) return '';
  let user: { displayName?: string; firstName?: string; lastName?: string; email?: string } | undefined;
  // A typed name can hold characters a document id cannot ('/', '.', '..',
  // '__x__'); such a value is never a uid, so it goes straight to the directory.
  const canBeDocumentId =
    !assignedStaff.includes('/') && assignedStaff !== '.' && assignedStaff !== '..' && !/^__.*__$/.test(assignedStaff);
  if (canBeDocumentId) {
    const userSnap = await getDoc(doc(db, 'users', assignedStaff));
    if (userSnap.exists()) user = userSnap.data() as typeof user;
  }
  if (!user) user = matchUserFromAssignedStaffValue(assignedStaff, await userService.getAllUsers());
  if (!user) return assignedStaff;
  return (
    user.displayName?.trim() ||
    `${user.firstName || ''} ${user.lastName || ''}`.trim() ||
    user.email ||
    assignedStaff
  );
}

export function buildContextSnapshot(job: Job, item: NonNullable<Job['equipment']>[number]): RecordContextSnapshot {
  return {
    job: {
      jobId: job.jobId || '',
      title: job.title || '',
      customerName: job.customerName || '',
      customerAddress: job.customerAddress || '',
      customerContact: job.customerContact || '',
      customerEmail: job.customerEmail || '',
      customerPhone: job.customerPhone || '',
      assignedStaff: job.assignedStaff || '',
      // Phase 50H3: shown on the draft; commitRecord re-reads it from the Job.
      receivedDate: jobReceivedDate(job),
    },
    item: {
      name: item.name || '',
      manufacturer: item.manufacturer || '',
      model: item.model || '',
      serialNumber: item.serialNumber || '',
      assetTag: item.assetTag || '',
      accessories: item.accessories || '',
      machineLocation: item.machineLocation || '',
      resolution: item.resolution || '',
      unit: item.unit || '',
      certificateNumber: item.certificateNumber || '',
      // Phase 50C: shown on the draft; commitRecord re-reads both from the Job.
      calibrationDate: item.calibrationDate || '',
      calibrationMethods: item.calibrationMethods || '',
    },
    capturedAt: new Date(),
  };
}

async function getJobOrThrow(jobId: string) {
  const jobSnap = await getDoc(doc(db, 'jobs', jobId));
  if (!jobSnap.exists()) {
    throw new Error(`Job ${jobId} not found`);
  }
  return jobSnap.data() as Job;
}

function findItemOrThrow(job: Job, itemId: string) {
  const item = (job.equipment || []).find((eq) => eq.id === itemId);
  if (!item) {
    throw new Error(`Item ${itemId} not found on job ${job.jobId || job.id}`);
  }
  return item;
}


export const calibrationRecordService = {
  async getRecordById(id: string): Promise<CalibrationRecord | null> {
    try {
      const docSnap = await getDoc(doc(db, RECORDS_COLLECTION, id));
      if (!docSnap.exists()) return null;
      return documentToRecord(docSnap.data(), docSnap.id);
    } catch (error) {
      console.error('Error fetching record:', error);
      throw new Error('Failed to fetch record');
    }
  },

  /**
   * Every LIVE (non-voided), non-superseded record for this job/item —
   * should be 0 or 1 under normal operation (resolveRecordForItem is the
   * intended entry point that keeps it that way). Voided records are
   * excluded (ADR-016 D1/D4) via the shared `excludeVoided` filter — this
   * is the one query resolveRecordForItem reads from, so excluding here is
   * what actually frees an item for a new record once its old one is voided.
   */
  async getRecordsForItem(jobId: string, itemId: string): Promise<CalibrationRecord[]> {
    try {
      const q = query(
        collection(db, RECORDS_COLLECTION),
        where('jobId', '==', jobId),
        where('itemId', '==', itemId),
      );
      const snapshot = await getDocs(q);
      return excludeVoided(snapshot.docs.map((d) => documentToRecord(d.data(), d.id)));
    } catch (error) {
      console.error('Error fetching records for item:', error);
      throw new Error('Failed to fetch records for item');
    }
  },

  /**
   * Phase 23 Task 5 / ADR-016 D3 — how many LIVE records (any status other
   * than voided: draft, committed, reviewed, approved, superseded)
   * reference this template, at ANY version. Used to guard a template
   * version reset (ADR-005: resetting the version counter and
   * republishing would silently overwrite the `recorderTemplateVersions`
   * snapshot an existing record's `templateId` + `templateVersion` pins).
   * Voided records are excluded via the shared `excludeVoided` filter —
   * this is the whole point of ADR-016: voiding the blocking test records
   * is what lets a reset through. A single-field equality query — no
   * composite index needed — deliberately matches existing conventions
   * here (`getDocs` + `.length`, not `getCountFromServer`) rather than
   * introducing a Firestore API this codebase uses nowhere else; for the
   * admin-only, infrequent action this guards, the difference is not worth
   * a new dependency surface.
   */
  async getRecordCountByTemplateId(templateId: string): Promise<number> {
    try {
      const q = query(collection(db, RECORDS_COLLECTION), where('templateId', '==', templateId));
      const snapshot = await getDocs(q);
      return excludeVoided(snapshot.docs.map((d) => documentToRecord(d.data(), d.id))).length;
    } catch (error) {
      console.error('Error counting records for template:', error);
      throw new Error('Failed to count records referencing this template');
    }
  },

  /**
   * Phase 25 Task 2b/2c — the LIVE (non-voided) records pinned to one
   * SPECIFIC published version, not every version of the template like
   * `getRecordCountByTemplateId` above. Backs the admin version-cleanup
   * view: a version can only be deleted at zero, and when it can't, the UI
   * names which records are pinning it rather than just disabling a
   * button (Task 2c) — this returns the records themselves, not just a
   * count, so the caller can display record numbers / job / item, not a
   * bare number. Voided records are excluded (ADR-016 D3), consistent with
   * the template-wide count and the reset guard it feeds. Reuses the
   * existing templateId-only query (single-field, already indexed) and
   * filters by `templateVersion` client-side — the same "no new composite
   * index" tradeoff `getRecordCountByTemplateId`'s own doc comment
   * explains, for the same reason: an admin-only, infrequent action over a
   * small, bounded result set.
   */
  async getRecordsPinningTemplateVersion(templateId: string, version: number): Promise<CalibrationRecord[]> {
    try {
      const q = query(collection(db, RECORDS_COLLECTION), where('templateId', '==', templateId));
      const snapshot = await getDocs(q);
      const records = excludeVoided(snapshot.docs.map((d) => documentToRecord(d.data(), d.id)));
      return records.filter((r) => r.templateVersion === version);
    } catch (error) {
      console.error('Error fetching records pinning this template version:', error);
      throw new Error('Failed to fetch records pinning this template version');
    }
  },

  /**
   * ADR-016 Task 4 — every voided record, for the recycle bin. Deliberately
   * the OPPOSITE filter from `excludeVoided` (only voided, never live) — a
   * single-field equality query, no composite index needed.
   */
  async getVoidedRecords(): Promise<CalibrationRecord[]> {
    try {
      const q = query(collection(db, RECORDS_COLLECTION), where('status', '==', 'voided'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map((d) => documentToRecord(d.data(), d.id));
    } catch (error) {
      console.error('Error fetching voided records:', error);
      throw new Error('Failed to fetch voided records');
    }
  },

  /**
   * Task 6 item binding: given a job + item, resolves what the technician
   * should see next (domain model §4, workflow step 2).
   */
  async resolveRecordForItem(
    jobId: string,
    itemId: string,
  ): Promise<
    | { action: 'create' }
    | { action: 'reopen'; record: CalibrationRecord }
    | { action: 'readonly'; record: CalibrationRecord }
  > {
    const records = await this.getRecordsForItem(jobId, itemId);
    const current = records.find((r) => r.status !== 'superseded');

    if (!current) return { action: 'create' };
    if (current.status === 'draft') return { action: 'reopen', record: current };
    return { action: 'readonly', record: current };
  },

  /**
   * Creates a Draft record for an item: resolves the item's active template,
   * pins its CURRENT published version, captures the context snapshot, and
   * seeds an empty row/environment shape from the template's defaults.
   */
  async createDraftRecord(jobId: string, itemId: string, userId: string): Promise<string> {
    try {
      const job = await getJobOrThrow(jobId);
      const item = findItemOrThrow(job, itemId);

      // Phase 49D R5: only JobModal's equipment-type name picker ever stores
      // the id, so an item created any other way carries the name alone. Fall
      // back to the active config whose name matches exactly. Nothing is
      // written back to the Job.
      let equipmentTypeId = item.equipmentTypeId;
      if (!equipmentTypeId) {
        const config = await certificateNumberConfigService.getConfigByEquipmentName(item.name);
        if (!config) {
          throw new Error(
            `Item '${item.name}' has no equipment type assigned. In the Job, choose the equipment type from the list (it must match a name in Certificate Number Manager).`,
          );
        }
        equipmentTypeId = config.id;
      }

      const template = await recorderTemplateService.getActiveTemplateByEquipmentTypeId(equipmentTypeId);
      if (!template) {
        throw new Error(`No active recorder template for this item's equipment type.`);
      }

      const version = await recorderTemplateService.getVersion(template.id, template.version);
      if (!version) {
        throw new Error(`Recorder template "${template.name}" is active but its published version is missing.`);
      }

      const startingRows = (): RecordRow[] => draftStartingRows(version.snapshot.defaultRowCount);
      // Phase 49F: with directions, every direction starts with the blank rows
      // a record without directions gets, and the record-level rows stay [].
      const templateDirections = version.snapshot.directions ?? [];

      const now = new Date();
      const record: Omit<CalibrationRecord, 'id'> = {
        jobId,
        itemId,
        equipmentTypeId,
        templateId: template.id,
        templateVersion: template.version,
        contextSnapshot: buildContextSnapshot(job, item),
        environment: [],
        rows: templateDirections.length > 0 ? [] : startingRows(),
        ...(templateDirections.length > 0
          ? {
              directions: Object.fromEntries(
                templateDirections.map((direction) => [direction.id, { rows: startingRows() }]),
              ),
            }
          : {}),
        // Phase 49D: every checkbox starts unticked, every text field blank.
        recordInputs: {},
        summary: {},
        status: 'draft',
        createdAt: now,
        createdBy: userId,
      };

      const docRef = doc(collection(db, RECORDS_COLLECTION));
      await setDoc(docRef, recordToDocument(record));
      return docRef.id;
    } catch (error: any) {
      console.error('Error creating draft record:', error);
      if (error.message) throw error;
      throw new Error('Failed to create draft record');
    }
  },

  /**
   * Updates a Draft's rows/environment. Transactional, not read-then-write:
   * a plain updateDoc here could race with commitRecord (e.g. a stray
   * autosave landing just after commit) and silently write to a record that
   * is no longer a draft. The transaction re-checks status atomically with
   * the write.
   */
  async updateDraftRecord(
    id: string,
    updates: Partial<
      Pick<
        CalibrationRecord,
        | 'environment'
        | 'rows'
        | 'reportUnit'
        | 'columnUnits'
        | 'recordInputs'
        | 'directions'
        | 'environmentInstrumentId'
        | 'recordStandardIds'
      >
    >,
  ): Promise<void> {
    try {
      const recordRef = doc(db, RECORDS_COLLECTION, id);

      await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(recordRef);
        if (!snap.exists()) {
          throw new Error('Record not found');
        }
        const data = snap.data() as any;
        if (data.status !== 'draft') {
          throw new Error(`Cannot edit a record in status "${data.status}" — it is no longer a draft.`);
        }

        const updateData: any = {};
        if (updates.environment !== undefined) updateData.environment = updates.environment;
        if (updates.rows !== undefined) updateData.rows = updates.rows;
        if (updates.reportUnit !== undefined) updateData.reportUnit = updates.reportUnit;
        if (updates.columnUnits !== undefined) updateData.columnUnits = updates.columnUnits;
        if (updates.recordInputs !== undefined) updateData.recordInputs = updates.recordInputs;
        // Phase 49F: the whole map, replacing the stored one like rows. Run
        // through the converter so an absent override never reaches Firestore
        // as `undefined`.
        if (updates.directions !== undefined) updateData.directions = directionsToDocument(updates.directions);
        // Phase 49H: "" clears the pick (read back as absent).
        if (updates.environmentInstrumentId !== undefined) updateData.environmentInstrumentId = updates.environmentInstrumentId;
        // Phase 67A: the whole map, replacing the stored one; "" in it clears one pick.
        if (updates.recordStandardIds !== undefined) updateData.recordStandardIds = updates.recordStandardIds;

        transaction.update(recordRef, updateData);
      });
    } catch (error: any) {
      console.error('Error updating draft record:', error);
      if (error.message) throw error;
      throw new Error('Failed to update draft record');
    }
  },

  /**
   * Phase 95B (X3/X12): writes the latest Excel Recorder export onto a Draft,
   * replacing any earlier one. The same transaction shape as
   * updateDraftRecord: refused for a record that is not found or is no longer
   * a draft, and writes `excelExport` and nothing else.
   */
  async recordExcelExport(id: string, info: ExcelExportInfo): Promise<void> {
    try {
      const recordRef = doc(db, RECORDS_COLLECTION, id);

      await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(recordRef);
        if (!snap.exists()) {
          throw new Error('Record not found');
        }
        const data = snap.data() as any;
        if (data.status !== 'draft') {
          throw new Error(`Cannot export a record in status "${data.status}" — it is no longer a draft.`);
        }

        transaction.update(recordRef, { excelExport: info });
      });
    } catch (error: any) {
      console.error('Error recording the Excel export:', error);
      if (error.message) throw error;
      throw new Error('Failed to record the Excel export');
    }
  },

  /**
   * Commits a Draft: validates completeness against the PINNED template
   * version (never the live template), evaluates row formulas and summary
   * fields via evaluateMockup, allocates the record number transactionally,
   * and freezes the record. Idempotent: calling this again on an
   * already-committed record returns the existing number without
   * re-allocating (see calibrationRecordService.test.ts for the retry proof).
   */
  async commitRecord(id: string, userId: string, contextChoices?: ContextChoices): Promise<{ recordNumber: string }> {
    try {
      const recordRef = doc(db, RECORDS_COLLECTION, id);

      // Phase 50C2: the reads made before the transaction (standards,
      // temperature instrument, conversion rules, Job item) are
      // readCommitInputs', shared with the draft preview.
      const preRead = await this.getRecordById(id);
      const inputs = await readCommitInputs(preRead);

      // App fix 8 (owner, 2026-12-16): a customer / item field that differs between the Draft and
      // the Job needs a choice (Draft or Job) before anything is written.
      const unchosen = unchosenDifferences(inputs.contextDiffs, contextChoices);
      if (unchosen.length > 0) throw new ContextChoiceRequiredError(inputs.contextDiffs);
      const chosen = chosenContextValues(inputs.contextDiffs, contextChoices ?? {});

      const result = await runTransaction(db, async (transaction) => {
        const recordSnap = await transaction.get(recordRef);
        if (!recordSnap.exists()) {
          throw new Error('Record not found');
        }
        const record = documentToRecord(recordSnap.data(), recordSnap.id);

        // Idempotent retry: a commit that already succeeded returns its
        // number rather than erroring or re-allocating.
        if (record.status === 'committed') {
          return { recordNumber: record.recordNumber! };
        }
        if (record.status !== 'draft') {
          throw new Error(`Cannot commit a record in status "${record.status}".`);
        }

        const versionRef = doc(db, 'recorderTemplateVersions', `${record.templateId}_v${record.templateVersion}`);
        const versionSnap = await transaction.get(versionRef);
        if (!versionSnap.exists()) {
          throw new Error('The pinned template version for this record no longer exists.');
        }
        const versionData = versionSnap.data() as any;
        const snapshot: RecorderTemplate = versionData.snapshot;

        const counterRef = doc(db, COUNTERS_COLLECTION, record.templateId);
        const counterSnap = await transaction.get(counterRef);
        const counterData = counterSnap.exists() ? (counterSnap.data() as any) : null;
        const counter: RecordNumberCounterState = {
          currentNumber: counterData?.currentNumber ?? 0,
          currentYear: counterData?.currentYear ?? new Date().getFullYear(),
          lastResetAt: counterData?.lastResetAt?.toDate() || undefined,
        };

        // Phase 50C2: the completeness checks and the evaluation are
        // evaluateForCommit's, shared with the draft preview. `now` is taken
        // before it because the conversion snapshots it freezes need the
        // commit time; the number below is allocated with the same one.
        const now = new Date();
        const evaluation = evaluateForCommit(snapshot, record, inputs, now);

        if (evaluation.issues.length > 0) {
          throw new RecordNotCommittableError(evaluation.issues);
        }

        // ── Allocate the number (ADR-008: on first commit, in this same transaction) ──
        const reset = shouldResetCounter(snapshot.recordNumberFormat, counter, now);
        const nextNumber = (reset ? 0 : counter.currentNumber) + 1;
        const currentYear = now.getFullYear();
        const recordNumber = formatRecordNumber(snapshot.recordNumberFormat, nextNumber, currentYear);

        transaction.set(counterRef, {
          currentNumber: nextNumber,
          currentYear,
          ...(reset ? { lastResetAt: Timestamp.now() } : counter.lastResetAt ? { lastResetAt: Timestamp.fromDate(counter.lastResetAt) } : {}),
        });

        transaction.update(recordRef, {
          status: 'committed',
          recordNumber,
          rows: evaluation.rows,
          summary: evaluation.summary,
          // Phase 50D2 (D2): the record's own certificate sentences, frozen.
          // Absent with directions (each direction carries its own, below) and
          // for a template without a text block, which writes what it always did.
          ...(evaluation.reportText ? { reportText: evaluation.reportText } : {}),
          // Phase 88A: the number record inputs as numbers. Absent for a
          // template without them, which writes what it always did.
          ...(evaluation.recordInputs ? { recordInputs: evaluation.recordInputs } : {}),
          // Phase 49F: ONLY the ticked directions, so a direction that is not
          // ticked keeps nothing in the committed record (F4). Replaces the
          // draft's whole map. Absent for a template without directions.
          ...(evaluation.directions ? { directions: directionsToDocument(evaluation.directions) } : {}),
          // Frozen standards travel with the record (ADR-013 D6), so the
          // numbers above stay re-derivable after any recalibration.
          standardSnapshots: Object.fromEntries(
            Object.entries(inputs.standardSnapshots).map(([key, snap]) => [key, standardSnapshotToDocument(snap)]),
          ),
          // Phase 49H: the temperature instrument, frozen for the certificate.
          // Absent when the record has none (no required round, nothing picked).
          ...(evaluation.environmentInstrument
            ? { environmentInstrument: standardSnapshotToDocument(evaluation.environmentInstrument) }
            : {}),
          // Phase 67A: the per-record standards (e.g. the stopwatch) with their
          // constants, frozen. Absent for a template that declares none.
          ...(evaluation.recordStandardSnapshots
            ? {
                recordStandardSnapshots: Object.fromEntries(
                  Object.entries(evaluation.recordStandardSnapshots).map(([id, snap]) => [
                    id,
                    standardSnapshotToDocument(snap),
                  ]),
                ),
              }
            : {}),
          // ADR-015 D7: frozen per-cell conversion — see buildConversionSnapshots.
          conversionSnapshots: Object.fromEntries(
            Object.entries(evaluation.conversionSnapshots).map(([key, snap]) => [key, conversionSnapshotToDocument(snap)]),
          ),
          // Phase 49B (D1): freeze the Job item's resolution and unit that
          // UUC_* were just evaluated with. Built from the stored document's
          // own contextSnapshot so every other key — capturedAt included —
          // is written back exactly as read.
          contextSnapshot: {
            ...recordSnap.data().contextSnapshot,
            // Phase 50H3 (owner decision 4): the Received Date as on the Job at commit.
            job: {
              ...recordSnap.data().contextSnapshot?.job,
              // App fix 8: the customer values chosen where Draft and Job differed.
              ...chosen.job,
              receivedDate: evaluation.jobReceivedDate,
              // Phase 54A: the Staff as on the Job at commit, and its printable name.
              assignedStaff: evaluation.jobStaff.assignedStaff,
              assignedStaffName: evaluation.jobStaff.assignedStaffName,
            },
            item: {
              ...recordSnap.data().contextSnapshot?.item,
              // App fix 8: the item values chosen where Draft and Job differed.
              ...chosen.item,
              resolution: evaluation.itemUuc.uucResolution,
              unit: evaluation.itemUuc.uucUnit,
              // Phase 50C (D1, D2, D4): what the certificate prints, as on the
              // Job at commit.
              certificateNumber: evaluation.itemCertificate.certificateNumber,
              calibrationDate: evaluation.itemCertificate.calibrationDate,
              calibrationMethods: evaluation.itemCertificate.calibrationMethods,
              // Phase 69A (R7): Serial / ID / Accessory as on the Job at commit.
              serialNumber: evaluation.itemCertificate.serialNumber,
              assetTag: evaluation.itemCertificate.assetTag,
              accessories: evaluation.itemCertificate.accessories,
            },
          },
          committedAt: serverTimestamp(),
          committedBy: userId,
        });

        return { recordNumber };
      });

      return result;
    } catch (error: any) {
      console.error('Error committing record:', error);
      if (error instanceof RecordNotCommittableError) throw error;
      if (error.message) throw error;
      throw new Error('Failed to commit record');
    }
  },

  /**
   * Phase 50C2: a draft evaluated the way commitRecord would evaluate it now,
   * for the DRAFT-watermarked certificate preview (owner decisions P1-P6).
   * Works on the record passed in — the rows, environment, inputs and
   * directions on screen — not the stored draft. Reads the Job item,
   * standards, temperature instrument, conversion rules and pinned version
   * as they are now, through the same readCommitInputs / evaluateForCommit
   * as commit. Writes nothing: no record, no counter, no number.
   *
   * `issues` is what commit would refuse with, in its words and order. A
   * cell or summary field with an error is left out, as at commit, so it
   * prints as missing. A Job or item that cannot be read throws, as commit
   * does.
   */
  async buildDraftPreview(draft: CalibrationRecord): Promise<{ record: CalibrationRecord; issues: string[] }> {
    try {
      if (draft.status !== 'draft') {
        throw new Error(`Only a draft is previewed this way; this record is "${draft.status}".`);
      }
      const inputs = await readCommitInputs(draft);

      // The pinned version as commitRecord's transaction reads it: the raw
      // stored snapshot, not recorderTemplateService's converted one.
      const versionSnap = await getDoc(
        doc(db, 'recorderTemplateVersions', `${draft.templateId}_v${draft.templateVersion}`),
      );
      if (!versionSnap.exists()) {
        throw new Error('The pinned template version for this record no longer exists.');
      }
      const snapshot: RecorderTemplate = (versionSnap.data() as any).snapshot;

      const evaluation = evaluateForCommit(snapshot, draft, inputs, new Date());
      return {
        issues: evaluation.issues,
        // What commitRecord would write over the draft, without the number,
        // the status or committedAt. A field commit leaves out when absent
        // (directions, environmentInstrument) keeps the draft's value here too.
        record: {
          ...draft,
          rows: evaluation.rows,
          summary: evaluation.summary,
          // Phase 50D2: the sentences commit would freeze — the record's own
          // here, each direction's inside `directions`.
          ...(evaluation.reportText ? { reportText: evaluation.reportText } : {}),
          ...(evaluation.directions ? { directions: evaluation.directions } : {}),
          standardSnapshots: inputs.standardSnapshots,
          ...(evaluation.environmentInstrument ? { environmentInstrument: evaluation.environmentInstrument } : {}),
          ...(evaluation.recordStandardSnapshots ? { recordStandardSnapshots: evaluation.recordStandardSnapshots } : {}),
          conversionSnapshots: evaluation.conversionSnapshots,
          contextSnapshot: {
            ...draft.contextSnapshot,
            job: {
              ...draft.contextSnapshot.job,
              receivedDate: evaluation.jobReceivedDate,
              assignedStaff: evaluation.jobStaff.assignedStaff,
              assignedStaffName: evaluation.jobStaff.assignedStaffName,
            },
            item: {
              ...draft.contextSnapshot.item,
              resolution: evaluation.itemUuc.uucResolution,
              unit: evaluation.itemUuc.uucUnit,
              certificateNumber: evaluation.itemCertificate.certificateNumber,
              calibrationDate: evaluation.itemCertificate.calibrationDate,
              calibrationMethods: evaluation.itemCertificate.calibrationMethods,
              serialNumber: evaluation.itemCertificate.serialNumber,
              assetTag: evaluation.itemCertificate.assetTag,
              accessories: evaluation.itemCertificate.accessories,
            },
          },
        },
      };
    } catch (error: any) {
      console.error('Error building draft preview:', error);
      if (error.message) throw error;
      throw new Error('Failed to build the draft preview');
    }
  },

  /**
   * `reviewedBy` mirrors `commitRecord`'s existing `committedBy` pattern —
   * added (Phase 5c) so firestore.rules can verify the reviewer is the
   * caller (`request.auth.uid`) and enforce separation of duties
   * (reviewer != createdBy) without trusting the client.
   */
  async reviewRecord(id: string, signature: DigitalSignature, userId: string): Promise<void> {
    try {
      const recordRef = doc(db, RECORDS_COLLECTION, id);
      await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(recordRef);
        if (!snap.exists()) throw new Error('Record not found');
        const data = snap.data() as any;
        if (data.status !== 'committed') {
          throw new Error(`Cannot review a record in status "${data.status}" — it must be committed first.`);
        }
        transaction.update(recordRef, {
          status: 'reviewed',
          reviewedAt: serverTimestamp(),
          reviewedBy: userId,
          reviewerSignature: { ...signature, signedDate: Timestamp.fromDate(signature.signedDate) },
        });
      });
    } catch (error: any) {
      console.error('Error reviewing record:', error);
      if (error.message) throw error;
      throw new Error('Failed to review record');
    }
  },

  /** `approvedBy` mirrors `reviewedBy` above — same reason (Phase 5c). */
  async approveRecord(id: string, signature: DigitalSignature, userId: string): Promise<void> {
    try {
      const recordRef = doc(db, RECORDS_COLLECTION, id);
      await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(recordRef);
        if (!snap.exists()) throw new Error('Record not found');
        const data = snap.data() as any;
        if (data.status !== 'reviewed') {
          throw new Error(`Cannot approve a record in status "${data.status}" — it must be reviewed first.`);
        }
        // Phase 50D2 (D3): certificate text holding an [unresolved: …] marker
        // stops Approve, checked on the record read in THIS transaction. The
        // pinned version is read only then, for the direction labels, so a
        // record without a marker approves with exactly the reads and the one
        // write it always had.
        if (unresolvedTextReason(data, {}) !== null) {
          let labels: Record<string, string> = {};
          if (data.directions) {
            try {
              const versionSnap = await transaction.get(
                doc(db, 'recorderTemplateVersions', `${data.templateId}_v${data.templateVersion}`),
              );
              const pinned: Array<{ id: string; label: string }> = versionSnap.exists()
                ? ((versionSnap.data() as any).snapshot?.directions ?? [])
                : [];
              labels = Object.fromEntries(pinned.map((direction) => [direction.id, direction.label]));
            } catch {
              // The labels only word the refusal; without them each direction is named by its id.
            }
          }
          throw new Error(unresolvedTextReason(data, labels)!);
        }
        transaction.update(recordRef, {
          status: 'approved',
          approvedAt: serverTimestamp(),
          approvedBy: userId,
          approverSignature: { ...signature, signedDate: Timestamp.fromDate(signature.signedDate) },
        });
      });
    } catch (error: any) {
      console.error('Error approving record:', error);
      if (error.message) throw error;
      throw new Error('Failed to approve record');
    }
  },

  /**
   * ADR-016 — voids a record: admin-only (enforced by firestore.rules; the
   * UI gates the action the same way, matching other admin-only actions in
   * this codebase), at ANY status, with a mandatory non-empty reason. Soft
   * delete — the document is never removed (`allow delete: if false` stays
   * exactly as written); this only flips `status` to 'voided' and records
   * why.
   *
   * `statusBeforeVoid` is captured from THIS transaction's own read of the
   * record — never inferred, never trusted from a caller-supplied value —
   * matching ADR-016 D5 and the rule's own enforcement
   * (`statusBeforeVoid == resource.data.status`).
   *
   * Returns `remainingLiveCount` — how many LIVE records (this one now
   * excluded) still reference this record's template, at any version.
   * ADR-016 D3's second half: if this was the last one, voiding it just
   * unlocked a version reset, and the caller must say so rather than let
   * that be a silent side effect (Task 5).
   */
  async voidRecord(id: string, voidedBy: string, reason: string): Promise<{ remainingLiveCount: number }> {
    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      throw new Error('A reason is required to void a record.');
    }
    try {
      const recordRef = doc(db, RECORDS_COLLECTION, id);
      let templateId = '';
      await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(recordRef);
        if (!snap.exists()) throw new Error('Record not found');
        const data = snap.data() as any;
        if (data.status === 'voided') throw new Error('This record is already voided.');
        templateId = data.templateId;
        transaction.update(recordRef, {
          status: 'voided',
          voidedAt: serverTimestamp(),
          voidedBy,
          voidReason: trimmedReason,
          statusBeforeVoid: data.status,
        });
      });
      const remainingLiveCount = await this.getRecordCountByTemplateId(templateId);
      return { remainingLiveCount };
    } catch (error: any) {
      console.error('Error voiding record:', error);
      if (error.message) throw error;
      throw new Error('Failed to void record');
    }
  },

  /**
   * ADR-016 D5 — restores a voided record to `statusBeforeVoid`. Mirrors
   * firestore.rules' own `restoreTargetStatus()` fallback (falls back to
   * 'draft' if `statusBeforeVoid` is missing or not one of the five real
   * statuses — reachable only for a document that became 'voided' some
   * other way than this service, e.g. a console edit) so the client always
   * requests exactly what the rule will accept; a mismatch here would make
   * every restore attempt fail server-side for no visible reason.
   *
   * Deliberately does NOT clear voidedAt/voidedBy/voidReason/
   * statusBeforeVoid — the rule only allows `status` to move on restore, so
   * they remain a permanent trace that this record was once voided (the
   * same way `supersededBy` is never cleared either).
   */
  async restoreRecord(id: string): Promise<void> {
    try {
      const recordRef = doc(db, RECORDS_COLLECTION, id);
      // App fix 5 (2026-12-16): an item has one live record. Restoring to any status
      // other than Superseded is refused while another live record exists on the item.
      const before = await getDoc(recordRef);
      if (before.exists()) {
        const b = before.data() as any;
        const validBefore = ['draft', 'committed', 'reviewed', 'approved', 'superseded'];
        const targetBefore = validBefore.includes(b.statusBeforeVoid) ? b.statusBeforeVoid : 'draft';
        if (b.status === 'voided' && targetBefore !== 'superseded' && b.jobId && b.itemId) {
          const others = await this.getRecordsForItem(b.jobId, b.itemId);
          const live = others.find((r) => r.id !== id && r.status !== 'superseded');
          if (live) {
            throw new Error(
              `This item already has a live record (${live.recordNumber ? `#${live.recordNumber}` : live.status}). ` +
                'Void or revise that record first, then restore this one.'
            );
          }
        }
      }
      await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(recordRef);
        if (!snap.exists()) throw new Error('Record not found');
        const data = snap.data() as any;
        if (data.status !== 'voided') throw new Error('This record is not voided.');
        const validStatuses = ['draft', 'committed', 'reviewed', 'approved', 'superseded'];
        const target = validStatuses.includes(data.statusBeforeVoid) ? data.statusBeforeVoid : 'draft';
        transaction.update(recordRef, { status: target });
      });
    } catch (error: any) {
      console.error('Error restoring record:', error);
      if (error.message) throw error;
      throw new Error('Failed to restore record');
    }
  },

  /**
   * Creates a new Draft that supersedes a committed-or-later record.
   * Corrections never mutate a committed record (ADR-005).
   *
   * INHERITS the original's pinned `templateVersion` and PRE-FILLS the new
   * draft's rows/environment from the original's data (ADR-005, "Revisions
   * keep the original's pinned template version" — decided after Phase 5a,
   * which had this backwards: it re-resolved to the current active template
   * and started empty). The dominant reason to revise is a data error, not a
   * method change — the measurement method didn't change, so the maths must
   * not either. Re-resolving to a newer template version would silently
   * recompute untouched readings with different maths. Pre-filling matches
   * the actual task: the technician corrects one cell, not a full re-record.
   *
   * If the reason to revise IS that the template/formula was wrong, the
   * correct action is a fresh calibration against a newly published template
   * version, not a revision — a revision assumes the method was right.
   *
   * The context snapshot is freshly re-captured from the CURRENT job/item
   * state, not inherited — unlike template version and row data, this is
   * deliberate: ADR-005 itself cites "a wrong serial number" as a paradigm
   * reason to revise, and that lives in the context snapshot. Inheriting the
   * old (wrong) snapshot would make that class of correction impossible.
   *
   * The transaction protects the invariant that actually matters: the
   * original record's status is re-checked atomically with both writes,
   * using the status field itself as the exclusivity claim — if two
   * createRevision calls race, only one can win the transaction.update on
   * `originalRef`; Firestore's optimistic-concurrency retry re-reads the
   * loser's attempt and it correctly sees "already superseded".
   */
  async createRevision(originalId: string, reason: string, userId: string): Promise<string> {
    try {
      if (!reason.trim()) {
        throw new Error('A revision reason is required.');
      }

      const original = await this.getRecordById(originalId);
      if (!original) throw new Error('Record not found');
      if (original.status === 'draft') {
        throw new Error('A draft record does not need a revision — reopen and edit it directly.');
      }
      if (original.status === 'superseded') {
        throw new Error('This record has already been superseded — revise its replacement instead.');
      }

      const job = await getJobOrThrow(original.jobId);
      const item = findItemOrThrow(job, original.itemId);

      // Confirm the pinned version this revision will inherit still exists —
      // a defensive data-integrity check, not a re-resolution to anything current.
      const pinnedVersion = await recorderTemplateService.getVersion(original.templateId, original.templateVersion);
      if (!pinnedVersion) {
        throw new Error('The pinned template version for this record no longer exists.');
      }

      const originalRef = doc(db, RECORDS_COLLECTION, originalId);
      const newRef = doc(collection(db, RECORDS_COLLECTION));

      await runTransaction(db, async (transaction) => {
        const originalSnap = await transaction.get(originalRef);
        if (!originalSnap.exists()) throw new Error('Record not found');
        const originalData = originalSnap.data() as any;

        if (originalData.status === 'draft') {
          throw new Error('A draft record does not need a revision — reopen and edit it directly.');
        }
        if (originalData.status === 'superseded') {
          throw new Error('This record has already been superseded — revise its replacement instead.');
        }

        const now = new Date();
        const revision: Omit<CalibrationRecord, 'id'> = {
          jobId: original.jobId,
          itemId: original.itemId,
          equipmentTypeId: original.equipmentTypeId,
          templateId: original.templateId,
          templateVersion: original.templateVersion,
          contextSnapshot: buildContextSnapshot(job, item),
          // Pre-filled from the original — deep-copied so editing the
          // revision's rows can never reach back and mutate the (immutable,
          // committed-or-later) original's arrays/objects.
          environment: original.environment.map((round) => ({ ...round })),
          rows: original.rows.map((row) => ({ ...row })),
          // Phase 49D: copied like rows. Values are booleans/strings, so one
          // spread is a full copy.
          recordInputs: { ...(original.recordInputs ?? {}) },
          // Phase 49H: the pick is copied; the frozen instrument is not — the
          // revision's own commit freezes the device as it is then.
          ...(original.environmentInstrumentId ? { environmentInstrumentId: original.environmentInstrumentId } : {}),
          // Phase 67A (owner ruling R3): the per-record standard picks are
          // copied the same way; their frozen snapshots are not.
          ...(original.recordStandardIds ? { recordStandardIds: { ...original.recordStandardIds } } : {}),
          // Phase 49F: each direction's rows (deep-copied like rows), reporting
          // unit and REAL UUC overrides — see directionsForRevision. Its
          // summary and conversion snapshots are dropped, as the record's own
          // summary is on the next line.
          ...(original.directions
            ? { directions: directionsForRevision(original.directions, original.contextSnapshot.item) }
            : {}),
          summary: {},
          status: 'draft',
          supersedes: originalId,
          revisionReason: reason,
          createdAt: now,
          createdBy: userId,
        };

        transaction.set(newRef, recordToDocument(revision));
        transaction.update(originalRef, { status: 'superseded', supersededBy: newRef.id });
      });

      return newRef.id;
    } catch (error: any) {
      console.error('Error creating revision:', error);
      if (error.message) throw error;
      throw new Error('Failed to create revision');
    }
  },
};
