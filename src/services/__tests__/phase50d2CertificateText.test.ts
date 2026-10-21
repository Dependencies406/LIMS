/**
 * phase50d2CertificateText.test.ts
 *
 * Phase 50D2 Task 1 — the gate, written before the code. Certificate
 * sentences are report TEXT blocks: filled once per performed direction (D1),
 * frozen on the record at commit (D2); a placeholder that cannot be filled
 * prints `[unresolved: <expression>]`, which never blocks commit or review but
 * blocks Approve (D3); numbers are written as Excel rounds them (D5) or as
 * recorded (D6); a template with no text block commits exactly as before (D7).
 *
 *   A. FIXED / NUMTEXT / DECIMALS, called through a text placeholder
 *   B. Verify: the six names inside a text placeholder, and refused elsewhere
 *   C. the Force template on the 49I golden inputs, Tension and Compression
 *   D. a placeholder that fails at run time: a marker, the rest unchanged
 *   E. commit stores reportText; with no text block the committed document is
 *      the one the code before this phase wrote (SHA-256 recorded on it)
 *   F. buildDraftPreview carries the reportText commit writes, and writes nothing
 *   G. approveRecord refuses a marker, read inside its transaction
 *   H. unresolvedTextReason(record, directionLabels)
 *   I. a revision does not copy reportText
 *
 * The fake Firestore and the Force commit set-up are
 * phase49kBlankRowsInSummaries.test.ts's; the template without directions is
 * phase50c2DraftPreview.test.ts's.
 */

import { createHash } from 'node:crypto';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { CalibrationRecord, RecordRow, RecorderTemplate, ReportBlock, RoundEnvironment } from '../../types';

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return createFakeFirestore();
});

import * as firebaseMock from '../firebase';
import { evaluate, parseExpression, type CellValue } from '../../modules/recorder/formula';
import { interpolateBlockText } from '../reportBlockText';
import { evaluateMockup, type StandardsById } from '../recorderTemplateMockup';
import { environmentToEnvMap } from '../recordEnvironment';
import { makeStandardKey } from '../referenceStandardVariables';
import { directionIds, directionInputIds, recordCheckboxIds, verifyTemplate } from '../recorderTemplateValidation';
import { calibrationRecordService, unresolvedTextReason } from '../calibrationRecordService';
import { recorderTemplateService } from '../recorderTemplateService';
import { unitConversionRuleService } from '../unitConversionRuleService';
import { EXCEL } from './fixtures/forceIso7500Excel';
import { FORCE_TEMPLATE } from './fixtures/forceIso7500Template';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

beforeEach(() => {
  store().clear();
});

// ── Shared helpers ──────────────────────────────────────────────────────────

/**
 * A text block's sentence filled exactly as a record's is: each `{…}`
 * evaluated on its own in block context, marked as a text placeholder.
 */
function fill(
  text: string,
  options: {
    summary?: Record<string, CellValue>;
    names?: { DIR_NAME?: string | null; DIR_UNIT?: string | null; UUC_UNIT?: string | null };
  } = {},
) {
  return interpolateBlockText(text, (expression) =>
    evaluate(parseExpression(expression), {
      kind: 'block',
      block: {},
      rows: [],
      env: {},
      summary: options.summary ?? {},
      customFunctions: {},
      textPlaceholder: options.names ?? {},
    }),
  );
}

const textBlock = (text: string, id = 'TXT'): ReportBlock => ({
  id,
  label: 'Certificate sentence',
  order: 0,
  kind: 'text',
  columns: [],
  defaultRowCount: 0,
  text,
});

/** Every key at any depth of a stored document. */
function keysAnywhere(value: unknown, found: string[] = []): string[] {
  if (Array.isArray(value)) {
    value.forEach((item) => keysAnywhere(item, found));
  } else if (value !== null && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      found.push(key);
      keysAnywhere(item, found);
    }
  }
  return found;
}

// ── A. Formatting ───────────────────────────────────────────────────────────

