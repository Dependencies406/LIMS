/**
 * phase88fExtensometerDataRecordBlocks.test.ts
 *
 * Phase 88F, the gate (PHASE_88F_PROMPT Task 1): the 31 data-record text
 * blocks of extensometerIso9513DataRecordTemplate.ts and the data keys the
 * data record PDF reads. Written before the fixture, as the gate.
 *   a. the template: every field but reportBlocks is the certificate
 *      template's; its 7 blocks first, unchanged; 40 blocks in order (Task 1a's
 *      38 and owner ruling B's IND, GLMETH); Verify passes; every block has
 *      exactly the 88D keys;
 *   b. evaluated with the app's own evaluateMockup (as 88E's
 *      committedDirection): spec section 6 Range 1, Range 3 of 88E's three-range
 *      case, SPEC ticked with every set 0, and a negative case - every block
 *      resolves and prints exactly the planner's strings (Task 1b);
 *   c. the data keys with the real renderer, on a record committed by the
 *      app's own commitRecord, on a record built as 88E builds it, and on the
 *      app's own Draft preview (buildDraftPreview) of the same values:
 *      direction inputs, number record inputs, and checkboxes with
 *      booleanText, ticked, unticked and untouched (Task 1c).
 *
 * Section c found that a checkbox nobody touched is absent from the record's
 * inputs on the Draft preview AND on the committed record, so booleanText on
 * record.recordInputs.ANALOG / INDIR prints nothing there. Owner ruling B
 * (2026-12-06, in chat): two more text blocks, IND and GLMETH, read REC_ANALOG /
 * REC_INDIR (absent = 0) and the data record prints those.
 *
 * The inputs are phase88eExtensometerCertificate.test.ts's (DMN_001,
 * STANDARDS, GL_DMN, SPEC_INPUTS, rowsOf, temperatures, BASE_RECORD,
 * BASE_DIRECTION, case b), copied: test files export nothing. The fake
 * Firestore is seeded as phase50c2DraftPreview.test.ts and
 * phase67bRecordStandardFormulas.test.ts seed it.
 *
 * Every expected string is the planner's (PHASE_88F_PROMPT Task 1b, hand
 * checked there) or computed by hand in this file's comments - never copied
 * from a run.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const hoisted = vi.hoisted(() => {
  const state = {
    page: 0,
    texts: [] as Array<{ s: string; page: number; el: string | null }>,
    inText: null as string | null,
  };
  function makePdf() {
    let fontSize = 10;
    return {
      setFontSize: vi.fn((s: number) => { fontSize = s; }),
      getFontSize: () => fontSize,
      setFont: vi.fn(),
      setTextColor: vi.fn(),
      setDrawColor: vi.fn(),
      setLineWidth: vi.fn(),
      setFillColor: vi.fn(),
      setLineDashPattern: vi.fn(),
      getLineWidth: () => 1,
      getDrawColor: () => '#000000',
      getFillColor: () => '#000000',
      getTextColor: () => '#000000',
      text: vi.fn((s: unknown) => {
        if (typeof s === 'string') state.texts.push({ s, page: state.page, el: state.inText });
      }),
      addPage: vi.fn(() => { state.page += 1; }),
      addImage: vi.fn(),
      rect: vi.fn(),
      line: vi.fn(),
      lines: vi.fn(),
      triangle: vi.fn(),
      addFileToVFS: vi.fn(),
      addFont: vi.fn(),
      output: vi.fn(() => ({ arraybuffer: new ArrayBuffer(0) })),
      getTextWidth: (s: string) => String(s ?? '').length * fontSize * 0.5,
      internal: { pageSize: { width: 842, height: 595 } },
    } as any;
  }
  return { state, makePdf };
});

vi.mock('jspdf', () => ({
  default: vi.fn().mockImplementation(() => hoisted.makePdf()),
}));
// The whole fake Firestore behind ../firebase: calibrationRecordService reads and writes through it.
vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return createFakeFirestore();
});
vi.mock('../companyInfoService', () => ({
  getCompanyInfo: vi.fn().mockResolvedValue({ companyName: 'Test Co' }),
  formatCompanyAddress: vi.fn(() => ''),
}));
vi.mock('../customerService', () => ({
  customerService: { getCustomerByCode: vi.fn().mockResolvedValue(null) },
}));
vi.mock('../documentIndexService', () => ({
  documentIndexService: { list: vi.fn().mockResolvedValue([]) },
}));

import * as firebaseMock from '../firebase';
import { pdfTemplateRenderer } from '../pdfTemplateRenderer';
import { calibrationRecordService } from '../calibrationRecordService';
import { recorderTemplateService } from '../recorderTemplateService';
import { evaluateMockup, type StandardsById } from '../recorderTemplateMockup';
import { environmentToEnvMap, withRecordNumberInputs, type RecordStandardEnv } from '../recordEnvironment';
import { makeStandardKey } from '../referenceStandardVariables';
import {
  directionIds,
  directionInputIds,
  recordCheckboxIds,
  recordNumberInputIds,
  verifyTemplate,
} from '../recorderTemplateValidation';
import { EXTENSOMETER_CERT_REPORT_BLOCKS, EXTENSOMETER_CERT_TEMPLATE } from './fixtures/extensometerIso9513CertificateTemplate';
import {
  EXTENSOMETER_DATA_RECORD_REPORT_BLOCKS,
  EXTENSOMETER_DATA_RECORD_TEMPLATE,
} from './fixtures/extensometerIso9513DataRecordTemplate';
import type { PdfElement, PdfTemplate } from '../../modules/pdf-template-builder/types';
import type { CalibrationRecord, RecordDirectionData, RecordRow, RecorderTemplate, RoundEnvironment } from '../../types';

// -- The characters (String.fromCharCode, so no editor can change them) ------

const ch = (code: number) => String.fromCharCode(code);
const PLUS_MINUS = ch(0x00b1); // plus-minus
const DEGREE = ch(0x00b0); // degree
const MICRO = ch(0x00b5); // micro sign

// -- The record (88E inputs) ---------------------------------------------------

const TEMPLATE = EXTENSOMETER_DATA_RECORD_TEMPLATE;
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

/** Spec section 6 inputs. */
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

