/**
 * phase49fDirections.test.ts
 *
 * Phase 49F, on the services side: a template with directions (Tension,
 * Compression, …) recorded in one record.
 *   - directions survive every template converter and every record converter,
 *     including each direction's conversion snapshots; old documents load
 *   - verifyTemplate's direction rules and the reserved 'DIR' section id
 *   - enabledDirections, effectiveDirectionUuc and the DIR_IS_* env keys
 *   - recalculateRecord once per direction (what 49F2's screen will call)
 *   - createDraftRecord seeds every direction; updateDraftRecord saves the map;
 *     createRevision copies rows, reporting unit and only REAL UUC overrides
 *     (owner ruling in the 49F session), so a Job correction reaches it
 *   - commitRecord evaluates each TICKED direction on its own, prefixes its
 *     issues, freezes it, and leaves an unticked direction out
 *
 * Uses the same fake Firestore as calibrationRecordService.test.ts. The record
 * path for a template WITHOUT directions is pinned separately, by
 * phase49fNoDirectionsGate.test.ts.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type {
  CalibrationRecord,
  RecordDirectionData,
  RecordInputField,
  RecorderTemplate,
  TemplateDirection,
} from '../../types';

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return createFakeFirestore();
});

import * as firebaseMock from '../firebase';
import { calibrationRecordService, RecordNotCommittableError } from '../calibrationRecordService';
import { recorderTemplateService } from '../recorderTemplateService';
import { unitConversionRuleService } from '../unitConversionRuleService';
import { directionIds, RESERVED_SECTION_IDS, verifyTemplate } from '../recorderTemplateValidation';
import { effectiveDirectionUuc, enabledDirections, environmentToEnvMap } from '../recordEnvironment';
import { recalculateRecord } from '../recordRecalculation';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

beforeEach(() => {
  store().clear();
});

/** Paths of every `undefined` value — real Firestore refuses them, in a transaction too. */
function undefinedPaths(value: unknown, path = ''): string[] {
  if (value === undefined) return [path];
  if (Array.isArray(value)) return value.flatMap((item, i) => undefinedPaths(item, `${path}[${i}]`));
  if (value !== null && typeof value === 'object' && typeof (value as { toDate?: unknown }).toDate !== 'function') {
    return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) => undefinedPaths(v, path ? `${path}.${k}` : k));
  }
  return [];
}

// ── Fixtures ────────────────────────────────────────────────────────────────

const JOB_ID = 'job1';
const ITEM_ID = 'item1';
const EQTYPE_ID = 'eqtype1';
const TMP_ID = 'CAL-TMP-001';

/** F = 10·R newtons. */
const STD_A = 'CAL-A::eq-a';
/** F = 20·R newtons — used only by the Extra direction. */
const STD_B = 'CAL-B::eq-b';
/** A key nothing can load. */
const STD_MISSING = 'NOPE::eq-0';

const RECORD_INPUTS: RecordInputField[] = [
  { id: 'TENS', label: 'Tension performed', type: 'checkbox' },
  { id: 'COMP', label: 'Compression performed', type: 'checkbox' },
  { id: 'XTRA', label: 'Extra direction performed', type: 'checkbox' },
  { id: 'NOTE', label: 'Note', type: 'text' },
];

const DIRECTIONS: TemplateDirection[] = [
  { id: 'T', label: 'Tension', enabledBy: 'TENS' },
  { id: 'C', label: 'Compression', enabledBy: 'COMP' },
  { id: 'X', label: 'Extra', enabledBy: 'XTRA' },
];

