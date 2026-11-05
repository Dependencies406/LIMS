/**
 * phase64aCrossheadCertificateText.test.ts
 *
 * Phase 64A — the certificate sentences of docs/CROSSHEAD_E2309_SPEC.md §6–§7,
 * held by the Crosshead template as six report text blocks
 * (fixtures/crossheadE2309CertificateTemplate.ts, CROSSHEAD_CERT_TEMPLATE =
 * CROSSHEAD_TEMPLATE plus reportBlocks). Written before the template, as the gate.
 *
 *   a. Verify accepts it
 *   b. SCS-CAL-26040, both directions ticked, rounds 1-12 = 26.4 °C: every block
 *   c. a mean temperature that ends in 5 rounds half away from zero (Excel ROUND);
 *      the ± part is the larger distance from the mean to the highest or lowest round
 *   d. only one direction ticked, the other direction's rounds not recorded
 *   e. a direction of class B
 *   f. a direction of class N/A: LLV "-"
 *   g. a free remark
 *   h. the import script's document carries the six blocks, the rest unchanged
 *   owner check: Test Data as docs/PHASE_64A_RESULT.md §6 has the owner type it
 *
 * Every special character is written with String.fromCharCode, so no editor
 * or tool can change it silently. The harness is phase63CrossheadTemplate's
 * (STANDARDS, SPEC_INPUTS, rowsOf) and phase50h1ForceCertificateText's
 * (environmentToEnvMap → evaluateMockup with the text names), copied, as test
 * files export nothing.
 *
 * Deliberate differences from the Excel Report sheet (owner decisions):
 *
 *   | Excel cell | Excel writes                                  | We write                                       |
 *   |------------|-----------------------------------------------|------------------------------------------------|
 *   | D17        | the mode of calibration                       | both directions in one phrase,                 |
 *   |            |                                               | "Ascending and Descending" (front page)        |
 *   | D18 / D26  | one cell for the record                       | one part per direction, with its name,         |
 *   |            |                                               | e.g. "Ascending: 25-300 mm"                    |
 *   | D26        | temperature and humidity                      | humidity removed (owner 2026-10-22); mean ±    |
 *   |            |                                               | half-spread of the direction's six rounds, as  |
 *   |            |                                               | Force (owner 2026-10-26):                      |
 *   |            |                                               | "Ascending: Temperature 26.5 ± 0.1 °C"         |
 *   | B68        | fixed "r * 400  = … for class A"              | class and multiplier from the direction's      |
 *   |            |                                               | class, "×" with single spaces:                 |
 *   |            |                                               | "… = r × 200 = 2 mm for class B"               |
 *   | —          | (no Remark)                                   | REM is new: "Remark: " and the technician's    |
 *   |            |                                               | free remark, "" when there is none             |
 */

import { describe, it, expect } from 'vitest';
import type { RecordRow, RecorderTemplate, RoundEnvironment } from '../../types';
import { evaluateMockup, type StandardsById } from '../recorderTemplateMockup';
import { environmentToEnvMap } from '../recordEnvironment';
import { makeStandardKey } from '../referenceStandardVariables';
import { directionIds, recordCheckboxIds, verifyTemplate } from '../recorderTemplateValidation';
import { buildTemplateDocument } from '../../../scripts/importRecorderTemplate';
import { CROSSHEAD_TEMPLATE } from './fixtures/crossheadE2309Template';
import { CROSSHEAD_CERT_TEMPLATE } from './fixtures/crossheadE2309CertificateTemplate';

// ── The characters ──────────────────────────────────────────────────────────

const ch = (code: number) => String.fromCharCode(code);
const TIMES = ch(0x00d7); // ×
const PLUS_MINUS = ch(0x00b1); // ±
const DEGREE = ch(0x00b0); // °

// ── The expected sentences ──────────────────────────────────────────────────

const BLOCK_IDS = ['MODE', 'RANGE', 'ENV', 'RES', 'LLV', 'REM'];

