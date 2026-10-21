/**
 * textFunctions.ts
 *
 * Phase 50D2 — the six names that exist ONLY inside the `{…}` of a report
 * TEXT block (ADR-017 D6): three functions that write a number the way a
 * certificate prints it, and three values the caller supplies for the
 * sentence being filled. Phase 50D3 adds a fourth value, REMARK.
 *
 *   FIXED(x, n)   x rounded to n decimals (Excel ROUND: half away from zero),
 *                 padded with zeros to exactly n, a comma every three digits
 *                 of the whole part (owner decision D5)
 *   NUMTEXT(x)    x as recorded, not rounded: at most 15 significant digits,
 *                 no trailing zeros, commas in the whole part (D6)
 *   DECIMALS(x)   how many decimals NUMTEXT(x) writes — a NUMBER, so
 *                 FIXED(v, DECIMALS(UUC_RES)) prints v at the resolution
 *   DIR_NAME, DIR_UNIT, UUC_UNIT, REMARK — see TextPlaceholderValues
 *
 * Phase 50D3B adds two functions that take bare COLUMN names, like col_sum,
 * and read the block context's rows (the rows that hold data, in row order),
 * for the Excel's automatic Remark sentences. Each returns text, "" when there
 * is nothing to print:
 *
 *   POINTS_WHERE(PT, FLAG)     the PT of every row whose FLAG is the number 1,
 *                              as NUMTEXT writes it, joined with ", "
 *   CROSSOVER_POINT(PT, STD)   the first PT equal to the PT of the row before
 *                              it, measured with other equipment (the text of
 *                              the STD key before "::"), as NUMTEXT writes it
 *
 * They are kept apart from FIXED, NUMTEXT and DECIMALS (TEXT_FUNCTION_ARITY,
 * callTextFunction), which take already-evaluated values.
 *
 * They are deliberately NOT in BUILTIN_FUNCTIONS: that map is numeric
 * (numbers in, a number out) and shared with every column formula and summary
 * field, where a value of "5,000" would break every formula reading it. They
 * resolve only when the block context carries `textPlaceholder`
 * (evaluator.ts), and Verify accepts them only when told it is checking a text
 * placeholder (validator.ts).
 *
 * Rounding goes through roundHalfAwayFromZero and nothing else. Digits are
 * written out from `toExponential` text — the decimal-exponent route
 * numeric.ts takes too — never `toFixed`/`toPrecision`, which switch to
 * exponent notation for very large or very small numbers.
 *
 * Pure functions only.
 */

import { awaitingInput, invalidComputation } from './errors';
import type { CellValue, FormulaValue } from './evaluator';
import { roundHalfAwayFromZero } from './numeric';

/** The text functions, with the number of arguments each takes. */
const TEXT_FUNCTION_ARITY: Record<string, number> = { FIXED: 2, NUMTEXT: 1, DECIMALS: 1 };

/** The values only report text may read (REMARK: Phase 50D3). Never in the env map. */
export const TEXT_PLACEHOLDER_NAMES = ['DIR_NAME', 'DIR_UNIT', 'UUC_UNIT', 'REMARK'] as const;

export type TextPlaceholderName = (typeof TEXT_PLACEHOLDER_NAMES)[number];

/**
 * What the caller of a text placeholder supplies:
 *   DIR_NAME  the direction's label in the pinned template; left out for a
 *             template without directions, where it is not available
 *   DIR_UNIT  the reporting unit of that direction (or of the record), as stored
 *   UUC_UNIT  the UUC unit the direction (or record) was evaluated with
 *   REMARK    Phase 50D3: the direction's free remark, normalised
 *             (normaliseRemark in reportBlockText.ts); left out for a template
 *             without directions, where it is not available
 * For DIR_NAME, DIR_UNIT and UUC_UNIT a value that is null, undefined or
 * blank reads as awaiting input, so the sentence shows a marker — never an
 * empty string. REMARK is the exception: a blank remark is "" (no remark),
 * never a marker.
 */
export type TextPlaceholderValues = Partial<Record<TextPlaceholderName, string | null>>;

