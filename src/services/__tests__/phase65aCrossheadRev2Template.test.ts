/**
 * phase65aCrossheadRev2Template.test.ts
 *
 * Phase 65A — "Crosshead Displacement ASTM E2309 Rev.2"
 * (fixtures/crossheadE2309Rev2Template.ts, CROSSHEAD_REV2_TEMPLATE) is the
 * 64A/64A2 certificate template plus what the data record (Phase 65B) prints:
 * two section-M columns at the end (RESM, SD) and six text blocks (the run
 * temperatures of the direction). Written before the template, as the gate.
 *
 *   a. Verify accepts it
 *   b. its shape: everything else is CROSSHEAD_CERT_TEMPLATE's, and building it
 *      changes neither base template
 *   c. nothing moved: on SCS-CAL-26040 every original column, summary field and
 *      certificate sentence is exactly CROSSHEAD_CERT_TEMPLATE's, both directions
 *   d. the new columns: RESM = r; SD = the Excel's Uncertainty Budget B15:B25,
 *      and SD / SQRT(3) = USD
 *   e. the new blocks: this direction's six rounds, one decimal; the other
 *      direction's rounds are never read
 *   f. the import script's document
 *
 * The harness is phase63CrossheadTemplate's (STANDARDS, SPEC_INPUTS, rowsOf,
 * recalc, errorsOf) and phase64aCrossheadCertificateText's (Variation,
 * environment, evaluate, textsOf), copied, as test files export nothing.
 */

import { describe, it, expect, vi } from 'vitest';
import type { RecordRow, RecorderTemplate, RoundEnvironment } from '../../types';
import { evaluateMockup, type StandardsById } from '../recorderTemplateMockup';
import { environmentToEnvMap } from '../recordEnvironment';
import { recalculateRecord } from '../recordRecalculation';
import { makeStandardKey } from '../referenceStandardVariables';
import { directionIds, recordCheckboxIds, verifyTemplate } from '../recorderTemplateValidation';
import { buildTemplateDocument } from '../../../scripts/importRecorderTemplate';
import { CROSSHEAD_COLUMNS, CROSSHEAD_TEMPLATE } from './fixtures/crossheadE2309Template';
import { CROSSHEAD_CERT_REPORT_BLOCKS, CROSSHEAD_CERT_TEMPLATE } from './fixtures/crossheadE2309CertificateTemplate';
import { CROSSHEAD_REV2_TEMPLATE } from './fixtures/crossheadE2309Rev2Template';

/** Taken at load; the last test compares again, after every evaluation below has run. */
const BASE_AT_LOAD = structuredClone(CROSSHEAD_TEMPLATE);
const CERT_AT_LOAD = structuredClone(CROSSHEAD_CERT_TEMPLATE);

// ── The expected additions ──────────────────────────────────────────────────

const ORIGINAL_BLOCK_IDS = ['MODE', 'RANGE', 'ENV', 'RES', 'LLV', 'REM'];
const NEW_BLOCK_IDS = ['DTS1', 'DTE1', 'DTS2', 'DTE2', 'DTS3', 'DTE3'];
const BLOCK_IDS = [...ORIGINAL_BLOCK_IDS, ...NEW_BLOCK_IDS];

const NEW_COLUMNS = [
  { id: 'RESM', label: 'Machine resolution (mm)', order: 37, type: 'formula', expression: 'UUC_RES' },
  { id: 'SD', label: 'S.D. of standard readings (mm)', order: 38, type: 'formula', expression: 'STDEV(M_B1, M_B2, M_B3)' },
];

/** Spelled out, not built: the test does not share the fixture's helpers. */
const NEW_BLOCKS = [
  ['DTS1', 'Data record: start temp. Run 1', '{FIXED(ENV_TEMP_R1 if DIR_IS_AS == 1 else ENV_TEMP_R7, 1)}'],
  ['DTE1', 'Data record: end temp. Run 1', '{FIXED(ENV_TEMP_R2 if DIR_IS_AS == 1 else ENV_TEMP_R8, 1)}'],
  ['DTS2', 'Data record: start temp. Run 2', '{FIXED(ENV_TEMP_R3 if DIR_IS_AS == 1 else ENV_TEMP_R9, 1)}'],
  ['DTE2', 'Data record: end temp. Run 2', '{FIXED(ENV_TEMP_R4 if DIR_IS_AS == 1 else ENV_TEMP_R10, 1)}'],
  ['DTS3', 'Data record: start temp. Run 3', '{FIXED(ENV_TEMP_R5 if DIR_IS_AS == 1 else ENV_TEMP_R11, 1)}'],
  ['DTE3', 'Data record: end temp. Run 3', '{FIXED(ENV_TEMP_R6 if DIR_IS_AS == 1 else ENV_TEMP_R12, 1)}'],
].map(([id, label, text], i) => ({ id, label, order: 6 + i, kind: 'text', columns: [], defaultRowCount: 0, text }));