describe('A. FIXED / NUMTEXT / DECIMALS, called through a text placeholder', () => {
  it.each([
    ['FIXED(2.675, 2)', '2.68'],
    ['FIXED(1.005, 2)', '1.01'],
    ['FIXED(-2.5, 0)', '-3'],
    ['FIXED(5000, 0)', '5,000'],
    ['FIXED(0.06, 4)', '0.0600'],
    ['FIXED(1234567.891, 2)', '1,234,567.89'],
    ['FIXED(0.5, 0)', '1'],
    ['NUMTEXT(5000)', '5,000'],
    ['NUMTEXT(0.5)', '0.5'],
    ['NUMTEXT(0.1 + 0.2)', '0.3'],
    ['NUMTEXT(0.0000001)', '0.0000001'],
    ['NUMTEXT(-1234.5)', '-1,234.5'],
    ['DECIMALS(0.01)', '2'],
    ['DECIMALS(1)', '0'],
    ['DECIMALS(0.5)', '1'],
    ['DECIMALS(0.001)', '3'],
  ])('{%s} gives "%s"', (expression, expected) => {
    const result = fill(`{${expression}}`);
    expect(result.unresolved).toEqual([]);
    expect(result.text).toBe(expected);
  });

  it.each(['FIXED(1, 11)', 'FIXED(1, 1.5)', 'FIXED("a", 2)'])('{%s} gives a marker', (expression) => {
    const result = fill(`before {${expression}} after`);
    expect(result.text).toBe(`before [unresolved: ${expression}] after`);
    expect(result.unresolved).toEqual([expression]);
  });

  it('DECIMALS gives a number, so it can set the decimals of FIXED', () => {
    expect(fill('{FIXED(0.023333, DECIMALS(0.01))}').text).toBe('0.02');
    expect(fill('{DECIMALS(0.01) + 1}').text).toBe('3');
  });

  it('never exponent notation; NUMTEXT keeps at most 15 significant digits', () => {
    expect(fill('{NUMTEXT(1e21)}').text).toBe('1,000,000,000,000,000,000,000');
    expect(fill('{FIXED(1e21, 2)}').text).toBe('1,000,000,000,000,000,000,000.00');
    expect(fill('{NUMTEXT(123456789.123456789)}').text).toBe('123,456,789.123457');
    expect(fill('{NUMTEXT(0.000000000000000123)}').text).toBe('0.000000000000000123');
  });

  it('a value that rounds to zero is written without a minus sign', () => {
    expect(fill('{FIXED(-0.001, 2)}').text).toBe('0.00');
    expect(fill('{NUMTEXT(-0)}').text).toBe('0');
  });

  it('a wrong number of arguments, or text where a number is needed, is a marker', () => {
    expect(fill('{FIXED(1)}').unresolved).toEqual(['FIXED(1)']);
    expect(fill('{NUMTEXT(1, 2)}').unresolved).toEqual(['NUMTEXT(1, 2)']);
    expect(fill('{DECIMALS("0.01")}').unresolved).toEqual(['DECIMALS("0.01")']);
    expect(fill('{FIXED(1, "2")}').unresolved).toEqual(['FIXED(1, "2")']);
  });
});

// ── B. Verify ───────────────────────────────────────────────────────────────

