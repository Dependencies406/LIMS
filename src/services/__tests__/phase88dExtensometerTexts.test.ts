/**
 * phase88dExtensometerTexts.test.ts
 *
 * Phase 88D — "Extensometer ISO 9513" with certificate sentences
 * (fixtures/extensometerIso9513CertificateTemplate.ts,
 * EXTENSOMETER_CERT_TEMPLATE): the Phase 88C template plus six report text
 * blocks, evaluated once per range. Written before the template, as the gate.
 *
 *   a. Range 1 only, spec §6 inputs: the six texts
 *   b. three ranges at once: each reads only its own temperatures, direction,
 *      Le and class
 *   c. nothing moved: every other field, every cell, every summary field
 *   d. variations: GLVAR, SPEC, ASLEFT, a remark, an out-of-class row
 *   e. Verify and the import script's document
 *   f. characters; no RSTD_, DIR_UNIT or REC_CALF
 *
 * Planner rulings 2026-12-01 after the 88D gate stop (PHASE_88D_RESULT.md §6):
 *   - S1 option A: the condition line has no calibration factor (a text record
 *     input has no REC_ name, so a report text cannot read CALF);
 *   - S2 option A: the mean temperature is ROUND(ROUND(AVERAGE(...), 9), 1),
 *     the up2 trick, because AVERAGE(21.7, 22.4, 22.0, 22.3, 22.4, 22.1) is
 *     22.149999999999995 in binary and the Crosshead form prints 22.1 ± 0.4.
 *
 * The harness is phase88cExtensometerTemplate's (inputs, rowsOf, recalc,
 * errorsOf) and phase67fCrossheadSpeedTexts's (evaluate, textsOf, without),
 * copied, as test files export nothing.
 */

import { describe, it, expect, vi } from 'vitest';
import type { RecordRow, RecorderTemplate, RoundEnvironment } from '../../types';
import { evaluateMockup, type StandardsById } from '../recorderTemplateMockup';
import { environmentToEnvMap, withRecordNumberInputs, type RecordStandardEnv } from '../recordEnvironment';
import { recalculateRecord } from '../recordRecalculation';
import { makeStandardKey } from '../referenceStandardVariables';
import {
  directionIds,
  directionInputIds,
  recordCheckboxIds,
  recordNumberInputIds,
  verifyTemplate,
} from '../recorderTemplateValidation';
import { buildTemplateDocument } from '../../../scripts/importRecorderTemplate';
import { EXTENSOMETER_TEMPLATE } from './fixtures/extensometerIso9513Template';
import { EXTENSOMETER_CERT_TEMPLATE } from './fixtures/extensometerIso9513CertificateTemplate';

/** Taken at load, before any evaluation; the last test compares again. */
const BASE_AT_LOAD = structuredClone(EXTENSOMETER_TEMPLATE);

const PLUS_MINUS = String.fromCharCode(0x00b1); // ±
const DEGREE = String.fromCharCode(0x00b0); // °

// ── The expected blocks (spelled out here, not built with the fixture's helpers) ──

const BLOCK_IDS = ['DIRN', 'GLT', 'ENV', 'CLS', 'COND', 'REM', 'TYPE'];

const DIR_WORD =
  '("Decreasing" if REC_R1DEC == 1 else "Increasing") if DIR_IS_R1 == 1 else ' +
  '(("Decreasing" if REC_R2DEC == 1 else "Increasing") if DIR_IS_R2 == 1 else ' +
  '("Decreasing" if REC_R3DEC == 1 else "Increasing"))';

const SIX = (first: number) => [0, 1, 2, 3, 4, 5].map((i) => `ENV_TEMP_R${first + i}`).join(', ');
const MEAN = (first: number) => `ROUND(ROUND(AVERAGE(${SIX(first)}), 9), 1)`;
const SPREAD = (first: number) =>
  `ROUND(MAX(MAX(${SIX(first)}) - ${MEAN(first)}, ${MEAN(first)} - MIN(${SIX(first)})), 1)`;
const BY_RANGE = (part: (first: number) => string) =>
  `${part(1)} if DIR_IS_R1 == 1 else (${part(7)} if DIR_IS_R2 == 1 else ${part(13)})`;