/** The most decimals FIXED writes (a whole number from 0 to 10). */
const MAX_FIXED_DECIMALS = 10;

/** NUMTEXT writes at most this many significant digits. */
const NUMTEXT_SIGNIFICANT_DIGITS = 15;

export function isTextFunction(name: string): boolean {
  return Object.prototype.hasOwnProperty.call(TEXT_FUNCTION_ARITY, name);
}

/** How many arguments a text function takes. */
export function textFunctionArity(name: string): number {
  return TEXT_FUNCTION_ARITY[name];
}

export function isTextPlaceholderName(name: string): name is TextPlaceholderName {
  return (TEXT_PLACEHOLDER_NAMES as readonly string[]).includes(name);
}

/** Verify's refusal for any of the six names outside a text placeholder. */
export function textOnlyMessage(name: string): string {
  return `'${name}' can only be used inside report text.`;
}

/** DIR_NAME names a direction, so a template without directions has none. */
export const DIR_NAME_WITHOUT_DIRECTIONS = "'DIR_NAME' is only available in a template with directions.";

/** Phase 50D3: REMARK is a direction's remark, so a template without directions has none. */
export const REMARK_WITHOUT_DIRECTIONS = "'REMARK' is only available in a template with directions.";

/** DIR_NAME, DIR_UNIT, UUC_UNIT or REMARK from the values the caller supplied. */
export function readTextPlaceholderName(values: TextPlaceholderValues, name: TextPlaceholderName): string {
  if (name === 'DIR_NAME' && !Object.prototype.hasOwnProperty.call(values, name)) {
    throw invalidComputation(DIR_NAME_WITHOUT_DIRECTIONS);
  }
  if (name === 'REMARK') {
    if (!Object.prototype.hasOwnProperty.call(values, name)) {
      throw invalidComputation(REMARK_WITHOUT_DIRECTIONS);
    }
    // Phase 50D3: no remark is "", so the sentence simply leaves it out.
    const remark = values.REMARK;
    return typeof remark === 'string' && remark.trim() !== '' ? remark : '';
  }
  const value = values[name];
  if (typeof value !== 'string' || value.trim() === '') {
    throw awaitingInput(`${name} has no value yet.`);
  }
  return value;
}

/** Calls FIXED, NUMTEXT or DECIMALS on already-evaluated arguments. */
export function callTextFunction(name: string, args: FormulaValue[]): FormulaValue {
  const arity = TEXT_FUNCTION_ARITY[name];
  if (args.length !== arity) {
    throw invalidComputation(`${name} expects ${arity} argument(s), got ${args.length}.`);
  }
  const x = requireFiniteNumber(args[0], `Argument 1 of ${name}()`);
  if (name === 'NUMTEXT') return writeDecimal(asRecorded(x));
  if (name === 'DECIMALS') return asRecorded(x).fraction.length;

  const decimals = args[1];
  if (typeof decimals !== 'number' || !Number.isInteger(decimals) || decimals < 0 || decimals > MAX_FIXED_DECIMALS) {
    throw invalidComputation(
      `Argument 2 of FIXED() must be a whole number of decimals from 0 to ${MAX_FIXED_DECIMALS}, but received ${describe(decimals)}.`,
    );
  }
  return fixed(x, decimals);
}

// ── Phase 50D3B: POINTS_WHERE and CROSSOVER_POINT ───────────────────────────

/** The two functions that take column names, with example arguments for Verify's message. */
const COLUMN_TEXT_FUNCTION_EXAMPLES: Record<string, [string, string]> = {
  POINTS_WHERE: ['M_PT', 'M_NA'],
  CROSSOVER_POINT: ['M_PT', 'M_STD'],
};

export function isColumnTextFunction(name: string): boolean {
  return Object.prototype.hasOwnProperty.call(COLUMN_TEXT_FUNCTION_EXAMPLES, name);
}

/** How many column names POINTS_WHERE or CROSSOVER_POINT takes: always 2. */
export function columnTextFunctionArity(_name: string): number {
  return 2;
}

