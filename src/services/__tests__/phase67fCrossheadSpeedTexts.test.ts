/**
 * phase67fCrossheadSpeedTexts.test.ts
 *
 * Phase 67F — "Crosshead Speed ASTM E2658" with certificate sentences and the
 * data-record values (fixtures/crossheadE2658CertificateTemplate.ts,
 * CROSSHEAD_SPEED_CERT_TEMPLATE): the Phase 67E template plus three section-M
 * columns at the end (RESM, RESP, SD) and eleven text blocks (five sentences,
 * six run temperatures). Written before the template, as the gate.
 *
 *   a. Verify accepts it
 *   b. its shape: everything else is CROSSHEAD_SPEED_TEMPLATE's, and building
 *      it does not change that template
 *   c. nothing moved: on SCS-CAL-26040 every original column and summary field
 *      is exactly CROSSHEAD_SPEED_TEMPLATE's, both directions
 *   d. the new columns: RESM = r, RESP = r / S * 100, SD of the three speeds,
 *      and SD / SQRT(3) / VAVG * 100 = USD
 *   e. the eleven texts, both directions
 *   f. one direction ticked, the other's rounds not recorded
 *   g. the range follows the rows
 *   h. the remark
 *   i. the import script's document
 *
 * Deliberate differences from the Excel Report sheet
 * (docs/reference/Example-Crosshead Speed.xlsb), as Displacement:
 *   - D17 (mode): both directions in one phrase, on the Ascending sentence;
 *   - D18 (range): one part per direction, with its name;
 *   - D26 (environment): "m ± v" from the direction's six run temperatures, no
 *     humidity (the Excel prints "26.3 ± 2°C, Humidity 49 ± 20 %RH");
 *   - REM (the technician's remark) is new;
 *   - no Lower Limit of Verification sentence (E2658 has none).
 *
 * The harness is phase67eCrossheadSpeedTemplate's (STANDARDS, PICKED,
 * SPEC_INPUTS, rowsOf, specRows, ticks, recalc, errorsOf, value) and
 * phase65aCrossheadRev2Template's (DIR_NAME, Variation, environment, evaluate,
 * textsOf, pick), copied, as test files export nothing.
 */

import { describe, it, expect, vi } from 'vitest';
import type { RecordRow, RecorderTemplate, RoundEnvironment } from '../../types';
import { evaluateMockup, type StandardsById } from '../recorderTemplateMockup';
import { environmentToEnvMap, type RecordStandardEnv } from '../recordEnvironment';
import { recalculateRecord } from '../recordRecalculation';
import { makeStandardKey } from '../referenceStandardVariables';
import { directionIds, recordCheckboxIds, verifyTemplate } from '../recorderTemplateValidation';
import { buildTemplateDocument } from '../../../scripts/importRecorderTemplate';
import { CROSSHEAD_SPEED_COLUMNS, CROSSHEAD_SPEED_TEMPLATE } from './fixtures/crossheadE2658Template';
import { CROSSHEAD_SPEED_CERT_TEMPLATE } from './fixtures/crossheadE2658CertificateTemplate';

/** Taken at load, before any evaluation; the last test compares again. */
const BASE_AT_LOAD = structuredClone(CROSSHEAD_SPEED_TEMPLATE);

const PLUS_MINUS = String.fromCharCode(0x00b1); // ±
const DEGREE = String.fromCharCode(0x00b0); // °

// ── The expected additions (spelled out, not built: the test does not share the fixture's helpers) ──

const BLOCK_IDS = ['MODE', 'RANGE', 'ENV', 'RES', 'REM', 'DTS1', 'DTE1', 'DTS2', 'DTE2', 'DTS3', 'DTE3'];

const NEW_COLUMNS = [
  { id: 'RESM', label: 'Machine resolution (mm/min)', order: 46, type: 'formula', expression: 'UUC_RES' },
  { id: 'RESP', label: 'Resolution (% of setting)', order: 47, type: 'formula', expression: 'UUC_RES / M_S * 100' },
  { id: 'SD', label: 'S.D. of actual speeds (mm/min)', order: 48, type: 'formula', expression: 'STDEV(M_V1, M_V2, M_V3)' },
];