function baseTemplate(overrides: Partial<RecorderTemplate> = {}): RecorderTemplate {
  return {
    id: 'tplDir',
    name: 'Directions test',
    equipmentTypeId: EQTYPE_ID,
    roundCount: 1,
    defaultRowCount: 3,
    allowRowAdd: true,
    recordNumberFormat: {
      parts: ['FRC'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never',
    },
    sections: [
      {
        id: 'M',
        label: 'Measurement',
        order: 0,
        columns: [
          { id: 'STDSEL', label: 'Standard', order: 0, type: 'standard' },
          { id: 'NOM', label: 'Nominal', order: 1, type: 'number' },
          { id: 'R', label: 'Reading', order: 2, type: 'number' },
          { id: 'F', label: 'Force', order: 3, type: 'formula', expression: 'STD_C1 * M_R * STD_TO_N / REPORT_TO_N' },
          {
            id: 'ERR', label: 'Error', order: 4, type: 'formula', expression: 'M_F - M_NOM',
            unitMode: 'fixed', unit: '%', conversionEnabled: true, conversionSourceUnit: 'mV/V',
          },
          { id: 'RES', label: 'Resolution', order: 5, type: 'formula', expression: 'UUC_RES * UUC_TO_N / REPORT_TO_N' },
          { id: 'D', label: 'Direction code', order: 6, type: 'formula', expression: 'DIR_IS_T * 10 + DIR_IS_C' },
        ],
      },
    ],
    summaryFields: [
      { id: 'NPTS', label: 'Points', type: 'number', expression: 'col_count(M_NOM)' },
      { id: 'FMAX', label: 'Max force', type: 'number', expression: 'col_max(M_F)' },
      { id: 'DIRS', label: 'Direction code', type: 'number', expression: 'DIR_IS_T * 10 + DIR_IS_C' },
      { id: 'RU', label: 'Report factor', type: 'number', expression: 'REPORT_TO_N' },
      { id: 'UR', label: 'UUC resolution', type: 'number', expression: 'UUC_RES' },
    ],
    customFunctions: [],
    recordInputs: RECORD_INPUTS,
    directions: DIRECTIONS,
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u1',
    updatedBy: 'u1',
    ...overrides,
  };
}

function templateInput(overrides: Partial<RecorderTemplate> = {}) {
  const { id: _id, status: _s, version: _v, createdAt: _c, updatedAt: _u, ...input } = baseTemplate(overrides);
  return input;
}

function seedJob() {
  store().set(`jobs/${JOB_ID}`, {
    data: {
      jobId: JOB_ID,
      title: 'Directions Job',
      customerName: 'Acme Labs',
      customerAddress: '123 Main St',
      customerContact: 'Jane Doe',
      customerEmail: 'jane@acme.test',
      customerPhone: '555-1234',
      assignedStaff: 'Tech One',
      receivedDate: '2026-01-01',
      equipment: [
        {
          id: ITEM_ID,
          name: 'Universal Testing Machine',
          manufacturer: 'Acme',
          model: 'X100',
          serialNumber: 'SN-1',
          assetTag: 'AT-1',
          accessories: 'None',
          machineLocation: 'Lab A',
          resolution: '0.001',
          unit: 'kN',
          certificateNumber: 'CERT-TEST-001',
          calibrationDate: '2026-10-01',
          equipmentTypeId: EQTYPE_ID,
        },
      ],
    },
    version: 0,
  });
  // Phase 49H: the temperature instrument every draft names (H2).
  store().set(`equipmentControl/${TMP_ID}`, {
    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active' },
    version: 0,
  });
}

function seedStandard(key: string, slope: number) {
  const [equipmentId, equationId] = key.split('::');
  store().set(`equipmentControl/${equipmentId}`, {
    data: {
      name: `Transducer ${equipmentId}`,
      category: 'FRC',
      serialNumber: `SN-${equipmentId}`,
      isReferenceStandard: true,
      status: 'active',
      lastCalibrationDate: '2026-01-15',
      nextCalibrationDate: '2027-01-15',
    },
    version: 0,
  });
  store().set(`equipmentControl/${equipmentId}/conversionEquations/${equationId}`, {
    data: {
      name: 'range',
      inputUnit: 'mV/V',
      outputUnit: 'N',
      degree: 1,
      // Stored DESCENDING: [slope, 0] is F = slope·R.
      coefficients: [slope, 0].map((value) => ({ value, inputMode: 'decimal', raw: String(value) })),
      divisor: 1,
      uCal: 0.05,
      createdAt: new Date('2026-01-15'),
    },
    version: 0,
  });
}

async function seedRule(): Promise<string> {
  return unitConversionRuleService.add({
    name: 'mV/V to %', fromUnit: 'mV/V', toUnit: '%', expression: 'VALUE * 100', active: true, createdBy: 'admin1',
  });
}

async function seedActiveTemplate(overrides: Partial<RecorderTemplate> = {}): Promise<string> {
  const id = await recorderTemplateService.createTemplate(templateInput(overrides) as any);
  await recorderTemplateService.publishTemplate(id, 'admin1');
  return id;
}

const T_ROWS: CalibrationRecord['rows'] = [
  { M_STDSEL: STD_A, M_NOM: 0.025, M_R: 2.5 },
  { M_STDSEL: STD_A, M_NOM: 0.049, M_R: 5 },
  {},
];
const C_ROWS: CalibrationRecord['rows'] = [
  { M_STDSEL: STD_A, M_NOM: 25, M_R: 2.5 },
  { M_STDSEL: STD_A, M_NOM: 50, M_R: 5 },
  { M_STDSEL: STD_A, M_NOM: 99, M_R: 10 },
];
/** Extra uses a standard nothing else uses, and one nothing can load. */
const X_ROWS: CalibrationRecord['rows'] = [
  { M_STDSEL: STD_B, M_NOM: 1, M_R: 1 },
  { M_STDSEL: STD_MISSING, M_NOM: 2, M_R: 2 },
];

/** T reports in kN with the Job's UUC values; C reports in N and overrides both. */
function directionsData(): Record<string, RecordDirectionData> {
  return {
    T: { rows: T_ROWS, reportUnit: 'kN' },
    C: { rows: C_ROWS, reportUnit: 'N', uucResolution: '0.5', uucUnit: 'N' },
    X: { rows: X_ROWS, reportUnit: 'N' },
  };
}

const ENVIRONMENT: CalibrationRecord['environment'] = [{ roundIndex: 1, temperatureC: 21.5 }];

async function setupDraft(
  recordInputs: Record<string, boolean | string>,
  directions: Record<string, RecordDirectionData> = directionsData(),
  templateOverrides: Partial<RecorderTemplate> = {},
): Promise<{ recordId: string; ruleId: string }> {
  seedJob();
  seedStandard(STD_A, 10);
  seedStandard(STD_B, 20);
  const ruleId = await seedRule();
  await seedActiveTemplate(templateOverrides);
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  await calibrationRecordService.updateDraftRecord(recordId, { directions, environment: ENVIRONMENT, recordInputs, environmentInstrumentId: TMP_ID });
  return { recordId, ruleId };
}

// Expected numbers, written as the formulas compute them (same operand order).
// Tension: STD_C1 = 10, STD_TO_N = 1, REPORT_TO_N = 1000 (kN), UUC from the Job: 0.001 kN.
const T_F1 = 10 * 2.5 * 1 / 1000;
const T_F2 = 10 * 5 * 1 / 1000;
const T_ERR1 = T_F1 - 0.025;
const T_ERR2 = T_F2 - 0.049;
const T_RES = 0.001 * 1000 / 1000;
// Compression: REPORT_TO_N = 1 (N), UUC overridden: 0.5 N.
const C_F = [10 * 2.5 * 1 / 1, 10 * 5 * 1 / 1, 10 * 10 * 1 / 1];
const C_ERR = [C_F[0] - 25, C_F[1] - 50, C_F[2] - 99];
const C_RES = 0.5 * 1 / 1;

const T_EVALUATED = [
  { M_STDSEL: STD_A, M_NOM: 0.025, M_R: 2.5, M_F: T_F1, M_ERR: T_ERR1, M_RES: T_RES, M_D: 10 },
  { M_STDSEL: STD_A, M_NOM: 0.049, M_R: 5, M_F: T_F2, M_ERR: T_ERR2, M_RES: T_RES, M_D: 10 },
];
const C_EVALUATED = [
  { M_STDSEL: STD_A, M_NOM: 25, M_R: 2.5, M_F: C_F[0], M_ERR: C_ERR[0], M_RES: C_RES, M_D: 1 },
  { M_STDSEL: STD_A, M_NOM: 50, M_R: 5, M_F: C_F[1], M_ERR: C_ERR[1], M_RES: C_RES, M_D: 1 },
  { M_STDSEL: STD_A, M_NOM: 99, M_R: 10, M_F: C_F[2], M_ERR: C_ERR[2], M_RES: C_RES, M_D: 1 },
];
const T_SUMMARY = { NPTS: 2, FMAX: Math.max(T_F1, T_F2), DIRS: 10, RU: 1000, UR: 0.001 };
const C_SUMMARY = { NPTS: 3, FMAX: Math.max(...C_F), DIRS: 1, RU: 1, UR: 0.5 };

// ── Template converters ─────────────────────────────────────────────────────

describe('directions — template converters', () => {
  it('round-trip through createTemplate / getTemplateById', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput() as any);
    expect((await recorderTemplateService.getTemplateById(id))!.directions).toEqual(DIRECTIONS);
  });

  it('round-trip through updateTemplate (the builder\'s Save)', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput({ directions: [] }) as any);
    await recorderTemplateService.updateTemplate(id, { directions: DIRECTIONS });
    expect((await recorderTemplateService.getTemplateById(id))!.directions).toEqual(DIRECTIONS);
  });

  it('an update that does not name directions leaves them alone', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput() as any);
    await recorderTemplateService.updateTemplate(id, { name: 'Renamed' });
    expect((await recorderTemplateService.getTemplateById(id))!.directions).toEqual(DIRECTIONS);
  });

  it('are frozen into the published version snapshot', async () => {
    seedJob();
    const id = await seedActiveTemplate();
    const version = await recorderTemplateService.getVersion(id, 1);
    expect(version!.snapshot.directions).toEqual(DIRECTIONS);
    expect(store().get(`recorderTemplateVersions/${id}_v1`)!.data.snapshot.directions).toEqual(DIRECTIONS);
  });

  it('a template document written before 49F (no directions key) loads with []', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput() as any);
    const entry = store().get(`recorderTemplates/${id}`)!;
    const { directions: _d, ...oldData } = entry.data;
    store().set(`recorderTemplates/${id}`, { data: oldData, version: entry.version });

    const loaded = await recorderTemplateService.getTemplateById(id);
    expect(loaded!.directions).toEqual([]);
    expect(loaded!.sections).toEqual(baseTemplate().sections);
  });
});

