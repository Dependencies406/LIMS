/**
 * recordEnvironment.ts
 *
 * Pure logic behind the environment block (Task 2): exactly `roundCount`
 * built-in, non-deletable rounds. A round only becomes part of
 * `CalibrationRecord.environment` once its temperature is filled with a valid
 * number.
 *
 * Phase 49E: temperature only — relative humidity is no longer recorded (owner
 * decision E1). A round may be "needed only when ticked" (the template's
 * `environmentRounds[i].requiredWhen`), so "complete" now means "every
 * REQUIRED round is present". `requiredRoundIndexes` is the one place that rule
 * lives; the screen, the Commit button and commitRecord all call it.
 */

import type {
  EnvironmentRoundSetting,
  RecordInputValue,
  RecorderTemplate,
  RoundEnvironment,
  TemplateDirection,
} from '../types';
import { forceUnitToNewtons } from './forceUnits';
import type { CellValue } from '../modules/recorder/formula';
import { recordStandardLabelKey, recordStandardPickKey } from '../modules/recorder/formula/evaluator';

export interface EnvironmentRoundDraft {
  roundIndex: number;
  /** Raw text field content — kept as a string so a user can clear a field mid-edit. */
  temperatureC: string;
}

/** Seeds one draft per round (1..roundCount), pre-filling from any already-saved rounds. */
export function buildEnvironmentDrafts(roundCount: number, environment: RoundEnvironment[]): EnvironmentRoundDraft[] {
  const byRound = new Map(environment.map((round) => [round.roundIndex, round]));
  return Array.from({ length: roundCount }, (_, i) => {
    const roundIndex = i + 1;
    const existing = byRound.get(roundIndex);
    return {
      roundIndex,
      temperatureC: existing ? String(existing.temperatureC) : '',
    };
  });
}