const AS6 = 'ENV_TEMP_R1, ENV_TEMP_R2, ENV_TEMP_R3, ENV_TEMP_R4, ENV_TEMP_R5, ENV_TEMP_R6';
const DS6 = 'ENV_TEMP_R7, ENV_TEMP_R8, ENV_TEMP_R9, ENV_TEMP_R10, ENV_TEMP_R11, ENV_TEMP_R12';
const MEAN_AS = `ROUND(AVERAGE(${AS6}), 1)`;
const MEAN_DS = `ROUND(AVERAGE(${DS6}), 1)`;
const HALF_AS = `ROUND(MAX(MAX(${AS6}) - ${MEAN_AS}, ${MEAN_AS} - MIN(${AS6})), 1)`;
const HALF_DS = `ROUND(MAX(MAX(${DS6}) - ${MEAN_DS}, ${MEAN_DS} - MIN(${DS6})), 1)`;

const BLOCKS = [
  [
    'MODE',
    'Mode of calibration',
    '{("Ascending and Descending" if DIR_IS_DS == 0 else "") if REC_ASC == 1 and REC_DES == 1 else DIR_NAME}',
  ],
  ['RANGE', 'Calibration range', '{DIR_NAME}: {NUMTEXT(col_min(M_S))}-{NUMTEXT(col_max(M_S))} mm/min'],
  [
    'ENV',
    'Environmental condition',
    `{DIR_NAME}: Temperature {FIXED(${MEAN_AS} if DIR_IS_AS == 1 else ${MEAN_DS}, 1)} ${PLUS_MINUS} ` +
      `{FIXED(${HALF_AS} if DIR_IS_AS == 1 else ${HALF_DS}, 1)} ${DEGREE}C`,
  ],
  ['RES', 'Machine resolution', 'Machine Resolution: {NUMTEXT(UUC_RES)} {UUC_UNIT}'],
  ['REM', 'Remark', '{"Remark: " if REMARK != "" else ""}{REMARK}'],
  ['DTS1', 'Data record: start temp. Run 1', '{FIXED(ENV_TEMP_R1 if DIR_IS_AS == 1 else ENV_TEMP_R7, 1)}'],
  ['DTE1', 'Data record: end temp. Run 1', '{FIXED(ENV_TEMP_R2 if DIR_IS_AS == 1 else ENV_TEMP_R8, 1)}'],
  ['DTS2', 'Data record: start temp. Run 2', '{FIXED(ENV_TEMP_R3 if DIR_IS_AS == 1 else ENV_TEMP_R9, 1)}'],
  ['DTE2', 'Data record: end temp. Run 2', '{FIXED(ENV_TEMP_R4 if DIR_IS_AS == 1 else ENV_TEMP_R10, 1)}'],
  ['DTS3', 'Data record: start temp. Run 3', '{FIXED(ENV_TEMP_R5 if DIR_IS_AS == 1 else ENV_TEMP_R11, 1)}'],
  ['DTE3', 'Data record: end temp. Run 3', '{FIXED(ENV_TEMP_R6 if DIR_IS_AS == 1 else ENV_TEMP_R12, 1)}'],
].map(([id, label, text], order) => ({ id, label, order, kind: 'text', columns: [], defaultRowCount: 0, text }));

/**
 * SD, rounded to 5 decimals, rows 2 … 250 mm/min: the S.D. of the three actual
 * speeds from the spec §8 inputs (planner). The Excel Uncertainty Budget col B
 * differs by up to 3e-6, as it rounds each speed to 5 decimals first; not
 * tested against.
 */
const SD_5DP = ['0.00418', '0.00313', '0.02103', '0.04720', '0.01348', '0.07505', '0.06729', '0.16761', '0.20340', '0.08526', '0.35940'];

// ── Inputs (phase67eCrossheadSpeedTemplate.test.ts :31-62, :86-111, copied) ──

const DMN_001 = makeStandardKey('CAL-DMN-001', 'mm');

