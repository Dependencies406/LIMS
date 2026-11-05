/**
 * referenceStandardVariables.ts
 *
 * ADR-013 D4: turns the reference standard selected in ONE ROW into the
 * `STD_*` variable map the evaluator resolves against — exactly the shape
 * `env` already has for `ENV_*` (ADR-009). No grammar change; `STD_` is a
 * name-resolution concern only.
 *
 * The difference from `ENV_`: `env` is record-scoped and broadcast to every
 * row, whereas this is built PER ROW from that row's own standard column.
 * Two rows using different standards therefore evaluate with different
 * coefficients, which is the entire point of the phase.
 *
 * ── ADR-014: WHERE THE DATA NOW COMES FROM ─────────────────────────────────
 *
 * The source is a `ConversionEquation` plus its parent equipment record, not
 * the retired `ReferenceStandard` entity. One transducer is ONE equipment
 * record with one equation per calibrated range (D1).
 *
 * `buildStandardVariables` still takes a plain `StandardVariableSource` rather
 * than the equation itself, deliberately:
 *
 *   - The conversion from stored to canonical form happens ONCE, in
 *     `equationToStandardSource` below, which is the only caller that touches
 *     a `ConversionEquation`. Coefficients reach this function already
 *     canonical ascending (D4).
 *   - A committed record replays from its SNAPSHOT, not from live equations
 *     (D6). The snapshot is not a `ConversionEquation` and never will be.
 *     Both paths produce the same structural source, so `buildStandardVariables`
 *     has exactly one input shape and no idea which path it came from.
 *
 * ── THE ONE EXCEPTION TO ADR-010's STRICT EMPTY SEMANTICS ──────────────────
 *
 * `STD_C0`..`STD_C5` beyond the stored polynomial degree resolve to 0 rather
 * than raising `awaiting-input`. A polynomial's absent higher terms genuinely
 * ARE zero; that is not missing data.
 *
 * The exception is confined here, structurally, by two facts:
 *
 *   1. It lives ONLY in `buildStandardVariables`, in the coefficient loop.
 *      Nothing else in the codebase substitutes a value for an empty one.
 *   2. `buildStandardVariables` is only ever called with a standard in hand.
 *      A row with NO standard selected never reaches this function — the
 *      caller passes `null` for the whole map and the evaluator raises
 *      `awaiting-input` for every `STD_*`, coefficient slots included.
 *
 * Everything else the standard might be missing (`uCal`, `uA`, `uB`, `uC`,
 * `resolution`) is written as `null` and therefore still errors, per ADR-010.
 * The evaluator's `STD_` branch is a byte-for-byte copy of its `ENV_` branch;
 * it has no knowledge of this exception and cannot apply it to anything else.
 */

import { tokenize, type CellValue } from '../modules/recorder/formula';
import type {
  ConversionEquation,
  EquipmentRecord,
  ForceUnit,
  ReferenceStandardSnapshot,
} from '../types';
import { toCanonicalAscending } from './conversionEquationAdapter';
import { forceUnitToNewtons, isLengthUnit } from './forceUnits';

/** Highest coefficient slot exposed to formulas (ADR-013 D4). */
export const MAX_COEFFICIENT_INDEX = 5;

/**
 * Every valid `STD_*` name with a FIXED spelling. The validator checks against
 * exactly this list, plus the open-ended `STD_K{n}` shape below (ADR-021).
 *
 * `STD_UA`/`STD_UB`/`STD_UC` were removed here by ADR-021 and are deliberately
 * NOT in this list any more — see `RETIRED_STANDARD_VARIABLE_NAMES`.
 */
export const STANDARD_VARIABLE_NAMES: string[] = [
  ...Array.from({ length: MAX_COEFFICIENT_INDEX + 1 }, (_, i) => `STD_C${i}`),
  'STD_TO_N',
  'STD_UCAL',
  'STD_RESOLUTION',
];