/** Range 1's rounds 1-6 (88D case a); Range 2's rounds 7-12 and Range 3's 13-18 (88D case b). */
const RANGE1_TEMPS = [21.7, 22.4, 22.0, 22.3, 22.4, 22.1];
const RANGE2_TEMPS = [25.0, 25.1, 25.1, 25.2, 25.2, 25.6];
const RANGE3_TEMPS = [20.0, 20.0, 20.0, 20.0, 20.0, 20.6];
const ALL_TEMPS = [...RANGE1_TEMPS, ...RANGE2_TEMPS, ...RANGE3_TEMPS];

const roundsFrom = (temperatures: number[]): RoundEnvironment[] =>
  temperatures.map((temperatureC, i) => ({ roundIndex: i + 1, temperatureC }));

/** INS1-8 ticked, Range 1 only, digital last digit 0.001 mm (r 1 um). ANALOG, INDIR, SPEC never touched. */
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
  rows?: ExtInput[];
  record?: Record<string, boolean | string>;
  direction?: Record<string, string>;
  temperatures?: number[];
}

/** 88E's committedDirection: one range evaluated by evaluateMockup, the GL instrument picked. */
function evaluateRange(range: Range, c: Case = {}) {
  const direction = { ...BASE_DIRECTION, ...c.direction };
  const env = environmentToEnvMap(
    roundsFrom(c.temperatures ?? RANGE1_TEMPS),
    null,
    { uucResolution: '0.001', uucUnit: 'mm' },
    withRecordNumberInputs(
      { checkboxIds: recordCheckboxIds(TEMPLATE), values: { ...BASE_RECORD, ...c.record } },
      recordNumberInputIds(TEMPLATE),
    ),
    { directionIds: directionIds(TEMPLATE), current: range, inputs: { ids: directionInputIds(TEMPLATE), values: direction } },
    GL_DMN,
  );
  const rawRows = rowsOf(c.rows ?? SPEC_INPUTS);
  const result = evaluateMockup(TEMPLATE, rawRows, env, STANDARDS, {}, {
    DIR_NAME: DIR_NAME[range],
    DIR_UNIT: '',
    UUC_UNIT: 'mm',
    REMARK: '',
  });
  const rows = result.rows.map((cells, i) => {
    const row: RecordRow = { ...rawRows[i] };
    for (const [key, cell] of Object.entries(cells)) {
      if (cell.error) throw new Error(`fixture ${range} ${key}: ${cell.error.message}`);
      row[key] = cell.value as string | number | null;
    }
    return row;
  });
  return { direction, rows, texts: result.texts ?? {} };
}

