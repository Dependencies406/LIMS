/**
 * phase50h1ForceCertificateText.test.ts
 *
 * Phase 50H1 — the certificate sentences of the Excel Report sheet, held by a
 * NEW recorder template, "Force ISO 7500-1 Rev.2"
 * (fixtures/forceIso7500CertificateTemplate.ts): the 49I Force template plus
 * three helper columns (B20, NA, PTNZ) and 13 report text blocks. Written
 * before the template, as the gate.
 *
 *   a. Verify accepts it
 *   b. the 49I golden inputs, both directions and Run 3′ ticked: every block
 *   c. Run 3′ not ticked, rounds 7, 8, 15, 16 not recorded
 *   d. only one direction ticked: MODE
 *   e. zeros 1, 1, 1: no class from f₀
 *   f. the import script's document carries the blocks and the helper columns
 *   g. the deliberate differences from the Excel Report
 *
 * Every special character is written with String.fromCharCode, so no editor
 * or tool can change it silently. The harness is phase50d3bAutomaticRemark's
 * (copied, as test files export nothing).
 *
 * g. Deliberate differences from the Excel Report sheet (owner decisions):
 *
 *   | Excel cell | Excel writes                                   | We write                                     |
 *   |------------|------------------------------------------------|----------------------------------------------|
 *   | G19 / G27  | one cell for both directions                   | one sentence per direction, with its name    |
 *   |            |                                                | (50D2/50D2B), e.g. "Tension: 2-50 kN"        |
 *   | A76        | "Machine Resolution, r:   0.01 kN"             | the unit as recorded: "... 0.01 N"           |
 *   | A77        | "... = r × 100 = 1 kN for class 2"             | r converted to the reporting unit:           |
 *   |            |                                                | "... = r × 100 = 0.001 kN for class 2"       |
 *   | A103       | two sentences                                  | the second sentence removed (owner 2026-10-18) |
 *   | A152       | "(mean of reference readings) = 0.01 kN"       | "(mean of machine readings) = 0.02333 kN",   |
 *   |            |                                                | the mean of Z1–Z3 in the reporting unit,     |
 *   |            |                                                | decimals of r in kN (50H1 correction)        |
 *
 *   Every other sentence equals the Excel cell exactly (A153–A158, A247).
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';
import type { RecordRow, RecorderTemplate, RoundEnvironment } from '../../types';
import { evaluateMockup, type StandardsById } from '../recorderTemplateMockup';
import { environmentToEnvMap } from '../recordEnvironment';
import { makeStandardKey } from '../referenceStandardVariables';
import { directionIds, directionInputIds, recordCheckboxIds, verifyTemplate } from '../recorderTemplateValidation';
import { buildTemplateDocument } from '../../../scripts/importRecorderTemplate';
import { EXCEL } from './fixtures/forceIso7500Excel';
import { FORCE_COLUMNS, FORCE_TEMPLATE } from './fixtures/forceIso7500Template';
import { FORCE_CERT_TEMPLATE } from './fixtures/forceIso7500CertificateTemplate';

// ── The characters ──────────────────────────────────────────────────────────

const ch = (code: number) => String.fromCharCode(code);
const SUB_N = ch(0x2099); // ₙ
const SUB_0 = ch(0x2080); // ₀
const MACRON = ch(0x0304); // combining macron: q̄ = "q" + MACRON
const PRIME = ch(0x2032); // ′
const TIMES = ch(0x00d7); // ×
const PLUS_MINUS = ch(0x00b1); // ±
const ARROW = ch(0x2192); // →
const DEGREE = ch(0x00b0); // °
const EM_DASH = ch(0x2014); // —
const EN_DASH = ch(0x2013); // –

// ── The expected sentences ──────────────────────────────────────────────────

const BLOCK_IDS = ['MODE', 'RANGE', 'ENV', 'RES', 'LLV', 'FN', 'RESID', 'F0', 'REV', 'WORST', 'F0CLS', 'OVERALL', 'REM'];

const ENV = (name: string, mean: string, spread: string) =>
  `${name}: Temperature ${mean} ${PLUS_MINUS} ${spread} ${DEGREE}C`;
const RES = 'Machine Resolution, r:   0.01 N';
const LLV = `The Lower Limit of Verification = r ${TIMES} 100 = 0.001 kN for class 2`;
const FN = `F${SUB_N} = maximum force of the calibrated range = 50 kN.`;
const RESID = 'Residual force after unloading (mean of machine readings) = 0.02333 kN';
const F0 = `Relative zero error, f${SUB_0} = 0.0600 % (maximum permissible for class 1 = ${PLUS_MINUS}0.1 %)  ${ARROW}  Class 1`;
const REV_YES = `Reversibility error, v:  determined from the decreasing-force series (Run 3${PRIME}); values listed in the table above.`;
const REV_NO = `Reversibility error, v:  not determined ${EM_DASH} no decreasing-force series was performed.`;
const WORST = `Worst-case point class (q${MACRON}, b, v, a) = 2`;
const F0CLS = `Zero error class (f${SUB_0}) = 1`;
const OVERALL = (name: string, cls: string) => `Overall class of the calibrated range (${name}) = ${cls}`;

/** The Excel's cached A158 = A247 for the 49I golden data (50D3B). */
const EXCEL_A158 =
  `Remark:  Points within 20${EN_DASH}100 % of the calibrated range are assessed for classification in accordance ` +
  'with ISO 7500-1; results below 20 % are reported as supplementary information.';