const ENV = (name: string, mean: string, spread: string) =>
  `${name}: Temperature ${mean} ${PLUS_MINUS} ${spread} ${DEGREE}C`;
const RES = 'Machine Resolution: 0.01 mm';
const LLV = (multiplier: string, lowerLimit: string, cls: string) =>
  `The Lower Limit of Verification = r ${TIMES} ${multiplier} = ${lowerLimit} mm for class ${cls}`;

// ── Inputs (phase63CrossheadTemplate.test.ts :30-52, :77-78, copied) ────────

const DMN_001 = makeStandardKey('CAL-DMN-001', 'mm');
/** Phase 63 case d: U_std = 0.01 mm everywhere, no bias. */
const SYNTHETIC = makeStandardKey('CAL-DMN-SYN', 'mm');

const STANDARDS: StandardsById = {
  [DMN_001]: { coefficients: [0, 1], outputUnit: 'mm', constants: { k1: 0.0034, k2: 0.01, k3: 0.031, k4: 0.062 } },
  [SYNTHETIC]: { coefficients: [0, 1], outputUnit: 'mm', constants: { k1: 0.01, k2: 0, k3: 0, k4: 0 } },
};

/** Spec §9 row inputs, A: B1, B2, B3 (row 175 reading 2 kept as in the Excel). */
const SPEC_INPUTS: Array<[number, number, number, number]> = [
  [25, 25.0018, 25.0022, 25.00232],
  [50, 49.99736, 49.99778, 49.99784],
  [75, 74.96082, 74.96098, 74.9612],
  [100, 99.92809, 99.92852, 99.92866],
  [125, 124.91779, 124.91833, 124.91866],
  [150, 149.93011, 149.93142, 149.93154],
  [175, 174.94715, 174.974749, 174.94786],
  [200, 199.9436, 199.94444, 199.94462],
  [225, 224.91574, 224.9159, 224.91608],
  [275, 274.86736, 274.86789, 274.8678],
  [300, 299.88228, 299.88244, 299.88326],
];

const rowsOf = (inputs: Array<[number, number, number, number]>, standard = DMN_001): RecordRow[] =>
  inputs.map(([PT, B1, B2, B3]) => ({ M_PT: PT, M_STD: standard, M_B1: B1, M_B2: B2, M_B3: B3 }));

// ── The harness ─────────────────────────────────────────────────────────────

type DirectionId = 'AS' | 'DS';
const DIR_NAME: Record<DirectionId, string> = { AS: 'Ascending', DS: 'Descending' };

const CHECKBOX_IDS = recordCheckboxIds(CROSSHEAD_CERT_TEMPLATE);
/** ASC, DES and INS1-6 all ticked. */
const ALL_TICKED: Record<string, boolean> = Object.fromEntries(CHECKBOX_IDS.map((id) => [id, true]));

interface Variation {
  /** Rows instead of SPEC_INPUTS on DMN_001. */
  rows?: RecordRow[];
  /** Rounds 1-12 (Ascending Run 1-3 start/end, then Descending Run 1-3 start/end), °C; default all 26.4 (§9). */
  temperatures?: number[];
  /** Rounds not recorded. */
  leaveOut?: number[];
  /** Checkboxes changed from "all ticked". */
  ticked?: Record<string, boolean>;
  /** The direction's free remark; default ''. */
  remark?: string;
}

function environment(variation: Variation): RoundEnvironment[] {
  const temperatures = variation.temperatures ?? Array.from({ length: 12 }, () => 26.4);
  return temperatures
    .map((temperatureC, i) => ({ roundIndex: i + 1, temperatureC }))
    .filter((round) => !(variation.leaveOut ?? []).includes(round.roundIndex));
}