/** Two column names to show in Verify's message, e.g. ['M_PT', 'M_STD']. */
export function columnTextFunctionExample(name: string): [string, string] {
  return COLUMN_TEXT_FUNCTION_EXAMPLES[name];
}

type Rows = ReadonlyArray<Record<string, CellValue>>;

/** POINTS_WHERE or CROSSOVER_POINT over the block context's rows, given the bare column names. */
export function callColumnTextFunction(name: string, rows: Rows, ptColumn: string, otherColumn: string): string {
  if (name === 'POINTS_WHERE') return pointsWhere(rows, ptColumn, otherColumn);
  if (name === 'CROSSOVER_POINT') return crossoverPoint(rows, ptColumn, otherColumn);
  throw invalidComputation(`Unknown function '${name}'.`);
}

/**
 * The PT of every row whose FLAG is the number 1, in row order, each as
 * NUMTEXT writes it, joined with ", ". A FLAG of any other number skips the
 * row (0 is "not flagged"); an empty FLAG is awaiting input and text is an
 * error. PT is read only in a flagged row. "" when no row is flagged.
 */
export function pointsWhere(rows: Rows, ptColumn: string, flagColumn: string): string {
  const call = `POINTS_WHERE(${ptColumn}, ${flagColumn})`;
  requireRowsAndColumns(call, rows, [ptColumn, flagColumn]);
  const points: string[] = [];
  for (const row of rows) {
    const flag = row[flagColumn];
    if (isBlankCell(flag)) {
      throw awaitingInput(`${flagColumn} is not filled in for every row yet.`);
    }
    if (typeof flag !== 'number') {
      throw invalidComputation(`${call} needs a number (1 or 0) in ${flagColumn}, but ${flagColumn} contains text.`);
    }
    if (flag !== 1) continue;
    points.push(numberText(readPoint(call, row, ptColumn)));
  }
  return points.join(', ');
}

/**
 * For rows 2…n in order, the first row whose PT equals the PT of the row
 * before it and whose STD equipment differs from that row's (the Excel's
 * W143: the same point, measured with another load cell). Another equation
 * of the same equipment does not count. Its PT as NUMTEXT writes it, or ""
 * when there is none. STD is read only where two neighbouring points are
 * equal.
 */
export function crossoverPoint(rows: Rows, ptColumn: string, stdColumn: string): string {
  const call = `CROSSOVER_POINT(${ptColumn}, ${stdColumn})`;
  requireRowsAndColumns(call, rows, [ptColumn, stdColumn]);
  for (let i = 1; i < rows.length; i++) {
    const before = readPoint(call, rows[i - 1], ptColumn);
    const point = readPoint(call, rows[i], ptColumn);
    if (point !== before) continue;
    if (readEquipment(call, rows[i], stdColumn) !== readEquipment(call, rows[i - 1], stdColumn)) {
      return numberText(point);
    }
  }
  return '';
}

/**
 * The equipment of a standard cell: the text before the first "::" of
 * "<equipmentId>::<equationId>", or null when the cell is not such a key.
 * Written here because the formula module imports nothing from services/;
 * the same split as referenceStandardVariables.parseStandardKey, which a
 * test asserts.
 */
export function standardEquipmentId(cell: CellValue): string | null {
  if (typeof cell !== 'string') return null;
  const index = cell.indexOf('::');
  if (index <= 0) return null;
  if (cell.slice(index + 2) === '') return null;
  return cell.slice(0, index);
}

function isBlankCell(cell: CellValue): boolean {
  return cell === null || cell === undefined || cell === '';
}

/** As the column aggregates: no rows is awaiting input; a column in no row is an authoring mistake. */
function requireRowsAndColumns(call: string, rows: Rows, columns: string[]): void {
  if (rows.length === 0) {
    throw awaitingInput(`${call} has no rows to work with yet.`);
  }
  for (const column of columns) {
    if (!rows.some((row) => Object.prototype.hasOwnProperty.call(row, column))) {
      throw invalidComputation(`'${column}' is not a known column.`);
    }
  }
}

