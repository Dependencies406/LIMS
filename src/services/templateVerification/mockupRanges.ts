/**
 * Phase 80G — range data: what the mock-up input generator may type into a
 * record of one template (V22, V25, V29, V30). TYPES ONLY. The data of the
 * three fixtures is test data (src/services/__tests__/fixtures/
 * templateVerificationRanges.ts); where range data lives in the app is decided
 * in the storage / screen phases (V22).
 *
 * The ranges deliberately cross every threshold of the template's conditions,
 * beyond realistic readings (V25): a set made from them is mock-up data made to
 * cross every criterion, never a measurement.
 *
 * EVERYTHING in a set is mock data (V30, reversing V23): row inputs,
 * temperatures, direction inputs, the 'either' checkboxes, the UUC resolution,
 * AND the reference standards' coefficients and constants and the record
 * standards' constants, generated per set by the rules below. No real standard
 * appears in range data. Fixed: unit texts only.
 *
 * Temperatures (V29 a): a round is typed only when EVERY box of its
 * `requiredWhen` is ticked in the set (a round without `requiredWhen`, or with
 * an empty one, always); any other round is left out of `environment`.
 *
 * THE RULES, AND WHEN A VALUE OBEYS ONE (the generator and any check use
 * these definitions):
 *   - precision: a value obeys `{ decimals, minSignificant }` when applying the
 *     rule to it gives it back unchanged. Applying it: round to `decimals`
 *     places (Number(x.toFixed(decimals))); if that text, without sign, point
 *     and leading zeros, has fewer than `minSignificant` digits, round to
 *     `minSignificant` significant digits instead (Number(x.toPrecision(n))).
 *   - significant digits: a value obeys `{ significant: n }` when applying the
 *     rule to it gives it back unchanged. Applying it: Number(x.toPrecision(n))
 *     (0 gives 0).
 *   - list: the value is one of `values`.
 *   - range: min <= value <= max, and it obeys `precision`.
 *   - fixed: the value is `value`.
 *   - deviation: with b the base and f(v) the value itself, or `expression`
 *     evaluated with the value in place, f(v) / b - 1 lies in [min, max]
 *     (b = 0: f(v) must be 0); and the value obeys `precision`.
 *   - share: value / b lies in [min, max] (b = 0: the value must be 0); and the
 *     value obeys `precision`.
 *   - standard: the value is the key of the standard the set generated for the
 *     row's direction (`TemplateRanges.standards`).
 *   - conditional: when every box of `ticked` is ticked in the set and the
 *     row's `positive` column is > 0, the value obeys `rule`; otherwise it is
 *     null (left blank).
 *   - a constant range: min <= value <= max, and it obeys `significant`.
 *   - a constant list: the value is one of `values`.
 *   - load-cell standard (Force, one per enabled direction): key
 *     makeStandardKey(equipmentId of the direction, equationId); outputUnit as
 *     given; coefficients [C0, C1, C2, C3, C4, C5] with C0 = C4 = C5 = 0;
 *     C1 has the direction's `sign`; with H the direction's highest value of
 *     `pointColumn`: H > 0 gives H / |C1| in `sensitivity`, H = 0 gives |C1| in
 *     `zeroPointC1`; C2 / C1 in `relativeC2`, C3 / C1 in `relativeC3` (C2 or C3
 *     = 0 counts as 0); C1, C2, C3 obey `coefficientDigits`; every constant of
 *     `constants` obeys its constant rule, and the standard has no other.
 *   - displacement standard (one per set, every direction): key
 *     makeStandardKey(equipmentId, equationId); coefficients and outputUnit as
 *     given; every constant obeys its constant rule, and it has no other.
 *   - record standard (one per declared id, per set): picked with
 *     `equipmentId`; every constant obeys its constant rule, and it has no
 *     other.
 * The relations are checked on the value as typed (after rounding), not on the
 * unrounded number it was made from: a generator rounds, and where rounding
 * puts the value just outside, takes the neighbouring value of the precision
 * grid that is inside.
 */

/** How a generated number is rounded (V25 decimals, with the precision rule). */
export interface NumberPrecision {
  /** Decimal places, as the data is typed. */
  decimals: number;
  /**
   * The precision rule (planner, 80G prompt): when rounding to `decimals` would
   * leave fewer significant digits than this, round to this many significant
   * digits instead. Absent: always `decimals`.
   */
  minSignificant?: number;
}

/** Rounded to this many significant digits (V30 standard constants). */
export interface SignificantPrecision {
  significant: number;
}

/** What a relative rule is relative to. */
export type ValueBase =
  /** The same row's value of a typed column. */
  | { column: string }
  /** The direction's highest value of a typed column, over all its rows. */
  | { columnMax: string };

/** One of a fixed list, as typed. */
export interface ListRule {
  kind: 'list';
  values: number[];
}

/** A number in [min, max]. */
export interface RangeRule {
  kind: 'range';
  min: number;
  max: number;
  precision: NumberPrecision;
}