const STANDARDS: StandardsById = {
  [DMN_001]: { coefficients: [0, 1], outputUnit: 'mm', constants: { k1: 0.0034, k2: 0.01, k3: 0.031, k4: 0.062 } },
};

/** Spec §2: CAL-ELC-001's K1-K3, picked once per record. */
const PICKED: RecordStandardEnv = {
  declared: [{ id: 'SW', label: 'Stopwatch' }],
  picks: { SW: { equipmentId: 'CAL-ELC-001', constants: { k1: 0.0000018, k2: 0.00336, k3: 0.01 } } },
};

type SpeedInput = [number, number, number, number, number, number, number, number, number, number];

/** Spec §8 row inputs: S, then start, end, time of runs 1, 2, 3. */
const SPEC_INPUTS: SpeedInput[] = [
  [2, 3.01774, 11.01992, 239.96, 3.014456, 11.01755, 239.94, 3.01482, 11.01823, 239.11],
  [5, 2.0392, 7.07658, 60.18, 2.03551, 7.08992, 60.44, 2.03499, 7.06692, 60.1],
  [10, 3.07234, 13.10254, 59.98, 3.07781, 13.0081, 59.29, 3.08899, 13.09822, 60.01],
  [20, 10.13618, 30.15438, 60.08, 10.11121, 30.19982, 60.01, 10.23445, 30.29981, 60.11],
  [30, 10.13558, 40.21818, 60.1, 10.14482, 40.182, 59.98, 10.14802, 40.22833, 60.12],
  [40, 20.04398, 60.24241, 60.41, 20.042221, 60.29928, 60.32, 20.059821, 60.11022, 60.22],
  [60, 20.40928, 80.44776, 60.01, 20.5221, 80.27731, 59.71, 20.279, 80.8727, 60.44],
  [100, 34.13596, 134.65808, 60.31, 34.12228, 135.0001, 60.44, 34.0018, 134.5582, 60.13],
  [150, 50.28044, 200.4994, 60.09, 50.281111, 200.99811, 60.16, 50.44822, 200.11332, 59.89],
  [200, 80.08182, 280.37382, 60.11, 80.088111, 280.11822, 59.99, 80.08621, 281.0011, 60.25],
  [250, 80.66004, 330.4241, 59.96, 80.23492, 331.4422, 60.2, 80.49111, 330.1103, 59.99],
];

const rowsOf = (inputs: SpeedInput[], standard = DMN_001): RecordRow[] =>
  inputs.map(([S, ST1, EN1, TM1, ST2, EN2, TM2, ST3, EN3, TM3]) => ({
    M_S: S,
    M_STD: standard,
    M_ST1: ST1,
    M_EN1: EN1,
    M_TM1: TM1,
    M_ST2: ST2,
    M_EN2: EN2,
    M_TM2: TM2,
    M_ST3: ST3,
    M_EN3: EN3,
    M_TM3: TM3,
  }));

const specRows = (...speeds: number[]): SpeedInput[] => speeds.map((s) => SPEC_INPUTS.find((input) => input[0] === s)!);

type DirectionId = 'AS' | 'DS';
const DIRECTIONS: DirectionId[] = ['AS', 'DS'];

/** Rounds 1-12 (both directions, start/end of runs 1-3) all 26.4 °C. */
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
    { uucResolution: '0.01', uucUnit: 'mm/min' },
    { checkboxIds: recordCheckboxIds(template), values: ticks(template) },
    { directionIds: directionIds(template), current },
    PICKED,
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

// ── The block harness (phase65aCrossheadRev2Template.test.ts :150-194, copied; Speed inputs, the stopwatch) ──

const DIR_NAME: Record<DirectionId, string> = { AS: 'Ascending', DS: 'Descending' };