function evaluate(current: DirectionId, variation: Variation = {}) {
  const env = environmentToEnvMap(
    environment(variation),
    null,
    { uucResolution: '0.01', uucUnit: 'mm' },
    { checkboxIds: CHECKBOX_IDS, values: { ...ALL_TICKED, ...variation.ticked } },
    { directionIds: directionIds(CROSSHEAD_CERT_TEMPLATE), current },
  );
  return evaluateMockup(CROSSHEAD_CERT_TEMPLATE, variation.rows ?? rowsOf(SPEC_INPUTS), env, STANDARDS, {}, {
    DIR_NAME: DIR_NAME[current],
    DIR_UNIT: '',
    UUC_UNIT: 'mm',
    REMARK: variation.remark ?? '',
  });
}

/** Every block's filled text, with the test failing on any unresolved entry. */
function textsOf(current: DirectionId, variation: Variation = {}): Record<string, string> {
  const texts = evaluate(current, variation).texts ?? {};
  expect(Object.keys(texts)).toEqual(BLOCK_IDS);
  for (const [id, { unresolved }] of Object.entries(texts)) {
    expect({ id, unresolved }).toEqual({ id, unresolved: [] });
  }
  return Object.fromEntries(Object.entries(texts).map(([id, { text }]) => [id, text]));
}

// ── The characters, checked once ────────────────────────────────────────────

it('the expected sentences use the stated code points and spacing', () => {
  expect([TIMES, PLUS_MINUS, DEGREE].map((c) => c.codePointAt(0))).toEqual([0xd7, 0xb1, 0xb0]);
  expect(ENV('Ascending', '26.4', '0.0')).toContain(` 26.4 ${PLUS_MINUS} 0.0 ${DEGREE}C`);
  expect(LLV('400', '4', 'A')).toContain(`= r ${TIMES} 400 = 4 mm for`);
  expect(RES).toContain('Resolution: 0');
  const allowed = new Set([TIMES, PLUS_MINUS, DEGREE]);
  for (const sentence of [ENV('Ascending', '26.4', '0.0'), RES, LLV('400', '4', 'A')]) {
    expect([...sentence].filter((c) => c.charCodeAt(0) > 127 && !allowed.has(c))).toEqual([]);
  }
});

// ── The template's shape ────────────────────────────────────────────────────

describe('the certificate template', () => {
  it('is CROSSHEAD_TEMPLATE, name unchanged, plus six text blocks', () => {
    const { reportBlocks, ...rest } = CROSSHEAD_CERT_TEMPLATE;
    expect(rest).toEqual(CROSSHEAD_TEMPLATE);
    expect(CROSSHEAD_CERT_TEMPLATE.name).toBe('Crosshead Displacement ASTM E2309');
    expect(reportBlocks!.map((block) => [block.id, block.kind, block.order])).toEqual(
      BLOCK_IDS.map((blockId, order) => [blockId, 'text', order]),
    );
  });

  it('leaves CROSSHEAD_TEMPLATE untouched', () => {
    expect(CROSSHEAD_TEMPLATE.reportBlocks).toBeUndefined();
  });

  it('no block reads DIR_UNIT (Crosshead has no reporting unit) and no block text has a line break', () => {
    for (const block of CROSSHEAD_CERT_TEMPLATE.reportBlocks!) {
      expect(block.text).not.toContain('DIR_UNIT');
      expect(block.text).not.toMatch(/[\r\n]/);
    }
  });

  it('nothing outside ASCII in the block texts but ×, ± and °', () => {
    const allowed = new Set([TIMES, PLUS_MINUS, DEGREE]);
    for (const block of CROSSHEAD_CERT_TEMPLATE.reportBlocks!) {
      expect([...block.text!].filter((c) => c.charCodeAt(0) > 127 && !allowed.has(c))).toEqual([]);
    }
  });
});

// ── a. Verify ───────────────────────────────────────────────────────────────