// ── Record converters ───────────────────────────────────────────────────────

describe('directions — record converters', () => {
  it('a record document written before 49F (no directions key) loads with directions undefined', async () => {
    const { recordId } = await setupDraft({ TENS: true });
    const entry = store().get(`records/${recordId}`)!;
    const { directions: _d, ...oldData } = entry.data;
    store().set(`records/${recordId}`, { data: oldData, version: entry.version });

    const record = await calibrationRecordService.getRecordById(recordId);
    expect(record!.directions).toBeUndefined();
    expect(record!.rows).toEqual([]);
  });

  it("each direction's conversion snapshots are read back exactly as the record's own (capturedAt -> Date)", async () => {
    const { recordId } = await setupDraft({ TENS: true });
    const at = new Date('2026-10-09T10:00:00Z');
    const snap = {
      ruleId: 'r1', ruleName: 'mV/V to %', expression: 'VALUE * 100', sourceUnit: 'mV/V', targetUnit: '%',
      rawValue: 0.2, convertedValue: 20, capturedAt: { toDate: () => at },
    };
    const entry = store().get(`records/${recordId}`)!;
    store().set(`records/${recordId}`, {
      data: {
        ...entry.data,
        conversionSnapshots: { '0:M_ERR': snap },
        directions: { T: { rows: [{ M_NOM: 1 }], reportUnit: 'kN', uucResolution: '', summary: { NPTS: 1 }, conversionSnapshots: { '0:M_ERR': snap } } },
      },
      version: entry.version,
    });

    const record = await calibrationRecordService.getRecordById(recordId);
    expect(record!.directions!.T).toEqual({
      rows: [{ M_NOM: 1 }],
      reportUnit: 'kN',
      uucResolution: '',
      summary: { NPTS: 1 },
      conversionSnapshots: { '0:M_ERR': { ...snap, capturedAt: at } },
    });
    expect(record!.directions!.T.conversionSnapshots).toEqual(record!.conversionSnapshots);
    // An absent field stays absent rather than becoming an explicit undefined.
    expect(Object.keys(record!.directions!.T)).toEqual(['rows', 'reportUnit', 'uucResolution', 'summary', 'conversionSnapshots']);
  });

  it('a committed direction is written with Timestamps and read back with Dates', async () => {
    const { recordId } = await setupDraft({ TENS: true });
    await calibrationRecordService.commitRecord(recordId, 'tech1');

    const stored = store().get(`records/${recordId}`)!.data;
    expect(typeof stored.directions.T.conversionSnapshots['0:M_ERR'].capturedAt.toDate).toBe('function');
    expect(undefinedPaths(stored)).toEqual([]);

    const record = await calibrationRecordService.getRecordById(recordId);
    expect(record!.directions!.T.conversionSnapshots!['0:M_ERR'].capturedAt).toBeInstanceOf(Date);
  });
});