const BLOCKS = [
  ['DIRN', 'Direction', `{DIR_NAME}: {${DIR_WORD}}`],
  [
    'GLT',
    'Gauge-length type',
    '{"Specimen-defined" if REC_SPEC == 1 else ("Variable" if REC_GLVAR == 1 else "Fixed")}' +
      '{"" if REC_SPEC == 1 else " (Le = "}{"" if REC_SPEC == 1 else NUMTEXT(DIR_IN_LEU)}{"" if REC_SPEC == 1 else " mm)"}',
  ],
  [
    'ENV',
    'Environmental condition',
    `{DIR_NAME}: Temperature {FIXED(${BY_RANGE(MEAN)}, 1)} ${PLUS_MINUS} {FIXED(${BY_RANGE(SPREAD)}, 1)} ${DEGREE}C`,
  ],
  [
    'CLS',
    'Classification',
    `{DIR_NAME} ({${DIR_WORD}}, {NUMTEXT(col_min(M_NOM))} to {NUMTEXT(col_max(M_NOM))} mm): ` +
      '{"does not meet any class" if SUMMARY_CLS == "Out of class" else "meets class "}' +
      '{"" if SUMMARY_CLS == "Out of class" else SUMMARY_CLS} of ISO 9513:2012',
  ],
  ['COND', 'Condition of equipment', '{"As-left" if REC_ASLEFT == 1 else "As-found"}; Normal'],
  ['REM', 'Remark', '{"Remark: " if REMARK != "" else ""}{REMARK}'],
  ['TYPE', 'Extensometer type', '{"Non-contact" if REC_NC == 1 else "Contact"}'],
].map(([id, label, text], order) => ({ id, label, order, kind: 'text', columns: [], defaultRowCount: 0, text }));

// ── Inputs (phase88cExtensometerTemplate.test.ts, copied) ───────────────────

const T = EXTENSOMETER_CERT_TEMPLATE;

const DMN_001 = makeStandardKey('CAL-DMN-001', 'mm');
const DMN_001_CONSTANTS = { k1: 0.0034, k2: 0.01, k3: 0.031, k4: 0.062, k5: 0.0023, k6: 21.2, k7: 0.01 };
const STANDARDS: StandardsById = {
  [DMN_001]: { coefficients: [0, 1], outputUnit: 'mm', constants: DMN_001_CONSTANTS },
};
const GL_DMN: RecordStandardEnv = {
  declared: [{ id: 'GL', label: 'Gauge-length instrument' }],
  picks: { GL: { equipmentId: 'CAL-DMN-001', constants: DMN_001_CONSTANTS } },
};

/** nominal, li run 1, lt run 1, li run 2, lt run 2, li run 3, lt run 3 (mm). */
type ExtInput = [number, number, number, number, number, number, number];

/** Spec §6 inputs. */
const SPEC_INPUTS: ExtInput[] = [
  [50, 50.002, 49.9723, 49.995, 49.974, 49.995, 49.973],
  [100, 100.008, 99.9021, 99.993, 99.9, 99.997, 99.904],
  [200, 200.008, 199.90516, 199.98, 199.903, 199.992, 199.909],
  [300, 300.026, 299.846, 299.976, 299.846, 299.999, 299.847],
  [400, 400.064, 399.79732, 400.007, 399.799, 400.015, 399.789],
  [500, 499.997, 499.79462, 499.94, 499.809, 499.941, 499.799],
  [600, 599.952, 599.736, 599.912, 599.754, 599.91, 599.762],
  [700, 699.973, 699.68942, 699.944, 699.705, 699.952, 699.73],
];

const specRows = (...nominals: number[]): ExtInput[] => nominals.map((n) => SPEC_INPUTS.find((input) => input[0] === n)!);

/** 88C test f: NOM n, lt n every run, li the same every run. */
const synthetic = (nominal: number, li: number): ExtInput => [nominal, li, nominal, li, nominal, li, nominal];

const rowsOf = (inputs: ExtInput[]): RecordRow[] =>
  inputs.map(([NOM, LI1, LT1, LI2, LT2, LI3, LT3]) => ({
    M_NOM: NOM,
    M_STD: DMN_001,
    M_LI1: LI1,
    M_LT1: LT1,
    M_LI2: LI2,
    M_LT2: LT2,
    M_LI3: LI3,
    M_LT3: LT3,
  }));