interface Variation {
  /** Rounds 1-12 (Ascending Run 1-3 start/end, then Descending Run 1-3 start/end), °C; default all 26.4. */
  temperatures?: number[];
  /** Rounds not recorded. */
  leaveOut?: number[];
  /** Checkboxes changed from "all ticked". */
  ticked?: Record<string, boolean>;
  /** Row inputs; default the eleven spec §8 rows. */
  inputs?: SpeedInput[];
  /** The technician's remark; default ''. */
  remark?: string;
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
    { uucResolution: '0.01', uucUnit: 'mm/min' },
    { checkboxIds: recordCheckboxIds(template), values: { ...ticks(template), ...variation.ticked } },
    { directionIds: directionIds(template), current },
    PICKED,
  );
  return evaluateMockup(template, rowsOf(variation.inputs ?? SPEC_INPUTS), env, STANDARDS, {}, {
    DIR_NAME: DIR_NAME[current],
    DIR_UNIT: '',
    UUC_UNIT: 'mm/min',
    REMARK: variation.remark ?? '',
  });
}

/** Every block's filled text, with the test failing on any unresolved entry. */
function textsOf(current: DirectionId, variation: Variation = {}): Record<string, string> {
  const texts = evaluate(CROSSHEAD_SPEED_CERT_TEMPLATE, current, variation).texts ?? {};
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
  it('verifyTemplate(CROSSHEAD_SPEED_CERT_TEMPLATE) is []', () => {
    expect(verifyTemplate(CROSSHEAD_SPEED_CERT_TEMPLATE)).toEqual([]);
  });
});

// ── b. Shape ────────────────────────────────────────────────────────────────

describe('b. shape', () => {
  it('same id and name; every other top-level field but sections and reportBlocks is CROSSHEAD_SPEED_TEMPLATE', () => {
    expect(CROSSHEAD_SPEED_CERT_TEMPLATE.id).toBe('crosshead-astm-e2658');
    expect(CROSSHEAD_SPEED_CERT_TEMPLATE.name).toBe('Crosshead Speed ASTM E2658');
    const changed: Array<keyof RecorderTemplate> = ['sections', 'reportBlocks'];
    expect(Object.keys(CROSSHEAD_SPEED_CERT_TEMPLATE).sort()).toEqual([...Object.keys(CROSSHEAD_SPEED_TEMPLATE), 'reportBlocks'].sort());
    expect(without(CROSSHEAD_SPEED_CERT_TEMPLATE, changed)).toEqual(without(CROSSHEAD_SPEED_TEMPLATE, changed));
  });

  it('one section M, as before but for its columns', () => {
    expect(CROSSHEAD_SPEED_CERT_TEMPLATE.sections).toHaveLength(1);
    const { columns: _certColumns, ...section } = CROSSHEAD_SPEED_CERT_TEMPLATE.sections[0];
    const { columns: _baseColumns, ...baseSection } = CROSSHEAD_SPEED_TEMPLATE.sections[0];
    expect(section).toEqual(baseSection);
  });

  it('section M: the 46 columns of CROSSHEAD_SPEED_COLUMNS (the same objects, the same order), then RESM, RESP, SD', () => {
    const columns = CROSSHEAD_SPEED_CERT_TEMPLATE.sections[0].columns;
    expect(CROSSHEAD_SPEED_COLUMNS).toHaveLength(46);
    expect(columns).toHaveLength(49);
    columns.slice(0, 46).forEach((column, i) => expect(column).toBe(CROSSHEAD_SPEED_COLUMNS[i]));
    expect(CROSSHEAD_SPEED_COLUMNS[45].id).toBe('T3');
    expect(CROSSHEAD_SPEED_COLUMNS[45].order).toBe(45);
    // toEqual ignores a key holding undefined: numberFormat is checked absent on its own.
    expect(columns.slice(46)).toEqual(NEW_COLUMNS);
    for (const column of columns.slice(46)) expect(Object.keys(column).sort()).toEqual(['expression', 'id', 'label', 'order', 'type']);
  });

  it('USD is unchanged (does not read M_SD)', () => {
    const usd = CROSSHEAD_SPEED_CERT_TEMPLATE.sections[0].columns.find((column) => column.id === 'USD');
    expect(usd?.expression).toBe('STDEV(M_V1, M_V2, M_V3) / SQRT(3) / M_VAVG * 100');
  });

  it('report blocks: the eleven of Task 2, in order', () => {
    const blocks = CROSSHEAD_SPEED_CERT_TEMPLATE.reportBlocks!;
    expect(blocks.map((block) => block.id)).toEqual(BLOCK_IDS);
    expect(blocks).toEqual(BLOCKS);
    for (const block of blocks) expect(Object.keys(block).sort()).toEqual(['columns', 'defaultRowCount', 'id', 'kind', 'label', 'order', 'text']);
  });

  it('the only characters outside ASCII are ± and ° in ENV; no line break, no DIR_UNIT, no RSTD_', () => {
    const outside = (s: string) => [...s].filter((c) => c.charCodeAt(0) > 127);
    for (const block of CROSSHEAD_SPEED_CERT_TEMPLATE.reportBlocks!) {
      expect({ id: block.id, label: outside(block.label) }).toEqual({ id: block.id, label: [] });
      expect({ id: block.id, text: outside(block.text!) }).toEqual({ id: block.id, text: block.id === 'ENV' ? [PLUS_MINUS, DEGREE] : [] });
      expect(block.text).not.toMatch(/[\r\n]/);
      expect(block.text).not.toContain('DIR_UNIT');
      expect(block.text).not.toContain('RSTD_');
    }
    for (const column of CROSSHEAD_SPEED_CERT_TEMPLATE.sections[0].columns.slice(46)) {
      expect([...outside(column.label), ...outside(column.expression!)]).toEqual([]);
    }
  });

  it('building it does not mutate CROSSHEAD_SPEED_TEMPLATE (copy taken before the new template is built)', async () => {
    vi.resetModules();
    const base = await import('./fixtures/crossheadE2658Template');
    const baseCopy = structuredClone(base.CROSSHEAD_SPEED_TEMPLATE);
    const cert = await import('./fixtures/crossheadE2658CertificateTemplate');
    expect(cert.CROSSHEAD_SPEED_CERT_TEMPLATE.sections[0].columns).toHaveLength(49);
    expect(cert.CROSSHEAD_SPEED_CERT_TEMPLATE.sections[0].columns[0]).toBe(base.CROSSHEAD_SPEED_COLUMNS[0]);
    expect(base.CROSSHEAD_SPEED_TEMPLATE).toEqual(baseCopy);
    expect(base.CROSSHEAD_SPEED_TEMPLATE.sections[0].columns).toHaveLength(46);
    expect(base.CROSSHEAD_SPEED_TEMPLATE.reportBlocks).toBeUndefined();
  });
});