/** Every block's text; fails naming any block that did not resolve. */
function textsOf(range: Range, c: Case = {}): Record<string, string> {
  const { texts } = evaluateRange(range, c);
  const unresolved = Object.entries(texts).filter(([, t]) => t.unresolved.length > 0).map(([id, t]) => `${id}: ${t.unresolved.join(', ')}`);
  expect(unresolved).toEqual([]);
  return Object.fromEntries(Object.entries(texts).map(([id, t]) => [id, t.text]));
}

/** 88E: one range as commit freezes it. */
function committedDirection(range: Range, c: Case = {}): RecordDirectionData {
  const { direction, rows } = evaluateRange(range, c);
  return {
    rows,
    uucResolution: '0.001',
    uucUnit: 'mm',
    inputs: direction,
    summary: {},
    conversionSnapshots: {},
    reportText: textsOf(range, c),
  } as unknown as RecordDirectionData;
}

/** 88D case b: R2 Decreasing, R3 Increasing with its own Le 50. */
const THREE: Record<string, boolean | string> = { R2: true, R3: true, R2DEC: true };
const RANGE3_ROWS = specRows(100, 200, 300);
const RANGE3_DIRECTION = { LEU: '50', LE1: '50', G1A: '50.01', G1B: '50.01', G1C: '50.01' };

// -- The expected strings (PHASE_88F_PROMPT Task 1b) ---------------------------

const BLOCK_IDS_NEW = [
  ...[1, 2, 3].flatMap((m) => [`GLE${m}`, `GLM${m}`, `GQ${m}A`, `GQ${m}B`, `GQ${m}C`, `GQM${m}`, `GQX${m}`, `GCL${m}`]),
  'RUSED',
  'TS1', 'TE1', 'TS2', 'TE2', 'TS3', 'TE3',
  // Owner ruling B (2026-12-06, after this gate's section c): the two optional checkboxes as text blocks.
  'IND', 'GLMETH',
];
const CERT_IDS = ['DIRN', 'GLT', 'ENV', 'CLS', 'COND', 'REM', 'TYPE'];

/** Set m not used: all eight blocks "-". */
const unusedSet = (m: number) =>
  Object.fromEntries([`GLE${m}`, `GLM${m}`, `GQ${m}A`, `GQ${m}B`, `GQ${m}C`, `GQM${m}`, `GQX${m}`, `GCL${m}`].map((id) => [id, '-']));

/**
 * Spec section 6 Range 1. Planner's hand check: (25.208-25)/25*100 = 0.832;
 * (25.207-25)/25*100 = 0.828; (25.205-25)/25*100 = 0.8199999... -> 0.820;
 * mean 25.2066667 -> 25.20667; qLe mean 0.826667 -> 0.827; class 1 (<= 1.0).
 * r = LD 0.001 mm x 1000 = 1 um (LMAX = LMIN). Rounds 1-6 = run 1 start / end,
 * run 2 start / end, run 3 start / end. The 7 certificate blocks: 88D / 88E.
 */
const RANGE1_TEXTS: Record<string, string> = {
  DIRN: 'Range 1: Increasing',
  GLT: 'Fixed (Le = 25 mm)',
  ENV: `Range 1: Temperature 22.2 ${PLUS_MINUS} 0.5 ${DEGREE}C`,
  CLS: 'Range 1 (Increasing, 50 to 700 mm): meets class 1 of ISO 9513:2012',
  COND: 'As-found; Normal',
  REM: '',
  TYPE: 'Contact',
  GLE1: '25',
  GLM1: '25.20667',
  GQ1A: '0.832',
  GQ1B: '0.828',
  GQ1C: '0.820',
  GQM1: '0.827',
  GQX1: '0.832',
  GCL1: '1',
  ...unusedSet(2),
  ...unusedSet(3),
  RUSED: '1',
  TS1: '21.7',
  TE1: '22.4',
  TS2: '22.0',
  TE2: '22.3',
  TS3: '22.4',
  TE3: '22.1',
  // Ruling B: ANALOG and INDIR never touched (absent) read as 0.
  IND: 'Digital',
  GLMETH: 'Direct',
};

// -- a. The template ---------------------------------------------------------------