/** Case a: Range 1's rounds 1-6 (mean 22.15). */
const RANGE1_TEMPS = [21.7, 22.4, 22.0, 22.3, 22.4, 22.1];
/** Case b: Range 2's rounds 7-12 and Range 3's rounds 13-18. */
const RANGE2_TEMPS = [25.0, 25.1, 25.1, 25.2, 25.2, 25.6];
const RANGE3_TEMPS = [20.0, 20.0, 20.0, 20.0, 20.0, 20.6];

/** Rounds from round 1 on, as given (case a: 1-6 only; case b: 1-18). */
const roundsFrom = (temperatures: number[]): RoundEnvironment[] =>
  temperatures.map((temperatureC, i) => ({ roundIndex: i + 1, temperatureC }));

/** INS1-8 ticked, Range 1 only, digital last digit 0.001 mm (r 1 µm). */
const BASE_RECORD: Record<string, boolean | string> = {
  INS1: true,
  INS2: true,
  INS3: true,
  INS4: true,
  INS5: true,
  INS6: true,
  INS7: true,
  INS8: true,
  R1: true,
  LMAX: '0',
  LMIN: '0',
  LD: '0.001',
  AB: '0',
  AA: '0',
  AI: '0',
};

/** Le used 25, gauge-length set 1 = 25 mm with the spec's readings. */
const BASE_DIRECTION: Record<string, string> = {
  LEU: '25',
  RU: '0',
  LE1: '25',
  G1A: '25.208',
  G1B: '25.207',
  G1C: '25.205',
  LE2: '0',
  G2A: '0',
  G2B: '0',
  G2C: '0',
  LE3: '0',
  G3A: '0',
  G3B: '0',
  G3C: '0',
};

type Range = 'R1' | 'R2' | 'R3';
const DIR_NAME: Record<Range, string> = { R1: 'Range 1', R2: 'Range 2', R3: 'Range 3' };

interface Case {
  range?: Range;
  rows?: ExtInput[];
  record?: Record<string, boolean | string>;
  direction?: Record<string, string>;
  /** Rounds from round 1; default case a's six. */
  temperatures?: number[];
  remark?: string;
}

function envOf(template: RecorderTemplate, c: Case) {
  return environmentToEnvMap(
    roundsFrom(c.temperatures ?? RANGE1_TEMPS),
    null,
    { uucResolution: '0.001', uucUnit: 'mm' },
    withRecordNumberInputs(
      { checkboxIds: recordCheckboxIds(template), values: { ...BASE_RECORD, ...c.record } },
      recordNumberInputIds(template),
    ),
    {
      directionIds: directionIds(template),
      current: c.range ?? 'R1',
      inputs: { ids: directionInputIds(template), values: { ...BASE_DIRECTION, ...c.direction } },
    },
    GL_DMN,
  );
}

/** As the Test Data "Show certificate text" button: evaluateMockup with DIR_NAME, DIR_UNIT, UUC_UNIT, REMARK. */
function evaluate(template: RecorderTemplate, c: Case = {}) {
  return evaluateMockup(template, rowsOf(c.rows ?? SPEC_INPUTS), envOf(template, c), STANDARDS, {}, {
    DIR_NAME: DIR_NAME[c.range ?? 'R1'],
    DIR_UNIT: '',
    UUC_UNIT: 'mm',
    REMARK: c.remark ?? '',
  });
}

/** Every block's filled text, with the test failing on any unresolved entry. */
function textsOf(c: Case = {}): Record<string, string> {
  const texts = evaluate(T, c).texts ?? {};
  expect(Object.keys(texts)).toEqual(BLOCK_IDS);
  for (const [id, { unresolved }] of Object.entries(texts)) {
    expect({ id, unresolved }).toEqual({ id, unresolved: [] });
  }
  return Object.fromEntries(Object.entries(texts).map(([id, { text }]) => [id, text]));
}

/** The real calculator, as the 88C test. */
function recalc(template: RecorderTemplate, c: Case = {}) {
  return recalculateRecord(
    template,
    rowsOf(c.rows ?? SPEC_INPUTS),
    roundsFrom(c.temperatures ?? RANGE1_TEMPS),
    STANDARDS,
    null,
    { uucResolution: '0.001', uucUnit: 'mm' },
    withRecordNumberInputs(
      { checkboxIds: recordCheckboxIds(template), values: { ...BASE_RECORD, ...c.record } },
      recordNumberInputIds(template),
    ),
    {
      directionIds: directionIds(template),
      current: c.range ?? 'R1',
      inputs: { ids: directionInputIds(template), values: { ...BASE_DIRECTION, ...c.direction } },
    },
    GL_DMN,
  );
}