/** Always this number. */
export interface FixedRule {
  kind: 'fixed';
  value: number;
}

/**
 * f(value) = base x (1 + p), p in [min, max] (fractions: -0.05 is -5 %).
 * Without `expression`, f is the value itself (M_U1 = M_PT x (1 + d)). With it,
 * f is that formula, in the template's own language, evaluated in the row's
 * context (its standard's STD_*, the direction's env map, the template's custom
 * functions) with the generated value in this column; the generator solves it
 * for the value numerically.
 */
export interface DeviationRule {
  kind: 'deviation';
  base: ValueBase;
  min: number;
  max: number;
  precision: NumberPrecision;
  expression?: string;
}

/** value = base x p, p in [min, max] (Z1 within +/-0.4 % of the direction's highest point). */
export interface ShareRule {
  kind: 'share';
  base: ValueBase;
  min: number;
  max: number;
  precision: NumberPrecision;
}

/** The key of the standard the set generated for the row's direction (`TemplateRanges.standards`). */
export interface StandardRule {
  kind: 'standard';
}

/**
 * Typed by `rule` only when every box of `ticked` is ticked in the set and the
 * row's `positive` column is > 0; otherwise null (V29 b: M_U3R, M_S3R only
 * with REV ticked and M_PT > 0).
 */
export interface ConditionalRule {
  kind: 'conditional';
  ticked: string[];
  positive: string;
  rule: DeviationRule;
}

export type RowInputRule = ListRule | RangeRule | FixedRule | DeviationRule | ShareRule | StandardRule | ConditionalRule;

export type DirectionInputRule = RangeRule | FixedRule | ShareRule;

/** A record checkbox: always ticked (mustBeTicked), generated either way, or set by the directions chosen. */
export type CheckboxRule = 'ticked' | 'either' | 'direction';

/** A standard constant in [min, max] at `significant` digits. */
export interface ConstantRangeRule {
  kind: 'range';
  min: number;
  max: number;
  significant: SignificantPrecision;
}

/** A standard constant: one of `values`. */
export interface ConstantListRule {
  kind: 'list';
  values: number[];
}

export type ConstantRule = ConstantRangeRule | ConstantListRule;

/** A closed interval. */
export interface Interval {
  min: number;
  max: number;
}

/**
 * Force (V30): one mock load-cell standard per enabled direction, per set.
 * C1 = sign x H / r, r in `sensitivity` (H the direction's highest point; the
 * signal at H is then r); H = 0: |C1| in `zeroPointC1`. C2 = C1 x q2,
 * C3 = C1 x q3. C0 = C4 = C5 = 0.
 */
export interface LoadCellStandardsRule {
  kind: 'loadCell';
  /** Per template direction id: the mock equipment id and the sign of C1. */
  directions: Record<string, { equipmentId: string; sign: 1 | -1 }>;
  equationId: string;
  outputUnit: string;
  /** The typed column whose highest value per direction sets C1. */
  pointColumn: string;
  sensitivity: Interval;
  zeroPointC1: Interval;
  relativeC2: Interval;
  relativeC3: Interval;
  coefficientDigits: SignificantPrecision;
  /** Constant name (k1, k2, ...) -> its rule. */
  constants: Record<string, ConstantRule>;
}

/** Crosshead (V30): one mock displacement standard per set, for every direction. */
export interface DisplacementStandardsRule {
  kind: 'displacement';
  equipmentId: string;
  equationId: string;
  outputUnit: string;
  coefficients: number[];
  constants: Record<string, ConstantRule>;
}

export type StandardsRule = LoadCellStandardsRule | DisplacementStandardsRule;

/** One per-record standard the template declares (E2658 SW), mock per set (V30). */
export interface RecordStandardRule {
  id: string;
  label: string;
  equipmentId: string;
  constants: Record<string, ConstantRule>;
}

export interface TemplateRanges {
  /** RecorderTemplate.id these ranges are for. */
  templateId: string;
  /**
   * Every typed column of a row, in generation order: a rule may name only
   * columns listed before it. Each enabled direction's rows follow the same rules.
   */
  rows: Array<{ column: string; rule: RowInputRule }>;
  /** Direction input boxes, by input id; generated as numbers, typed as TEXT. */
  directionInputs: Record<string, DirectionInputRule>;
  /**
   * The temperature, °C, of every round typed: a round is typed only when
   * every box of its `requiredWhen` is ticked (V29 a).
   */
  temperature: RangeRule | FixedRule;
  /** The Job item's resolution TEXT: one of these, as typed. */
  uucResolution: string[];
  /** Fixed unit texts. */
  uucUnit: string;
  reportUnit: string | null;
  /** Every checkbox record input of the template, by id. */
  checkboxes: Record<string, CheckboxRule>;
  /** The mock standards generated per set (V30). */
  standards: StandardsRule;
  /** The mock per-record standards, when the template declares any (V30). */
  recordStandards?: RecordStandardRule[];
}