// ── The REM text of 50D3B, as its test builds it ────────────────────────────

const S1 =
  `Points within 20${EN_DASH}100 % of the calibrated range are assessed for classification in accordance with ISO 7500-1; results below 20 % are reported as supplementary information.`;
const C20 = 'col_sum(M_B20) >= 1 and col_sum(M_B20) < 5';
const CX = 'CROSSOVER_POINT(M_PT, M_STD) != ""';
const NA = 'col_sum(M_NA) > 0';
const REM_TEXT_50D3B =
  `{"Remark: " if (${C20}) or (${CX}) or (${NA}) or REMARK != "" else ""}` +
  `{" ${S1}" if ${C20} else ""}` +
  `{" In accordance with ISO 7500-1 multi-range verification, the two " if ${CX} else ""}` +
  `{CROSSOVER_POINT(M_PT, M_STD)}` +
  `{" " if ${CX} else ""}` +
  `{DIR_UNIT if ${CX} else ""}` +
  `{" calibration points define the crossover between the low-capacity and high-capacity load cells." if ${CX} else ""}` +
  `{" Measurement results at the " if ${NA} else ""}` +
  `{POINTS_WHERE(M_PT, M_NA)}` +
  `{" " if ${NA} else ""}` +
  `{DIR_UNIT if ${NA} else ""}` +
  `{" point" if ${NA} else ""}` +
  `{"s" if col_sum(M_NA) > 1 else ""}` +
  `{" lie outside the laboratory's scope of accreditation and are therefore reported as non-accredited results." if ${NA} else ""}` +
  `{" " if REMARK != "" else ""}{REMARK}`;