/** Uncertainty Budget B15:B25 of docs/reference/Example-Crosshead Displacement.xlsb (planner, 2026-10-26). */
const EXCEL_SD: Array<[number, number]> = [
  [25, 0.000272274371422641],
  [50, 0.00026153393661069],
  [75, 0.000190787840286594],
  [100, 0.000297040962382734],
  [125, 0.000439203825122822],
  [150, 0.000793242291691968],
  [175, 0.0157333362747231],
  [200, 0.000544426303542739],
  [225, 0.000170098010959488],
  [275, 0.000283607710267868],
  [300, 0.000525737577140384],
];

// ── Inputs (phase63CrossheadTemplate.test.ts :30-52, :77-78, copied) ────────

const DMN_001 = makeStandardKey('CAL-DMN-001', 'mm');

const STANDARDS: StandardsById = {
  [DMN_001]: { coefficients: [0, 1], outputUnit: 'mm', constants: { k1: 0.0034, k2: 0.01, k3: 0.031, k4: 0.062 } },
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

// ── The column harness (phase63CrossheadTemplate.test.ts :84-117, copied; template a parameter) ──

type DirectionId = 'AS' | 'DS';
const DIRECTIONS: DirectionId[] = ['AS', 'DS'];

/** Rounds 1-12 all 26.4 °C. */
const ENVIRONMENT: RoundEnvironment[] = Array.from({ length: 12 }, (_, i) => ({ roundIndex: i + 1, temperatureC: 26.4 }));

/** ASC, DES and INS1-6 all ticked. */
function ticks(template: RecorderTemplate): Record<string, boolean> {
  const values: Record<string, boolean> = {};
  for (const id of recordCheckboxIds(template)) values[id] = true;
  return values;
}

function recalc(template: RecorderTemplate, current: DirectionId) {
  return recalculateRecord(
    template,
    rowsOf(SPEC_INPUTS),
    ENVIRONMENT,
    STANDARDS,
    null,
    { uucResolution: '0.01', uucUnit: 'mm' },
    { checkboxIds: recordCheckboxIds(template), values: ticks(template) },
    { directionIds: directionIds(template), current },
  );
}

/** Every awaiting-input or invalid-computation cell and summary field, as readable lines. */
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

const value = (result: ReturnType<typeof recalc>, row: number, key: string) => result.rowResults[row][`M_${key}`]?.value;

// ── The block harness (phase64aCrossheadCertificateText.test.ts :103-154, copied; template a parameter) ──

const DIR_NAME: Record<DirectionId, string> = { AS: 'Ascending', DS: 'Descending' };

interface Variation {
  /** Rounds 1-12 (Ascending Run 1-3 start/end, then Descending Run 1-3 start/end), °C; default all 26.4. */
  temperatures?: number[];
  /** Rounds not recorded. */
  leaveOut?: number[];
  /** Checkboxes changed from "all ticked". */
  ticked?: Record<string, boolean>;
}

function environment(variation: Variation): RoundEnvironment[] {
  const temperatures = variation.temperatures ?? Array.from({ length: 12 }, () => 26.4);
  return temperatures
    .map((temperatureC, i) => ({ roundIndex: i + 1, temperatureC }))
    .filter((round) => !(variation.leaveOut ?? []).includes(round.roundIndex));
}

function evaluate(template: RecorderTemplate, current: DirectionId, variation: Variation = {}) {
  const env = environmentToEnvMap(
    environment(variation),
    null,
    { uucResolution: '0.01', uucUnit: 'mm' },
    { checkboxIds: recordCheckboxIds(template), values: { ...ticks(template), ...variation.ticked } },
    { directionIds: directionIds(template), current },
  );
  return evaluateMockup(template, rowsOf(SPEC_INPUTS), env, STANDARDS, {}, {
    DIR_NAME: DIR_NAME[current],
    DIR_UNIT: '',
    UUC_UNIT: 'mm',
    REMARK: '',
  });
}

/** Every Rev.2 block's filled text, with the test failing on any unresolved entry. */
function textsOf(current: DirectionId, variation: Variation = {}): Record<string, string> {
  const texts = evaluate(CROSSHEAD_REV2_TEMPLATE, current, variation).texts ?? {};
  expect(Object.keys(texts)).toEqual(BLOCK_IDS);
  for (const [id, { unresolved }] of Object.entries(texts)) {
    expect({ id, unresolved }).toEqual({ id, unresolved: [] });
  }
  return Object.fromEntries(Object.entries(texts).map(([id, { text }]) => [id, text]));
}

const pick = (texts: Record<string, string>, ids: string[]) => Object.fromEntries(ids.map((id) => [id, texts[id]]));

/** The template without the listed top-level keys. */
function without(template: RecorderTemplate, keys: Array<keyof RecorderTemplate>): Record<string, unknown> {
  const rest: Record<string, unknown> = { ...template };
  for (const key of keys) delete rest[key];
  return rest;
}

// ── a. Verify ───────────────────────────────────────────────────────────────

describe('a. Verify', () => {
  it('verifyTemplate(CROSSHEAD_REV2_TEMPLATE) is []', () => {
    expect(verifyTemplate(CROSSHEAD_REV2_TEMPLATE)).toEqual([]);
  });
});

// ── b. Shape ────────────────────────────────────────────────────────────────

describe('b. shape', () => {
  it('id and name are new; every other top-level field but sections and reportBlocks is CROSSHEAD_CERT_TEMPLATE', () => {
    expect(CROSSHEAD_REV2_TEMPLATE.id).toBe('crosshead-astm-e2309-rev2');
    expect(CROSSHEAD_REV2_TEMPLATE.name).toBe('Crosshead Displacement ASTM E2309 Rev.2');
    const changed: Array<keyof RecorderTemplate> = ['id', 'name', 'sections', 'reportBlocks'];
    expect(Object.keys(CROSSHEAD_REV2_TEMPLATE).sort()).toEqual(Object.keys(CROSSHEAD_CERT_TEMPLATE).sort());
    expect(without(CROSSHEAD_REV2_TEMPLATE, changed)).toEqual(without(CROSSHEAD_CERT_TEMPLATE, changed));
  });

  it('one section M, as before but for its columns', () => {
    expect(CROSSHEAD_REV2_TEMPLATE.sections).toHaveLength(1);
    const { columns: _rev2Columns, ...section } = CROSSHEAD_REV2_TEMPLATE.sections[0];
    const { columns: _certColumns, ...certSection } = CROSSHEAD_CERT_TEMPLATE.sections[0];
    expect(section).toEqual(certSection);
  });

  it('section M: the 37 columns of CROSSHEAD_COLUMNS (the same objects, the same order), then RESM and SD', () => {
    const columns = CROSSHEAD_REV2_TEMPLATE.sections[0].columns;
    expect(CROSSHEAD_COLUMNS).toHaveLength(37);
    expect(columns).toHaveLength(39);
    expect(columns.slice(0, 37)).toEqual(CROSSHEAD_COLUMNS);
    columns.slice(0, 37).forEach((column, i) => expect(column).toBe(CROSSHEAD_COLUMNS[i]));
    expect(CROSSHEAD_COLUMNS[36].id).toBe('LLD');
    expect(CROSSHEAD_COLUMNS[36].order).toBe(36);
    // toEqual ignores a key holding undefined: numberFormat is checked absent on its own.
    expect(columns.slice(37)).toEqual(NEW_COLUMNS);
    for (const column of columns.slice(37)) expect(Object.keys(column).sort()).toEqual(['expression', 'id', 'label', 'order', 'type']);
  });

  it('USD is unchanged (does not read M_SD)', () => {
    const usd = CROSSHEAD_REV2_TEMPLATE.sections[0].columns.find((column) => column.id === 'USD');
    expect(usd?.expression).toBe('STDEV(M_B1, M_B2, M_B3) / SQRT(3)');
  });

  it('report blocks: the six of CROSSHEAD_CERT_REPORT_BLOCKS, then DTS1, DTE1, DTS2, DTE2, DTS3, DTE3', () => {
    const blocks = CROSSHEAD_REV2_TEMPLATE.reportBlocks!;
    expect(blocks).toHaveLength(12);
    expect(blocks.slice(0, 6)).toEqual(CROSSHEAD_CERT_REPORT_BLOCKS);
    expect(blocks.slice(6)).toEqual(NEW_BLOCKS);
    expect(blocks.map((block) => block.id)).toEqual(BLOCK_IDS);
  });

  it('the new labels and texts are ASCII, with no line break', () => {
    for (const block of CROSSHEAD_REV2_TEMPLATE.reportBlocks!.slice(6)) {
      expect([...block.label, ...block.text!].filter((c) => c.charCodeAt(0) > 127)).toEqual([]);
      expect(block.text).not.toMatch(/[\r\n]/);
    }
    for (const column of CROSSHEAD_REV2_TEMPLATE.sections[0].columns.slice(37)) {
      expect([...column.label, ...column.expression!].filter((c) => c.charCodeAt(0) > 127)).toEqual([]);
    }
  });

  it('building Rev.2 mutates neither CROSSHEAD_CERT_TEMPLATE nor CROSSHEAD_TEMPLATE (copies taken before Rev.2 is built)', async () => {
    vi.resetModules();
    const base = await import('./fixtures/crossheadE2309Template');
    const cert = await import('./fixtures/crossheadE2309CertificateTemplate');
    const baseCopy = structuredClone(base.CROSSHEAD_TEMPLATE);
    const certCopy = structuredClone(cert.CROSSHEAD_CERT_TEMPLATE);
    const rev2 = await import('./fixtures/crossheadE2309Rev2Template');
    expect(rev2.CROSSHEAD_REV2_TEMPLATE.sections[0].columns).toHaveLength(39);
    expect(rev2.CROSSHEAD_REV2_TEMPLATE.sections[0].columns[0]).toBe(base.CROSSHEAD_COLUMNS[0]);
    expect(base.CROSSHEAD_TEMPLATE).toEqual(baseCopy);
    expect(cert.CROSSHEAD_CERT_TEMPLATE).toEqual(certCopy);
    expect(base.CROSSHEAD_TEMPLATE.sections[0].columns).toHaveLength(37);
    expect(base.CROSSHEAD_TEMPLATE.reportBlocks).toBeUndefined();
    expect(cert.CROSSHEAD_CERT_TEMPLATE.reportBlocks).toHaveLength(6);
  });
});

// ── c. Nothing moved ────────────────────────────────────────────────────────

describe.each(DIRECTIONS)('c. nothing moved, SCS-CAL-26040 on CAL-DMN-001, r 0.01 mm, rounds 1-12 = 26.4, direction %s', (current) => {
  const rev2 = recalc(CROSSHEAD_REV2_TEMPLATE, current);
  const cert = recalc(CROSSHEAD_CERT_TEMPLATE, current);

  it('no cell of Rev.2 and no summary field is awaiting input or invalid', () => {
    expect(errorsOf(rev2)).toEqual([]);
  });

  it('every row, every one of the 37 original column keys: exactly the current template value', () => {
    expect(rev2.rowResults).toHaveLength(SPEC_INPUTS.length);
    expect(cert.rowResults).toHaveLength(SPEC_INPUTS.length);
    rev2.rowResults.forEach((cells, row) => {
      expect(Object.keys(cells).sort()).toEqual([...Object.keys(cert.rowResults[row]), 'M_RESM', 'M_SD'].sort());
      for (const column of CROSSHEAD_COLUMNS) {
        const key = `M_${column.id}`;
        if (column.type === 'formula') expect({ row, key, present: key in cells }).toEqual({ row, key, present: true });
        expect({ row, key, cell: cells[key] }).toEqual({ row, key, cell: cert.rowResults[row][key] });
      }
    });
  });

  it('every summary field: exactly the current template value', () => {
    expect(Object.keys(rev2.summary).sort()).toEqual(['CLS', 'CLSN', 'LL', 'LLW', 'T3W']);
    expect(rev2.summary).toEqual(cert.summary);
  });

  it('the six original blocks: exactly the current template texts', () => {
    for (const variation of [{}, { temperatures: [26.4, 26.5, 26.4, 26.5, 26.4, 26.5, 25.0, 25.1, 25.1, 25.2, 25.2, 25.6] }]) {
      const rev2Texts = evaluate(CROSSHEAD_REV2_TEMPLATE, current, variation).texts ?? {};
      const certTexts = evaluate(CROSSHEAD_CERT_TEMPLATE, current, variation).texts ?? {};
      expect(Object.keys(certTexts)).toEqual(ORIGINAL_BLOCK_IDS);
      for (const id of ORIGINAL_BLOCK_IDS) {
        expect({ id, block: rev2Texts[id] }).toEqual({ id, block: certTexts[id] });
      }
    }
  });
});

// ── d. The new columns ──────────────────────────────────────────────────────

describe.each(DIRECTIONS)('d. the new columns, the same inputs, direction %s', (current) => {
  const result = recalc(CROSSHEAD_REV2_TEMPLATE, current);

  it('RESM = 0.01 on every row', () => {
    SPEC_INPUTS.forEach(([a], row) => expect({ a, RESM: value(result, row, 'RESM') }).toEqual({ a, RESM: 0.01 }));
  });

  it('SD = the Excel Uncertainty Budget B15:B25, |difference| <= 1e-12', () => {
    expect(EXCEL_SD.map(([a]) => a)).toEqual(SPEC_INPUTS.map(([a]) => a));
    EXCEL_SD.forEach(([a, excel], row) => {
      const sd = value(result, row, 'SD');
      expect(typeof sd, `A=${a}`).toBe('number');
      expect(Math.abs((sd as number) - excel), `A=${a}: app ${sd}, Excel ${excel}`).toBeLessThanOrEqual(1e-12);
    });
  });

  it('SD / SQRT(3) = USD within 1e-15 on every row', () => {
    SPEC_INPUTS.forEach(([a], row) => {
      const sd = value(result, row, 'SD') as number;
      const usd = value(result, row, 'USD') as number;
      expect(Math.abs(sd / Math.sqrt(3) - usd), `A=${a}`).toBeLessThanOrEqual(1e-15);
    });
  });
});

// ── e. The new blocks ───────────────────────────────────────────────────────

describe('e. the new blocks', () => {
  const VARIED = [26.4, 26.5, 26.4, 26.5, 26.4, 26.5, 25.0, 25.1, 25.1, 25.2, 25.2, 25.6];
  const ASCENDING = { DTS1: '26.4', DTE1: '26.5', DTS2: '26.4', DTE2: '26.5', DTS3: '26.4', DTE3: '26.5' };
  // "25.0" keeps its zero.
  const DESCENDING = { DTS1: '25.0', DTE1: '25.1', DTS2: '25.1', DTE2: '25.2', DTS3: '25.2', DTE3: '25.6' };

  it.each(DIRECTIONS)('rounds 1-12 all 26.4: every new block "26.4", direction %s', (current) => {
    expect(pick(textsOf(current), NEW_BLOCK_IDS)).toEqual(Object.fromEntries(NEW_BLOCK_IDS.map((id) => [id, '26.4'])));
  });

  it('rounds 1-6 = 26.4, 26.5, …; rounds 7-12 = 25.0, 25.1, …: Ascending reads 1-6', () => {
    expect(pick(textsOf('AS', { temperatures: VARIED }), NEW_BLOCK_IDS)).toEqual(ASCENDING);
  });

  it('the same rounds: Descending reads 7-12', () => {
    expect(pick(textsOf('DS', { temperatures: VARIED }), NEW_BLOCK_IDS)).toEqual(DESCENDING);
  });

  it('only Ascending ticked, rounds 7-12 not recorded: Ascending as above, nothing unresolved', () => {
    const texts = textsOf('AS', { temperatures: VARIED, ticked: { DES: false }, leaveOut: [7, 8, 9, 10, 11, 12] });
    expect(pick(texts, NEW_BLOCK_IDS)).toEqual(ASCENDING);
  });

  it('only Descending ticked, rounds 1-6 not recorded: Descending as above, nothing unresolved', () => {
    const texts = textsOf('DS', { temperatures: VARIED, ticked: { ASC: false }, leaveOut: [1, 2, 3, 4, 5, 6] });
    expect(pick(texts, NEW_BLOCK_IDS)).toEqual(DESCENDING);
  });
});

// ── f. The import script's document ─────────────────────────────────────────

describe('f. buildTemplateDocument', () => {
  it('the Rev.2 name, 39 section-M columns ending RESM, SD, 12 report blocks, 12 environment rounds', () => {
    const doc = buildTemplateDocument(CROSSHEAD_REV2_TEMPLATE, 'eqt', 'uid', () => 'ts');
    expect(doc.name).toBe('Crosshead Displacement ASTM E2309 Rev.2');
    expect(doc.sections).toHaveLength(1);
    expect(doc.sections[0].columns).toHaveLength(39);
    expect(doc.sections[0].columns.slice(-2).map((column: { id: string }) => column.id)).toEqual(['RESM', 'SD']);
    expect(doc.reportBlocks).toHaveLength(12);
    expect(doc.reportBlocks.map((block: { id: string }) => block.id)).toEqual(BLOCK_IDS);
    expect(doc.environmentRounds).toHaveLength(12);
    expect(doc.roundCount).toBe(12);
  });
});

// ── Last: the evaluations above changed neither base template ──────────────

describe('after every evaluation', () => {
  it('CROSSHEAD_TEMPLATE and CROSSHEAD_CERT_TEMPLATE equal their copies taken at load', () => {
    expect(CROSSHEAD_TEMPLATE).toEqual(BASE_AT_LOAD);
    expect(CROSSHEAD_CERT_TEMPLATE).toEqual(CERT_AT_LOAD);
  });
});