function baseTemplate(overrides: Partial<RecorderTemplate> = {}): RecorderTemplate {
  return {
    id: 't',
    name: 'T',
    equipmentTypeId: 'e',
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['T'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [{ id: 'CAL', label: 'C', order: 0, columns: [{ id: 'IND', label: 'I', order: 0, type: 'number' }] }],
    summaryFields: [{ id: 'MAXDEV', label: 'M', type: 'number', expression: 'col_max(CAL_IND)' }],
    customFunctions: [],
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u',
    updatedBy: 'u',
    ...overrides,
  } as RecorderTemplate;
}

const WITH_DIRECTIONS: Partial<RecorderTemplate> = {
  recordInputs: [{ id: 'TENS', label: 'Tension performed', type: 'checkbox' }],
  directions: [{ id: 'T', label: 'Tension', enabledBy: 'TENS' }],
};

const messagesOf = (template: RecorderTemplate) => verifyTemplate(template).map((issue) => issue.message);

const SIX: Array<[string, string]> = [
  ['FIXED', 'FIXED(1, 2)'],
  ['NUMTEXT', 'NUMTEXT(1)'],
  ['DECIMALS', 'DECIMALS(1)'],
  ['DIR_NAME', 'DIR_NAME'],
  ['DIR_UNIT', 'DIR_UNIT'],
  ['UUC_UNIT', 'UUC_UNIT'],
];

describe('B. Verify', () => {
  it('all six inside a text placeholder: no issue', () => {
    const template = baseTemplate({
      ...WITH_DIRECTIONS,
      reportBlocks: [
        textBlock('{DIR_NAME}: {FIXED(SUMMARY_MAXDEV, 2)} {DIR_UNIT}; r = {NUMTEXT(UUC_RES)} {UUC_UNIT}; {DECIMALS(UUC_RES)} decimals'),
      ],
    });
    expect(messagesOf(template)).toEqual([]);
  });

  it.each(SIX)('%s in a column formula and in a summary field: an issue each', (name, expression) => {
    const template = baseTemplate({
      ...WITH_DIRECTIONS,
      sections: [
        {
          id: 'CAL',
          label: 'C',
          order: 0,
          columns: [
            { id: 'IND', label: 'I', order: 0, type: 'number' },
            { id: 'X', label: 'X', order: 1, type: 'formula', expression },
          ],
        },
      ],
      summaryFields: [{ id: 'S', label: 'S', type: 'number', expression }],
    });
    expect(messagesOf(template)).toEqual([
      `CAL_X: '${name}' can only be used inside report text.`,
      `SUMMARY_S: '${name}' can only be used inside report text.`,
    ]);
  });

  it.each(SIX)('%s in a TABLE block formula: an issue too (only a text block is report text)', (name, expression) => {
    const template = baseTemplate({
      ...WITH_DIRECTIONS,
      reportBlocks: [
        {
          id: 'BUD',
          label: 'Budget',
          order: 0,
          kind: 'table',
          defaultRowCount: 1,
          columns: [{ id: 'X', label: 'X', order: 0, type: 'formula', expression }],
        },
      ],
    });
    expect(messagesOf(template)).toEqual([`BUD_X: '${name}' can only be used inside report text.`]);
  });

  it('DIR_NAME in a text block of a template WITHOUT directions: an issue (DIR_UNIT and UUC_UNIT are fine)', () => {
    const template = baseTemplate({ reportBlocks: [textBlock('{DIR_NAME}: {DIR_UNIT}, {UUC_UNIT}')] });
    expect(messagesOf(template)).toEqual([
      "Report block 'TXT', placeholder {DIR_NAME}: 'DIR_NAME' is only available in a template with directions.",
    ]);
  });

  it('a text function with the wrong number of arguments is an issue at Verify', () => {
    const template = baseTemplate({ reportBlocks: [textBlock('{FIXED(SUMMARY_MAXDEV)} {NUMTEXT(1, 2)}')] });
    expect(messagesOf(template)).toEqual([
      "Report block 'TXT', placeholder {FIXED(SUMMARY_MAXDEV)}: FIXED expects 2 argument(s), got 1.",
      "Report block 'TXT', placeholder {NUMTEXT(1, 2)}: NUMTEXT expects 1 argument(s), got 2.",
    ]);
  });
});

// ── C. The Force template on the 49I golden inputs ──────────────────────────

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

/** R1..R8 = Tension, R9..R16 = Compression; each: Run 1 start, Run 1 end, …, Run 3′ end. */
function environment(): RoundEnvironment[] {
  const rounds: RoundEnvironment[] = [];
  (Object.keys(EXCEL.directions) as DirectionName[]).forEach((name, d) => {
    const { start, end } = EXCEL.directions[name].temperatures_run1_run2_run3_run3prime;
    for (let run = 0; run < 4; run++) {
      const roundIndex = d * 8 + run * 2 + 1;
      rounds.push({ roundIndex, temperatureC: start[run] });
      rounds.push({ roundIndex: roundIndex + 1, temperatureC: end[run] });
    }
  });
  return rounds;
}

/** Every checkbox ticked, REV included: the 49I golden inputs. */
const ALL_TICKED: Record<string, boolean> = Object.fromEntries(recordCheckboxIds(FORCE_TEMPLATE).map((id) => [id, true]));

function zerosOf(direction: DirectionName): Record<string, string> {
  const zeros = EXCEL.directions[direction].residualZero;
  return { Z1: String(zeros[0]), Z2: String(zeros[1]), Z3: String(zeros[2]) };
}

function forceEnv(direction: DirectionName) {
  return environmentToEnvMap(
    environment(),
    EXCEL.job.reportUnit,
    { uucResolution: EXCEL.job.uucResolution, uucUnit: EXCEL.job.uucUnit },
    { checkboxIds: recordCheckboxIds(FORCE_TEMPLATE), values: ALL_TICKED },
    {
      directionIds: directionIds(FORCE_TEMPLATE),
      current: DIRECTION_ID[direction],
      inputs: { ids: directionInputIds(FORCE_TEMPLATE), values: zerosOf(direction) },
    },
  );
}

/** The prompt's text block TXT, as one line. */
const TXT =
  '{DIR_NAME}: r = {NUMTEXT(UUC_RES)} {UUC_UNIT}; FN = {FIXED(SUMMARY_FN, 0)} {DIR_UNIT}; ' +
  'f0 = {FIXED(SUMMARY_F0, 4)} %; residual = {FIXED((DIR_IN_Z1 + DIR_IN_Z2 + DIR_IN_Z3) / 3, DECIMALS(UUC_RES))} {UUC_UNIT}; ' +
  '{"v measured" if REC_REV else "v not measured"}';

/**
 * residual: Z1..Z3 are 0.02, 0.02, 0.03 in both directions, so
 * (0.02 + 0.02 + 0.03) / 3 = 0.07 / 3 = 0.02333…; DECIMALS(UUC_RES) =
 * DECIMALS(0.01) = 2, and the third decimal is 3 (< 5), so FIXED gives "0.02".
 */
const SENTENCE: Record<DirectionName, string> = {
  Tension: 'Tension: r = 0.01 N; FN = 50 kN; f0 = 0.0600 %; residual = 0.02 N; v measured',
  Compression: 'Compression: r = 0.01 N; FN = 50 kN; f0 = 0.0600 %; residual = 0.02 N; v measured',
};

const FORCE_WITH_TXT: RecorderTemplate = { ...FORCE_TEMPLATE, reportBlocks: [textBlock(TXT)] };

describe('C. the Force template on the 49I golden inputs, with one text block TXT', () => {
  it('Verify accepts it', () => {
    expect(verifyTemplate(FORCE_WITH_TXT)).toEqual([]);
  });

  it.each(['Tension', 'Compression'] as DirectionName[])('%s: the exact sentence', (direction) => {
    const result = evaluateMockup(FORCE_WITH_TXT, rowsOf(direction), forceEnv(direction), STANDARDS, {}, {
      DIR_NAME: direction,
      DIR_UNIT: EXCEL.job.reportUnit,
      UUC_UNIT: EXCEL.job.uucUnit,
    });
    // The prompt's premise, checked exactly: FN is 50 and F0 is 0.06.
    expect(result.summary.FN).toEqual({ value: 50 });
    expect(result.summary.F0).toEqual({ value: 0.06 });
    expect(result.texts).toEqual({ TXT: { text: SENTENCE[direction], unresolved: [] } });
  });

  it('a template with no text block has no texts at all (D7: the result is as before 50D2)', () => {
    const result = evaluateMockup(FORCE_TEMPLATE, rowsOf('Tension'), forceEnv('Tension'), STANDARDS);
    expect(result.texts).toBeUndefined();
    expect('texts' in result).toBe(false);
  });
});

// ── D. A placeholder that fails at run time ─────────────────────────────────

describe('D. a placeholder that fails at run time', () => {
  it('prints its marker, and no other part of the sentence changes', () => {
    const result = fill('FN = {FIXED(SUMMARY_FN, 0)} kN; ratio = {FIXED(1 / (SUMMARY_FN - SUMMARY_FN), 2)}; class {SUMMARY_CLS}.', {
      summary: { SUMMARY_FN: 50, SUMMARY_CLS: 2 },
    });
    expect(result.text).toBe('FN = 50 kN; ratio = [unresolved: FIXED(1 / (SUMMARY_FN - SUMMARY_FN), 2)]; class 2.');
    expect(result.unresolved).toEqual(['FIXED(1 / (SUMMARY_FN - SUMMARY_FN), 2)']);
  });

  it('a blank DIR_UNIT or UUC_UNIT is a marker, never ""', () => {
    const result = fill('[{DIR_UNIT}] [{UUC_UNIT}] [{DIR_NAME}]', { names: { DIR_NAME: 'Tension', DIR_UNIT: null, UUC_UNIT: '' } });
    expect(result.text).toBe('[[unresolved: DIR_UNIT]] [[unresolved: UUC_UNIT]] [Tension]');
  });
});

// ── Commit set-up ───────────────────────────────────────────────────────────

const JOB_ID = 'job50d2';
const ITEM_ID = 'item1';
const TMP_ID = 'CAL-TMP-001';
/** FORCE_TEMPLATE leaves equipmentTypeId blank (the owner picks it in the builder). */
const FORCE_EQTYPE_ID = 'eqtypeForce';
const PLAIN_EQTYPE_ID = 'eqtype1';

function seedJob(item: Record<string, string>) {
  store().set(`jobs/${JOB_ID}`, {
    data: {
      jobId: JOB_ID,
      title: 'Certificate text 50D2',
      customerName: 'Acme Labs',
      startDate: '2026-01-01',
      assignedStaff: 'Tech One', // Phase 54A (owner pre-approval 2026-10-20)
      equipment: [{ id: ITEM_ID, name: 'Universal Testing Machine', serialNumber: 'SN-1', ...item }],
    },
    version: 0,
  });
  store().set(`equipmentControl/${TMP_ID}`, {
    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active', nextCalibrationDate: '2099-01-01' },
    version: 0,
  });
}

/** phase49kBlankRowsInSummaries.test.ts's Force set-up: the job, the thermometer, the Excel standards and their k1..k4. */
function seedForceJob(): void {
  seedJob({
    resolution: EXCEL.job.uucResolution,
    unit: EXCEL.job.uucUnit,
    certificateNumber: 'CERT-TEST-001',
    calibrationDate: '2026-10-01',
    equipmentTypeId: FORCE_EQTYPE_ID,
  });
  const seenEquipment = new Set<string>();
  for (const s of Object.values(EXCEL.standards)) {
    if (!seenEquipment.has(s.equipmentId)) {
      seenEquipment.add(s.equipmentId);
      store().set(`equipmentControl/${s.equipmentId}`, {
        data: {
          name: `Load cell ${s.equipmentId}`,
          category: 'FRC',
          serialNumber: `SN-${s.equipmentId}`,
          isReferenceStandard: true,
          status: 'active',
          nextCalibrationDate: '2099-01-01',
        },
        version: 0,
      });
      (['k1', 'k2', 'k3', 'k4'] as const).forEach((key, i) => {
        const value = [s.K1, s.K2, s.K3, s.K4][i];
        store().set(`equipmentControl/${s.equipmentId}/constants/${key}`, {
          data: { key, value, createdAt: new Date(2026, 0, 1, 0, 0, i) },
          version: 0,
        });
      });
    }
    store().set(`equipmentControl/${s.equipmentId}/conversionEquations/${equationIdOf(s.equation)}`, {
      data: {
        name: s.equation,
        inputUnit: s.inputUnit,
        outputUnit: s.outputUnit,
        degree: 3,
        coefficients: [s.C3, s.C2, s.C1, s.C0].map((value) => ({ value, inputMode: 'decimal', raw: String(value) })),
        divisor: 1,
        createdAt: new Date(2026, 0, 1),
      },
      version: 0,
    });
  }
}

async function publish(template: RecorderTemplate, equipmentTypeId: string): Promise<string> {
  const { id: _id, status: _s, version: _v, createdAt: _c, updatedAt: _u, ...input } = template;
  const templateId = await recorderTemplateService.createTemplate({ ...input, equipmentTypeId } as any);
  await recorderTemplateService.publishTemplate(templateId, 'admin1');
  return templateId;
}

/** A complete two-direction Force draft on the 49I golden inputs. `reportBlocks` absent: the fixture as it is. */
async function forceDraft(reportBlocks?: ReportBlock[]): Promise<string> {
  seedForceJob();
  await publish(reportBlocks ? { ...FORCE_TEMPLATE, reportBlocks } : FORCE_TEMPLATE, FORCE_EQTYPE_ID);
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  const direction = (name: DirectionName) => ({ rows: rowsOf(name), reportUnit: 'kN' as const, inputs: zerosOf(name) });
  await calibrationRecordService.updateDraftRecord(recordId, {
    directions: { T: direction('Tension'), C: direction('Compression') },
    environment: environment(),
    environmentInstrumentId: TMP_ID,
    recordInputs: ALL_TICKED,
  });
  return recordId;
}

// The template without directions: phase50c2DraftPreview.test.ts's plainTemplate.

/** F = 10·R newtons. */
const STD_A = 'CAL-A::eq-a';

function seedPlainStandard() {
  store().set('equipmentControl/CAL-A', {
    data: {
      name: 'Transducer CAL-A',
      category: 'FRC',
      serialNumber: 'SN-CAL-A',
      isReferenceStandard: true,
      status: 'active',
      lastCalibrationDate: '2026-01-15',
      nextCalibrationDate: '2027-01-15',
    },
    version: 0,
  });
  store().set('equipmentControl/CAL-A/conversionEquations/eq-a', {
    data: {
      name: 'range',
      inputUnit: 'mV/V',
      outputUnit: 'N',
      degree: 1,
      coefficients: [10, 0].map((value) => ({ value, inputMode: 'decimal', raw: String(value) })),
      divisor: 1,
      uCal: 0.05,
      createdAt: new Date('2026-01-15'),
    },
    version: 0,
  });
}

function plainTemplate(reportBlocks?: ReportBlock[]): RecorderTemplate {
  return {
    id: 'tplPlain',
    name: 'Preview test',
    equipmentTypeId: PLAIN_EQTYPE_ID,
    roundCount: 1,
    defaultRowCount: 3,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['PRV'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [
      {
        id: 'M',
        label: 'Measurement',
        order: 0,
        columns: [
          { id: 'STDSEL', label: 'Standard', order: 0, type: 'standard' },
          { id: 'NOM', label: 'Nominal', order: 1, type: 'number' },
          { id: 'R', label: 'Reading', order: 2, type: 'number' },
          { id: 'F', label: 'Force', order: 3, type: 'formula', expression: 'STD_C1 * M_R * STD_TO_N' },
          {
            id: 'ERR', label: 'Error', order: 4, type: 'formula', expression: 'M_F - M_NOM',
            unitMode: 'fixed', unit: '%', conversionEnabled: true, conversionSourceUnit: 'mV/V',
          },
          { id: 'RES', label: 'Resolution', order: 5, type: 'formula', expression: 'UUC_RES * UUC_TO_N' },
        ],
      },
    ],
    summaryFields: [
      { id: 'NPTS', label: 'Points', type: 'number', expression: 'col_count(M_NOM)' },
      { id: 'FMAX', label: 'Max force', type: 'number', expression: 'col_max(M_F)' },
    ],
    customFunctions: [],
    ...(reportBlocks ? { reportBlocks } : {}),
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u1',
    updatedBy: 'u1',
  };
}

/** A complete draft of the template without directions; reporting unit kN, the Job item's unit N. */
async function plainDraft(reportBlocks?: ReportBlock[]): Promise<string> {
  seedJob({
    resolution: '0.01',
    unit: 'N',
    certificateNumber: 'CERT-TEST-001',
    calibrationDate: '2026-10-01',
    calibrationMethods: 'M1',
    equipmentTypeId: PLAIN_EQTYPE_ID,
  });
  seedPlainStandard();
  await unitConversionRuleService.add({
    name: 'mV/V to %', fromUnit: 'mV/V', toUnit: '%', expression: 'VALUE * 100', active: true, createdBy: 'admin1',
  });
  await publish(plainTemplate(reportBlocks), PLAIN_EQTYPE_ID);
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  await calibrationRecordService.updateDraftRecord(recordId, {
    rows: [{ M_STDSEL: STD_A, M_NOM: 24.9, M_R: 2.5 }, { M_STDSEL: STD_A, M_NOM: 50.2, M_R: 5 }, {}],
    environment: [{ roundIndex: 1, temperatureC: 21.5 }],
    environmentInstrumentId: TMP_ID,
    reportUnit: 'kN',
  });
  return recordId;
}

/** NPTS = 2; FMAX = 10 × 5 = 50 N; reporting unit kN; the Job item's resolution 0.01 and unit N. */
const PLAIN_TEXT = 'Reporting unit {DIR_UNIT}; resolution {NUMTEXT(UUC_RES)} {UUC_UNIT}; {FIXED(SUMMARY_NPTS, 0)} points; highest {FIXED(SUMMARY_FMAX, 1)}';
const PLAIN_SENTENCE = 'Reporting unit kN; resolution 0.01 N; 2 points; highest 50.0';

async function readDraft(recordId: string): Promise<CalibrationRecord> {
  const draft = await calibrationRecordService.getRecordById(recordId);
  expect(draft!.status).toBe('draft');
  return draft!;
}

async function commit(recordId: string): Promise<CalibrationRecord> {
  await calibrationRecordService.commitRecord(recordId, 'tech1');
  const record = await calibrationRecordService.getRecordById(recordId);
  expect(record!.status).toBe('committed');
  return record!;
}

const storedDoc = (recordId: string) => store().get(`records/${recordId}`)!.data;

/**
 * A stored document with what legitimately differs between two runs replaced
 * by a fixed word — a Timestamp (its moment), a fake auto id (its counter) —
 * and every object's keys in sorted order, so equal JSON is a deep-equal
 * document.
 */
function normalisedDocument(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(normalisedDocument);
  if (value instanceof Date) return '<Date>';
  if (value !== null && typeof value === 'object') {
    if (typeof (value as { toDate?: unknown }).toDate === 'function') return '<Timestamp>';
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, normalisedDocument((value as Record<string, unknown>)[key])]),
    );
  }
  if (typeof value === 'string' && /^auto_\d+$/.test(value)) return '<auto id>';
  return value;
}