/** The one line under "## 4." in docs/completed/PHASE_50D3B_RESULT.md. */
function remTextOfResult50D3B(): string {
  const doc = readFileSync(resolve(__dirname, '../../../docs/completed/PHASE_50D3B_RESULT.md'), 'utf8');
  const match = doc.match(/## 4\.[^\n]*\r?\n[\s\S]*?```text\r?\n([^\r\n]*)\r?\n```/);
  if (!match) throw new Error('PHASE_50D3B_RESULT.md has no text block under "## 4."');
  return match[1];
}

// ── The harness (phase50d3bAutomaticRemark.test.ts :222-285, copied) ────────

type DirectionName = keyof typeof EXCEL.directions;
const DIRECTION_ID: Record<DirectionName, string> = { Tension: 'T', Compression: 'C' };
const TYPED_KEYS = ['PT', 'U1', 'S1', 'U2', 'S2', 'U3', 'S3', 'U3R', 'S3R'] as const;

function equationIdOf(equation: string): string {
  return equation.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

function standardKey(name: string): string {
  const standard = EXCEL.standards[name as keyof typeof EXCEL.standards];
  return makeStandardKey(standard.equipmentId, equationIdOf(standard.equation));
}

const STANDARDS: StandardsById = Object.fromEntries(
  Object.entries(EXCEL.standards).map(([name, s]) => [
    standardKey(name),
    { coefficients: [s.C0, s.C1, s.C2, s.C3], outputUnit: s.outputUnit, constants: { k1: s.K1, k2: s.K2, k3: s.K3, k4: s.K4 } },
  ]),
);

function rowsOf(direction: DirectionName): RecordRow[] {
  return EXCEL.directions[direction].rows.map(({ input }) => {
    const row: RecordRow = { M_STD: standardKey(input.STD) };
    for (const key of TYPED_KEYS) row[`M_${key}`] = input[key];
    return row;
  });
}

/** Rounds d*8 + run*2 + 1 (start) and + 2 (end); `leaveOut` rounds are not recorded. */
function environment(leaveOut: number[] = []): RoundEnvironment[] {
  const rounds: RoundEnvironment[] = [];
  (Object.keys(EXCEL.directions) as DirectionName[]).forEach((name, d) => {
    const { start, end } = EXCEL.directions[name].temperatures_run1_run2_run3_run3prime;
    for (let run = 0; run < 4; run++) {
      const roundIndex = d * 8 + run * 2 + 1;
      rounds.push({ roundIndex, temperatureC: start[run] });
      rounds.push({ roundIndex: roundIndex + 1, temperatureC: end[run] });
    }
  });
  return rounds.filter((round) => !leaveOut.includes(round.roundIndex));
}

const CHECKBOX_IDS = recordCheckboxIds(FORCE_CERT_TEMPLATE);
const ALL_TICKED: Record<string, boolean> = Object.fromEntries(CHECKBOX_IDS.map((id) => [id, true]));

function zerosOf(direction: DirectionName): Record<string, string> {
  const zeros = EXCEL.directions[direction].residualZero;
  return { Z1: String(zeros[0]), Z2: String(zeros[1]), Z3: String(zeros[2]) };
}

interface Variation {
  /** Checkboxes changed from "all ticked". */
  ticked?: Record<string, boolean>;
  /** Environment rounds not recorded. */
  leaveOut?: number[];
  /** Z1–Z3 instead of the golden ones. */
  zeros?: Record<string, string>;
}

function forceEnv(direction: DirectionName, variation: Variation) {
  return environmentToEnvMap(
    environment(variation.leaveOut),
    EXCEL.job.reportUnit,
    { uucResolution: EXCEL.job.uucResolution, uucUnit: EXCEL.job.uucUnit },
    { checkboxIds: CHECKBOX_IDS, values: { ...ALL_TICKED, ...variation.ticked } },
    {
      directionIds: directionIds(FORCE_CERT_TEMPLATE),
      current: DIRECTION_ID[direction],
      inputs: { ids: directionInputIds(FORCE_CERT_TEMPLATE), values: variation.zeros ?? zerosOf(direction) },
    },
  );
}

function evaluateDirection(direction: DirectionName, variation: Variation = {}) {
  return evaluateMockup(FORCE_CERT_TEMPLATE, rowsOf(direction), forceEnv(direction, variation), STANDARDS, {}, {
    DIR_NAME: direction,
    DIR_UNIT: EXCEL.job.reportUnit,
    UUC_UNIT: EXCEL.job.uucUnit,
    REMARK: '',
  });
}

/** Every block's filled text, with the test failing on any unresolved entry. */
function textsOf(direction: DirectionName, variation: Variation = {}): Record<string, string> {
  const texts = evaluateDirection(direction, variation).texts ?? {};
  expect(Object.keys(texts)).toEqual(BLOCK_IDS);
  for (const [id, { unresolved }] of Object.entries(texts)) {
    expect({ id, unresolved }).toEqual({ id, unresolved: [] });
  }
  return Object.fromEntries(Object.entries(texts).map(([id, { text }]) => [id, text]));
}

// ── The characters, checked once ────────────────────────────────────────────

it('the expected sentences use the stated code points and spacing', () => {
  expect([SUB_N, SUB_0, PRIME, TIMES, PLUS_MINUS, ARROW, DEGREE, EM_DASH].map((c) => c.codePointAt(0))).toEqual([
    0x2099, 0x2080, 0x2032, 0xd7, 0xb1, 0x2192, 0xb0, 0x2014,
  ]);
  expect(WORST).toContain('(q' + ch(0x0304) + ', b');
  expect(F0).toContain(` %)  ${ARROW}  Class `);
  expect(RES).toContain('r:   0');
  expect(REV_YES).toContain('v:  d');
  expect(REV_NO).toContain(`determined ${EM_DASH} no`);
  // Nothing outside ASCII but the characters named above.
  const allowed = new Set([SUB_N, SUB_0, MACRON, PRIME, TIMES, PLUS_MINUS, ARROW, DEGREE, EM_DASH, EN_DASH]);
  for (const sentence of [ENV('T', '1', '1'), RES, LLV, FN, RESID, F0, REV_YES, REV_NO, WORST, F0CLS, EXCEL_A158]) {
    expect([...sentence].filter((c) => c.charCodeAt(0) > 127 && !allowed.has(c))).toEqual([]);
  }
});

// ── The template's shape ────────────────────────────────────────────────────

describe('the Rev.2 template', () => {
  it('is FORCE_TEMPLATE with a new id and name, three helper columns at the end and 13 text blocks', () => {
    const { id, name, sections, reportBlocks, ...rest } = FORCE_CERT_TEMPLATE;
    const { id: _id, name: _name, sections: baseSections, ...baseRest } = FORCE_TEMPLATE;
    expect(id).toBe('force-iso-7500-1-rev2');
    expect(name).toBe('Force ISO 7500-1 Rev.2');
    expect(rest).toEqual(baseRest);
    expect(sections).toHaveLength(1);
    const { columns, ...section } = sections[0];
    const { columns: _baseColumns, ...baseSection } = baseSections[0];
    expect(section).toEqual(baseSection);
    expect(columns.slice(0, FORCE_COLUMNS.length)).toEqual(FORCE_COLUMNS);
    expect(columns.slice(FORCE_COLUMNS.length)).toEqual([
      { id: 'B20', label: 'Below 20 %', order: 39, type: 'formula', expression: '1 if M_PT > 0 and M_PT < 0.2 * SUMMARY_FN else 0' },
      { id: 'NA', label: 'Not accredited', order: 40, type: 'formula', expression: '1 if M_PT > 0 and M_CMC == "-" else 0' },
      { id: 'PTNZ', label: 'Point (non-zero)', order: 41, type: 'formula', expression: 'M_PT if M_PT > 0 else SUMMARY_FN' },
    ]);
    expect(FORCE_COLUMNS).toHaveLength(39);
    expect(reportBlocks!.map((block) => [block.id, block.kind, block.order])).toEqual(
      BLOCK_IDS.map((blockId, order) => [blockId, 'text', order]),
    );
  });

  it('leaves FORCE_TEMPLATE untouched', () => {
    expect(FORCE_TEMPLATE.id).toBe('force-iso-7500-1');
    expect(FORCE_TEMPLATE.name).toBe('Force ISO 7500-1');
    expect(FORCE_TEMPLATE.reportBlocks).toBeUndefined();
    expect(FORCE_TEMPLATE.sections[0].columns).toBe(FORCE_COLUMNS);
    expect(FORCE_COLUMNS.map((column) => column.id)).not.toContain('PTNZ');
  });

  it('REM is the 50D3B §4 text, byte for byte', () => {
    const rem = FORCE_CERT_TEMPLATE.reportBlocks!.find((block) => block.id === 'REM')!;
    const fromResult = remTextOfResult50D3B();
    expect(rem.text).toBe(fromResult);
    expect(rem.text).toBe(REM_TEXT_50D3B);
    expect(Buffer.from(rem.text!, 'utf8').equals(Buffer.from(fromResult, 'utf8'))).toBe(true);
  });

  it('no block text has a line break', () => {
    for (const block of FORCE_CERT_TEMPLATE.reportBlocks!) {
      expect(block.text).not.toMatch(/[\r\n]/);
    }
  });
});

// ── a. Verify ───────────────────────────────────────────────────────────────

describe('a. Verify', () => {
  it('verifyTemplate(FORCE_CERT_TEMPLATE) is []', () => {
    expect(verifyTemplate(FORCE_CERT_TEMPLATE)).toEqual([]);
  });
});

// ── b. The golden inputs ────────────────────────────────────────────────────

describe('b. the 49I golden inputs, both directions and Run 3′ ticked', () => {
  const COMMON = { RES, LLV, FN, RESID, F0, REV: REV_YES, WORST, F0CLS, REM: EXCEL_A158 };

  it('Tension', () => {
    expect(textsOf('Tension')).toEqual({
      MODE: 'Tension and Compression',
      RANGE: 'Tension: 2-50 kN',
      ENV: ENV('Tension', '25.2', '0.2'),
      ...COMMON,
      OVERALL: OVERALL('Tension', '2'),
    });
  });

  it('Compression', () => {
    expect(textsOf('Compression')).toEqual({
      MODE: '',
      RANGE: 'Compression: 2-50 kN',
      ENV: ENV('Compression', '25.5', '0.2'),
      ...COMMON,
      OVERALL: OVERALL('Compression', '2'),
    });
  });

  it('the summary values the sentences read are the golden ones', () => {
    const { summary, rows } = evaluateDirection('Tension');
    expect(summary.FN).toEqual({ value: 50 });
    expect(summary.F0CLSN).toEqual({ value: 1 });
    expect(summary.WORSTN).toEqual({ value: 2 });
    expect(summary.CLSN).toEqual({ value: 2 });
    expect(rows.map((row) => row.M_PTNZ.value)).toEqual([50, 2, 5, 10, 15, 20, 25, 30, 40, 50]);
  });
});

// ── c. Run 3′ not ticked ────────────────────────────────────────────────────

describe('c. Run 3′ not ticked, rounds 7, 8, 15, 16 not recorded', () => {
  const variation: Variation = { ticked: { REV: false }, leaveOut: [7, 8, 15, 16] };

  it('Tension', () => {
    const texts = textsOf('Tension', variation);
    expect(texts.REV).toBe(REV_NO);
    expect(texts.ENV).toBe(ENV('Tension', '25.2', '0.2'));
  });

  it('Compression', () => {
    const texts = textsOf('Compression', variation);
    expect(texts.REV).toBe(REV_NO);
    expect(texts.ENV).toBe(ENV('Compression', '25.5', '0.2'));
  });
});

// ── d. One direction ────────────────────────────────────────────────────────

describe('d. only one direction ticked', () => {
  it('only Tension: MODE "Tension"', () => {
    expect(textsOf('Tension', { ticked: { COMP: false } }).MODE).toBe('Tension');
  });

  it('only Compression (evaluated alone): MODE "Compression"', () => {
    expect(textsOf('Compression', { ticked: { TENS: false } }).MODE).toBe('Compression');
  });
});

// ── e. No class from f₀ ─────────────────────────────────────────────────────

describe('e. zeros 1, 1, 1', () => {
  it('Tension', () => {
    const texts = textsOf('Tension', { zeros: { Z1: '1', Z2: '1', Z3: '1' } });
    expect(texts.F0).toBe(`Relative zero error, f${SUB_0} = 2.0000 %  ${ARROW}  Class N/A`);
    expect(texts.F0CLS).toBe(`Zero error class (f${SUB_0}) = N/A`);
    expect(texts.OVERALL).toBe(OVERALL('Tension', 'N/A'));
    expect(texts.LLV).toBe('-');
  });
});

// ── f. The import script's document ─────────────────────────────────────────

describe('f. buildTemplateDocument', () => {
  it('carries all 13 blocks and the three helper columns unchanged', () => {
    const doc = buildTemplateDocument(FORCE_CERT_TEMPLATE, 'eqt', 'uid', () => 'ts');
    expect(doc.name).toBe('Force ISO 7500-1 Rev.2');
    expect(doc.reportBlocks).toEqual(FORCE_CERT_TEMPLATE.reportBlocks);
    expect(doc.reportBlocks.map((block: { id: string }) => block.id)).toEqual(BLOCK_IDS);
    expect(doc.sections[0].columns.slice(-3)).toEqual(FORCE_CERT_TEMPLATE.sections[0].columns.slice(-3));
    expect(doc.sections[0].columns.slice(-3).map((column: { id: string }) => column.id)).toEqual(['B20', 'NA', 'PTNZ']);
  });
});

// ── g. The deliberate differences (table in the header) ─────────────────────

describe('g. where we differ from the Excel Report on purpose', () => {
  it('G19/G27 one part per direction; A76 unit as recorded; A77 converted r; A152 machine readings, mean', () => {
    const tension = textsOf('Tension');
    const compression = textsOf('Compression');
    expect([tension.RANGE, compression.RANGE]).toEqual(['Tension: 2-50 kN', 'Compression: 2-50 kN']);
    expect(tension.RES).toBe('Machine Resolution, r:   0.01 N');
    expect(tension.RES).not.toBe('Machine Resolution, r:   0.01 kN');
    expect(tension.LLV).toBe(`The Lower Limit of Verification = r ${TIMES} 100 = 0.001 kN for class 2`);
    expect(tension.RESID).toBe('Residual force after unloading (mean of machine readings) = 0.02333 kN');
    expect(tension.RESID).not.toBe('Residual force after unloading (mean of reference readings) = 0.01 kN');
  });
});

// ── h. The same data with the UUC unit kN (50H1 correction) ─────────────────

describe('h. UUC unit kN', () => {
  it('the Excel A76 / A77 text and A152 value', () => {
    const env = environmentToEnvMap(
      environment(),
      EXCEL.job.reportUnit,
      { uucResolution: EXCEL.job.uucResolution, uucUnit: 'kN' },
      { checkboxIds: CHECKBOX_IDS, values: ALL_TICKED },
      {
        directionIds: directionIds(FORCE_CERT_TEMPLATE),
        current: 'T',
        inputs: { ids: directionInputIds(FORCE_CERT_TEMPLATE), values: zerosOf('Tension') },
      },
    );
    const texts = evaluateMockup(FORCE_CERT_TEMPLATE, rowsOf('Tension'), env, STANDARDS, {}, {
      DIR_NAME: 'Tension',
      DIR_UNIT: EXCEL.job.reportUnit,
      UUC_UNIT: 'kN',
      REMARK: '',
    }).texts!;
    expect({ RES: texts.RES, LLV: texts.LLV, RESID: texts.RESID }).toEqual({
      RES: { text: 'Machine Resolution, r:   0.01 kN', unresolved: [] },
      LLV: { text: `The Lower Limit of Verification = r ${TIMES} 100 = 1 kN for class 2`, unresolved: [] },
      RESID: { text: 'Residual force after unloading (mean of machine readings) = 0.02 kN', unresolved: [] },
    });
    expect(Object.values(texts).flatMap((entry) => entry.unresolved)).toEqual([]);
  });
});