// ── Equipment constants as `STD_K{n}` (ADR-021) ─────────────────────────────
//
// The three uncertainty contributors used to be fixed fields on the
// CONVERSION EQUATION, reachable as STD_UA/STD_UB/STD_UC. They are now the
// equipment's OWN named constants (`equipmentControl/{id}/constants`), which
// is where the laboratory already maintains them, and there may be any number
// of them — hence a pattern rather than a list.
//
// ── RESOLVABLE BUT NOT OFFERABLE ───────────────────────────────────────────
//
// A RecorderTemplateVersion published before this phase still says `STD_UA`,
// and ADR-005 pins a committed record to the version it was issued under. So
// `buildStandardVariables` below STILL emits STD_UA/UB/UC from the stored
// uA/uB/uC, or every certificate reprint from an older version would break.
// What retires is only the OFFER: the three names are gone from this list,
// from STD_DOCS, from the variable disclosure and from autocomplete, and the
// validator rejects them in a template being EDITED. Nothing rejects them
// while replaying a pinned version, because nothing validates on that path
// (`recorderTemplateMockup`/`recordCalculationTrace` take
// `validateColumnFormulas`'s evaluation order and discard its issues).

/** `STD_K7` -> 7. The only place this shape is spelled out on the services side. */
export const STANDARD_CONSTANT_PATTERN = /^STD_K([1-9]\d*)$/;

/**
 * The retired names and what replaces them, per the owner's decision of
 * 2026-09-10: the mapping is the SAME on every equipment. Single source for
 * the validator's "use this instead" message, the migration script, and the
 * documentation.
 */
export const RETIRED_STANDARD_VARIABLE_NAMES: Record<string, string> = {
  STD_UA: 'STD_K1',
  STD_UB: 'STD_K2',
  STD_UC: 'STD_K3',
};

/**
 * An equipment's constants in the form the formula path consumes: the
 * CANONICAL `k{n}` key mapped to its value.
 *
 * Keyed `k1`, not `1` or `STD_K1`, deliberately — this shape is stored on a
 * committed record, and someone reading that document should see the same
 * label the Equipment Constants tab shows them. The `STD_K` spelling is a
 * formula-language concern and is applied at the last moment, in
 * `buildStandardVariables`.
 *
 * Only finite numbers appear. A constant whose stored value is not one does
 * not exist as far as formulas are concerned — identical on the live and the
 * snapshot path, so the two can never disagree, and `Infinity`/`NaN` never
 * reaches Firestore (which cannot store either).
 */
export type EquipmentConstantValues = Record<string, number>;

/**
 * The number in a constant's key, or null when the key is not one.
 *
 * Accepts the legacy `c1`/`C1` spelling that `equipmentConstantService`'s own
 * private `normalizeKey` maps to `k1`, and the `K1` spelling its
 * case-insensitive `nextKey` tolerates. That function is NOT exported and
 * `equipmentConstantService.ts` is outside this phase's remit, so the rule is
 * re-stated here rather than imported — the same call, for the same reason,
 * that `templateIdRename.ts:636` made about `ID_PATTERN`.
 *
 * `k0` and `k01` are deliberately NOT keys: `nextKey` starts at `k1` and never
 * pads, and admitting `k01` would make it collide with `k1`. They read as
 * "not a constant", not as constant 1.
 */
const CONSTANT_KEY_PATTERN = /^[kKcC]([1-9]\d*)$/;

export function constantIndex(key: string): number | null {
  const match = CONSTANT_KEY_PATTERN.exec(key.trim());
  return match ? Number(match[1]) : null;
}

/** `7` -> `STD_K7`. The inverse of `STANDARD_CONSTANT_PATTERN`. */
export function standardConstantName(index: number): string {
  return `STD_K${index}`;
}

/**
 * `EquipmentConstant[]` (or anything with `key`/`value`) to the map the
 * evaluator path takes. Unusable entries are DROPPED, never defaulted:
 * a key that is not `k{n}`, or a value that is not a finite number.
 *
 * A gap survives as a gap. Deleting k2 leaves k1 and k3, and k3 stays k3
 * (`equipmentConstantService.nextKey` returns `k{max+1}`), so `STD_K2` on that
 * equipment is a genuine "this constant does not exist" rather than an
 * off-by-one.
 */
export function toConstantValues(
  constants: ReadonlyArray<{ key: string; value: number }>,
): EquipmentConstantValues {
  const values: EquipmentConstantValues = {};
  for (const constant of constants) {
    const index = constantIndex(constant.key ?? '');
    if (index === null) continue;
    if (typeof constant.value !== 'number' || !Number.isFinite(constant.value)) continue;
    values[`k${index}`] = constant.value;
  }
  return values;
}

