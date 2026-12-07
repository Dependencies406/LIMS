/**
 * forceIso7500Rev3ReferenceCase.ts
 *
 * Phase 78: Reference Case no. 1 for "Force ISO 7500-1 Rev.3"
 * (forceIso7500Rev3Template.ts) - the Phase 49I sample job, Tension and
 * Compression, against the fixed Force Excel. Its source is a legacy workbook
 * (ADR-018 D6, owner ruling R6): it proves only that LIMS reproduces
 * docs/reference/FORCE_RECORD_FINAL.xlsm, not that the workbook is right.
 *
 * Built in code from EXCEL (forceIso7500Excel.ts, the Phase 49I values) and
 * FORCE_WORKBOOK_78 (forceIso7500WorkbookPrinted.ts, the Phase 78 values);
 * no value is typed by hand here except the Lower Limit of Verification below:
 *   - inputs: exactly what phase54c2ForceRev3Template.test.ts:127-162 builds -
 *     the four standards, the 10 rows of each direction, the 16 environment
 *     rounds, every checkbox of the template ticked, the reporting unit and the
 *     UUC resolution and unit of EXCEL.job, Z1-Z3 = String() of each
 *     residualZero; no remark, no UUC override;
 *   - expected, row i: every key of the row's `excel` object as M_<key> ("-"
 *     for null or "-"; CLS, CMC and REPU exact when a number), M_DT =
 *     summary.DT, the 12 UncBudget values (stored) and the 12 printed table
 *     texts (reported; M_PT is typed, so it has a printed text only);
 *   - expected summary: FN, F0, F0CLSN, WORSTN, CLS, as in
 *     phase49iForceTemplate.test.ts:207-216, and LLV = 0.001, which is not
 *     taken from the workbook (a deviation, owner decision 2026-10-11);
 *   - expected texts: the 32 of FORCE_WORKBOOK_78.texts per direction; each one
 *     whose textBasis is 'owner-decision' carries that note as its deviation.
 * Not checked, because the workbook has no counterpart: columns CLSN, B20, NA,
 * PTNZ and summary CLSN (the run's notChecked list says so).
 *
 * The whole object is plain JSON (Phase 79 stores it in the dossier).
 */

import type { RecordRow, RoundEnvironment } from '../../../types';
import type { StandardsById } from '../../recorderTemplateMockup';
import { makeStandardKey } from '../../referenceStandardVariables';
import { recordCheckboxIds } from '../../recorderTemplateValidation';
// The case's types, copied here in Phase 80K1 when the old comparison engine was removed (V126).
/** ADR-018 D6. */
export type ReferenceCaseSource = 'hand-calculation' | 'legacy-workbook' | 'published-example' | 'pt-ilc';

export interface ExpectedValue {
  /** The full-precision value (D5, first rule). A string must be equal; a number uses the case tolerance. */
  stored?: number | string;
  /** Compare a stored NUMBER with ===, no tolerance (a class, the CMC, the 2-significant-figure U). */
  exact?: true;
  /** The text as printed (D5, second rule): an exact string. Columns only. */
  reported?: string;
  /** Present when this expected value deliberately differs from the case's source: what differs, whose decision. */
  deviation?: string;
}
export interface ExpectedText { text: string; deviation?: string }

export interface ReferenceCaseDirectionInput {
  rows: RecordRow[];                    // every row must hold data
  reportUnit: string;
  inputs?: Record<string, string>;      // direction input boxes, as typed
  uucResolution?: string;               // override of the Job item's value, as RecordDirectionData
  uucUnit?: string;
  remark?: string;
}
export interface ReferenceCase {
  id: string;
  title: string;
  source: ReferenceCaseSource;
  sourceNote: string;
  /** D5: declared per case. A stored number passes when |app - expected| <= absolute OR <= relative x |expected|. */
  tolerance: { relative: number; absolute: number };
  inputs: {
    uucResolution: string;                    // the Job item's resolution text
    uucUnit: string;                          // the Job item's unit text
    recordInputs: Record<string, boolean>;    // checkbox record inputs; only true counts as ticked
    environment: RoundEnvironment[];
    standards: StandardsById;
    directions: Record<string, ReferenceCaseDirectionInput>;   // keyed by direction id
  };
  expected: Record<string, {                  // keyed by direction id
    rows: Array<Record<string, ExpectedValue>>;                // rows[i] = input row i; keys like 'M_F1'
    summary: Record<string, Pick<ExpectedValue, 'stored' | 'exact' | 'deviation'>>;   // keys like 'FN'
    texts: Record<string, ExpectedText>;                       // keys = text block ids
  }>;
}
import { EXCEL } from './forceIso7500Excel';
import { FORCE_REV3_TEMPLATE } from './forceIso7500Rev3Template';
import { FORCE_WORKBOOK_78 } from './forceIso7500WorkbookPrinted';