// ── c. Nothing moved ────────────────────────────────────────────────────────

describe.each(DIRECTIONS)('c. nothing moved, SCS-CAL-26040 on CAL-DMN-001, stopwatch picked, r 0.01 mm/min, rounds 1-12 = 26.4, direction %s', (current) => {
  const cert = recalc(CROSSHEAD_SPEED_CERT_TEMPLATE, current);
  const base = recalc(CROSSHEAD_SPEED_TEMPLATE, current);

  it('no cell and no summary field of the new template is awaiting input or invalid', () => {
    expect(errorsOf(cert)).toEqual([]);
  });

  it('every row, every one of the 46 original column keys: exactly the current template value', () => {
    expect(cert.rowResults).toHaveLength(SPEC_INPUTS.length);
    expect(base.rowResults).toHaveLength(SPEC_INPUTS.length);
    cert.rowResults.forEach((cells, row) => {
      expect(Object.keys(cells).sort()).toEqual([...Object.keys(base.rowResults[row]), 'M_RESM', 'M_RESP', 'M_SD'].sort());
      for (const column of CROSSHEAD_SPEED_COLUMNS) {
        const key = `M_${column.id}`;
        if (column.type === 'formula') expect({ row, key, present: key in cells }).toEqual({ row, key, present: true });
        expect({ row, key, cell: cells[key] }).toEqual({ row, key, cell: base.rowResults[row][key] });
      }
    });
  });

  it('every summary field: exactly the current template value', () => {
    expect(Object.keys(cert.summary).sort()).toEqual(['CLS', 'CLSN', 'T3W']);
    expect(cert.summary).toEqual(base.summary);
    expect(cert.warnings ?? {}).toEqual(base.warnings ?? {});
  });
});