// ── verifyTemplate ──────────────────────────────────────────────────────────

describe('verifyTemplate — directions', () => {
  const messages = (template: RecorderTemplate) => verifyTemplate(template).map((issue) => issue.message);
  const plain = { sections: [], summaryFields: [] };

  it('the fixture template verifies clean', () => {
    expect(verifyTemplate(baseTemplate())).toEqual([]);
  });

  it('a template with directions: [] or none verifies exactly as before', () => {
    const noDirectionFormulas = {
      sections: [{ id: 'M', label: 'M', order: 0, columns: [{ id: 'NOM', label: 'Nominal', order: 0, type: 'number' as const }] }],
      summaryFields: [],
    };
    expect(verifyTemplate(baseTemplate({ ...noDirectionFormulas, directions: [] }))).toEqual([]);
    expect(verifyTemplate(baseTemplate({ ...noDirectionFormulas, directions: undefined }))).toEqual([]);
  });

  it('an id that does not match ID_PATTERN is an issue', () => {
    expect(messages(baseTemplate({ ...plain, directions: [{ id: 'tension', label: 'Tension', enabledBy: 'TENS' }] }))).toEqual([
      "Direction id 'tension' must be uppercase letters/digits, starting with a letter (e.g. 'CAL', 'R1').",
    ]);
  });

  it('a duplicate id is an issue', () => {
    const directions = [
      { id: 'T', label: 'Tension', enabledBy: 'TENS' },
      { id: 'T', label: 'Compression', enabledBy: 'COMP' },
    ];
    expect(messages(baseTemplate({ ...plain, directions }))).toEqual(["Direction id 'T' is used more than once."]);
  });

  it('an empty label is an issue', () => {
    expect(messages(baseTemplate({ ...plain, directions: [{ id: 'T', label: '  ', enabledBy: 'TENS' }] }))).toEqual([
      "Direction 'T' has no label.",
    ]);
  });

  it('enabledBy must name a checkbox record input', () => {
    const directions = [
      { id: 'T', label: 'Tension', enabledBy: '' },
      { id: 'C', label: 'Compression', enabledBy: 'NOTE' },
      { id: 'X', label: 'Extra', enabledBy: 'GONE' },
    ];
    expect(messages(baseTemplate({ ...plain, directions }))).toEqual([
      "Direction 'T' needs the checkbox record input that turns it on.",
      "Direction 'C': 'NOTE' is not a checkbox record input.",
      "Direction 'X': 'GONE' is not a checkbox record input.",
    ]);
  });

  it("section id 'DIR' is reserved", () => {
    expect(RESERVED_SECTION_IDS).toContain('DIR');
    const template = baseTemplate({
      sections: [{ id: 'DIR', label: 'Dir', order: 0, columns: [{ id: 'T', label: 'x', order: 0, type: 'number' }] }],
      summaryFields: [],
    });
    expect(messages(template)).toEqual([
      "Section id 'DIR' is reserved by the formula language and cannot be used for an author-defined section.",
    ]);
  });

  it('DIR_IS_ naming an unknown id fails verification, in a column and in a summary field', () => {
    const template = baseTemplate({
      sections: [{ id: 'M', label: 'M', order: 0, columns: [{ id: 'Y', label: 'y', order: 0, type: 'formula', expression: 'DIR_IS_ZZZZ' }] }],
      summaryFields: [{ id: 'S', label: 's', type: 'number', expression: 'DIR_IS_QQQQ + 1' }],
    });
    expect(messages(template)).toEqual([
      "M_Y: 'DIR_IS_ZZZZ' is not a direction in this template.",
      "SUMMARY_S: 'DIR_IS_QQQQ' is not a direction in this template.",
    ]);
  });

  it('a template without directions cannot use DIR_IS_ at all', () => {
    const template = baseTemplate({
      directions: [],
      sections: [{ id: 'M', label: 'M', order: 0, columns: [{ id: 'Y', label: 'y', order: 0, type: 'formula', expression: 'DIR_IS_T' }] }],
      summaryFields: [],
    });
    expect(messages(template)).toEqual(["M_Y: 'DIR_IS_T' is not a direction in this template."]);
  });

  it('a custom function named DIR_… fails verification', () => {
    const template = baseTemplate({ ...plain, customFunctions: [{ name: 'DIR_pick', params: ['a'], expression: 'a' }] });
    expect(messages(template)).toEqual(["A custom function name cannot begin with 'DIR_'."]);
  });

  it('directionIds lists the ids in template order', () => {
    expect(directionIds(baseTemplate())).toEqual(['T', 'C', 'X']);
    expect(directionIds({})).toEqual([]);
  });
});

