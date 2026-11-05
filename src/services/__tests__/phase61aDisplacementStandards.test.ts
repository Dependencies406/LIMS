/**
 * phase61aDisplacementStandards.test.ts
 *
 * Phase 61A, for the Crosshead Displacement standards (CAL-DMN-001/002):
 *   - an equation may output mm: no "not a known force unit" warning, no
 *     newton factor (STD_TO_N stays null), force units unchanged
 *   - filterStandardOptionsByCategory: none = all (same order), else only the
 *     listed Equipment Control categories
 *   - RecorderTemplate.standardCategories survives every template converter;
 *     an old document loads with []; a record revision pins the same version
 *   - toStandardSnapshot / toEnvironmentInstrumentSnapshot freeze the
 *     manufacturer only when typed, and nothing else changes
 *
 * Uses the same fake Firestore, seeded the same way, as phase49dRecordInputs.test.ts.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type {
  CalibrationRecord,
  ConversionEquation,
  EquipmentRecord,
  RecorderTemplate,
} from '../../types';

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return createFakeFirestore();
});

import * as firebaseMock from '../firebase';
import { calibrationRecordService } from '../calibrationRecordService';
import { recorderTemplateService } from '../recorderTemplateService';
import { FORCE_UNITS, LENGTH_UNITS, forceUnitToNewtons, isLengthUnit } from '../forceUnits';
import {
  buildStandardVariables,
  checkOutputUnitRecognised,
  equationToStandardSource,
  toStandardSnapshot,
} from '../referenceStandardVariables';
import { filterStandardOptionsByCategory, type StandardOption } from '../referenceStandardOptions';
import { toEnvironmentInstrumentSnapshot } from '../certificateStandards';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

beforeEach(() => {
  store().clear();
});

// -- Fixtures ----------------------------------------------------------------

function equipment(overrides: Partial<EquipmentRecord> = {}): EquipmentRecord {
  return {
    id: 'CAL-DMN-002',
    name: 'Length gauge',
    category: 'DMN',
    manufacturer: 'Heidenhain',
    model: 'CT 6002',
    serialNumber: '329 352-02',
    location: 'Lab A',
    status: 'active',
    custodian: 'tech@lab.test',
    authorizedUsers: [],
    requiresCalibration: true,
    externalProvider: false,
    isReferenceStandard: true,
    registrationDate: '2025-01-01',
    lastCalibrationDate: '2025-03-25',
    nextCalibrationDate: '2026-03-25',
    traceability: 'NIMT',
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'admin1',
    ...overrides,
  } as EquipmentRecord;
}

function equation(overrides: Partial<ConversionEquation> = {}): ConversionEquation {
  return {
    id: 'eq-mm',
    name: '0-60 mm',
    inputUnit: 'mm',
    outputUnit: 'mm',
    degree: 1,
    coefficients: [1, 0].map((value) => ({ value, inputMode: 'decimal', raw: String(value) })),
    divisor: 1,
    rangeMin: 0,
    rangeMax: 60,
    ...overrides,
  } as ConversionEquation;
}

function option(equipmentId: string, category: string): StandardOption {
  return {
    key: `${equipmentId}::eq`,
    label: equipmentId,
    equipment: equipment({ id: equipmentId, category }),
    equation: equation(),
    constants: {},
  };
}

function baseTemplate(overrides: Partial<RecorderTemplate> = {}): RecorderTemplate {
  return {
    id: 'tpl1',
    name: 'Standard categories test',
    equipmentTypeId: 'eqtype1',
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: {
      parts: ['CHD'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never',
    },
    sections: [
      { id: 'CAL', label: 'Calibration', order: 0, columns: [{ id: 'NOM', label: 'Nominal', order: 0, type: 'number' }] },
    ],
    summaryFields: [],
    customFunctions: [],
    standardCategories: ['DMN'],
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
  return input as any;
}

const JOB_ID = 'job1';
const ITEM_ID = 'item1';
const EQTYPE_ID = 'eqtype1';
const TMP_ID = 'CAL-TMP-001';

function seedJob(thermometer: Record<string, unknown> = {}) {
  store().set(`jobs/${JOB_ID}`, {
    data: {
      jobId: JOB_ID,
      title: 'Test Job',
      customerName: 'Acme Labs',
      assignedStaff: 'Tech One',
      receivedDate: '2026-01-01',
      startDate: '2026-01-01',
      equipment: [
        {
          id: ITEM_ID,
          name: 'Universal Testing Machine',
          manufacturer: 'Acme',
          model: 'X100',
          serialNumber: 'SN-1',
          resolution: '0.01',
          unit: 'mm',
          certificateNumber: 'CERT-TEST-001',
          calibrationDate: '2026-10-01',
          equipmentTypeId: EQTYPE_ID,
        },
      ],
    },
    version: 0,
  });
  store().set(`equipmentControl/${TMP_ID}`, {
    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active', ...thermometer },
    version: 0,
  });
}

async function committedRecord(thermometer: Record<string, unknown> = {}): Promise<string> {
  seedJob(thermometer);
  const templateId = await recorderTemplateService.createTemplate(templateInput());
  await recorderTemplateService.publishTemplate(templateId, 'admin1');
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  await calibrationRecordService.updateDraftRecord(recordId, {
    rows: [{ CAL_NOM: 25 }] as CalibrationRecord['rows'],
    environment: [{ roundIndex: 1, temperatureC: 26.4, relativeHumidity: 50 }],
    environmentInstrumentId: TMP_ID,
  });
  await calibrationRecordService.commitRecord(recordId, 'tech1');
  return recordId;
}

// -- Output unit mm ------------------------------------------------------------

describe('output unit mm', () => {
  it('checkOutputUnitRecognised: null for mm', () => {
    expect(checkOutputUnitRecognised({ displayName: 'CAL-DMN-002', outputUnit: 'mm' })).toBeNull();
  });

  it('checkOutputUnitRecognised: still warns for kg, with the old message', () => {
    expect(checkOutputUnitRecognised({ displayName: 'Old eq', outputUnit: 'kg' })).toEqual({
      kind: 'unit',
      message: 'Old eq has output unit "kg", which LIMS does not recognise. Values cannot be converted until this is corrected — choose an Output Unit from the list.',
    });
  });

  it('checkOutputUnitRecognised: force units still pass', () => {
    for (const unit of FORCE_UNITS) {
      expect(checkOutputUnitRecognised({ displayName: 'x', outputUnit: unit })).toBeNull();
    }
  });

  it('LENGTH_UNITS is mm only; isLengthUnit is exact', () => {
    expect(LENGTH_UNITS).toEqual(['mm']);
    expect(isLengthUnit('mm')).toBe(true);
    expect(isLengthUnit('MM')).toBe(false);
    expect(isLengthUnit('cm')).toBe(false);
    expect(isLengthUnit('N')).toBe(false);
  });

  it('the newton table is unchanged and has no mm', () => {
    expect(FORCE_UNITS).toEqual(['N', 'kN', 'kgF', 'gF']);
    expect(forceUnitToNewtons('mm')).toBeNull();
    expect(forceUnitToNewtons('N')).toBe(1);
    expect(forceUnitToNewtons('kN')).toBe(1000);
  });

  it('STD_TO_N is null for an mm standard and unchanged for N / kN', () => {
    expect(buildStandardVariables(equationToStandardSource(equation())).STD_TO_N).toBeNull();
    expect(buildStandardVariables(equationToStandardSource(equation({ outputUnit: 'N' }))).STD_TO_N).toBe(1);
    expect(buildStandardVariables(equationToStandardSource(equation({ outputUnit: 'kN' }))).STD_TO_N).toBe(1000);
  });

  it('an mm standard still resolves its coefficients (C1 = 1)', () => {
    const vars = buildStandardVariables(equationToStandardSource(equation()));
    expect(vars.STD_C0).toBe(0);
    expect(vars.STD_C1).toBe(1);
  });
});

// -- filterStandardOptionsByCategory -------------------------------------------

describe('filterStandardOptionsByCategory', () => {
  const OPTIONS = [
    option('CAL-FRC-003', 'FRC'),
    option('CAL-DMN-001', 'DMN'),
    option('CAL-FRC-004', 'FRC'),
    option('CAL-DMN-002', 'DMN'),
  ];

  it('undefined returns every option, same order', () => {
    expect(filterStandardOptionsByCategory(OPTIONS, undefined)).toEqual(OPTIONS);
  });

  it('[] returns every option, same order', () => {
    expect(filterStandardOptionsByCategory(OPTIONS, [])).toEqual(OPTIONS);
  });

  it("['DMN'] keeps DMN only, in order", () => {
    expect(filterStandardOptionsByCategory(OPTIONS, ['DMN']).map((o) => o.key)).toEqual([
      'CAL-DMN-001::eq',
      'CAL-DMN-002::eq',
    ]);
  });

  it("['FRC'] keeps FRC only, in order", () => {
    expect(filterStandardOptionsByCategory(OPTIONS, ['FRC']).map((o) => o.key)).toEqual([
      'CAL-FRC-003::eq',
      'CAL-FRC-004::eq',
    ]);
  });

  it('a category with no equipment gives an empty list', () => {
    expect(filterStandardOptionsByCategory(OPTIONS, ['PRS'])).toEqual([]);
  });

  it('does not change the input list', () => {
    const before = OPTIONS.map((o) => o.key);
    filterStandardOptionsByCategory(OPTIONS, ['DMN']);
    expect(OPTIONS.map((o) => o.key)).toEqual(before);
  });
});

// -- standardCategories through the template converters ----------------------

describe('standardCategories - template converters', () => {
  it('round-trips through createTemplate / getTemplateById', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput());
    expect((await recorderTemplateService.getTemplateById(id))!.standardCategories).toEqual(['DMN']);
  });

  it('round-trips through updateTemplate, including back to []', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput({ standardCategories: [] }));
    await recorderTemplateService.updateTemplate(id, { standardCategories: ['DMN', 'FRC'] });
    expect((await recorderTemplateService.getTemplateById(id))!.standardCategories).toEqual(['DMN', 'FRC']);
    await recorderTemplateService.updateTemplate(id, { standardCategories: [] });
    expect((await recorderTemplateService.getTemplateById(id))!.standardCategories).toEqual([]);
  });

  it('updateTemplate without standardCategories leaves them untouched', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput());
    await recorderTemplateService.updateTemplate(id, { name: 'Renamed' });
    expect((await recorderTemplateService.getTemplateById(id))!.standardCategories).toEqual(['DMN']);
  });

  it('is frozen into the published version snapshot', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput());
    await recorderTemplateService.publishTemplate(id, 'admin1');
    const version = await recorderTemplateService.getVersion(id, 1);
    expect(version!.snapshot.standardCategories).toEqual(['DMN']);
  });

  it('a template created without the field stores and loads []', async () => {
    const { standardCategories: _sc, ...withoutKey } = templateInput();
    const id = await recorderTemplateService.createTemplate(withoutKey);
    expect(store().get(`recorderTemplates/${id}`)!.data.standardCategories).toEqual([]);
    expect((await recorderTemplateService.getTemplateById(id))!.standardCategories).toEqual([]);
  });

  it('a template document written before 61A (no key) loads with []', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput());
    const entry = store().get(`recorderTemplates/${id}`)!;
    const { standardCategories: _sc, ...oldData } = entry.data;
    store().set(`recorderTemplates/${id}`, { data: oldData, version: entry.version });

    const loaded = await recorderTemplateService.getTemplateById(id);
    expect(loaded!.standardCategories).toEqual([]);
    expect(loaded!.sections).toEqual(baseTemplate().sections);
  });

  it('a record revision pins the same version, so its snapshot keeps the categories', async () => {
    const recordId = await committedRecord();
    const original = (await calibrationRecordService.getRecordById(recordId))!;
    const revisionId = await calibrationRecordService.createRevision(recordId, 'typo', 'tech1');
    const revision = (await calibrationRecordService.getRecordById(revisionId))!;

    expect(revision.templateId).toBe(original.templateId);
    expect(revision.templateVersion).toBe(original.templateVersion);
    const pinned = await recorderTemplateService.getVersion(revision.templateId, revision.templateVersion);
    expect(pinned!.snapshot.standardCategories).toEqual(['DMN']);
  });
});

// -- Manufacturer frozen at commit ---------------------------------------------

/** Every key and value except capturedAt, which is the capture moment. */
function withoutCapturedAt<T extends { capturedAt: Date }>(snapshot: T): Omit<T, 'capturedAt'> {
  const { capturedAt: _c, ...rest } = snapshot;
  return rest;
}