type DirectionName = keyof typeof EXCEL.directions;
type ExpectedDirection = ReferenceCase['expected'][string];

const DIRECTION_NAMES = Object.keys(EXCEL.directions) as DirectionName[];

/** Compared exactly, never with a tolerance (phase49iForceTemplate.test.ts:43). */
const EXACT_ROW_KEYS = new Set(['CLS', 'CMC', 'REPU']);

/** The typed columns of a row, besides M_STD (phase54c2ForceRev3Template.test.ts:118). */
const TYPED_KEYS = ['PT', 'U1', 'S1', 'U2', 'S2', 'U3', 'S3', 'U3R', 'S3R'] as const;

const LLV_DEVIATION =
  "Not taken from the workbook (Report A77 prints '1 kN'). Owner decision 2026-10-11: r is converted to " +
  'the reporting unit first; class 2 gives 100 x 0.00001 kN.';

// -- Inputs (phase54c2ForceRev3Template.test.ts:121-162) -----------------------

/** The template's id of an EXCEL direction, found by its label ("Tension" -> T, "Compression" -> C). */
function directionId(name: DirectionName): string {
  const found = (FORCE_REV3_TEMPLATE.directions ?? []).filter((direction) => direction.label === name);
  if (found.length !== 1) throw new Error(`Reference Case no. 1: the template has no single direction labelled '${name}'.`);
  return found[0].id;
}

/** `CAL-FRC-003::tensile-2-20-kn` for "CAL-FRC-003 - Tensile 2-20 kN": one device per equipmentId, one equation per range. */
function standardKey(name: string): string {
  const standard = EXCEL.standards[name as keyof typeof EXCEL.standards];
  const equationId = standard.equation.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return makeStandardKey(standard.equipmentId, equationId);
}

function standards(): StandardsById {
  return Object.fromEntries(
    Object.entries(EXCEL.standards).map(([name, s]): [string, StandardsById[string]] => [
      standardKey(name),
      { coefficients: [s.C0, s.C1, s.C2, s.C3], outputUnit: s.outputUnit, constants: { k1: s.K1, k2: s.K2, k3: s.K3, k4: s.K4 } },
    ]),
  );
}

function rowsOf(name: DirectionName): RecordRow[] {
  return EXCEL.directions[name].rows.map(({ input }) => {
    const row: RecordRow = { M_STD: standardKey(input.STD) };
    for (const key of TYPED_KEYS) row[`M_${key}`] = input[key];
    return row;
  });
}

/** Rounds d*8 + run*2 + 1 (start) and + 2 (end): R1..R8 Tension, R9..R16 Compression, Run 1, 2, 3, 3'. */
function environment(): RoundEnvironment[] {
  const rounds: RoundEnvironment[] = [];
  DIRECTION_NAMES.forEach((name, d) => {
    const { start, end } = EXCEL.directions[name].temperatures_run1_run2_run3_run3prime;
    for (let run = 0; run < 4; run++) {
      const roundIndex = d * 8 + run * 2 + 1;
      rounds.push({ roundIndex, temperatureC: start[run] });
      rounds.push({ roundIndex: roundIndex + 1, temperatureC: end[run] });
    }
  });
  return rounds;
}

function zerosOf(name: DirectionName): Record<string, string> {
  const zeros = EXCEL.directions[name].residualZero;
  return { Z1: String(zeros[0]), Z2: String(zeros[1]), Z3: String(zeros[2]) };
}

function directionInput(name: DirectionName): ReferenceCaseDirectionInput {
  return { rows: rowsOf(name), reportUnit: EXCEL.job.reportUnit, inputs: zerosOf(name) };
}

// -- Expected values -------------------------------------------------------------