// ── Env map, enabled directions, effective UUC ──────────────────────────────

describe('environmentToEnvMap — DIR_IS_<ID>', () => {
  const REC = { checkboxIds: ['TENS', 'COMP'], values: { TENS: true } };

  it('1 for the direction being evaluated, 0 for every other one, after REC_*', () => {
    const env = environmentToEnvMap(ENVIRONMENT, 'kN', { uucResolution: '0.001', uucUnit: 'kN' }, REC, {
      directionIds: ['T', 'C', 'X'],
      current: 'C',
    });
    expect(Object.keys(env)).toEqual([
      'ENV_TEMP_R1', 'REPORT_TO_N', 'UUC_RES', 'UUC_TO_N', 'REC_TENS', 'REC_COMP', 'DIR_IS_T', 'DIR_IS_C', 'DIR_IS_X',
    ]);
    expect([env.DIR_IS_T, env.DIR_IS_C, env.DIR_IS_X]).toEqual([0, 1, 0]);
  });

  it('without the direction argument the map is exactly as before', () => {
    const env = environmentToEnvMap(ENVIRONMENT, 'kN', { uucResolution: '0.001', uucUnit: 'kN' }, REC);
    expect(Object.keys(env)).toEqual(['ENV_TEMP_R1', 'REPORT_TO_N', 'UUC_RES', 'UUC_TO_N', 'REC_TENS', 'REC_COMP']);
  });
});

describe('enabledDirections — F4', () => {
  it('only a box ticked with true turns a direction on, in template order', () => {
    expect(enabledDirections(baseTemplate(), { COMP: true, TENS: true }).map((d) => d.id)).toEqual(['T', 'C']);
    expect(enabledDirections(baseTemplate(), { TENS: false, COMP: 'true', XTRA: true }).map((d) => d.id)).toEqual(['X']);
    expect(enabledDirections(baseTemplate(), undefined)).toEqual([]);
    expect(enabledDirections({}, { TENS: true })).toEqual([]);
  });
});

describe('effectiveDirectionUuc — F3', () => {
  const JOB = { uucResolution: '0.001', uucUnit: 'kN' };

  it('a blank or absent override uses the Job item value', () => {
    expect(effectiveDirectionUuc(JOB, undefined)).toEqual({ uucResolution: '0.001', uucUnit: 'kN' });
    expect(effectiveDirectionUuc(JOB, {})).toEqual({ uucResolution: '0.001', uucUnit: 'kN' });
    expect(effectiveDirectionUuc(JOB, { uucResolution: '', uucUnit: '   ' })).toEqual({ uucResolution: '0.001', uucUnit: 'kN' });
  });

  it('an override that is set wins, each field on its own', () => {
    expect(effectiveDirectionUuc(JOB, { uucResolution: '0.5', uucUnit: 'N' })).toEqual({ uucResolution: '0.5', uucUnit: 'N' });
    expect(effectiveDirectionUuc(JOB, { uucResolution: '0.5' })).toEqual({ uucResolution: '0.5', uucUnit: 'kN' });
    expect(effectiveDirectionUuc(JOB, { uucUnit: 'N' })).toEqual({ uucResolution: '0.001', uucUnit: 'N' });
  });

  it('a Job item with no value gives an empty string, never a default', () => {
    expect(effectiveDirectionUuc({ uucResolution: null, uucUnit: undefined }, undefined)).toEqual({ uucResolution: '', uucUnit: '' });
  });
});

// ── Live recalculation, once per direction ──────────────────────────────────