// ── d. The new columns ──────────────────────────────────────────────────────

describe('d. the new columns, the same inputs, Ascending', () => {
  const result = recalc(CROSSHEAD_SPEED_CERT_TEMPLATE, 'AS');

  it('RESM = 0.01 on every row', () => {
    SPEC_INPUTS.forEach(([S], row) => expect({ S, RESM: value(result, row, 'RESM') }).toEqual({ S, RESM: 0.01 }));
  });

  it('RESP = 0.01 / S * 100 within 1e-12 on every row (2 → 0.5, 30 → 0.0333…, 250 → 0.004)', () => {
    SPEC_INPUTS.forEach(([S], row) => {
      const resp = value(result, row, 'RESP');
      expect(typeof resp, `S=${S}`).toBe('number');
      expect(Math.abs((resp as number) - (0.01 / S) * 100), `S=${S}: app ${resp}`).toBeLessThanOrEqual(1e-12);
    });
    expect(Math.abs((value(result, 0, 'RESP') as number) - 0.5)).toBeLessThanOrEqual(1e-12);
    expect(Math.abs((value(result, 4, 'RESP') as number) - 1 / 30)).toBeLessThanOrEqual(1e-12);
    expect(Math.abs((value(result, 10, 'RESP') as number) - 0.004)).toBeLessThanOrEqual(1e-12);
  });

  it('SD to 5 decimals = the planner\'s values, rows 2 … 250 mm/min', () => {
    expect(SD_5DP).toHaveLength(SPEC_INPUTS.length);
    const actual = SPEC_INPUTS.map(([S], row) => {
      const sd = value(result, row, 'SD');
      return [S, typeof sd === 'number' ? sd.toFixed(5) : `not a number: ${JSON.stringify(sd)}`];
    });
    expect(actual).toEqual(SPEC_INPUTS.map(([S], row) => [S, SD_5DP[row]]));
  });

  it('SD / SQRT(3) / VAVG * 100 = USD within 1e-12 on every row', () => {
    SPEC_INPUTS.forEach(([S], row) => {
      const sd = value(result, row, 'SD') as number;
      const vavg = value(result, row, 'VAVG') as number;
      const usd = value(result, row, 'USD') as number;
      expect(Math.abs((sd / Math.sqrt(3) / vavg) * 100 - usd), `S=${S}`).toBeLessThanOrEqual(1e-12);
    });
  });
});

// ── e. The texts ────────────────────────────────────────────────────────────

/** Rounds 1-6 (Ascending Run 1-3 start/end), then rounds 7-12 (Descending). */
const TEMPERATURES = [26.7, 26.1, 26.1, 26.1, 26.1, 26.1, 25.0, 25.1, 25.1, 25.2, 25.2, 25.6];

// 26.2: mean 157.2 / 6; v = max(26.7 - 26.2, 26.2 - 26.1) = 0.5. 25.2 ± 0.4 is the 64A2 case c.
const ASCENDING: Record<string, string> = {
  MODE: 'Ascending and Descending',
  RANGE: 'Ascending: 2-250 mm/min',
  ENV: `Ascending: Temperature 26.2 ${PLUS_MINUS} 0.5 ${DEGREE}C`,
  RES: 'Machine Resolution: 0.01 mm/min',
  REM: '',
  DTS1: '26.7',
  DTE1: '26.1',
  DTS2: '26.1',
  DTE2: '26.1',
  DTS3: '26.1',
  DTE3: '26.1',
};

// "25.0" keeps its zero.
const DESCENDING: Record<string, string> = {
  MODE: '',
  RANGE: 'Descending: 2-250 mm/min',
  ENV: `Descending: Temperature 25.2 ${PLUS_MINUS} 0.4 ${DEGREE}C`,
  RES: 'Machine Resolution: 0.01 mm/min',
  REM: '',
  DTS1: '25.0',
  DTE1: '25.1',
  DTS2: '25.1',
  DTE2: '25.2',
  DTS3: '25.2',
  DTE3: '25.6',
};