async function committedDocumentJson(recordId: string, dumpName: string): Promise<string> {
  await commit(recordId);
  const json = JSON.stringify(normalisedDocument(storedDoc(recordId)));
  if (process.env.PHASE_50D2_DUMP) {
    const { writeFileSync } = await import('node:fs');
    writeFileSync(`${process.env.PHASE_50D2_DUMP}-${dumpName}.json`, json);
  }
  return json;
}

const sha256 = (text: string) => createHash('sha256').update(text).digest('hex');

/**
 * D7's positive control: the SHA-256 of normalisedDocument(the committed
 * record document) for a template with no text block, recorded by running
 * this file on the code BEFORE this phase (2026-10-13, before any source file
 * was edited). A template without a text block must still commit exactly this.
 *
 * Re-recorded in Phase 50H3 (owner ruling, 2026-10-19): the same pre-50D2
 * documents with only contextSnapshot.job.receivedDate changed, '' →
 * '2026-01-01' (the seeded Job's startDate, which commit now requires).
 * Before 50H3: Force ce97dffe8e1c9e0265c3e6d9548ef25c7cc0ed934c563ed697524e471bda16f6,
 * plain af5a7b14fe9fe01792b6dc15207b217ea0aaf3baf4cdbcfdadc7e5c6f7ef934d.
 *
 * Re-recorded in Phase 54A (owner pre-approval 2026-10-20): the same documents
 * with only contextSnapshot.job.assignedStaff '' → 'Tech One' (the seeded Job's
 * Staff, which commit now requires) and the new assignedStaffName 'Tech One'.
 * Before 54A: Force e5f60c8a1d43e28ad3a5923eec2111ee59319dc6b6fc6c98b6c5cd145380b6a8,
 * plain 0ba8948ca4132db4c1f8866bc8b08bcd2e4afc2863623918315d187af52442f7.
 */