describe('recalculateRecord — once per direction (what 49F2 calls)', () => {
  const STANDARDS = { [STD_A]: { coefficients: [0, 10], outputUnit: 'N' } };
  const JOB = { uucResolution: '0.001', uucUnit: 'kN' };
  const REC = { checkboxIds: ['TENS', 'COMP', 'XTRA'], values: { TENS: true, COMP: true } };

  function recalcDirection(id: string) {
    const data = directionsData()[id];
    return recalculateRecord(
      baseTemplate(),
      data.rows,
      ENVIRONMENT,
      STANDARDS,
      data.reportUnit,
      effectiveDirectionUuc(JOB, data),
      REC,
      { directionIds: directionIds(baseTemplate()), current: id },
    );
  }

  it("each direction gets its own DIR_IS_*, REPORT_TO_N and UUC_RES, in rows and summary", () => {
    const t = recalcDirection('T');
    expect(t.computedRows.slice(0, 2)).toEqual(T_EVALUATED);
    expect(t.summary.DIRS).toEqual({ value: 10 });
    expect(t.summary.RU).toEqual({ value: 1000 });
    expect(t.summary.UR).toEqual({ value: 0.001 });

    const c = recalcDirection('C');
    expect(c.computedRows).toEqual(C_EVALUATED);
    expect(c.summary).toEqual({
      NPTS: { value: 3 }, FMAX: { value: 100 }, DIRS: { value: 1 }, RU: { value: 1 }, UR: { value: 0.5 },
    });
  });

  it('without the direction argument, DIR_IS_* is an error for a template with directions', () => {
    const result = recalculateRecord(baseTemplate(), C_ROWS, ENVIRONMENT, STANDARDS, 'N', JOB, REC);
    expect(result.rowResults[0].M_D).toEqual({
      value: null,
      error: { kind: 'invalid-computation', message: "'DIR_IS_T' is not a direction in this template." },
    });
  });
});

// ── Draft creation and saving ───────────────────────────────────────────────

describe('createDraftRecord / updateDraftRecord — directions', () => {
  it('seeds every direction with the usual blank rows; record-level rows stay []', async () => {
    seedJob();
    await seedActiveTemplate();
    const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');

    const record = await calibrationRecordService.getRecordById(recordId);
    expect(record!.rows).toEqual([]);
    expect(record!.summary).toEqual({});
    expect(record!.reportUnit).toBeUndefined();
    expect(record!.directions).toEqual({
      T: { rows: [{}, {}, {}] },
      C: { rows: [{}, {}, {}] },
      X: { rows: [{}, {}, {}] },
    });
    // Every row is its own object, across and within directions.
    expect(record!.directions!.T.rows[0]).not.toBe(record!.directions!.C.rows[0]);
    expect(store().get(`records/${recordId}`)!.data.directions.T.rows[0]).not.toBe(
      store().get(`records/${recordId}`)!.data.directions.T.rows[1],
    );
  });

  it('caps a large defaultRowCount per direction, exactly as without directions', async () => {
    seedJob();
    await seedActiveTemplate({ defaultRowCount: 50 });
    const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
    const record = await calibrationRecordService.getRecordById(recordId);
    expect(record!.directions!.T.rows).toHaveLength(5);
    expect(record!.directions!.X.rows).toHaveLength(5);
  });

  it('updateDraftRecord saves the whole map and reads it back', async () => {
    const { recordId } = await setupDraft({ TENS: true });
    const record = await calibrationRecordService.getRecordById(recordId);
    expect(record!.directions).toEqual(directionsData());
  });

  it('updateDraftRecord without directions leaves them untouched', async () => {
    const { recordId } = await setupDraft({ TENS: true });
    await calibrationRecordService.updateDraftRecord(recordId, { recordInputs: { TENS: true, COMP: true } });
    expect((await calibrationRecordService.getRecordById(recordId))!.directions).toEqual(directionsData());
  });

  it('an override left undefined is not sent to Firestore', async () => {
    const { recordId } = await setupDraft({ TENS: true });
    await calibrationRecordService.updateDraftRecord(recordId, {
      directions: { T: { rows: [{ M_NOM: 1 }], reportUnit: undefined, uucResolution: undefined } },
    });
    const stored = store().get(`records/${recordId}`)!.data;
    expect(stored.directions).toEqual({ T: { rows: [{ M_NOM: 1 }] } });
    expect(undefinedPaths(stored)).toEqual([]);
  });

  it('unticking a direction keeps its rows in the draft, and ticking it again brings them back (F4)', async () => {
    const { recordId } = await setupDraft({ TENS: true, COMP: true });
    await calibrationRecordService.updateDraftRecord(recordId, { recordInputs: { TENS: true, COMP: false } });
    expect((await calibrationRecordService.getRecordById(recordId))!.directions!.C.rows).toEqual(C_ROWS);

    await calibrationRecordService.updateDraftRecord(recordId, { recordInputs: { TENS: true, COMP: true } });
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    expect((await calibrationRecordService.getRecordById(recordId))!.directions!.C.rows).toEqual(C_EVALUATED);
  });
});

// ── Commit ──────────────────────────────────────────────────────────────────