function expectedRows(name: DirectionName): Array<Record<string, ExpectedValue>> {
  const { rows, summary } = EXCEL.directions[name];
  const uncBudget = FORCE_WORKBOOK_78.uncBudget[name];
  const printed = FORCE_WORKBOOK_78.printedTables[name];
  if (uncBudget.length !== rows.length || printed.length !== rows.length) {
    throw new Error(`Reference Case no. 1: ${name} has ${rows.length} Excel rows but a different number of workbook rows.`);
  }
  return rows.map(({ excel }, i) => {
    const expected: Record<string, ExpectedValue> = {};
    // Each key gets its stored value from exactly one source; a second one would hide a value.
    const setStored = (key: string, value: ExpectedValue) => {
      if (Object.hasOwn(expected, key)) throw new Error(`Reference Case no. 1: ${name} row ${i}: ${key} is given twice.`);
      expected[key] = value;
    };
    for (const [key, value] of Object.entries(excel)) {
      if (value === null || value === '-') setStored(`M_${key}`, { stored: '-' });
      else if (EXACT_ROW_KEYS.has(key) && typeof value === 'number') setStored(`M_${key}`, { stored: value, exact: true });
      else setStored(`M_${key}`, { stored: value });
    }
    setStored('M_DT', { stored: summary.DT });
    for (const [key, value] of Object.entries(uncBudget[i])) setStored(`M_${key}`, { stored: value });
    for (const [key, text] of Object.entries(printed[i])) {
      const prior = expected[`M_${key}`];
      if (prior?.reported !== undefined) throw new Error(`Reference Case no. 1: ${name} row ${i}: M_${key} is printed twice.`);
      expected[`M_${key}`] = { ...prior, reported: text };
    }
    return expected;
  });
}

function expectedSummary(name: DirectionName): ExpectedDirection['summary'] {
  const summary = EXCEL.directions[name].summary;
  return {
    FN: { stored: summary.FN },
    F0: { stored: summary.F0 },
    F0CLSN: { stored: summary.F0_CLASS, exact: true },
    WORSTN: { stored: summary.WORST_POINT_CLASS, exact: true },
    CLS: { stored: summary.DIRECTION_CLASS, exact: true },
    LLV: { stored: 0.001, deviation: LLV_DEVIATION },
  };
}

function expectedTexts(name: DirectionName): Record<string, ExpectedText> {
  const basisById: Record<string, { basis: string; note: string }> = FORCE_WORKBOOK_78.textBasis;
  return Object.fromEntries(
    Object.entries(FORCE_WORKBOOK_78.texts[name]).map(([id, text]): [string, ExpectedText] => {
      const basis = Object.hasOwn(basisById, id) ? basisById[id] : undefined;
      if (!basis) throw new Error(`Reference Case no. 1: text block ${id} has no textBasis entry.`);
      return [id, basis.basis === 'owner-decision' ? { text, deviation: basis.note } : { text }];
    }),
  );
}

// -- The case ----------------------------------------------------------------------

export const FORCE_REV3_REFERENCE_CASE_1: ReferenceCase = {
  id: 'force-iso-7500-1-rev3-case-1',
  title: 'Force ISO 7500-1 Rev.3, Reference Case no. 1: the Phase 49I sample job (Tension and Compression, 10 points each) against the fixed Force Excel',
  source: 'legacy-workbook',
  sourceNote:
    `${EXCEL.source}. Calculated values: docs/completed/PHASE_49I_EXCEL_VALUES.md. ` +
    'Printed table text, UncBudget values and report texts: docs/completed/PHASE_78_WORKBOOK_VALUES.md.',
  tolerance: { relative: 1e-9, absolute: 1e-12 },
  inputs: {
    uucResolution: EXCEL.job.uucResolution,
    uucUnit: EXCEL.job.uucUnit,
    recordInputs: Object.fromEntries(recordCheckboxIds(FORCE_REV3_TEMPLATE).map((id): [string, boolean] => [id, true])),
    environment: environment(),
    standards: standards(),
    directions: Object.fromEntries(
      DIRECTION_NAMES.map((name): [string, ReferenceCaseDirectionInput] => [directionId(name), directionInput(name)]),
    ),
  },
  expected: Object.fromEntries(
    DIRECTION_NAMES.map((name): [string, ExpectedDirection] => [
      directionId(name),
      { rows: expectedRows(name), summary: expectedSummary(name), texts: expectedTexts(name) },
    ]),
  ),
};