function readPoint(call: string, row: Record<string, CellValue>, column: string): number {
  const cell = row[column];
  if (isBlankCell(cell)) {
    throw awaitingInput(`${column} is not filled in for every row ${call} reads yet.`);
  }
  if (typeof cell !== 'number' || !Number.isFinite(cell)) {
    throw invalidComputation(`${call} needs a number in ${column}, but ${column} contains ${describe(cell as FormulaValue)}.`);
  }
  return cell;
}

function readEquipment(call: string, row: Record<string, CellValue>, column: string): string {
  const cell = row[column];
  if (isBlankCell(cell)) {
    throw awaitingInput(`No reference standard has been selected for every row ${call} compares yet.`);
  }
  const equipment = standardEquipmentId(cell);
  if (equipment === null) {
    throw invalidComputation(`${call} needs a reference standard in ${column}, but a row holds '${String(cell)}'.`);
  }
  return equipment;
}

/** A number as NUMTEXT writes it. */
function numberText(x: number): string {
  return writeDecimal(asRecorded(x));
}

function requireFiniteNumber(value: FormulaValue, description: string): number {
  if (typeof value !== 'number') {
    throw invalidComputation(`${description} expects a number but received ${describe(value)}.`);
  }
  if (!Number.isFinite(value)) {
    throw invalidComputation(`${description} is not a finite number.`);
  }
  return value;
}

function describe(value: FormulaValue): string {
  if (typeof value === 'string') return 'text';
  if (typeof value === 'boolean') return 'a true/false value';
  return String(value);
}

/** A number written out in full: its sign, the digits before the point, and after it. */
interface DecimalDigits {
  negative: boolean;
  /** At least "0"; never a leading zero otherwise. */
  whole: string;
  /** Trailing zeros removed; "" when there are none. */
  fraction: string;
}

/**
 * `toExponential` text ("-1.2345e+3", "5e-7", "1.00000000000000e-1") written
 * out in full. -0 has no sign in that text, so a value that rounds to zero is
 * written without a minus sign.
 */
function expandExponential(text: string): DecimalDigits {
  const negative = text.startsWith('-');
  const [mantissa, exponent] = (negative ? text.slice(1) : text).split('e');
  const digits = mantissa.replace('.', '');
  // How many of `digits` stand before the decimal point.
  const point = Number(exponent) + 1;
  let whole: string;
  let fraction: string;
  if (point <= 0) {
    whole = '0';
    fraction = '0'.repeat(-point) + digits;
  } else if (point >= digits.length) {
    whole = digits + '0'.repeat(point - digits.length);
    fraction = '';
  } else {
    whole = digits.slice(0, point);
    fraction = digits.slice(point);
  }
  return { negative, whole, fraction: fraction.replace(/0+$/, '') };
}

/** "1234567" → "1,234,567". */
function withThousands(whole: string): string {
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function writeDecimal({ negative, whole, fraction }: DecimalDigits): string {
  return `${negative ? '-' : ''}${withThousands(whole)}${fraction ? `.${fraction}` : ''}`;
}

/** NUMTEXT's digits: x to at most 15 significant digits, unrounded otherwise. */
function asRecorded(x: number): DecimalDigits {
  return expandExponential(x.toExponential(NUMTEXT_SIGNIFICANT_DIGITS - 1));
}

function fixed(x: number, decimals: number): string {
  const rounded = roundHalfAwayFromZero(x, decimals);
  // The shortest text of a number rounded to n decimals has at most n of
  // them, so padding is all that is needed. Kept loud rather than trimmed if
  // that ever failed, so a wrong digit can never print silently.
  const { negative, whole, fraction } = expandExponential(rounded.toExponential());
  if (fraction.length > decimals) {
    throw invalidComputation(`FIXED could not write ${x} with ${decimals} decimals.`);
  }
  const padded = fraction.padEnd(decimals, '0');
  return `${negative ? '-' : ''}${withThousands(whole)}${decimals > 0 ? `.${padded}` : ''}`;
}