describe('commitRecord — a template with directions', () => {
  it('commits two ticked directions with different row counts and units, each with its own summary', async () => {
    const { recordId, ruleId } = await setupDraft({ TENS: true, COMP: true });
    const { recordNumber } = await calibrationRecordService.commitRecord(recordId, 'tech1');
    expect(recordNumber).toBe('FRC-001');

    const record = await calibrationRecordService.getRecordById(recordId);
    expect(record!.status).toBe('committed');
    expect(record!.rows).toEqual([]);
    expect(record!.summary).toEqual({});

    const conversion = (raw: number) => expect.objectContaining({
      ruleId, ruleName: 'mV/V to %', sourceUnit: 'mV/V', targetUnit: '%', rawValue: raw, convertedValue: raw * 100,
    });
    expect(record!.directions).toEqual({
      T: {
        rows: T_EVALUATED,
        reportUnit: 'kN',
        uucResolution: '0.001',
        uucUnit: 'kN',
        summary: T_SUMMARY,
        conversionSnapshots: { '0:M_ERR': conversion(T_ERR1), '1:M_ERR': conversion(T_ERR2) },
      },
      C: {
        rows: C_EVALUATED,
        reportUnit: 'N',
        uucResolution: '0.5',
        uucUnit: 'N',
        summary: C_SUMMARY,
        conversionSnapshots: {
          '0:M_ERR': conversion(C_ERR[0]),
          '1:M_ERR': conversion(C_ERR[1]),
          '2:M_ERR': conversion(C_ERR[2]),
        },
      },
    });
    expect(record!.conversionSnapshots).toEqual({});
    // contextSnapshot is frozen as without directions: the Job item's own values.
    expect(record!.contextSnapshot.item.resolution).toBe('0.001');
    expect(record!.contextSnapshot.item.unit).toBe('kN');
  });

  it('leaves a direction that is not ticked out of the written record, and does not need its standards', async () => {
    // Extra has typed rows, one naming a standard nothing can load, one a
    // standard only it uses. Its box is not ticked.
    const { recordId } = await setupDraft({ TENS: true, COMP: true, XTRA: false });
    await calibrationRecordService.commitRecord(recordId, 'tech1');

    const stored = store().get(`records/${recordId}`)!.data;
    expect(Object.keys(stored.directions)).toEqual(['T', 'C']);
    expect(Object.keys(stored.standardSnapshots)).toEqual([STD_A]);
    expect(undefinedPaths(stored)).toEqual([]);
  });

  it('a ticked direction does need its standards: one that cannot be loaded is refused, prefixed', async () => {
    const { recordId } = await setupDraft({ TENS: true, XTRA: true });
    const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
    expect(error).toBeInstanceOf(RecordNotCommittableError);
    const issues = (error as RecordNotCommittableError).issues;
    expect(issues).toContain(
      `Extra: A row references reference standard '${STD_MISSING}', which could not be loaded. Reopen the record and re-select it.`,
    );
    expect(issues.every((issue) => issue.startsWith('Extra: '))).toBe(true);
    expect((await calibrationRecordService.getRecordById(recordId))!.status).toBe('draft');
  });

  it('refuses when no direction is ticked', async () => {
    const { recordId } = await setupDraft({ NOTE: 'nothing ticked' });
    const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
    expect(error).toBeInstanceOf(RecordNotCommittableError);
    expect((error as RecordNotCommittableError).issues).toEqual([
      "No direction is ticked. Tick at least one of: 'Tension performed', 'Compression performed', 'Extra direction performed'.",
    ]);
    const stored = store().get(`records/${recordId}`)!.data;
    expect(stored.status).toBe('draft');
    expect(stored.directions).toEqual(directionsData());
  });

  it('an issue in Compression is prefixed "Compression:" and Tension reports nothing', async () => {
    const directions = directionsData();
    directions.C = { ...directions.C, rows: [C_ROWS[0], { ...C_ROWS[1], M_R: null }, C_ROWS[2]] };
    const { recordId } = await setupDraft({ TENS: true, COMP: true }, directions);

    const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
    expect((error as RecordNotCommittableError).issues).toEqual([
      'Compression: Row 2, M_F: M_R has no value yet.',
      "Compression: Row 2, M_ERR: M_ERR has no value because its dependency 'M_F' does not have a value.",
      'Compression: Summary SUMMARY_FMAX: M_F is not filled in for every row yet.',
    ]);
  });

  it("uses the direction's own reporting unit, never the record-level one", async () => {
    const directions = directionsData();
    directions.T = { rows: T_ROWS };
    const { recordId } = await setupDraft({ TENS: true }, directions);
    await calibrationRecordService.updateDraftRecord(recordId, { reportUnit: 'kN' });

    const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
    const issues = (error as RecordNotCommittableError).issues;
    expect(issues).toContain('Tension: Row 1, M_F: REPORT_TO_N has no value yet.');
    expect(issues).toContain('Tension: Summary SUMMARY_RU: REPORT_TO_N has no value yet.');
    expect(issues.every((issue) => issue.startsWith('Tension: '))).toBe(true);
  });

  it('the environment and inspection gates still apply, before the direction issues', async () => {
    const directions = directionsData();
    directions.T = { rows: T_ROWS }; // no reporting unit, so Tension has issues too
    const { recordId } = await setupDraft({ TENS: true }, directions, {
      recordInputs: [...RECORD_INPUTS, { id: 'INSP', label: 'No cracks', type: 'checkbox', mustBeTicked: true }],
    });
    await calibrationRecordService.updateDraftRecord(recordId, { environment: [] });

    const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
    const issues = (error as RecordNotCommittableError).issues;
    expect(issues.slice(0, 2)).toEqual([
      "Environment: 'Round 1' has no temperature.",
      "Machine condition Abnormal: 'No cracks' is not ticked. This record cannot be committed.",
    ]);
    expect(issues.length).toBeGreaterThan(2);
    expect(issues.slice(2).every((issue) => issue.startsWith('Tension: '))).toBe(true);
  });

  it('a Job correction made after the draft reaches every direction without an override', async () => {
    const { recordId } = await setupDraft({ TENS: true, COMP: true });
    const job = store().get(`jobs/${JOB_ID}`)!;
    job.data.equipment[0].resolution = '0.002';
    await calibrationRecordService.commitRecord(recordId, 'tech1');

    const record = await calibrationRecordService.getRecordById(recordId);
    expect(record!.directions!.T.uucResolution).toBe('0.002');
    expect(record!.directions!.T.summary!.UR).toBe(0.002);
    // Compression's own override is untouched by the Job.
    expect(record!.directions!.C.uucResolution).toBe('0.5');
    expect(record!.contextSnapshot.item.resolution).toBe('0.002');
  });
});