const FORCE_COMMIT_SHA256_BEFORE_50D2 = 'eec2ff00d224031eeece367dcbe98592166b19c73ed6be98e2ce0919ddb0b09a';
const PLAIN_COMMIT_SHA256_BEFORE_50D2 = '7ec759096f37a248f4e1fdba58222ff140455ea840e736d60dd0c1a5e63fc3b3';

/** A deep copy of a stored value, Timestamps kept as they are (phase50c2DraftPreview.test.ts). */
function copyStored(value: unknown): unknown {
  if (value instanceof Date) return new Date(value.getTime());
  if (Array.isArray(value)) return value.map(copyStored);
  if (value !== null && typeof value === 'object' && typeof (value as { toDate?: unknown }).toDate !== 'function') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, copyStored(item)]));
  }
  return value;
}

function storeContents() {
  return new Map(
    [...store().entries()].map(([path, entry]) => [path, { entry, version: entry.version, data: copyStored(entry.data) }]),
  );
}

/** Nothing was written since `before`: the same entries, versions and data. */
function expectNoWrites(before: ReturnType<typeof storeContents>) {
  const after = storeContents();
  expect([...after.keys()]).toEqual([...before.keys()]);
  for (const [path, read] of before) {
    expect(after.get(path)!.entry, path).toBe(read.entry);
    expect(after.get(path)!.version, path).toBe(read.version);
    expect(after.get(path)!.data, path).toEqual(read.data);
  }
}