describe('a. the template', () => {
  it('every top-level field but reportBlocks is the certificate template\'s; same id and name', () => {
    const { reportBlocks: _mine, ...rest } = TEMPLATE;
    const { reportBlocks: _cert, ...certRest } = EXTENSOMETER_CERT_TEMPLATE;
    expect(rest).toEqual(certRest);
    expect(Object.keys(TEMPLATE).sort()).toEqual(Object.keys(EXTENSOMETER_CERT_TEMPLATE).sort());
    expect([TEMPLATE.id, TEMPLATE.name]).toEqual(['extensometer-iso-9513', 'Extensometer ISO 9513']);
  });

  it('the first 7 blocks are the certificate\'s, unchanged; 40 blocks (Task 1a\'s 38 + ruling B\'s 2), ids and orders', () => {
    const blocks = TEMPLATE.reportBlocks!;
    expect(blocks.slice(0, 7)).toEqual(EXTENSOMETER_CERT_REPORT_BLOCKS);
    expect(blocks.slice(0, 7).map((b) => b.id)).toEqual(CERT_IDS);
    expect(blocks).toHaveLength(40);
    expect(EXTENSOMETER_DATA_RECORD_REPORT_BLOCKS).toHaveLength(33);
    expect(blocks.map((b) => b.id)).toEqual([...CERT_IDS, ...BLOCK_IDS_NEW]);
    expect(blocks.map((b) => b.order)).toEqual(Array.from({ length: 40 }, (_, i) => i));
    expect(blocks.slice(7)).toEqual(EXTENSOMETER_DATA_RECORD_REPORT_BLOCKS);
  });

  it('verifyTemplate is []; every block has exactly the 88D keys, kind text, no columns, 0 rows', () => {
    expect(verifyTemplate(TEMPLATE)).toEqual([]);
    for (const block of TEMPLATE.reportBlocks!) {
      expect(Object.keys(block).sort()).toEqual(['columns', 'defaultRowCount', 'id', 'kind', 'label', 'order', 'text']);
      expect([block.id, block.kind, block.columns, block.defaultRowCount]).toEqual([block.id, 'text', [], 0]);
    }
  });

  it('the new texts, written out (set 1, RUSED, run 1)', () => {
    const text = (id: string) => TEMPLATE.reportBlocks!.find((b) => b.id === id)!.text ?? '';
    const q1 = (x: string) => `(DIR_IN_G1${x} - DIR_IN_LE1) / DIR_IN_LE1 * 100`;
    expect(text('GLE1')).toBe('{"-" if DIR_IN_LE1 == 0 else NUMTEXT(DIR_IN_LE1)}');
    expect(text('GLM1')).toBe('{"-" if DIR_IN_LE1 == 0 else FIXED(AVERAGE(DIR_IN_G1A, DIR_IN_G1B, DIR_IN_G1C), 5)}');
    expect(text('GQ1A')).toBe(`{"-" if DIR_IN_LE1 == 0 else FIXED(${q1('A')}, 3)}`);
    expect(text('GQ1B')).toBe(`{"-" if DIR_IN_LE1 == 0 else FIXED(${q1('B')}, 3)}`);
    expect(text('GQ1C')).toBe(`{"-" if DIR_IN_LE1 == 0 else FIXED(${q1('C')}, 3)}`);
    expect(text('GQM1')).toBe('{"-" if DIR_IN_LE1 == 0 else FIXED(col_max(M_QL1), 3)}');
    expect(text('GQX1')).toBe(`{"-" if DIR_IN_LE1 == 0 else FIXED(MAX(ABS(${q1('A')}), ABS(${q1('B')}), ABS(${q1('C')})), 3)}`);
    expect(text('GCL1')).toBe(
      '{"-" if DIR_IN_LE1 == 0 else ("Exempt" if REC_SPEC == 1 else ("0.2" if col_max(M_CG1) == 1 else ' +
        '("0.5" if col_max(M_CG1) == 2 else ("1" if col_max(M_CG1) == 3 else ("2" if col_max(M_CG1) == 4 else "Out of class")))))}',
    );
    expect(text('GQX3')).toBe(text('GQX1').replace(/G1/g, 'G3').replace(/LE1/g, 'LE3'));
    expect(text('RUSED')).toBe('{NUMTEXT(col_max(M_R))}');
    expect([text('TS1'), text('TE1'), text('TS3'), text('TE3')]).toEqual([
      '{FIXED(col_max(M_T1), 1)}', '{FIXED(col_max(M_T2), 1)}', '{FIXED(col_max(M_T5), 1)}', '{FIXED(col_max(M_T6), 1)}',
    ]);
    expect([text('IND'), text('GLMETH')]).toEqual([
      '{"Analog" if REC_ANALOG == 1 else "Digital"}', '{"Indirect" if REC_INDIR == 1 else "Direct"}',
    ]);
    const labels = Object.fromEntries(TEMPLATE.reportBlocks!.map((b) => [b.id, b.label]));
    expect([labels.IND, labels.GLMETH]).toEqual(['Indicator type', 'Gauge-length method']);
    expect([labels.GLE2, labels.GLM2, labels.GQ2C, labels.GQM2, labels.GQX2, labels.GCL2, labels.RUSED, labels.TS2, labels.TE2]).toEqual([
      'Gauge-length set 2: Le', "Gauge-length set 2: mean L'e", 'Gauge-length set 2: qLe 3', 'Gauge-length set 2: qLe mean',
      'Gauge-length set 2: worst |qLe|', 'Gauge-length set 2: class', `r used (${MICRO}m)`, 'Run 2 start temperature',
      'Run 2 end temperature',
    ]);
  });
});