function errorsOf(result: ReturnType<typeof recalc>): string[] {
  const lines: string[] = [];
  result.rowResults.forEach((cells, i) => {
    for (const [key, cell] of Object.entries(cells)) {
      if (cell.error) lines.push(`row ${i} ${key}: ${cell.error.kind}: ${cell.error.message}`);
    }
  });
  for (const [id, cell] of Object.entries(result.summary)) {
    if (cell.error) lines.push(`SUMMARY_${id}: ${cell.error.kind}: ${cell.error.message}`);
  }
  return lines;
}

/** The template without the listed top-level keys. */
function without(template: RecorderTemplate, keys: Array<keyof RecorderTemplate>): Record<string, unknown> {
  const rest: Record<string, unknown> = { ...template };
  for (const key of keys) delete rest[key];
  return rest;
}

// ── a. Range 1 only ─────────────────────────────────────────────────────────

/**
 * 22.2: AVERAGE is 22.149999999999995, ROUND(…, 9) makes it 22.15, ROUND(…, 1)
 * 22.2. ± = max(22.4 - 22.2, 22.2 - 21.7) = 0.5.
 */
const CASE_A: Record<string, string> = {
  DIRN: 'Range 1: Increasing',
  GLT: 'Fixed (Le = 25 mm)',
  ENV: `Range 1: Temperature 22.2 ${PLUS_MINUS} 0.5 ${DEGREE}C`,
  CLS: 'Range 1 (Increasing, 50 to 700 mm): meets class 1 of ISO 9513:2012',
  COND: 'As-found; Normal',
  REM: '',
  TYPE: 'Contact',
};

describe('a. Range 1 only, spec §6 inputs, rounds 1-6 = 21.7 … 22.1, REMARK empty', () => {
  it('the six texts', () => {
    expect(textsOf()).toEqual(CASE_A);
  });

  it('the mean really is below 22.15 in binary (why ROUND(…, 9) is there)', () => {
    const mean = RANGE1_TEMPS.reduce((a, b) => a + b, 0) / 6;
    expect(mean).toBeLessThan(22.15);
  });
});

// ── b. Three ranges ─────────────────────────────────────────────────────────

/** Rounds 1-18: Range 1, Range 2, Range 3. */
const ALL_TEMPS = [...RANGE1_TEMPS, ...RANGE2_TEMPS, ...RANGE3_TEMPS];
const THREE: Record<string, boolean | string> = { R2: true, R3: true, R2DEC: true };

/** Range 2: nominals 10 and 40, bias 1.5 % every run → point class code 4, class '2'. */
const RANGE2_ROWS: ExtInput[] = [synthetic(10, 10.15), synthetic(40, 40.6)];
/** Range 3: three spec rows (point class 0.2) and its own Le 50 set, readings 50.01 → gauge-length code 1. */
const RANGE3_ROWS = specRows(100, 200, 300);
const RANGE3_DIRECTION = { LEU: '50', LE1: '50', G1A: '50.01', G1B: '50.01', G1C: '50.01' };

describe('b. three ranges at once, rounds 1-18, R2DEC ticked', () => {
  it('Range 1: exactly case a', () => {
    expect(textsOf({ temperatures: ALL_TEMPS, record: THREE })).toEqual(CASE_A);
  });

  it('Range 2: its own temperatures (25.2 ± 0.4), Decreasing, Le 25, 10 to 40 mm, class 2', () => {
    const c: Case = { range: 'R2', temperatures: ALL_TEMPS, record: THREE, rows: RANGE2_ROWS };
    expect(recalc(T, c).summary.CLS).toEqual({ value: '2' });
    expect(textsOf(c)).toEqual({
      DIRN: 'Range 2: Decreasing',
      GLT: 'Fixed (Le = 25 mm)',
      ENV: `Range 2: Temperature 25.2 ${PLUS_MINUS} 0.4 ${DEGREE}C`,
      CLS: 'Range 2 (Decreasing, 10 to 40 mm): meets class 2 of ISO 9513:2012',
      COND: 'As-found; Normal',
      REM: '',
      TYPE: 'Contact',
    });
  });

  it('Range 3: its own temperatures (20.1 ± 0.5), Increasing, Le 50, 100 to 300 mm, class 0.2', () => {
    const c: Case = { range: 'R3', temperatures: ALL_TEMPS, record: THREE, rows: RANGE3_ROWS, direction: RANGE3_DIRECTION };
    expect(recalc(T, c).summary.CLS).toEqual({ value: '0.2' });
    expect(textsOf(c)).toEqual({
      DIRN: 'Range 3: Increasing',
      GLT: 'Fixed (Le = 50 mm)',
      ENV: `Range 3: Temperature 20.1 ${PLUS_MINUS} 0.5 ${DEGREE}C`,
      CLS: 'Range 3 (Increasing, 100 to 300 mm): meets class 0.2 of ISO 9513:2012',
      COND: 'As-found; Normal',
      REM: '',
      TYPE: 'Contact',
    });
  });
});