// ── E. Commit ───────────────────────────────────────────────────────────────

describe('E. commit freezes the sentences', () => {
  it('a two-direction Force record commits; each committed direction holds reportText: { TXT: <the sentence> }', async () => {
    const recordId = await forceDraft([textBlock(TXT)]);
    const record = await commit(recordId);
    expect(record.directions!.T.reportText).toEqual({ TXT: SENTENCE.Tension });
    expect(record.directions!.C.reportText).toEqual({ TXT: SENTENCE.Compression });
    // As stored, not only as read back.
    const stored = storedDoc(recordId);
    expect(stored.directions.T.reportText).toEqual({ TXT: SENTENCE.Tension });
    expect(stored.directions.C.reportText).toEqual({ TXT: SENTENCE.Compression });
    // With directions every sentence belongs to a direction: nothing on the record itself.
    expect('reportText' in stored).toBe(false);
    expect(record.reportText).toBeUndefined();
  });

  it('a record with a marker in its text still commits, and keeps the marker', async () => {
    const recordId = await forceDraft([textBlock('FN = {FIXED(SUMMARY_FN, 0)} {DIR_UNIT}; ratio = {FIXED(1 / (SUMMARY_FN - SUMMARY_FN), 2)}')]);
    const record = await commit(recordId);
    expect(record.recordNumber).toBe('FRC-001');
    for (const id of ['T', 'C']) {
      expect(record.directions![id].reportText).toEqual({
        TXT: 'FN = 50 kN; ratio = [unresolved: FIXED(1 / (SUMMARY_FN - SUMMARY_FN), 2)]',
      });
    }
  });

  it('a template without directions with one text block stores reportText on the record', async () => {
    const recordId = await plainDraft([textBlock(PLAIN_TEXT)]);
    const record = await commit(recordId);
    expect(record.reportText).toEqual({ TXT: PLAIN_SENTENCE });
    expect(storedDoc(recordId).reportText).toEqual({ TXT: PLAIN_SENTENCE });
  });

  it('a template with NO text block (Force, two directions): no reportText key anywhere; the document is the one written before this phase', async () => {
    const recordId = await forceDraft();
    const json = await committedDocumentJson(recordId, 'force');
    expect(keysAnywhere(storedDoc(recordId))).not.toContain('reportText');
    expect(sha256(json)).toBe(FORCE_COMMIT_SHA256_BEFORE_50D2);
  });

  it('a template with NO text block (without directions): no reportText key anywhere; the document is the one written before this phase', async () => {
    const recordId = await plainDraft();
    const json = await committedDocumentJson(recordId, 'plain');
    expect(keysAnywhere(storedDoc(recordId))).not.toContain('reportText');
    expect(sha256(json)).toBe(PLAIN_COMMIT_SHA256_BEFORE_50D2);
  });
});