/**
 * What `buildStandardVariables` needs, stated structurally so both the live
 * path (`equationToStandardSource`) and the committed path (a stored
 * `ReferenceStandardSnapshot`) satisfy it without either knowing about the
 * other.
 *
 * `coefficients` here is ALWAYS canonical ascending — `coefficients[i]`
 * multiplies `Rⁱ`. Anything holding the stored descending order must pass
 * through `toCanonicalAscending` before it gets here (ADR-014 D4).
 */
export interface StandardVariableSource {
  /** Canonical ASCENDING. Index i multiplies R^i; index 0 is the constant. */
  coefficients: number[];
  /** Force unit the polynomial produces. Drives STD_TO_N. */
  outputUnit: string;
  resolution?: number;
  uCal?: number;
  uA?: number;
  uB?: number;
  uC?: number;
  /**
   * The parent EQUIPMENT's named constants, keyed `k{n}` — drives `STD_K{n}`
   * (ADR-021). Absent on every snapshot written before that ADR, which is
   * exactly what makes an old record replay unchanged: no constants means no
   * `STD_K*` resolves, and its formulas never mention one.
   */
  constants?: EquipmentConstantValues;
}

// ── The composite standard key (ADR-014 D3) ─────────────────────────────────
//
// The `standard` cell must identify BOTH the equipment and the equation, since
// an equation is only meaningful together with the device it belongs to. A
// record cell is a `CellValue` (`number | string | null | undefined`) and
// cannot hold an object, so the pair is encoded as one opaque string.
//
// Everything downstream — `collectStandardIds`, the snapshot map key, the
// evaluator's per-row lookup — treats it as an opaque key and never parses it.
// Only the picker (writing) and the fetch (reading) split it.

const STANDARD_KEY_SEPARATOR = '::';

/** Encodes an (equipmentId, equationId) pair as one cell value. */
export function makeStandardKey(equipmentId: string, equationId: string): string {
  return `${equipmentId}${STANDARD_KEY_SEPARATOR}${equationId}`;
}

/** Splits a composite key, or null when the value is not one. */
export function parseStandardKey(
  key: CellValue,
): { equipmentId: string; equationId: string } | null {
  if (typeof key !== 'string') return null;
  const index = key.indexOf(STANDARD_KEY_SEPARATOR);
  if (index <= 0) return null;
  const equipmentId = key.slice(0, index);
  const equationId = key.slice(index + STANDARD_KEY_SEPARATOR.length);
  if (!equipmentId || !equationId) return null;
  return { equipmentId, equationId };
}

/**
 * Re-sources a live equation into the shape the evaluator consumes (ADR-014).
 *
 * THE ONE PLACE a `ConversionEquation`'s stored descending coefficients become
 * canonical ascending, via the single adapter. Nothing else in the recorder
 * path reads `equation.coefficients` directly.
 *
 * `equation.divisor` is deliberately NOT read here (ADR-014 D5): unit scaling
 * is derived per job from `STD_TO_N` / `REPORT_TO_N`, and applying the stored
 * divisor as well would scale twice.
 */
export function equationToStandardSource(
  equation: ConversionEquation,
  /**
   * The PARENT EQUIPMENT's constants (ADR-021 D1) — they belong to the device,
   * not to one of its calibrated ranges, so they arrive alongside the equation
   * rather than off it. Optional because a caller that has no equipment in
   * hand (several tests, and any template with no `standard` column) is a
   * legitimate case: it simply resolves no `STD_K*`.
   */
  constants?: EquipmentConstantValues,
): StandardVariableSource {
  return {
    coefficients: toCanonicalAscending(equation),
    outputUnit: equation.outputUnit,
    resolution: equation.resolution,
    uCal: equation.uCal,
    uA: equation.uA,
    uB: equation.uB,
    uC: equation.uC,
    constants,
  };
}

/**
 * Builds the `STD_*` map for one row's standard.
 *
 * Call this ONLY when a standard is actually selected. For an unselected row
 * pass `null` as the evaluator's `std` context instead — do not call this with
 * a fabricated empty standard, which would hand the caller coefficients of 0
 * and silently compute a force of 0 N for a row nobody has filled in.
 */
