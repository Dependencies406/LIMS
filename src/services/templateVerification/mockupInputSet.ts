/**
 * Phase 80G — a mock-up input set: one record's typed inputs, made by the
 * generator (mockupGenerator.ts) or mapped from a Reference Case, and the
 * arguments each of its directions is evaluated with.
 *
 * `evaluationArgs` repeats Commit's sequence for a template with directions
 * (calibrationRecordService.ts evaluateDirectionsForCommit, :466-553) with the
 * SAME exported functions and nothing of its own: enabledDirections, then per
 * enabled direction (template order) the reference-standard check,
 * effectiveDirectionUuc, environmentToEnvMap (with the record standards), the
 * direction-input checks, the rows that hold data, and the text names
 * DIR_NAME / DIR_UNIT / UUC_UNIT / REMARK. Commit's function is not exported,
 * so the sequence is written out here: if Commit's sequence changes, this file
 * does not follow by itself.
 *
 * Where Commit records an issue and goes on, this THROWS once, listing every
 * issue, and returns nothing: a mock-up set Commit would refuse is a generator
 * defect, never a partial result. REMARK is always "" (a mock-up set has no
 * remark).
 *
 * Pure: no Firestore, no React, no dates, no randomness.
 */

import type { RecordRow, RecorderTemplate, RoundEnvironment } from '../../types';
import type { CellValue } from '../../modules/recorder/formula';
import {
  findStandardColumnKey,
  isRowEmpty,
  type ReportTextNames,
  type StandardsById,
} from '../recorderTemplateMockup';
import {
  effectiveDirectionUuc,
  enabledDirections,
  environmentToEnvMap,
  parseDirectionInput,
  withRecordNumberInputs,
  type RecordStandardEnv,
} from '../recordEnvironment';
import { recordCheckboxIds, recordNumberInputIds } from '../recorderTemplateValidation';

export interface MockDirectionInput {
  /** Every row holds data. */
  rows: RecordRow[];
  reportUnit: string | null;
  /** Direction input boxes, as typed (TEXT). */
  inputs?: Record<string, string>;
}

export interface MockInputSet {
  /** 'S01', 'S02', ... in generation order. */
  setId: string;
  /** TEXT, as typed. */
  uucResolution: string;
  uucUnit: string;
  recordInputs: Record<string, boolean>;
  environment: RoundEnvironment[];
  standards: StandardsById;
  recordStandards?: RecordStandardEnv;
  /** Only enabled directions, keyed by direction id. */
  directions: Record<string, MockDirectionInput>;
  /** Branch keys this set needed more than one row for (Task 3). */
  addedRowsFor?: string[];
}

export interface DirectionEvaluationArgs {
  directionId: string;
  rows: RecordRow[];
  env: Record<string, CellValue>;
  standards: StandardsById;
  textNames: ReportTextNames;
}

/** calibrationRecordService.ts:402-410 (private there), copied unchanged. */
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
 * The arguments evaluateMockup receives at Commit for each enabled direction
 * of `set`, in template order. Throws, listing every issue, where Commit would
 * refuse the record (the checks of calibrationRecordService.ts:466-537).
 */
export function evaluationArgs(template: RecorderTemplate, set: MockInputSet): DirectionEvaluationArgs[] {
  const issues: string[] = [];
  const templateDirections = template.directions ?? [];
  // :467-477
  const enabled = enabledDirections(template, set.recordInputs);
  if (enabled.length === 0) {
    const boxLabels = templateDirections.map(
      (direction) =>
        (template.recordInputs ?? []).find((field) => field.id === direction.enabledBy)?.label?.trim() ||
        direction.enabledBy,
    );
    const listed = [...new Set(boxLabels)].map((label) => `'${label}'`).join(', ');
    throw new Error(`Mock input set ${set.setId}: No direction is ticked. Tick at least one of: ${listed}.`);
  }

  // :479-483
  const standardColumnKey = findStandardColumnKey(template);
  const allDirectionIds = templateDirections.map((direction) => direction.id);
  const declaredInputs = template.directionInputs ?? [];
  const result: DirectionEvaluationArgs[] = [];

  for (const direction of enabled) {
    const prefix = `${direction.label}: `;
    const data = set.directions[direction.id];
    const rows = data?.rows ?? [];

    // :495-501, the fail-closed standard check.
    for (const standardId of collectStandardIds(rows, standardColumnKey)) {
      if (!set.standards[standardId]) {
        issues.push(
          `${prefix}A row references reference standard '${standardId}', which could not be loaded. Reopen the record and re-select it.`,
        );
      }
    }

    // :503-515. Commit passes the direction's data as the override; a mock-up
    // direction holds no UUC override (MockDirectionInput has none), so the
    // Job item's values are used, as Commit does for a direction without one.
    const uuc = effectiveDirectionUuc({ uucResolution: set.uucResolution, uucUnit: set.uucUnit }, undefined);
    const env = environmentToEnvMap(
      set.environment,
      data?.reportUnit,
      uuc,
      // Phase 88A: as Commit. A set holds checkbox values only, so a number
      // input reads awaiting-input here — never a value the generator made up.
      withRecordNumberInputs({ checkboxIds: recordCheckboxIds(template), values: set.recordInputs }, recordNumberInputIds(template)),
      {
        directionIds: allDirectionIds,
        current: direction.id,
        inputs: { ids: declaredInputs.map((input) => input.id), values: data?.inputs },
      },
      set.recordStandards,
    );

    // :519-527
    for (const input of declaredInputs) {
      const inputLabel = input.label?.trim() || input.id;
      const text = data?.inputs?.[input.id];
      if (typeof text !== 'string' || text.trim() === '') {
        issues.push(`${prefix}${inputLabel} has no value.`);
      } else if (parseDirectionInput(text) === null) {
        issues.push(`${prefix}${inputLabel} is not a number.`);
      }
    }

    // :529-537
    const nonEmptyRows = rows.filter((row) => !isRowEmpty(template, row));
    if (nonEmptyRows.length === 0) {
      issues.push(`${prefix}no calibration point entered.`);
      continue;
    }

    // :541-553, REMARK "" (a mock-up set has no remark).
    result.push({
      directionId: direction.id,
      rows: nonEmptyRows,
      env,
      standards: set.standards,
      textNames: { DIR_NAME: direction.label, DIR_UNIT: data?.reportUnit ?? null, UUC_UNIT: uuc.uucUnit, REMARK: '' },
    });
  }

  if (issues.length > 0) {
    throw new Error(`Mock input set ${set.setId}: ${issues.join(' ')}`);
  }
  return result;
}