// -- b. The texts (evaluateMockup) -------------------------------------------------

describe('b. the texts, evaluated with evaluateMockup', () => {
  it('spec section 6 Range 1: every block resolves and prints exactly the planner\'s strings', () => {
    expect(textsOf('R1')).toEqual(RANGE1_TEXTS);
  });

  it('Range 3 of 88E\'s three-range case (Le 50, readings 50.01 x3): 50 / 50.01000 / 0.020 ... class 0.2', () => {
    const texts = textsOf('R3', { temperatures: ALL_TEMPS, record: THREE, rows: RANGE3_ROWS, direction: RANGE3_DIRECTION });
    expect(texts).toMatchObject({
      GLE1: '50',
      GLM1: '50.01000',
      GQ1A: '0.020',
      GQ1B: '0.020',
      GQ1C: '0.020',
      GQM1: '0.020',
      GQX1: '0.020',
      GCL1: '0.2',
      ...unusedSet(2),
      ...unusedSet(3),
      // Range 3's own rounds 13-18.
      TS1: '20.0', TE1: '20.0', TS2: '20.0', TE2: '20.0', TS3: '20.0', TE3: '20.6',
      RUSED: '1',
    });
  });

  it('SPEC ticked, sets 1-3 all 0: all 24 gauge-length blocks "-"; GLT Specimen-defined', () => {
    const zeros = Object.fromEntries(Object.keys(BASE_DIRECTION).map((id) => [id, '0']));
    const texts = textsOf('R1', { record: { SPEC: true }, direction: zeros });
    expect(texts).toMatchObject({ ...unusedSet(1), ...unusedSet(2), ...unusedSet(3) });
    expect(texts.GLT).toBe('Specimen-defined');
    expect(BLOCK_IDS_NEW.slice(0, 24).every((id) => texts[id] === '-')).toBe(true);
  });

  it('a negative case: readings 24.990 / 24.995 / 25.010 on Le 25', () => {
    const texts = textsOf('R1', { direction: { G1A: '24.990', G1B: '24.995', G1C: '25.010' } });
    // (24.990-25)/25*100 = -0.04; (24.995-25)/25*100 = -0.02; (25.010-25)/25*100 = 0.04 (Task 1b);
    // mean 74.995 / 3 = 24.998333 -> 24.99833, qLe mean -0.006667 -> -0.007, class 0.2 (|q| <= 0.2) (by hand).
    expect(texts).toMatchObject({
      GQ1A: '-0.040',
      GQ1B: '-0.020',
      GQ1C: '0.040',
      GQX1: '0.040',
      GLM1: '24.99833',
      GQM1: '-0.007',
      GCL1: '0.2',
    });
  });

  it('a set out of class prints "Out of class"; SPEC ticked with set 1 used prints "Exempt"', () => {
    // 25.6 on Le 25: +2.4 % > 2.0 -> code 99 (by hand).
    const out = textsOf('R1', { direction: { G1A: '25.6', G1B: '25.6', G1C: '25.6' } });
    expect([out.GQ1A, out.GQM1, out.GCL1]).toEqual(['2.400', '2.400', 'Out of class']);
    const exempt = textsOf('R1', { record: { SPEC: true } });
    expect([exempt.GLE1, exempt.GQ1A, exempt.GCL1]).toEqual(['25', '0.832', 'Exempt']);
  });

  it('ruling B: IND / GLMETH - ticked Analog / Indirect; unticked (false) or never touched (absent) Digital / Direct', () => {
    const ticked = textsOf('R1', { record: { ANALOG: true, INDIR: true, AB: '0.2', AA: '1', AI: '10' } });
    expect([ticked.IND, ticked.GLMETH]).toEqual(['Analog', 'Indirect']);
    const unticked = textsOf('R1', { record: { ANALOG: false, INDIR: false } });
    expect([unticked.IND, unticked.GLMETH]).toEqual(['Digital', 'Direct']);
    expect(['ANALOG' in BASE_RECORD, 'INDIR' in BASE_RECORD]).toEqual([false, false]);
    expect([RANGE1_TEXTS.IND, RANGE1_TEXTS.GLMETH]).toEqual(['Digital', 'Direct']);
  });
});