const RUN_TEMPS = ['ENV', 'DTS1', 'DTE1', 'DTS2', 'DTE2', 'DTS3', 'DTE3'];

describe('e. the texts, all ticked, REMARK empty', () => {
  it('Ascending', () => {
    expect(textsOf('AS', { temperatures: TEMPERATURES })).toEqual(ASCENDING);
  });

  it('Descending', () => {
    expect(textsOf('DS', { temperatures: TEMPERATURES })).toEqual(DESCENDING);
  });
});

// ── f. One direction ticked ─────────────────────────────────────────────────

describe('f. one direction ticked, the other\'s rounds not recorded', () => {
  it('only Ascending: MODE "Ascending", ENV and DTS1-DTE3 as e, nothing unresolved', () => {
    const texts = textsOf('AS', { temperatures: TEMPERATURES, ticked: { DES: false }, leaveOut: [7, 8, 9, 10, 11, 12] });
    expect(texts.MODE).toBe('Ascending');
    expect(pick(texts, RUN_TEMPS)).toEqual(pick(ASCENDING, RUN_TEMPS));
    expect(texts).toEqual({ ...ASCENDING, MODE: 'Ascending' });
  });

  it('only Descending: MODE "Descending", ENV and DTS1-DTE3 as e, nothing unresolved', () => {
    const texts = textsOf('DS', { temperatures: TEMPERATURES, ticked: { ASC: false }, leaveOut: [1, 2, 3, 4, 5, 6] });
    expect(texts.MODE).toBe('Descending');
    expect(pick(texts, RUN_TEMPS)).toEqual(pick(DESCENDING, RUN_TEMPS));
    expect(texts).toEqual({ ...DESCENDING, MODE: 'Descending' });
  });
});

// ── g. The range follows the rows ───────────────────────────────────────────

describe('g. rows 10 and 40 mm/min only', () => {
  it('RANGE "Ascending: 10-40 mm/min"', () => {
    expect(textsOf('AS', { inputs: specRows(10, 40) }).RANGE).toBe('Ascending: 10-40 mm/min');
  });
});

// ── h. The remark ───────────────────────────────────────────────────────────

describe('h. a remark', () => {
  it('REM "Remark: Machine was serviced before calibration."', () => {
    expect(textsOf('AS', { remark: 'Machine was serviced before calibration.' }).REM).toBe(
      'Remark: Machine was serviced before calibration.',
    );
  });
});

// ── i. The import script's document ─────────────────────────────────────────

describe('i. buildTemplateDocument', () => {
  it('the same name, 49 columns ending RESM, RESP, SD, the 11 blocks unchanged, 12 rounds, the stopwatch', () => {
    const doc = buildTemplateDocument(CROSSHEAD_SPEED_CERT_TEMPLATE, 'eqt', 'uid', () => 'ts');
    expect(doc.name).toBe('Crosshead Speed ASTM E2658');
    expect(doc.sections).toHaveLength(1);
    expect(doc.sections[0].columns).toHaveLength(49);
    expect(doc.sections[0].columns.slice(-3).map((column: { id: string }) => column.id)).toEqual(['RESM', 'RESP', 'SD']);
    expect(doc.reportBlocks).toEqual(BLOCKS);
    expect(doc.roundCount).toBe(12);
    expect(doc.environmentRounds).toHaveLength(12);
    expect(doc.recordStandards).toEqual([{ id: 'SW', label: 'Stopwatch', categories: ['ELC'] }]);
    expect(doc.standardCategories).toEqual(['DMN']);
    expect(doc.status).toBe('draft');
  });
});

// ── Last: the evaluations above did not change the base template ───────────

describe('after every evaluation', () => {
  it('CROSSHEAD_SPEED_TEMPLATE equals its copy taken at load', () => {
    expect(CROSSHEAD_SPEED_TEMPLATE).toEqual(BASE_AT_LOAD);
  });
});