// ── c. Nothing moved ────────────────────────────────────────────────────────

describe('c. nothing moved', () => {
  it('same id and name; every top-level field but reportBlocks is EXTENSOMETER_TEMPLATE', () => {
    expect(T.id).toBe('extensometer-iso-9513');
    expect(T.name).toBe('Extensometer ISO 9513');
    expect(Object.keys(T).sort()).toEqual([...Object.keys(EXTENSOMETER_TEMPLATE), 'reportBlocks'].sort());
    expect(without(T, ['reportBlocks'])).toEqual(without(EXTENSOMETER_TEMPLATE, ['reportBlocks']));
    // The same objects, not copies.
    expect(T.sections).toBe(EXTENSOMETER_TEMPLATE.sections);
    expect(T.summaryFields).toBe(EXTENSOMETER_TEMPLATE.summaryFields);
    expect(T.directionInputTable).toBe(EXTENSOMETER_TEMPLATE.directionInputTable);
    expect(T.hideDirectionUucBoxes).toBe(true);
  });

  it('case a inputs, the real calculator: no error; every cell, summary field and warning equals the base', () => {
    const cert = recalc(T);
    const base = recalc(EXTENSOMETER_TEMPLATE);
    expect(errorsOf(cert)).toEqual([]);
    expect(cert.rowResults).toHaveLength(8);
    expect(cert.rowResults).toEqual(base.rowResults);
    expect(cert.summary).toEqual(base.summary);
    expect(cert.warnings ?? {}).toEqual(base.warnings ?? {});
  });

  it('case a inputs, evaluateMockup: rows and summary equal the base', () => {
    const cert = evaluate(T);
    const base = evaluate(EXTENSOMETER_TEMPLATE);
    expect(cert.rows).toEqual(base.rows);
    expect(cert.summary).toEqual(base.summary);
    expect(base.texts).toBeUndefined();
  });

  it('building it does not mutate EXTENSOMETER_TEMPLATE (copy taken before the new template is built)', async () => {
    vi.resetModules();
    const base = await import('./fixtures/extensometerIso9513Template');
    const baseCopy = structuredClone(base.EXTENSOMETER_TEMPLATE);
    const cert = await import('./fixtures/extensometerIso9513CertificateTemplate');
    expect(cert.EXTENSOMETER_CERT_TEMPLATE.reportBlocks).toHaveLength(7);
    expect(base.EXTENSOMETER_TEMPLATE).toEqual(baseCopy);
    expect(base.EXTENSOMETER_TEMPLATE.reportBlocks).toBeUndefined();
  });
});

// ── d. Variations on case a ─────────────────────────────────────────────────

/** Every Le input 0 when specimen-defined (88C ruling P1), r override 0. */
const SPEC_ZEROS = Object.fromEntries(Object.keys(BASE_DIRECTION).map((id) => [id, '0']));