// -- c. The data keys, with the real renderer ---------------------------------------

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

const JOB_ID = 'job88f';
const ITEM_ID = 'item88f';
const EQTYPE_ID = 'eqtype-extensometer';
const TMP_ID = 'CAL-TMP-001';

function seedJob() {
  store().set(`jobs/${JOB_ID}`, {
    data: {
      jobId: 'SCS-CAL-26026',
      title: 'CAL EXTENSOMETER',
      customerName: 'SIAM FIBRE CEMENT GROUP COMPANY LIMITED',
      assignedStaff: 'Nattawat Rooplor',
      receivedDate: '2026-09-11',
      equipment: [
        {
          id: ITEM_ID,
          name: 'Clip-on Extensometer',
          manufacturer: 'Epsilon',
          model: '3542-050M-025-ST',
          serialNumber: 'E88001',
          resolution: '0.001',
          unit: 'mm',
          certificateNumber: 'SCS-EXT-26001',
          calibrationDate: '2026-09-11',
          calibrationMethods: 'SCS-CP-02',
          equipmentTypeId: EQTYPE_ID,
        },
      ],
    },
    version: 0,
  });
  store().set(`equipmentControl/${TMP_ID}`, {
    data: { name: 'Thermo-Hygrometer', category: 'TMP', serialNumber: 'SMART1704050462A', status: 'active' },
    version: 0,
  });
}

/** CAL-DMN-001, equation "mm" (y = x), K1-K7: the row standard and the gauge-length instrument. */
function seedDmn() {
  store().set('equipmentControl/CAL-DMN-001', {
    data: {
      name: 'Digital Indicator',
      category: 'DMN',
      serialNumber: 'DMN-SN-001',
      manufacturer: 'Mitutoyo',
      isReferenceStandard: true,
      status: 'active',
      lastCalibrationDate: '2026-01-15',
      nextCalibrationDate: '2099-01-01',
    },
    version: 0,
  });
  store().set('equipmentControl/CAL-DMN-001/conversionEquations/mm', {
    data: {
      name: '0-300 mm',
      inputUnit: 'mm',
      outputUnit: 'mm',
      degree: 1,
      // Stored DESCENDING: [1, 0] is y = 1 x.
      coefficients: [1, 0].map((value) => ({ value, inputMode: 'decimal', raw: String(value) })),
      divisor: 1,
      rangeMin: 0,
      rangeMax: 300,
      createdAt: new Date('2026-01-15'),
    },
    version: 0,
  });
  Object.entries(DMN_001_CONSTANTS).forEach(([key, value], i) => {
    store().set(`equipmentControl/CAL-DMN-001/constants/${key}`, {
      data: { key, value, createdAt: new Date(2026, 0, 1, 0, 0, i) },
      version: 0,
    });
  });
}

async function seedActiveTemplate(template: RecorderTemplate): Promise<string> {
  const { id: _id, status: _s, version: _v, createdAt: _c, updatedAt: _u, ...input } = template;
  const id = await recorderTemplateService.createTemplate({ ...input, equipmentTypeId: EQTYPE_ID } as any);
  await recorderTemplateService.publishTemplate(id, 'admin1');
  return id;
}

/** A draft of the spec section 6 Range 1 values, typed through the app's own service. */
async function setupDraft(recordInputs: Record<string, boolean | string>): Promise<string> {
  seedJob();
  seedDmn();
  await seedActiveTemplate(TEMPLATE);
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  await calibrationRecordService.updateDraftRecord(recordId, {
    directions: { R1: { rows: rowsOf(SPEC_INPUTS), inputs: { ...BASE_DIRECTION } } as unknown as RecordDirectionData },
    environment: roundsFrom(RANGE1_TEMPS),
    recordInputs,
    environmentInstrumentId: TMP_ID,
    recordStandardIds: { GL: 'CAL-DMN-001' },
  });
  return recordId;
}