// ── F. Draft preview ────────────────────────────────────────────────────────

describe('F. buildDraftPreview carries the same reportText, and writes nothing', () => {
  it('Force, two directions', async () => {
    const recordId = await forceDraft([textBlock(TXT)]);
    const draft = await readDraft(recordId);
    const before = storeContents();
    const preview = await calibrationRecordService.buildDraftPreview(draft);
    expectNoWrites(before);
    expect(preview.issues).toEqual([]);
    expect(preview.record.directions!.T.reportText).toEqual({ TXT: SENTENCE.Tension });
    expect(preview.record.directions!.C.reportText).toEqual({ TXT: SENTENCE.Compression });
    expect(preview.record.reportText).toBeUndefined();

    const committed = await commit(recordId);
    expect(preview.record.directions!.T.reportText).toEqual(committed.directions!.T.reportText);
    expect(preview.record.directions!.C.reportText).toEqual(committed.directions!.C.reportText);
  });

  it('without directions', async () => {
    const recordId = await plainDraft([textBlock(PLAIN_TEXT)]);
    const draft = await readDraft(recordId);
    const before = storeContents();
    const preview = await calibrationRecordService.buildDraftPreview(draft);
    expectNoWrites(before);
    expect(preview.issues).toEqual([]);
    expect(preview.record.reportText).toEqual({ TXT: PLAIN_SENTENCE });

    const committed = await commit(recordId);
    expect(preview.record.reportText).toEqual(committed.reportText);
  });
});

// ── G. Approve ──────────────────────────────────────────────────────────────

const signature = (signerName: string) => ({ signatureData: 'sig', signerName, signedDate: new Date() });
const FORCE_LABELS = { T: 'Tension', C: 'Compression' };

async function review(recordId: string) {
  await calibrationRecordService.reviewRecord(recordId, signature('Reviewer'), 'reviewer1');
  expect((await calibrationRecordService.getRecordById(recordId))!.status).toBe('reviewed');
}

async function approveError(recordId: string): Promise<Error> {
  const before = storeContents();
  const error = await calibrationRecordService.approveRecord(recordId, signature('Approver'), 'approver1').catch((e) => e);
  expect(error).toBeInstanceOf(Error);
  expectNoWrites(before);
  expect((await calibrationRecordService.getRecordById(recordId))!.status).toBe('reviewed');
  return error as Error;
}