export function buildStandardVariables(standard: StandardVariableSource): Record<string, CellValue> {
  const variables: Record<string, CellValue> = {};

  // ── The exception, and its only home ────────────────────────────────────
  // Slots within the stored degree take their coefficient; slots beyond it
  // are 0, because an absent higher term of a polynomial IS zero.
  const coefficients = Array.isArray(standard.coefficients) ? standard.coefficients : [];
  for (let i = 0; i <= MAX_COEFFICIENT_INDEX; i += 1) {
    const value = coefficients[i];
    variables[`STD_C${i}`] = typeof value === 'number' && Number.isFinite(value) ? value : 0;
  }

  // ── Everything below is ordinary ADR-010 territory: absent means empty, ──
  // ── and an empty consumed by a formula raises awaiting-input. ───────────

  // null (not 1) for an unrecognised unit: defaulting to newtons would apply a
  // silently wrong conversion factor, the exact failure class D5 exists to end.
  variables.STD_TO_N = forceUnitToNewtons(standard.outputUnit);

  variables.STD_UCAL = standard.uCal ?? null;
  variables.STD_RESOLUTION = standard.resolution ?? null;

  // Retired names, still resolved (ADR-021). Absent from
  // STANDARD_VARIABLE_NAMES so no author is offered them again; emitted here
  // so a record pinned to a version published before ADR-021 reprints the
  // numbers it was issued with. Deleting these three lines silently breaks
  // every such certificate.
  variables.STD_UA = standard.uA ?? null;
  variables.STD_UB = standard.uB ?? null;
  variables.STD_UC = standard.uC ?? null;

  // ── Equipment constants, ABSENT rather than 0 when missing (ADR-021) ─────
  // A key is written ONLY for a constant that exists. The evaluator's `STD_`
  // branch raises `invalid-computation` for a name its map has no key for, so
  // `STD_K3` on an equipment that has no k3 is a visible error and never a
  // silent zero. That distinction is the whole point: the STD_C* zero-fill
  // above is a statement about polynomials, and a missing uncertainty
  // component that reads as zero is precisely the defect ADR-013 D4 exists to
  // prevent. Keys are re-normalised through `constantIndex` so a legacy `c1`
  // resolves as STD_K1 no matter which path built the map.
  for (const [key, value] of Object.entries(standard.constants ?? {})) {
    const index = constantIndex(key);
    if (index === null) continue;
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    variables[standardConstantName(index)] = value;
  }

  return variables;
}