// ── Revision ────────────────────────────────────────────────────────────────

describe('createRevision — directions', () => {
  it("copies each direction's rows, reporting unit and real UUC overrides; drops summary and conversion snapshots", async () => {
    const { recordId } = await setupDraft({ TENS: true, COMP: true });
    await calibrationRecordService.commitRecord(recordId, 'tech1');

    const revisionId = await calibrationRecordService.createRevision(recordId, 'typo in a reading', 'tech1');
    const revision = await calibrationRecordService.getRecordById(revisionId);
    expect(revision!.status).toBe('draft');
    expect(revision!.rows).toEqual([]);
    expect(revision!.summary).toEqual({});
    expect(revision!.directions).toEqual({
      // Tension used the Job's values ('0.001' kN, frozen on the original's
      // contextSnapshot), so nothing is copied: the revision follows the Job.
      T: { rows: T_EVALUATED, reportUnit: 'kN' },
      // Compression's values differ from the Job's: real overrides, copied.
      C: { rows: C_EVALUATED, reportUnit: 'N', uucResolution: '0.5', uucUnit: 'N' },
    });
    expect(undefinedPaths(store().get(`records/${revisionId}`)!.data)).toEqual([]);
  });

  it('a Job correction made after the commit reaches the revision of a direction without an override (owner ruling)', async () => {
    const { recordId } = await setupDraft({ TENS: true, COMP: true });
    await calibrationRecordService.commitRecord(recordId, 'tech1');

    // The Job item's resolution was wrong; it is corrected, then the record is revised.
    store().get(`jobs/${JOB_ID}`)!.data.equipment[0].resolution = '0.002';
    const revisionId = await calibrationRecordService.createRevision(recordId, 'wrong resolution on the Job', 'tech1');
    await calibrationRecordService.commitRecord(revisionId, 'tech1');

    const revision = await calibrationRecordService.getRecordById(revisionId);
    expect(revision!.status).toBe('committed');
    expect(revision!.directions!.T.uucResolution).toBe('0.002');
    expect(revision!.directions!.T.summary!.UR).toBe(0.002);
    expect(revision!.directions!.C.uucResolution).toBe('0.5');
    expect(revision!.directions!.C.summary!.UR).toBe(0.5);
  });

  it('an override equal to the Job value at commit is indistinguishable from it, so it is not copied', async () => {
    const directions = directionsData();
    directions.C = { ...directions.C, uucResolution: '0.001' }; // the Job's own value, typed as an override
    const { recordId } = await setupDraft({ TENS: true, COMP: true }, directions);
    await calibrationRecordService.commitRecord(recordId, 'tech1');

    const revisionId = await calibrationRecordService.createRevision(recordId, 'reason', 'tech1');
    const revision = await calibrationRecordService.getRecordById(revisionId);
    expect(Object.keys(revision!.directions!.C)).toEqual(['rows', 'reportUnit', 'uucUnit']);
    expect(revision!.directions!.C.uucUnit).toBe('N');
  });

  it('the copy is independent: editing the revision never reaches the original', async () => {
    const { recordId } = await setupDraft({ TENS: true });
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const revisionId = await calibrationRecordService.createRevision(recordId, 'reason', 'tech1');

    const original = store().get(`records/${recordId}`)!.data;
    const copied = store().get(`records/${revisionId}`)!.data;
    expect(copied.directions.T.rows[0]).not.toBe(original.directions.T.rows[0]);

    await calibrationRecordService.updateDraftRecord(revisionId, { directions: { T: { rows: [{ M_NOM: 7 }] } } });
    expect((await calibrationRecordService.getRecordById(recordId))!.directions!.T.rows).toEqual(T_EVALUATED);
  });

  it('a field the direction does not have is left out of the copy (no undefined written)', async () => {
    const { recordId } = await setupDraft({ TENS: true, COMP: true });
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const entry = store().get(`records/${recordId}`)!;
    const { reportUnit: _ru, ...compressionWithoutUnit } = entry.data.directions.C;
    entry.data.directions = { ...entry.data.directions, C: compressionWithoutUnit };

    const revisionId = await calibrationRecordService.createRevision(recordId, 'reason', 'tech1');
    const stored = store().get(`records/${revisionId}`)!.data;
    expect(Object.keys(stored.directions.T)).toEqual(['rows', 'reportUnit']);
    expect(Object.keys(stored.directions.C)).toEqual(['rows', 'uucResolution', 'uucUnit']);
    expect(undefinedPaths(stored)).toEqual([]);
  });
});