describe('a. Verify', () => {
  it('verifyTemplate(CROSSHEAD_CERT_TEMPLATE) is []', () => {
    expect(verifyTemplate(CROSSHEAD_CERT_TEMPLATE)).toEqual([]);
  });
});

// ── b. SCS-CAL-26040 ────────────────────────────────────────────────────────

describe('b. SCS-CAL-26040, both directions ticked, rounds 1-12 = 26.4 °C, no remark', () => {
  const COMMON = { RES, LLV: LLV('400', '4', 'A'), REM: '' };

  it('Ascending', () => {
    expect(textsOf('AS')).toEqual({
      MODE: 'Ascending and Descending',
      RANGE: 'Ascending: 25-300 mm',
      ENV: ENV('Ascending', '26.4', '0.0'),
      ...COMMON,
    });
  });

  it('Descending (same rows)', () => {
    expect(textsOf('DS')).toEqual({
      MODE: '',
      RANGE: 'Descending: 25-300 mm',
      ENV: ENV('Descending', '26.4', '0.0'),
      ...COMMON,
    });
  });

  it('the summary values the sentences read are the Phase 63 ones', () => {
    const { summary } = evaluate('AS');
    expect(summary.CLSN).toEqual({ value: 1 });
    expect(summary.CLS).toEqual({ value: 'A' });
    expect(summary.LL).toEqual({ value: 4 });
  });
});

// ── c. Rounding of the mean temperature ─────────────────────────────────────

describe('c. rounds 1-6 = 26.4, 26.5, 26.4, 26.5, 26.4, 26.5; rounds 7-12 = 25.0, 25.1, 25.1, 25.2, 25.2, 25.6', () => {
  const variation: Variation = {
    temperatures: [26.4, 26.5, 26.4, 26.5, 26.4, 26.5, 25.0, 25.1, 25.1, 25.2, 25.2, 25.6],
  };

  it('Ascending: the mean 26.45 rounds half away from zero to 26.5, as Excel ROUND; 26.5 - 26.4 = 0.1 is the larger', () => {
    // Summed left to right, as AVERAGE does.
    expect((26.4 + 26.5 + 26.4 + 26.5 + 26.4 + 26.5) / 6).toBe(26.45);
    expect(textsOf('AS', variation).ENV).toBe(ENV('Ascending', '26.5', '0.1'));
  });

  it('Descending: the mean of rounds 7-12, 25.2; 25.6 - 25.2 = 0.4 is the larger', () => {
    expect(textsOf('DS', variation).ENV).toBe(ENV('Descending', '25.2', '0.4'));
  });
});

// ── d. One direction ────────────────────────────────────────────────────────

describe("d. only one direction ticked, the other direction's rounds not recorded", () => {
  it('only Ascending, rounds 7-12 not recorded', () => {
    const texts = textsOf('AS', { ticked: { DES: false }, leaveOut: [7, 8, 9, 10, 11, 12] });
    expect(texts.MODE).toBe('Ascending');
    expect(texts.ENV).toBe(ENV('Ascending', '26.4', '0.0'));
  });

  it('only Descending, rounds 1-6 not recorded', () => {
    const texts = textsOf('DS', { ticked: { ASC: false }, leaveOut: [1, 2, 3, 4, 5, 6] });
    expect(texts.MODE).toBe('Descending');
    expect(texts.ENV).toBe(ENV('Descending', '26.4', '0.0'));
  });
});

// ── e. Class B ──────────────────────────────────────────────────────────────

describe('e. a direction of class B', () => {
  // Row 1: |e| 0.07 mm and 0.705 % pass class B (0.075 mm), not A (0.025 mm / 0.5 %).
  const variation: Variation = { rows: rowsOf([[10, 9.93, 9.93, 9.93], [25, 25.0018, 25.0022, 25.00232]]) };

  it('the rows are class B and A, the direction B', () => {
    const { rows, summary } = evaluate('AS', variation);
    expect(rows.map((row) => row.M_CLS.value)).toEqual(['B', 'A']);
    expect(summary.CLS).toEqual({ value: 'B' });
    expect(summary.LL).toEqual({ value: 2 });
  });

  it('RANGE and LLV', () => {
    const texts = textsOf('AS', variation);
    expect(texts.RANGE).toBe('Ascending: 10-25 mm');
    expect(texts.LLV).toBe(LLV('200', '2', 'B'));
  });
});