describe('toStandardSnapshot - manufacturer', () => {
  it('present when typed (trimmed)', () => {
    expect(toStandardSnapshot(equipment({ manufacturer: '  Heidenhain ' }), equation()).manufacturer).toBe('Heidenhain');
  });

  it('key ABSENT when blank or whitespace', () => {
    expect(toStandardSnapshot(equipment({ manufacturer: '' }), equation())).not.toHaveProperty('manufacturer');
    expect(toStandardSnapshot(equipment({ manufacturer: '   ' }), equation())).not.toHaveProperty('manufacturer');
    expect(toStandardSnapshot(equipment({ manufacturer: undefined as unknown as string }), equation())).not.toHaveProperty('manufacturer');
  });

  it('every other key is identical to a snapshot without a manufacturer', () => {
    const withIt = withoutCapturedAt(toStandardSnapshot(equipment(), equation()));
    const without = withoutCapturedAt(toStandardSnapshot(equipment({ manufacturer: '' }), equation()));
    const { manufacturer, ...rest } = withIt;
    expect(manufacturer).toBe('Heidenhain');
    expect(rest).toEqual(without);
  });

  it('formulas see nothing new', () => {
    const withIt = toStandardSnapshot(equipment(), equation());
    const without = toStandardSnapshot(equipment({ manufacturer: '' }), equation());
    expect(buildStandardVariables(withIt)).toEqual(buildStandardVariables(without));
  });
});