const KEY_TEXT = (id: string, key: string, booleanText?: { true: string; false: string }): PdfElement =>
  ({
    id,
    type: 'text',
    x: 20,
    y: 20 + 20 * Number(id.slice(1)),
    width: 300,
    height: 14,
    font: 'Helvetica',
    fontSize: 8,
    dataSource: { type: 'text', key },
    ...(booleanText ? { booleanText } : {}),
  }) as unknown as PdfElement;

/** One text element per key of Task 1c. */
const KEYS_TEMPLATE = {
  name: 'keys',
  scope: 'calibrationDataRecords',
  pageSize: 'A4',
  orientation: 'landscape',
  pages: [
    {
      id: 'p1',
      pageNumber: 1,
      pageSize: 'A4',
      orientation: 'landscape',
      elements: [
        KEY_TEXT('k1', 'record.directions.R1.inputs.G1A'),
        KEY_TEXT('k2', 'record.directions.R1.inputs.LE2'),
        KEY_TEXT('k3', 'record.recordInputs.LD'),
        KEY_TEXT('k4', 'record.recordInputs.LMAX'),
        KEY_TEXT('k5', 'record.recordInputs.ANALOG', { true: 'Analog', false: 'Digital' }),
        KEY_TEXT('k6', 'record.recordInputs.INDIR', { true: 'Indirect', false: 'Direct' }),
      ],
    },
  ],
} as unknown as PdfTemplate;

const KEYS = {
  k1: 'record.directions.R1.inputs.G1A',
  k2: 'record.directions.R1.inputs.LE2',
  k3: 'record.recordInputs.LD',
  k4: 'record.recordInputs.LMAX',
  k5: 'record.recordInputs.ANALOG',
  k6: 'record.recordInputs.INDIR',
};

const renderer = pdfTemplateRenderer as any;
const originalRenderText = renderer.renderTextElement;
let textSpy: { mockRestore(): void } | undefined;

/** Prints the six keys; returns what each element drew and the missing-data keys. */
async function printKeys(record: CalibrationRecord) {
  hoisted.state.page = 0;
  hoisted.state.texts = [];
  const result = await pdfTemplateRenderer.renderTemplateWithContext(KEYS_TEMPLATE, {
    record,
    recordTemplate: TEMPLATE,
    conversionRules: [],
    company: { name: 'SCS Instruments' },
    footer: { text: '', page_number: 1, total_pages: 1 },
  } as any);
  const drawn: Record<string, string> = {};
  for (const t of hoisted.state.texts) if (t.el) drawn[t.el] = (drawn[t.el] ?? '') + t.s;
  return { drawn, missing: result.missingData.map((m: { dataSource: string }) => m.dataSource) };
}

const ALL_PRINTED = { k1: '25.208', k2: '0', k3: '0.001', k4: '0', k5: 'Digital', k6: 'Direct' };
/** ANALOG and INDIR never touched: absent from recordInputs, so missing data, nothing drawn. */
const UNTOUCHED_PRINTED = { k1: '25.208', k2: '0', k3: '0.001', k4: '0' };
const UNTOUCHED_MISSING = [KEYS.k5, KEYS.k6];

/** 88E's golden record, the record inputs as commit writes them (number inputs as numbers, 88A). */
function record88e(recordInputs: Record<string, unknown>): CalibrationRecord {
  return {
    id: 'rec-88f',
    recordNumber: 'EXT-001',
    status: 'committed',
    rows: [],
    summary: {},
    directions: { R1: committedDirection('R1') },
    conversionSnapshots: {},
    columnUnits: {},
    recordInputs,
    contextSnapshot: {
      job: { jobId: 'SCS-CAL-26026', assignedStaffName: 'Nattawat Rooplor' },
      item: { name: 'Clip-on Extensometer', resolution: '0.001', unit: 'mm', calibrationDate: '2026-09-11' },
      capturedAt: new Date(2026, 8, 11),
    },
  } as unknown as CalibrationRecord;
}

const NUMBERS = { LMAX: 0, LMIN: 0, LD: 0.001, AB: 0, AA: 0, AI: 0 };