// ── f. Class N/A ────────────────────────────────────────────────────────────

describe('f. a direction of class N/A', () => {
  // phase63CrossheadTemplate.test.ts :218: 2 mm clean, 50 mm with a 5 mm error.
  const variation: Variation = { rows: rowsOf([[2, 2, 2, 2], [50, 45, 45, 45]], SYNTHETIC) };

  it('the direction is N/A and LL "-"', () => {
    const { summary } = evaluate('AS', variation);
    expect(summary.CLS).toEqual({ value: 'N/A' });
    expect(summary.LL).toEqual({ value: '-' });
  });

  it('LLV is "-"', () => {
    expect(textsOf('AS', variation).LLV).toBe('-');
  });
});

// ── g. A free remark ────────────────────────────────────────────────────────

describe('g. a free remark', () => {
  it('REM "Remark: " and the remark, on both directions', () => {
    const remark = 'Machine was serviced before calibration.';
    expect(textsOf('AS', { remark }).REM).toBe('Remark: Machine was serviced before calibration.');
    expect(textsOf('DS', { remark }).REM).toBe('Remark: Machine was serviced before calibration.');
  });

  it('a remark of spaces only is no remark', () => {
    expect(textsOf('AS', { remark: '   ' }).REM).toBe('');
  });
});

// ── h. The import script's document ─────────────────────────────────────────

describe('h. buildTemplateDocument', () => {
  it('carries the six blocks unchanged, the name, and every other part of CROSSHEAD_TEMPLATE', () => {
    const doc = buildTemplateDocument(CROSSHEAD_CERT_TEMPLATE, 'eqt', 'uid', () => 'ts');
    expect(doc.name).toBe('Crosshead Displacement ASTM E2309');
    expect(doc.reportBlocks).toEqual(CROSSHEAD_CERT_TEMPLATE.reportBlocks);
    expect(doc.reportBlocks.map((block: { id: string }) => block.id)).toEqual(BLOCK_IDS);
    const keys: Array<keyof RecorderTemplate> = [
      'sections',
      'summaryFields',
      'customFunctions',
      'recordInputs',
      'directions',
      'environmentRounds',
      'standardCategories',
    ];
    for (const key of keys) {
      expect({ key, value: doc[key] }).toEqual({ key, value: CROSSHEAD_TEMPLATE[key] });
    }
  });
});

// ── The owner check in docs/PHASE_64A_RESULT.md §6 ──────────────────────────

describe('owner check: Test Data, only Ascending ticked, the 25 mm and 50 mm rows, rounds 1-6 = 26.4, 26.5, 26.4, 26.5, 26.4, 26.5', () => {
  it('the six sentences', () => {
    // Test Data: only "Ascending performed" ticked (INS1-6 left blank), rounds 7-12 not typed.
    const nothingTicked = Object.fromEntries(CHECKBOX_IDS.map((id) => [id, false]));
    const texts = textsOf('AS', {
      rows: rowsOf(SPEC_INPUTS.slice(0, 2)),
      ticked: { ...nothingTicked, ASC: true },
      temperatures: [26.4, 26.5, 26.4, 26.5, 26.4, 26.5],
      leaveOut: [7, 8, 9, 10, 11, 12],
    });
    expect(texts).toEqual({
      MODE: 'Ascending',
      RANGE: 'Ascending: 25-50 mm',
      ENV: ENV('Ascending', '26.5', '0.1'),
      RES,
      LLV: LLV('400', '4', 'A'),
      REM: '',
    });
  });
});