describe('toEnvironmentInstrumentSnapshot - manufacturer', () => {
  const thermometer = (overrides: Partial<EquipmentRecord> = {}) =>
    equipment({ id: TMP_ID, name: 'Thermometer', category: 'TMP', manufacturer: 'Fluke', capacity: '0-50', ...overrides });

  it('present when typed (trimmed)', () => {
    expect(toEnvironmentInstrumentSnapshot(thermometer({ manufacturer: ' Fluke ' })).manufacturer).toBe('Fluke');
  });

  it('key ABSENT when blank or whitespace', () => {
    expect(toEnvironmentInstrumentSnapshot(thermometer({ manufacturer: '' }))).not.toHaveProperty('manufacturer');
    expect(toEnvironmentInstrumentSnapshot(thermometer({ manufacturer: '  ' }))).not.toHaveProperty('manufacturer');
  });

  it('every other key is identical to a snapshot without a manufacturer', () => {
    const { manufacturer, ...rest } = withoutCapturedAt(toEnvironmentInstrumentSnapshot(thermometer()));
    expect(manufacturer).toBe('Fluke');
    expect(rest).toEqual(withoutCapturedAt(toEnvironmentInstrumentSnapshot(thermometer({ manufacturer: '' }))));
  });
});

describe('commit and read-back keep the manufacturer', () => {
  it('the committed thermometer snapshot stores and reads back the manufacturer', async () => {
    const recordId = await committedRecord({ manufacturer: 'Fluke' });
    expect(store().get(`records/${recordId}`)!.data.environmentInstrument.manufacturer).toBe('Fluke');
    expect((await calibrationRecordService.getRecordById(recordId))!.environmentInstrument!.manufacturer).toBe('Fluke');
  });

  it('a thermometer without a manufacturer stores no key', async () => {
    const recordId = await committedRecord();
    expect(store().get(`records/${recordId}`)!.data.environmentInstrument).not.toHaveProperty('manufacturer');
  });

  it('a stored standard snapshot with a manufacturer reads back with it', async () => {
    const recordId = await committedRecord();
    const entry = store().get(`records/${recordId}`)!;
    const stored = { ...withoutCapturedAt(toStandardSnapshot(equipment(), equation())), capturedAt: new Date() };
    store().set(`records/${recordId}`, {
      data: { ...entry.data, standardSnapshots: { 'CAL-DMN-002::eq-mm': stored } },
      version: entry.version,
    });
    const record = (await calibrationRecordService.getRecordById(recordId))!;
    expect(record.standardSnapshots!['CAL-DMN-002::eq-mm'].manufacturer).toBe('Heidenhain');
  });
});