describe('c. the data keys, printed by the real renderer', () => {
  beforeEach(() => {
    store().clear();
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })) as any);
    textSpy = vi.spyOn(renderer, 'renderTextElement').mockImplementation((...args: any[]) => {
      hoisted.state.inText = args[1].id;
      try {
        return originalRenderText.apply(renderer, args);
      } finally {
        hoisted.state.inText = null;
      }
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    textSpy?.mockRestore();
  });

  it('a record built as 88E builds it (record inputs as commit writes them), ANALOG / INDIR unticked: all six print', async () => {
    const { drawn, missing } = await printKeys(record88e({ ...BASE_RECORD, ...NUMBERS, ANALOG: false, INDIR: false }));
    expect(drawn).toEqual(ALL_PRINTED);
    expect(missing).toEqual([]);
  });

  it('ticked: Analog / Indirect', async () => {
    const { drawn } = await printKeys(record88e({ ...BASE_RECORD, ...NUMBERS, ANALOG: true, INDIR: true }));
    expect([drawn.k5, drawn.k6]).toEqual(['Analog', 'Indirect']);
  });

  it('the app\'s Draft preview, ANALOG / INDIR unticked (touched, then cleared): all six print; number inputs are still text', async () => {
    const recordId = await setupDraft({ ...BASE_RECORD, ANALOG: false, INDIR: false });
    const draft = (await calibrationRecordService.getRecordById(recordId))!;
    const preview = await calibrationRecordService.buildDraftPreview(draft);
    expect(preview.issues).toEqual([]);
    expect(preview.record.status).toBe('draft');
    expect(preview.record.directions!.R1.inputs).toEqual(BASE_DIRECTION);
    expect([preview.record.recordInputs!.LD, preview.record.recordInputs!.LMAX]).toEqual(['0.001', '0']);
    // The preview's sentences are the evaluateMockup ones.
    expect(preview.record.directions!.R1.reportText).toEqual(RANGE1_TEXTS);
    const { drawn, missing } = await printKeys(preview.record);
    expect(drawn).toEqual(ALL_PRINTED);
    expect(missing).toEqual([]);
  });

  it('the app\'s commitRecord, ANALOG / INDIR unticked: all six print; number inputs are stored as numbers', async () => {
    const recordId = await setupDraft({ ...BASE_RECORD, ANALOG: false, INDIR: false });
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const committed = (await calibrationRecordService.getRecordById(recordId))!;
    expect(committed.status).toBe('committed');
    expect(committed.directions!.R1.inputs).toEqual(BASE_DIRECTION);
    expect([committed.recordInputs!.LD, committed.recordInputs!.LMAX]).toEqual([0.001, 0]);
    expect(committed.directions!.R1.reportText).toEqual(RANGE1_TEXTS);
    const { drawn, missing } = await printKeys(committed);
    expect(drawn).toEqual(ALL_PRINTED);
    expect(missing).toEqual([]);
  });

  it('ANALOG / INDIR never touched - Draft preview: absent, so missing data, nothing drawn', async () => {
    const recordId = await setupDraft({ ...BASE_RECORD });
    const preview = await calibrationRecordService.buildDraftPreview((await calibrationRecordService.getRecordById(recordId))!);
    expect(preview.issues).toEqual([]);
    expect(['ANALOG' in preview.record.recordInputs!, 'INDIR' in preview.record.recordInputs!]).toEqual([false, false]);
    const { drawn, missing } = await printKeys(preview.record);
    expect(drawn).toEqual(UNTOUCHED_PRINTED);
    expect(missing).toEqual(UNTOUCHED_MISSING);
  });

  it('ANALOG / INDIR never touched - committed by commitRecord: still absent, so still missing data', async () => {
    const recordId = await setupDraft({ ...BASE_RECORD });
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const committed = (await calibrationRecordService.getRecordById(recordId))!;
    expect(committed.status).toBe('committed');
    expect(['ANALOG' in committed.recordInputs!, 'INDIR' in committed.recordInputs!]).toEqual([false, false]);
    const { drawn, missing } = await printKeys(committed);
    expect(drawn).toEqual(UNTOUCHED_PRINTED);
    expect(missing).toEqual(UNTOUCHED_MISSING);
  });
});

// Range 2's temperatures are only read through ALL_TEMPS; kept named as 88E names them.
void RANGE2_TEMPS;
void RANGE3_TEMPS;