/** Parses an equipment record's ISO date field, or undefined when unset/invalid. */
function toDateOrUndefined(iso: string | undefined): Date | undefined {
  if (!iso) return undefined;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/**
 * Freezes a live equation and its parent equipment for storage on a committed
 * record (ADR-013 D6, ADR-014 D6).
 *
 * The stored `coefficients` are CANONICAL ASCENDING — already converted, never
 * the stored descending form. A later reader therefore cannot re-invert them
 * by accident: there is no second reversal anywhere downstream of this point.
 */
export function toStandardSnapshot(
  /**
   * ADR-021: widened structurally rather than by a third parameter. The one
   * caller that captures snapshots (`calibrationRecordService.commitRecord`)
   * is outside this phase's remit, so the equipment's constants must reach
   * this function ON the equipment it already passes — which is also where
   * they belong, since a constant is a property of the device (D1).
   *
   * An equipment resolved WITHOUT constants produces a snapshot with none,
   * which replays exactly like a pre-ADR-021 one.
   */
  equipment: EquipmentRecord & { constants?: EquipmentConstantValues },
  equation: ConversionEquation,
): ReferenceStandardSnapshot {
  // Written only when there is something to write: an empty or absent map adds
  // no field, so a snapshot for an equipment with no constants keeps exactly
  // the shape it had before ADR-021.
  const constants = equipment.constants;
  const hasConstants = !!constants && Object.keys(constants).length > 0;
  // Phase 49H: written only when typed, so blank never reaches a certificate as "".
  const traceability = equipment.traceability?.trim();
  // Phase 61A: the same rule, for the certificate's Manufacturer (ASTM E2309 15.1.5).
  const manufacturer = equipment.manufacturer?.trim();

  return {
    equipmentId: equipment.id,
    ...(hasConstants ? { constants } : {}),
    equationId: equation.id,
    displayName: `${equipment.name} — ${equation.name}`,
    equipmentName: equipment.name,
    ...(traceability ? { traceability } : {}),
    ...(manufacturer ? { manufacturer } : {}),
    equipmentCode: equipment.id,
    coefficients: toCanonicalAscending(equation),
    inputUnit: equation.inputUnit,
    outputUnit: equation.outputUnit,
    resolution: equation.resolution,
    rangeMin: equation.rangeMin,
    rangeMax: equation.rangeMax,
    uCal: equation.uCal,
    uA: equation.uA,
    uB: equation.uB,
    uC: equation.uC,
    serialNumber: equipment.serialNumber,
    calibrationDate: toDateOrUndefined(equipment.lastCalibrationDate),
    dueDate: toDateOrUndefined(equipment.nextCalibrationDate),
    capturedAt: new Date(),
  };
}

// ── Warnings: flag the improbable, never block (ADR-013 D3, D6) ────────────
// Choosing a standard is the metrologist's judgement. These surface a likely
// mistake; none of them prevents recording or committing.

export interface StandardWarning {
  kind: 'range' | 'due-date' | 'unit' | 'missing-constant' | 'status';
  message: string;
}

/** The minimum a range check needs, from either a live equation or a snapshot. */
export interface StandardRangeSource {
  displayName: string;
  rangeMin?: number;
  rangeMax?: number;
}

/**
 * Warns when a row's force level falls outside the standard's stated range.
 * Silent when either bound is unset — a standard with no numeric range simply
 * cannot be checked, which is not itself worth a warning.
 *
 * Direction disagreement (ADR-013 D3) is NOT checked here: directions are D7
 * and explicitly out of scope for this phase, so no row carries a direction to
 * compare against yet.
 */
export function checkForceInRange(
  standard: StandardRangeSource,
  force: number | null | undefined,
): StandardWarning | null {
  if (force === null || force === undefined || !Number.isFinite(force)) return null;
  if (standard.rangeMin === undefined || standard.rangeMax === undefined) return null;
  if (force >= standard.rangeMin && force <= standard.rangeMax) return null;
  return {
    kind: 'range',
    message: `${force} is outside ${standard.displayName}'s range of ${standard.rangeMin}–${standard.rangeMax}.`,
  };
}

// ── The one check that is an ERROR, not a warning (ADR-021) ────────────────
//
// Every other check in this file is advisory by design: choosing a standard is
// the metrologist's judgement (D3), so an out-of-range point or a past-due
// device warns and lets them proceed. A formula asking for a constant the
// selected equipment does not have is different in kind — it is not a
// judgement call, the number simply cannot be computed, and the cell already
// shows `invalid-computation`. What is missing without this check is the
// DIAGNOSIS: which equipment, and how many constants it actually has.

/**
 * Every `STD_K{n}` a set of formula sources consumes, deduplicated, in
 * ascending index order.
 *
 * Found by LEXING each source, never by scanning its text: `STD_K1` occurs
 * inside `STD_K12`, and a substring match would report a constant the formula
 * does not use. Same reasoning, and the same lexer, as `templateIdRename.ts`.
 * A source that does not tokenize contributes nothing — a half-typed draft
 * formula is not evidence that a constant is missing.
 */
export function collectConsumedConstantIndices(sources: Iterable<string>): number[] {
  const found = new Set<number>();
  for (const source of sources) {
    if (!source) continue;
    let tokens;
    try {
      tokens = tokenize(source);
    } catch {
      continue;
    }
    for (const token of tokens) {
      if (token.type !== 'identifier') continue;
      const match = STANDARD_CONSTANT_PATTERN.exec(token.value);
      if (match) found.add(Number(match[1]));
    }
  }
  return [...found].sort((a, b) => a - b);
}

/**
 * Errors when a row's formulas consume a constant the row's selected
 * equipment does not have.
 *
 * Names the equipment and the highest constant it actually holds, because
 * "STD_K9 is not a known reference standard value" — which is what the cell
 * shows on its own — does not tell the technician whether they picked the
 * wrong device or the template is wrong.
 *
 * Silent when the equipment has NO constants at all: that is a template using
 * no `STD_K*`, or an equipment nobody has filled in yet, and neither is
 * diagnosed usefully by this message. The per-cell error still stands.
 */
export function checkRequiredConstants(
  standard: { displayName: string; constants?: EquipmentConstantValues },
  consumedIndices: readonly number[],
): StandardWarning | null {
  const available = new Set<number>();
  for (const key of Object.keys(standard.constants ?? {})) {
    const index = constantIndex(key);
    if (index !== null) available.add(index);
  }
  if (available.size === 0) return null;

  const missing = consumedIndices.filter((index) => !available.has(index));
  if (missing.length === 0) return null;

  const highest = Math.max(...available);
  const names = missing.map(standardConstantName).join(', ');
  return {
    kind: 'missing-constant',
    message:
      `${standard.displayName} has no ${missing.length > 1 ? 'constants' : 'constant'} ${names}. ` +
      `The highest constant this equipment has is ${standardConstantName(highest)}. ` +
      `Either select an equipment that has ${missing.length > 1 ? 'them' : 'it'}, or add ` +
      `${missing.length > 1 ? 'those constants' : 'that constant'} on the equipment's Constants tab.`,
  };
}

/**
 * Warns when the standard was out of calibration on the date being recorded.
 * Calibrating against an out-of-calibration standard is an accreditation
 * finding (ADR-013 D6) — but it is the metrologist's call, so this warns only.
 */
export function checkStandardDueDate(
  standard: { displayName: string; dueDate?: Date },
  calibrationDate: Date | null | undefined,
): StandardWarning | null {
  if (!standard.dueDate || !calibrationDate) return null;
  if (standard.dueDate >= calibrationDate) return null;
  return {
    kind: 'due-date',
    message: `${standard.displayName} was due for recalibration on ${standard.dueDate.toLocaleDateString()}, before this calibration date.`,
  };
}

/**
 * Warns when a stored `divisor` disagrees with what the equation's own units
 * claim (ADR-014 D5).
 *
 * The equipment calculator computes `raw polynomial ÷ divisor = outputUnit`.
 * So `divisor = 1` is the only value consistent with "the polynomial produces
 * `outputUnit`" — the claim `outputUnit` makes, and the claim the recorder
 * relies on when it multiplies by `STD_TO_N`.
 *
 * A divisor of anything else means the raw polynomial is in a DIFFERENT unit
 * from the one `outputUnit` names. The recorder does not apply the divisor
 * (D5), so such an equation yields a force wrong by exactly that factor —
 * ~1000x for the divisor of 1000 seen in real data.
 *
 * Warning rather than blocking, and surfaced in the equipment UI, is the point:
 * it exposes the bad data instead of silently honouring or silently ignoring it.
 */
export function checkDivisorAgreement(
  equation: { name: string; divisor: number; outputUnit: string },
): StandardWarning | null {
  if (equation.divisor === 1) return null;
  return {
    kind: 'unit',
    message:
      `"${equation.name}" stores a divisor of ${equation.divisor}, but its output unit is ` +
      `"${equation.outputUnit}". Those disagree: dividing by ${equation.divisor} means the ` +
      `polynomial does not produce ${equation.outputUnit} directly. The recorder ignores the ` +
      `divisor and converts using the output unit, so values from this equation would be off ` +
      `by a factor of ${equation.divisor}. Correct the coefficients or the output unit.`,
  };
}

/**
 * Warns when an equation's output unit is not one the newton table knows
 * (ADR-014). Such a unit makes `STD_TO_N` null, which turns every force
 * formula on that row into `awaiting-input` — correct, but opaque unless the
 * cause is named. Legacy free-text values like "kg" are the expected trigger.
 */
export function checkOutputUnitRecognised(
  standard: { displayName: string; outputUnit: string },
): StandardWarning | null {
  if (forceUnitToNewtons(standard.outputUnit) !== null) return null;
  // Phase 61A: mm is a known unit too, for a displacement standard.
  if (isLengthUnit(standard.outputUnit)) return null;
  return {
    kind: 'unit',
    message: `${standard.displayName} has output unit "${standard.outputUnit}", which LIMS does not recognise. Values cannot be converted until this is corrected — choose an Output Unit from the list.`,
  };
}

/** Re-exported so callers converting units do not reach past this module. */
export type { ForceUnit };