describe('G. approveRecord refuses a marker; the status stays "reviewed"', () => {
  it('a marker in one direction: refused, that direction named', async () => {
    const recordId = await forceDraft([textBlock('q = {FIXED(1 / DIR_IS_T, 2)}')]);
    const committed = await commit(recordId);
    expect(committed.directions!.T.reportText).toEqual({ TXT: 'q = 1.00' });
    expect(committed.directions!.C.reportText).toEqual({ TXT: 'q = [unresolved: FIXED(1 / DIR_IS_T, 2)]' });
    await review(recordId);

    const error = await approveError(recordId);
    expect(error.message).toBe(
      'This record cannot be approved: certificate text could not be filled — Compression: [unresolved: FIXED(1 / DIR_IS_T, 2)]',
    );
    expect(error.message).toBe(unresolvedTextReason(committed, FORCE_LABELS));
  });

  it('a marker in both directions: one line per marker, in template order', async () => {
    const recordId = await forceDraft([textBlock('ratio = {FIXED(1 / (SUMMARY_FN - SUMMARY_FN), 2)}')]);
    await commit(recordId);
    await review(recordId);
    const error = await approveError(recordId);
    expect(error.message).toBe(
      'This record cannot be approved: certificate text could not be filled — ' +
        'Tension: [unresolved: FIXED(1 / (SUMMARY_FN - SUMMARY_FN), 2)]\n' +
        'Compression: [unresolved: FIXED(1 / (SUMMARY_FN - SUMMARY_FN), 2)]',
    );
  });

  it('without directions: no direction label', async () => {
    const recordId = await plainDraft([textBlock('ratio = {FIXED(1 / 0, 2)}')]);
    await commit(recordId);
    await review(recordId);
    const error = await approveError(recordId);
    expect(error.message).toBe('This record cannot be approved: certificate text could not be filled — [unresolved: FIXED(1 / 0, 2)]');
  });

  it('no marker: allowed', async () => {
    const recordId = await forceDraft([textBlock(TXT)]);
    await commit(recordId);
    await review(recordId);
    await calibrationRecordService.approveRecord(recordId, signature('Approver'), 'approver1');
    expect((await calibrationRecordService.getRecordById(recordId))!.status).toBe('approved');
  });

  it('a record with no reportText approves exactly as before: only the four approve keys change', async () => {
    const recordId = await forceDraft();
    await commit(recordId);
    await review(recordId);
    const before = copyStored(storedDoc(recordId)) as Record<string, unknown>;
    await calibrationRecordService.approveRecord(recordId, signature('Approver'), 'approver1');
    const after = storedDoc(recordId) as Record<string, unknown>;
    expect(Object.keys(before).filter((key) => !(key in after))).toEqual([]);
    const changed = Object.keys(after)
      .filter((key) => JSON.stringify(normalisedDocument(after[key])) !== JSON.stringify(normalisedDocument(before[key])))
      .sort();
    expect(changed).toEqual(['approvedAt', 'approvedBy', 'approverSignature', 'status']);
    expect(after.status).toBe('approved');
  });

  it('a record committed before this phase (no reportText) of a template that now has a text block approves', async () => {
    // Approve reads only the text frozen on the record (D2): it never fills
    // the template's text again, so a record without reportText has no marker.
    const recordId = await forceDraft([textBlock('ratio = {FIXED(1 / (SUMMARY_FN - SUMMARY_FN), 2)}')]);
    await commit(recordId);
    const entry = store().get(`records/${recordId}`)!;
    const { T, C } = entry.data.directions;
    const { reportText: _t, ...plainT } = T;
    const { reportText: _c, ...plainC } = C;
    store().set(`records/${recordId}`, { data: { ...entry.data, directions: { T: plainT, C: plainC } }, version: entry.version + 1 });
    expect(keysAnywhere(storedDoc(recordId))).not.toContain('reportText');
    await review(recordId);
    await calibrationRecordService.approveRecord(recordId, signature('Approver'), 'approver1');
    expect((await calibrationRecordService.getRecordById(recordId))!.status).toBe('approved');
  });
});

// ── H. unresolvedTextReason ─────────────────────────────────────────────────

describe('H. unresolvedTextReason(record, directionLabels)', () => {
  const PREFIX = 'This record cannot be approved: certificate text could not be filled — ';

  it('null without any reportText, and when no stored text holds a marker', () => {
    expect(unresolvedTextReason({}, {})).toBeNull();
    expect(unresolvedTextReason({ reportText: { TXT: 'All fine.' } }, {})).toBeNull();
    expect(
      unresolvedTextReason({ directions: { T: { rows: [], reportText: { TXT: 'Fine.' } }, C: { rows: [] } } }, FORCE_LABELS),
    ).toBeNull();
  });

  it("a record's own text: the marker, with no direction label", () => {
    expect(unresolvedTextReason({ reportText: { TXT: 'r = [unresolved: UUC_RES] N' } }, {})).toBe(`${PREFIX}[unresolved: UUC_RES]`);
  });

  it('directions: one line per marker, labelled, in the order of directionLabels', () => {
    const record = {
      directions: {
        C: { rows: [], reportText: { A: 'x [unresolved: X] y [unresolved: Y]' } },
        T: { rows: [], reportText: { A: '[unresolved: Z]', B: 'no marker' } },
      },
    };
    expect(unresolvedTextReason(record, FORCE_LABELS)).toBe(
      `${PREFIX}Tension: [unresolved: Z]\nCompression: [unresolved: X]\nCompression: [unresolved: Y]`,
    );
  });

  it('a direction without a label is named by its id', () => {
    expect(unresolvedTextReason({ directions: { Q: { rows: [], reportText: { A: '[unresolved: Q1]' } } } }, FORCE_LABELS)).toBe(
      `${PREFIX}Q: [unresolved: Q1]`,
    );
  });
});

// ── I. Revision ─────────────────────────────────────────────────────────────

describe('I. a revision does not copy reportText (like summary)', () => {
  it('two directions: each direction of the revision draft starts without reportText', async () => {
    const recordId = await forceDraft([textBlock(TXT)]);
    const committed = await commit(recordId);
    expect(committed.directions!.T.reportText).toEqual({ TXT: SENTENCE.Tension });

    const revisionId = await calibrationRecordService.createRevision(recordId, 'Wrong serial number', 'tech1');
    const revision = await readDraft(revisionId);
    for (const id of ['T', 'C']) {
      expect(revision.directions![id].rows).toHaveLength(10);
      expect(revision.directions![id].summary).toBeUndefined();
      expect(revision.directions![id].reportText).toBeUndefined();
    }
    expect(keysAnywhere(storedDoc(revisionId))).not.toContain('reportText');
  });

  it("without directions: the revision draft has no record reportText", async () => {
    const recordId = await plainDraft([textBlock(PLAIN_TEXT)]);
    const committed = await commit(recordId);
    expect(committed.reportText).toEqual({ TXT: PLAIN_SENTENCE });

    const revisionId = await calibrationRecordService.createRevision(recordId, 'Wrong serial number', 'tech1');
    const revision = await readDraft(revisionId);
    expect(revision.reportText).toBeUndefined();
    expect(keysAnywhere(storedDoc(revisionId))).not.toContain('reportText');
  });
});