function parseFiniteNumber(text: string): number | null {
  const trimmed = text.trim();
  if (trimmed === '') return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

/**
 * Derives the record's `environment` array from the current drafts — only
 * rounds whose temperature parses are included. Phase 49E: when
 * `requiredRounds` is given, a round not in it is left out too, so a round
 * that is not required never reaches the record. Never writes relativeHumidity.
 */
export function buildEnvironmentFromDrafts(
  drafts: EnvironmentRoundDraft[],
  requiredRounds?: number[],
): RoundEnvironment[] {
  const result: RoundEnvironment[] = [];
  for (const draft of drafts) {
    if (requiredRounds && !requiredRounds.includes(draft.roundIndex)) continue;
    const temperatureC = parseFiniteNumber(draft.temperatureC);
    if (temperatureC === null) continue;
    result.push({ roundIndex: draft.roundIndex, temperatureC });
  }
  return result;
}

/**
 * Phase 49E: the 1-based indexes of the rounds this record must fill, in
 * order. Round n (1..roundCount) is required when every id in
 * `environmentRounds[n-1].requiredWhen` is ticked (`recordInputs[id] === true`,
 * the same "only true counts" rule as REC_*). A missing entry, an empty entry
 * or an empty list means always required — so a template (or a published
 * snapshot) written before 49E requires every round, exactly as before.
 */
export function requiredRoundIndexes(
  template: Pick<RecorderTemplate, 'roundCount'> & { environmentRounds?: EnvironmentRoundSetting[] },
  recordInputs: Record<string, RecordInputValue> | undefined,
): number[] {
  const settings = template.environmentRounds ?? [];
  const required: number[] = [];
  for (let roundIndex = 1; roundIndex <= template.roundCount; roundIndex++) {
    const ids = settings[roundIndex - 1]?.requiredWhen ?? [];
    if (ids.every((id) => recordInputs?.[id] === true)) required.push(roundIndex);
  }
  return required;
}

/** Phase 49E: the round's name for the screen and commit messages — its label, trimmed, else "Round n". */
export function environmentRoundName(
  template: { environmentRounds?: EnvironmentRoundSetting[] },
  roundIndex: number,
): string {
  const label = template.environmentRounds?.[roundIndex - 1]?.label?.trim();
  return label ? label : `Round ${roundIndex}`;
}

/**
 * Phase 49E: true when every required round has a temperature in
 * `environment`. Surfaced so the Commit button shows the same "not ready"
 * state commitRecord would refuse with.
 */
export function isEnvironmentComplete(environment: RoundEnvironment[], requiredRounds: number[]): boolean {
  const present = new Set(environment.map((round) => round.roundIndex));
  return requiredRounds.every((roundIndex) => present.has(roundIndex));
}

/** Phase 49E: `environment` without the rounds that are not required (used when a box is unticked). */
export function keepRequiredRounds(environment: RoundEnvironment[], requiredRounds: number[]): RoundEnvironment[] {
  return environment.filter((round) => requiredRounds.includes(round.roundIndex));
}

/**
 * Builds the record-scoped scalar map evaluateMockup expects — the
 * `ENV_TEMP_R{n}` values plus `REPORT_TO_N`. Shared by
 * commit-time and live-recalculation evaluation so both go through one mapping.
 *
 * `REPORT_TO_N` lives here rather than in the row-scoped `STD_*` map because
 * the reporting unit is a property of the RECORD, not of the standard a
 * particular row selected (ADR-014 D5). Every row in a record reports in the
 * same unit; each row may use a different standard.
 *
 * It is `null` when the record has no reporting unit set, or when that unit is
 * not one the newton table knows — never a default of 1. Defaulting would
 * silently report newtons for a record meant to be in kN, which is the failure
 * class ADR-013 D5 exists to end.
 *
 * Phase 49B: when `uuc` is given, `UUC_RES` and `UUC_TO_N` are added from the
 * Job item's free-text resolution and unit — both `null`, never a default,
 * when the text does not parse (see `parseUucResolution`). `uuc` is an object
 * rather than two more positional arguments so "caller passed the item" and
 * "the item's resolution is undefined" stay distinguishable: every record
 * caller passes it, and an item with a blank field still gets `null` keys.
 *
 * Phase 49D: when `rec` is given, `REC_<id>` is added for every checkbox the
 * template defines — 1 when ticked in the record, 0 otherwise. A checkbox
 * always has a value, so these keys are never null.
 *
 * Phase 88A: `rec.numberIds`, when given, adds `REC_<id>` for every number
 * record input too — the number typed (`parseRecordNumberInput`), `null`
 * (awaiting-input, never 0) while blank or not a number. Without
 * `numberIds` the map is exactly what it was before 88A.
 *
 * Phase 49E: `ENV_RH_R{n}` is no longer emitted — relative humidity is not
 * recorded, and a saved pre-49E value is ignored.
 *
 * Phase 49F: when `direction` is given, `DIR_IS_<id>` is added for every
 * direction of the template — 1 for the one being evaluated, 0 for the rest.
 * The caller passes that direction's own `reportUnit` and effective `uuc`
 * (`effectiveDirectionUuc`) too. Without `direction` the map is exactly what
 * it was before 49F.
 *
 * Phase 67B: when `recordStandards` is given, each declared per-record
 * standard adds its two markers (label, pick) and, when picked,
 * `RSTD_<ID>_K<n>` for every constant the device has — a constant it lacks
 * gets no key, so it is an error and never 0. Without it, or with nothing
 * declared, the map is exactly what it was before 67B.
 */
export function environmentToEnvMap(
  environment: RoundEnvironment[],
  reportUnit?: string | null,
  uuc?: UucItemText,
  rec?: RecordInputEnv,
  direction?: DirectionEnv,
  recordStandards?: RecordStandardEnv,
): Record<string, CellValue> {
  const env: Record<string, CellValue> = {};
  for (const round of environment) {
    env[`ENV_TEMP_R${round.roundIndex}`] = round.temperatureC;
  }
  env.REPORT_TO_N = forceUnitToNewtons(reportUnit);
  if (uuc) {
    env.UUC_RES = parseUucResolution(uuc.uucResolution);
    env.UUC_TO_N = forceUnitToNewtons(uuc.uucUnit);
  }
  if (rec) {
    for (const id of rec.checkboxIds) {
      env[`REC_${id}`] = rec.values?.[id] === true ? 1 : 0;
    }
    for (const id of rec.numberIds ?? []) {
      env[`REC_${id}`] = parseRecordNumberInput(rec.values?.[id]);
    }
  }
  if (direction) {
    for (const id of direction.directionIds) {
      env[`DIR_IS_${id}`] = id === direction.current ? 1 : 0;
    }
    if (direction.inputs) {
      for (const id of direction.inputs.ids) {
        env[`DIR_IN_${id}`] = parseDirectionInput(direction.inputs.values?.[id]);
      }
    }
  }
  if (recordStandards) {
    for (const { id, label } of recordStandards.declared) {
      const pick = recordStandards.picks?.[id];
      env[recordStandardLabelKey(id)] = label;
      env[recordStandardPickKey(id)] = pick?.equipmentId || null;
      if (!pick?.equipmentId) continue;
      for (const [key, value] of Object.entries(pick.constants)) {
        const match = /^k([1-9]\d*)$/.exec(key);
        if (match && typeof value === 'number' && Number.isFinite(value)) env[`RSTD_${id}_K${match[1]}`] = value;
      }
    }
  }
  return env;
}

/**
 * Phase 67B: what `environmentToEnvMap` needs for `RSTD_<ID>_K<n>` — the
 * pinned template's `recordStandards` (`declared`, id and label) and, per id,
 * the picked device with its constants (`{ k1: n, … }`). Live constants while
 * drafting; the commit snapshot's at commit, in the draft preview and once
 * committed. An id with no entry in `picks` is not picked (awaiting-input).
 */
export interface RecordStandardEnv {
  declared: Array<{ id: string; label: string }>;
  picks?: Record<string, { equipmentId: string; constants: Record<string, number> } | undefined>;
}

/**
 * Phase 67B: `RecordStandardEnv` as one stable string for the recalculation
 * hook (freeze class, as `directionInputsKey`); '' when nothing is declared,
 * so a template without `recordStandards` passes exactly what it did before.
 */
export function recordStandardEnvKey(recordStandards: RecordStandardEnv | undefined): string {
  if (!recordStandards || recordStandards.declared.length === 0) return '';
  return JSON.stringify(recordStandards);
}

/** Phase 67B: the inverse of `recordStandardEnvKey`; undefined for ''. */
export function recordStandardEnvFromKey(key: string): RecordStandardEnv | undefined {
  return key ? (JSON.parse(key) as RecordStandardEnv) : undefined;
}

/**
 * Phase 67B: a template's declared per-record standards (id, label), or
 * undefined when it declares none — `RecordStandardEnv.declared`.
 */
export function declaredRecordStandards(
  template: Pick<RecorderTemplate, 'recordStandards'>,
): RecordStandardEnv['declared'] | undefined {
  const declared = (template.recordStandards ?? []).map(({ id, label }) => ({ id, label }));
  return declared.length > 0 ? declared : undefined;
}

/**
 * Phase 67B: a committed record's per-record standards, from its frozen
 * snapshots (`recordStandardSnapshots[<ID>].constants`), never live data.
 * Undefined when the template declares none.
 */
export function recordStandardEnvFromSnapshots(
  template: Pick<RecorderTemplate, 'recordStandards'>,
  snapshots: Record<string, { equipmentId: string; constants: Record<string, number> }> | undefined,
): RecordStandardEnv | undefined {
  const declared = declaredRecordStandards(template);
  if (!declared) return undefined;
  const picks: NonNullable<RecordStandardEnv['picks']> = {};
  for (const { id } of declared) {
    const snapshot = snapshots?.[id];
    if (snapshot) picks[id] = { equipmentId: snapshot.equipmentId, constants: snapshot.constants ?? {} };
  }
  return { declared, picks };
}

/**
 * Phase 49F: what `environmentToEnvMap` needs for `DIR_IS_*` — every direction
 * id of the pinned template (`directionIds`), in template order, and the id of
 * the direction being evaluated.
 *
 * Phase 49G2: `inputs`, when given, adds `DIR_IN_<id>` for every declared
 * direction input id (`ids`, template order), parsed from the evaluated
 * direction's own text (`values`) by `parseDirectionInput`. A blank or
 * unparsable box is `null` (awaiting-input), never 0. Without `inputs` the map
 * is exactly what it was before 49G2.
 */
export interface DirectionEnv {
  directionIds: string[];
  current: string;
  inputs?: { ids: string[]; values?: Record<string, string> };
}

/**
 * Phase 49G2: a direction input's number from the text typed in its box —
 * trimmed, then `Number()`, kept only when finite. Blank is `null`, never 0
 * ("not read yet"); `'0'` is a real reading of 0, and negatives are allowed (a
 * residual zero may read below zero). Unlike `parseUucResolution`, which
 * refuses 0. The env map, commit and the builder's Test Data all use this.
 */
export function parseDirectionInput(text: string | null | undefined): number | null {
  if (typeof text !== 'string') return null;
  const trimmed = text.trim();
  if (trimmed === '') return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

/**
 * Phase 49F (owner decision F4): the directions a record uses — those whose
 * `enabledBy` checkbox is ticked (`recordInputs[id] === true`, the same "only
 * true counts" rule as REC_*), in template order. An unticked direction keeps
 * its draft rows but is not committed. The one place this rule lives.
 */
export function enabledDirections(
  template: { directions?: TemplateDirection[] },
  recordInputs: Record<string, RecordInputValue> | undefined,
): TemplateDirection[] {
  return (template.directions ?? []).filter((direction) => recordInputs?.[direction.enabledBy] === true);
}

/**
 * Phase 49F (owner decision F3): the UUC resolution and unit text a direction
 * is evaluated with. The direction's own override when it is a non-blank
 * string, else the Job item's value (the same source a record without
 * directions uses). The one place this rule lives: commit calls it and
 * freezes what it returns, and the screen must call it too.
 */
export function effectiveDirectionUuc(
  jobItem: UucItemText,
  override: { uucResolution?: string; uucUnit?: string } | undefined,
): { uucResolution: string; uucUnit: string } {
  return {
    uucResolution: chooseOverride(override?.uucResolution, jobItem.uucResolution),
    uucUnit: chooseOverride(override?.uucUnit, jobItem.uucUnit),
  };
}

function chooseOverride(override: string | undefined, jobValue: string | null | undefined): string {
  return typeof override === 'string' && override.trim() !== '' ? override : (jobValue ?? '');
}

/**
 * Phase 49D: what `environmentToEnvMap` needs for `REC_*` — the pinned
 * template's checkbox ids (`recordCheckboxIds`) and the record's own values.
 * Only `=== true` counts as ticked; a missing value, `false` or a string is 0.
 *
 * Phase 88A: `numberIds` — the pinned template's number input ids
 * (`recordNumberInputIds`), read from the same `values`. Absent (or empty),
 * there is no number REC_* and the map is exactly as before.
 */
export interface RecordInputEnv {
  checkboxIds: string[];
  values?: Record<string, RecordInputValue>;
  numberIds?: string[];
}

/**
 * Phase 88A: `rec` with the template's number input ids added, or `rec`
 * itself (the same object) when there are none — so every caller of a
 * template without number inputs passes exactly what it did before.
 */
export function withRecordNumberInputs(rec: RecordInputEnv, numberIds: string[]): RecordInputEnv {
  return numberIds.length === 0 ? rec : { ...rec, numberIds };
}

/**
 * Phase 88A: a number record input's value. A Draft holds the text as typed:
 * trimmed, then `Number()`, kept only when finite (`parseDirectionInput`, the
 * same rule as a direction input box). A committed record holds the number
 * itself. Anything else — blank, not a number, a boolean, missing — is `null`
 * ("not entered yet"), never 0. `'0'` is a real 0.
 */
export function parseRecordNumberInput(value: RecordInputValue | null | undefined): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string') return parseDirectionInput(value);
  return null;
}

function recordNumberInputText(value: RecordInputValue | undefined): string {
  if (typeof value === 'number') return String(value);
  return typeof value === 'string' ? value : '';
}

/**
 * Phase 88A: a stable string standing for "what is in each number record
 * input" — `JSON.stringify` of `[id, text]` pairs in template order (a
 * committed number as `String(n)`, a blank box as `''`) — for a React
 * dependency list, for the same reason as `tickedCheckboxKey`. `''` when the
 * template has no number inputs, which `recordNumberInputsFromKey` reads as
 * "no number REC_* at all".
 */
export function recordNumberInputsKey(ids: string[], values: Record<string, RecordInputValue> | undefined): string {
  return ids.length === 0 ? '' : JSON.stringify(ids.map((id) => [id, recordNumberInputText(values?.[id])]));
}

/** The inverse of `recordNumberInputsKey`: the ids and their texts, or undefined for `''`. */
export function recordNumberInputsFromKey(key: string): { ids: string[]; values: Record<string, string> } | undefined {
  if (!key) return undefined;
  const pairs = JSON.parse(key) as Array<[string, string]>;
  return { ids: pairs.map(([id]) => id), values: Object.fromEntries(pairs) };
}

/**
 * Phase 49D: a stable string standing for "which checkboxes are ticked", e.g.
 * `'INSP1,REV'` — for a React dependency list, where a fresh object each render
 * would re-run the effect every render (the freeze class in
 * docs/reference/BUG_REPORT_RECORD_LOAD_FREEZE.md). Template order, so the
 * same ticks always give the same string.
 */
export function tickedCheckboxKey(
  checkboxIds: string[],
  values: Record<string, RecordInputValue> | undefined,
): string {
  return checkboxIds.filter((id) => values?.[id] === true).join(',');
}

/**
 * Phase 49G2: a stable string standing for "what is typed in each direction
 * input box" — `JSON.stringify` of `[id, text]` pairs in template order, a
 * blank box as `''` — for a React dependency list, for the same reason as
 * `tickedCheckboxKey`. `''` when the template has no direction inputs, which
 * `directionInputsFromKey` reads as "no DIR_IN_* at all".
 */
export function directionInputsKey(ids: string[], values: Record<string, string> | undefined): string {
  return ids.length === 0 ? '' : JSON.stringify(ids.map((id) => [id, values?.[id] ?? '']));
}

/** The inverse of `directionInputsKey`: `DirectionEnv.inputs`, or undefined for `''`. */
export function directionInputsFromKey(key: string): DirectionEnv['inputs'] {
  if (!key) return undefined;
  const pairs = JSON.parse(key) as Array<[string, string]>;
  return { ids: pairs.map(([id]) => id), values: Object.fromEntries(pairs) };
}

/** The inverse of `tickedCheckboxKey`: the key back into a values map. */
export function valuesFromTickedKey(key: string): Record<string, boolean> {
  const values: Record<string, boolean> = {};
  for (const id of key.split(',')) {
    if (id) values[id] = true;
  }
  return values;
}

/**
 * The Job item's resolution and unit, as the free text typed on the Job.
 *
 * These feed UUC_RES / UUC_TO_N by owner decision 49B-D1. They are NOT column
 * display units: a column's own unit fields (unit, unitMode, unitChoices) and
 * a record's columnUnits map still never reach a calculation, and
 * `recordColumnUnit.test.ts` still enforces that. The fields are named
 * `uucResolution` / `uucUnit` so they cannot be mistaken for those.
 * (That test is a textual grep over this file, so this comment avoids writing
 * the dotted field names out.)
 */
export interface UucItemText {
  uucResolution?: string | null;
  uucUnit?: string | null;
}

/**
 * `UUC_RES` from the Job item's resolution text: trimmed, then `Number()`.
 * `null` unless the result is a finite number greater than 0 — so a blank
 * field, `'abc'`, `'0'`, `'-1'` and `'0.01N'` (a unit typed into the field)
 * all surface as awaiting-input rather than a guessed value.
 */
export function parseUucResolution(text: string | null | undefined): number | null {
  if (typeof text !== 'string') return null;
  const trimmed = text.trim();
  if (trimmed === '') return null;
  const n = Number(trimmed);
  return Number.isFinite(n) && n > 0 ? n : null;
}