describe('d. variations on case a', () => {
  it('GLVAR ticked: "Variable (Le = 25 mm)", nothing else changes', () => {
    expect(textsOf({ record: { GLVAR: true } })).toEqual({ ...CASE_A, GLT: 'Variable (Le = 25 mm)' });
  });

  it('SPEC ticked (Le inputs 0): "Specimen-defined"; the range class becomes 0.2 (no gauge-length class)', () => {
    expect(textsOf({ record: { SPEC: true }, direction: SPEC_ZEROS })).toEqual({
      ...CASE_A,
      GLT: 'Specimen-defined',
      CLS: 'Range 1 (Increasing, 50 to 700 mm): meets class 0.2 of ISO 9513:2012',
    });
  });

  it('SPEC and GLVAR both ticked: SPEC wins', () => {
    expect(textsOf({ record: { SPEC: true, GLVAR: true }, direction: SPEC_ZEROS }).GLT).toBe('Specimen-defined');
  });

  it('ASLEFT ticked: "As-left; Normal"', () => {
    expect(textsOf({ record: { ASLEFT: true } })).toEqual({ ...CASE_A, COND: 'As-left; Normal' });
  });

  it('a remark: "Remark: Machine was serviced before calibration."', () => {
    expect(textsOf({ remark: 'Machine was serviced before calibration.' })).toEqual({
      ...CASE_A,
      REM: 'Remark: Machine was serviced before calibration.',
    });
  });

  it("88C test f's out-of-class row (NOM 10, li 10.25) added: does not meet any class, 10 to 700 mm", () => {
    const rows = [...SPEC_INPUTS, synthetic(10, 10.25)];
    expect(recalc(T, { rows }).summary.CLS).toEqual({ value: 'Out of class' });
    expect(textsOf({ rows })).toEqual({
      ...CASE_A,
      CLS: 'Range 1 (Increasing, 10 to 700 mm): does not meet any class of ISO 9513:2012',
    });
  });
});

// ── e. Verify and the import script's document ──────────────────────────────

describe('e. Verify and buildTemplateDocument', () => {
  it('verifyTemplate(EXTENSOMETER_CERT_TEMPLATE) is []', () => {
    expect(verifyTemplate(T)).toEqual([]);
  });

  it('the six blocks of Task 2, in order, exactly', () => {
    expect(T.reportBlocks!.map((block) => block.id)).toEqual(BLOCK_IDS);
    expect(T.reportBlocks).toEqual(BLOCKS);
    for (const block of T.reportBlocks!) {
      expect(Object.keys(block).sort()).toEqual(['columns', 'defaultRowCount', 'id', 'kind', 'label', 'order', 'text']);
    }
  });

  it('keeps the name, 73 columns, 18 rounds, GL, 14 direction inputs, the 6 number inputs and the 6 blocks', () => {
    const doc = buildTemplateDocument(T, 'eqt', 'uid', () => 'ts');
    expect(doc.name).toBe('Extensometer ISO 9513');
    expect(doc.sections[0].columns).toHaveLength(73);
    expect(doc.roundCount).toBe(18);
    expect(doc.environmentRounds).toHaveLength(18);
    expect(doc.recordStandards).toEqual([{ id: 'GL', label: 'Gauge-length instrument', categories: ['DMN'] }]);
    expect(doc.directionInputs).toHaveLength(14);
    expect(doc.recordInputs.filter((input: { type: string }) => input.type === 'number').map((input: { id: string }) => input.id)).toEqual(
      ['LMAX', 'LMIN', 'LD', 'AB', 'AA', 'AI'],
    );
    expect(doc.reportBlocks).toEqual(BLOCKS);
    expect(doc.status).toBe('draft');
  });
});

// ── f. Characters and names ─────────────────────────────────────────────────

describe('f. characters and names', () => {
  it('only ASCII plus ± and ° (in ENV); no line break, no RSTD_, DIR_UNIT or REC_CALF', () => {
    const outside = (s: string) => [...s].filter((c) => c.charCodeAt(0) > 127);
    for (const block of T.reportBlocks!) {
      expect({ id: block.id, label: outside(block.label) }).toEqual({ id: block.id, label: [] });
      expect({ id: block.id, text: outside(block.text!) }).toEqual({
        id: block.id,
        text: block.id === 'ENV' ? [PLUS_MINUS, DEGREE] : [],
      });
      expect(block.text).not.toMatch(/[\r\n]/);
      expect(block.text).not.toContain('RSTD_');
      expect(block.text).not.toContain('DIR_UNIT');
      expect(block.text).not.toContain('REC_CALF');
    }
  });
});

// ── Last: the evaluations above did not change the base template ───────────

describe('after every evaluation', () => {
  it('EXTENSOMETER_TEMPLATE equals its copy taken at load', () => {
    expect(EXTENSOMETER_TEMPLATE).toEqual(BASE_AT_LOAD);
  });
});
