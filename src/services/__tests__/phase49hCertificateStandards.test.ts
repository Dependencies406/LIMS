/**
 * phase49hCertificateStandards.test.ts
 *
 * Phase 49H Task 1 (the GATE): the data the certificate's Reference Standards
 * table will print, pinned before any screen work.
 *   a. toStandardSnapshot freezes equipmentName / traceability; formulas see nothing new
 *   b. certificateStandardsList: thermometer first, one line per device, ranges
 *      joined smallest first (same unit only), repeated range once, "-" for blanks
 *   c. commitRecord: H2 (no instrument = refused), a missing instrument is
 *      refused, the instrument is frozen, a changed pick fails closed
 *   d. the record converters carry environmentInstrumentId / environmentInstrument
 *   e. createRevision copies the pick, not the frozen instrument
 *
 * Same fake Firestore and fixture shape as phase49g2DirectionInputs.test.ts.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type {
  ConversionEquation,
  EquipmentRecord,
  EnvironmentInstrumentSnapshot,
  RecordInputField,
  RecorderTemplate,
  ReferenceStandardSnapshot,
} from '../../types';

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return createFakeFirestore();
});

import * as firebaseMock from '../firebase';
import { calibrationRecordService, RecordNotCommittableError } from '../calibrationRecordService';
import { recorderTemplateService } from '../recorderTemplateService';
import { buildStandardVariables, toStandardSnapshot } from '../referenceStandardVariables';
import { certificateStandardsList } from '../certificateStandards';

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

function equipment(overrides: Partial<EquipmentRecord> = {}): EquipmentRecord {
  return {
    id: 'CAL-FRC-003',
    name: 'Load cell 200 kN',
    category: 'FRC',
    manufacturer: 'Acme',
    model: 'LC-200',
    serialNumber: 'SN-003',
    location: 'Lab A',
    status: 'active',
    custodian: 'tech@lab.test',
    authorizedUsers: [],
    requiresCalibration: true,
    externalProvider: false,
    isReferenceStandard: true,
    registrationDate: '2025-01-01',
    lastCalibrationDate: '2026-01-15',
    nextCalibrationDate: '2027-01-15',
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'admin1',
    ...overrides,
  };
}

function equation(overrides: Partial<ConversionEquation> = {}): ConversionEquation {
  return {
    id: 'eq-20-200',
    name: '20-200 kN',
    inputUnit: 'mV/V',
    outputUnit: 'kN',
    degree: 1,
    coefficients: [10, 0].map((value) => ({ value, inputMode: 'decimal', raw: String(value) })),
    divisor: 1,
    rangeMin: 20,
    rangeMax: 200,
    ...overrides,
  } as ConversionEquation;
}

function snap(overrides: Partial<ReferenceStandardSnapshot> = {}): ReferenceStandardSnapshot {
  return {
    equipmentId: 'CAL-FRC-003',
    equationId: 'eq-20-200',
    displayName: 'Load cell 200 kN — 20-200 kN',
    equipmentName: 'Load cell 200 kN',
    equipmentCode: 'CAL-FRC-003',
    coefficients: [0, 10],
    inputUnit: 'mV/V',
    outputUnit: 'kN',
    rangeMin: 20,
    rangeMax: 200,
    serialNumber: 'SN-003',
    dueDate: new Date('2027-01-15'),
    traceability: 'NIMT',
    capturedAt: new Date(),
    ...overrides,
  };
}

function instrument(overrides: Partial<EnvironmentInstrumentSnapshot> = {}): EnvironmentInstrumentSnapshot {
  return {
    equipmentId: 'CAL-TMP-001',
    name: 'Digital thermometer',
    capacity: '0-50 °C',
    serialNumber: 'TMP-SN-1',
    dueDate: new Date('2027-03-01'),
    traceability: 'NIMT',
    capturedAt: new Date(),
    ...overrides,
  };
}

// ── a. toStandardSnapshot ───────────────────────────────────────────────────

describe('a. toStandardSnapshot — equipmentName and traceability', () => {
  it('copies equipment.name to equipmentName and equipment.traceability to traceability', () => {
    const result = toStandardSnapshot(equipment({ traceability: 'NIMT' }), equation());
    expect(result.equipmentName).toBe('Load cell 200 kN');
    expect(result.traceability).toBe('NIMT');
    expect(result.displayName).toBe('Load cell 200 kN — 20-200 kN');
  });

  it('no traceability on the equipment: the key is absent, not ""', () => {
    expect(toStandardSnapshot(equipment(), equation())).not.toHaveProperty('traceability');
    expect(toStandardSnapshot(equipment({ traceability: '' }), equation())).not.toHaveProperty('traceability');
    expect(toStandardSnapshot(equipment({ traceability: '   ' }), equation())).not.toHaveProperty('traceability');
  });

  it('buildStandardVariables is unchanged by the new fields', () => {
    const withFields = toStandardSnapshot(equipment({ traceability: 'NIMT' }), equation());
    const { equipmentName: _n, traceability: _t, ...without } = withFields;
    expect(buildStandardVariables(withFields)).toEqual(buildStandardVariables(without));
    expect(Object.keys(buildStandardVariables(withFields)).some((k) => /NAME|TRACE/i.test(k))).toBe(false);
  });
});

// ── b. certificateStandardsList ─────────────────────────────────────────────

describe('b. certificateStandardsList', () => {
  it('puts the thermometer first, with its Capacity as the range', () => {
    const lines = certificateStandardsList({
      environmentInstrument: instrument(),
      standardSnapshots: { 'CAL-FRC-003::eq-20-200': snap() },
    });
    expect(lines).toEqual([
      {
        equipmentId: 'CAL-TMP-001',
        name: 'Digital thermometer',
        calibratedRange: '0-50 °C',
        serialNumber: 'TMP-SN-1',
        dueDate: new Date('2027-03-01'),
        traceability: 'NIMT',
      },
      {
        equipmentId: 'CAL-FRC-003',
        name: 'Load cell 200 kN',
        calibratedRange: '20–200 kN',
        serialNumber: 'SN-003',
        dueDate: new Date('2027-01-15'),
        traceability: 'NIMT',
      },
    ]);
  });

  it('a thermometer with blank capacity, serial and traceability shows "-" for each', () => {
    const [line] = certificateStandardsList({
      environmentInstrument: instrument({ capacity: undefined, serialNumber: '', traceability: undefined, dueDate: undefined }),
    });
    expect(line).toEqual({
      equipmentId: 'CAL-TMP-001',
      name: 'Digital thermometer',
      calibratedRange: '-',
      serialNumber: '-',
      traceability: '-',
    });
  });

  it('one device used with two equations is ONE line, ranges smallest first (keys in reverse order)', () => {
    const lines = certificateStandardsList({
      standardSnapshots: {
        'CAL-FRC-003::eq-b': snap({ equationId: 'eq-b', rangeMin: 20, rangeMax: 200 }),
        'CAL-FRC-003::eq-a': snap({ equationId: 'eq-a', rangeMin: 2, rangeMax: 20 }),
      },
    });
    expect(lines).toHaveLength(1);
    expect(lines[0].calibratedRange).toBe('2–20 kN, 20–200 kN');
  });

  it('sorts smallest first even when the equation ids are in the other order', () => {
    const lines = certificateStandardsList({
      standardSnapshots: {
        'CAL-FRC-003::eq-a': snap({ equationId: 'eq-a', rangeMin: 20, rangeMax: 200 }),
        'CAL-FRC-003::eq-b': snap({ equationId: 'eq-b', rangeMin: 2, rangeMax: 20 }),
      },
    });
    expect(lines[0].calibratedRange).toBe('2–20 kN, 20–200 kN');
  });

  it('the same range text twice for one device prints once', () => {
    const lines = certificateStandardsList({
      standardSnapshots: {
        'CAL-FRC-003::eq-tension': snap({ equationId: 'eq-tension', rangeMin: 0, rangeMax: 200 }),
        'CAL-FRC-003::eq-compression': snap({ equationId: 'eq-compression', rangeMin: 0, rangeMax: 200 }),
      },
    });
    expect(lines[0].calibratedRange).toBe('0–200 kN');
  });

  it('ranges in different units keep the order of the equation ids', () => {
    const lines = certificateStandardsList({
      standardSnapshots: {
        'CAL-FRC-003::eq-b': snap({ equationId: 'eq-b', rangeMin: 200, rangeMax: 2000, outputUnit: 'N' }),
        'CAL-FRC-003::eq-a': snap({ equationId: 'eq-a', rangeMin: 20, rangeMax: 200, outputUnit: 'kN' }),
      },
    });
    expect(lines[0].calibratedRange).toBe('20–200 kN, 200–2000 N');
  });

  it('two devices are sorted by equipment id', () => {
    const lines = certificateStandardsList({
      standardSnapshots: {
        'CAL-FRC-004::eq-1': snap({ equipmentId: 'CAL-FRC-004', equationId: 'eq-1', equipmentName: 'Load cell 2' }),
        'CAL-FRC-003::eq-1': snap({ equipmentId: 'CAL-FRC-003', equationId: 'eq-1' }),
      },
    });
    expect(lines.map((line) => line.equipmentId)).toEqual(['CAL-FRC-003', 'CAL-FRC-004']);
  });

  it('an equation without rangeMin or rangeMax is skipped; no range at all is "-"', () => {
    const partial = certificateStandardsList({
      standardSnapshots: {
        'CAL-FRC-003::eq-a': snap({ equationId: 'eq-a', rangeMin: undefined, rangeMax: 20 }),
        'CAL-FRC-003::eq-b': snap({ equationId: 'eq-b', rangeMin: 20, rangeMax: 200 }),
      },
    });
    expect(partial[0].calibratedRange).toBe('20–200 kN');

    const none = certificateStandardsList({
      standardSnapshots: {
        'CAL-FRC-003::eq-a': snap({ equationId: 'eq-a', rangeMin: 2, rangeMax: undefined }),
      },
    });
    expect(none[0].calibratedRange).toBe('-');
  });

  it('a snapshot without equipmentName (pre-49H) falls back to displayName; blanks are "-"', () => {
    const [line] = certificateStandardsList({
      standardSnapshots: {
        'CAL-FRC-003::eq-1': snap({ equipmentName: undefined, traceability: undefined, serialNumber: undefined }),
      },
    });
    expect(line.name).toBe('Load cell 200 kN — 20-200 kN');
    expect(line.traceability).toBe('-');
    expect(line.serialNumber).toBe('-');
  });

  it('a record with no thermometer and no standards gives []', () => {
    expect(certificateStandardsList({})).toEqual([]);
    expect(certificateStandardsList({ standardSnapshots: {} })).toEqual([]);
  });
});

// ── c–e. Firestore paths ────────────────────────────────────────────────────

const JOB_ID = 'job1';
const ITEM_ID = 'item1';
const EQTYPE_ID = 'eqtype1';
const STD_EQUIP = 'CAL-FRC-003';
const STD_EQUATION = 'eq-20-200';
const STD_KEY = `${STD_EQUIP}::${STD_EQUATION}`;
const TMP_ID = 'CAL-TMP-001';

const RECORD_INPUTS: RecordInputField[] = [{ id: 'ENV', label: 'Temperature recorded', type: 'checkbox' }];

/**
 * One round, required only when ENV is ticked: with ENV unticked the record
 * has NO required round. (A published template always has roundCount >= 1 —
 * verifyTemplate refuses 0 — so "no rounds" is reached this way.)
 */
function templateInput(): Omit<RecorderTemplate, 'id' | 'status' | 'version' | 'createdAt' | 'updatedAt'> {
  return {
    name: 'Certificate standards test',
    equipmentTypeId: EQTYPE_ID,
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: {
      parts: ['CSL'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never',
    },
    sections: [
      {
        id: 'M',
        label: 'Measurement',
        order: 0,
        columns: [
          { id: 'STDSEL', label: 'Standard', order: 0, type: 'standard' },
          { id: 'R', label: 'Reading', order: 1, type: 'number' },
          { id: 'F', label: 'Force', order: 2, type: 'formula', expression: 'STD_C1 * M_R' },
        ],
      },
    ],
    summaryFields: [],
    customFunctions: [],
    recordInputs: RECORD_INPUTS,
    environmentRounds: [{ label: 'Start', requiredWhen: ['ENV'] }],
    createdBy: 'u1',
    updatedBy: 'u1',
  } as any;
}

function seedJob() {
  store().set(`jobs/${JOB_ID}`, {
    data: {
      jobId: JOB_ID,
      title: 'Certificate Standards Job',
      customerName: 'Acme Labs',
      startDate: '2026-01-01',
      assignedStaff: 'Tech One', // Phase 54A (owner pre-approval 2026-10-20)
      equipment: [
        {
          id: ITEM_ID,
          name: 'Compression Testing Machine',
          manufacturer: 'Acme',
          model: 'X100',
          serialNumber: 'SN-1',
          resolution: '0.01',
          unit: 'kN',
          certificateNumber: 'CERT-TEST-001',
          calibrationDate: '2026-10-01',
          equipmentTypeId: EQTYPE_ID,
        },
      ],
    },
    version: 0,
  });
}

function seedStandard() {
  store().set(`equipmentControl/${STD_EQUIP}`, {
    data: {
      name: 'Load cell 200 kN',
      category: 'FRC',
      serialNumber: 'SN-003',
      isReferenceStandard: true,
      status: 'active',
      traceability: 'NIMT',
      lastCalibrationDate: '2026-01-15',
      nextCalibrationDate: '2027-01-15',
    },
    version: 0,
  });
  store().set(`equipmentControl/${STD_EQUIP}/conversionEquations/${STD_EQUATION}`, {
    data: {
      name: '20-200 kN',
      inputUnit: 'mV/V',
      outputUnit: 'kN',
      degree: 1,
      coefficients: [10, 0].map((value) => ({ value, inputMode: 'decimal', raw: String(value) })),
      divisor: 1,
      rangeMin: 20,
      rangeMax: 200,
      createdAt: new Date('2026-01-15'),
    },
    version: 0,
  });
}

function seedThermometer() {
  store().set(`equipmentControl/${TMP_ID}`, {
    data: {
      name: 'Digital thermometer',
      category: 'TMP',
      serialNumber: 'TMP-SN-1',
      status: 'active',
      capacity: '0-50 °C',
      traceability: 'NIMT',
      lastCalibrationDate: '2026-03-01',
      nextCalibrationDate: '2027-03-01',
    },
    version: 0,
  });
}

async function setupDraft(options: { envTicked: boolean; instrumentId?: string }): Promise<string> {
  seedJob();
  seedStandard();
  seedThermometer();
  const templateId = await recorderTemplateService.createTemplate(templateInput() as any);
  await recorderTemplateService.publishTemplate(templateId, 'admin1');
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  await calibrationRecordService.updateDraftRecord(recordId, {
    rows: [{ M_STDSEL: STD_KEY, M_R: 5 }],
    environment: options.envTicked ? [{ roundIndex: 1, temperatureC: 21.5 }] : [],
    recordInputs: { ENV: options.envTicked },
    ...(options.instrumentId !== undefined ? { environmentInstrumentId: options.instrumentId } : {}),
  });
  return recordId;
}

async function commitIssues(recordId: string): Promise<string[]> {
  const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
  expect(error).toBeInstanceOf(RecordNotCommittableError);
  return (error as RecordNotCommittableError).issues;
}

describe('c. commitRecord — temperature instrument', () => {
  it('a required round and no instrument is refused with exactly the H2 issue', async () => {
    const recordId = await setupDraft({ envTicked: true });
    const issues = await commitIssues(recordId);
    expect(issues).toEqual(['Environment: Temperature instrument has not been selected.']);
    expect(store().get(`records/${recordId}`)!.data.status).toBe('draft');
  });

  it('a cleared pick ("") is the same as no pick', async () => {
    const recordId = await setupDraft({ envTicked: true, instrumentId: TMP_ID });
    await calibrationRecordService.updateDraftRecord(recordId, { environmentInstrumentId: '' });
    expect(await commitIssues(recordId)).toEqual(['Environment: Temperature instrument has not been selected.']);
  });

  it('an instrument that does not exist is refused', async () => {
    const recordId = await setupDraft({ envTicked: true, instrumentId: 'CAL-TMP-999' });
    expect(await commitIssues(recordId)).toEqual([
      'Environment: Temperature instrument CAL-TMP-999 was not found in Equipment Control.',
    ]);
  });

  it('an instrument that does not exist is refused even with no required round', async () => {
    const recordId = await setupDraft({ envTicked: false, instrumentId: 'CAL-TMP-999' });
    expect(await commitIssues(recordId)).toEqual([
      'Environment: Temperature instrument CAL-TMP-999 was not found in Equipment Control.',
    ]);
  });

  it('picked and present: the committed record freezes the instrument and the standards carry name/traceability', async () => {
    const recordId = await setupDraft({ envTicked: true, instrumentId: TMP_ID });
    await calibrationRecordService.commitRecord(recordId, 'tech1');

    const stored = store().get(`records/${recordId}`)!.data;
    expect(undefinedPaths(stored)).toEqual([]);
    expect(stored.status).toBe('committed');
    expect(stored.environmentInstrumentId).toBe(TMP_ID);

    const record = (await calibrationRecordService.getRecordById(recordId))!;
    expect(record.environmentInstrument).toEqual({
      equipmentId: TMP_ID,
      name: 'Digital thermometer',
      capacity: '0-50 °C',
      serialNumber: 'TMP-SN-1',
      calibrationDate: new Date('2026-03-01'),
      dueDate: new Date('2027-03-01'),
      traceability: 'NIMT',
      capturedAt: expect.any(Date),
    });
    expect(record.standardSnapshots![STD_KEY].equipmentName).toBe('Load cell 200 kN');
    expect(record.standardSnapshots![STD_KEY].traceability).toBe('NIMT');

    expect(certificateStandardsList(record)).toEqual([
      {
        equipmentId: TMP_ID,
        name: 'Digital thermometer',
        calibratedRange: '0-50 °C',
        serialNumber: 'TMP-SN-1',
        dueDate: new Date('2027-03-01'),
        traceability: 'NIMT',
      },
      {
        equipmentId: STD_EQUIP,
        name: 'Load cell 200 kN',
        calibratedRange: '20–200 kN',
        serialNumber: 'SN-003',
        dueDate: new Date('2027-01-15'),
        traceability: 'NIMT',
      },
    ]);
  });

  it('no required round and no pick: H2 does not apply, and no instrument is written', async () => {
    const recordId = await setupDraft({ envTicked: false });
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const stored = store().get(`records/${recordId}`)!.data;
    expect(stored.status).toBe('committed');
    expect(stored).not.toHaveProperty('environmentInstrument');
    expect(stored).not.toHaveProperty('environmentInstrumentId');
  });

  it('a pick changed after the pre-read is refused (fails closed)', async () => {
    const recordId = await setupDraft({ envTicked: true, instrumentId: TMP_ID });
    store().set('equipmentControl/CAL-TMP-002', {
      data: { name: 'Second thermometer', category: 'TMP', serialNumber: 'TMP-SN-2', status: 'active' },
      version: 0,
    });

    // The equipment read is the pre-read for the instrument; change the pick
    // right after it, before the transaction re-reads the record.
    const { equipmentControlService } = await import('../equipmentControlService');
    const realGet = equipmentControlService.getEquipmentById.bind(equipmentControlService);
    const spy = vi.spyOn(equipmentControlService, 'getEquipmentById').mockImplementation(async (id: string) => {
      const result = await realGet(id);
      if (id === TMP_ID) {
        const entry = store().get(`records/${recordId}`)!;
        store().set(`records/${recordId}`, {
          data: { ...entry.data, environmentInstrumentId: 'CAL-TMP-002' },
          version: entry.version + 1,
        });
      }
      return result;
    });

    try {
      const issues = await commitIssues(recordId);
      expect(issues).toEqual([
        'Environment: Temperature instrument changed while committing. Reopen the record and try again.',
      ]);
      expect(store().get(`records/${recordId}`)!.data.status).toBe('draft');
    } finally {
      spy.mockRestore();
    }
  });
});

describe('d. record converters — environmentInstrumentId / environmentInstrument', () => {
  it('round-trip, with dates read back as Date', async () => {
    const recordId = await setupDraft({ envTicked: true, instrumentId: TMP_ID });
    const draft = (await calibrationRecordService.getRecordById(recordId))!;
    expect(draft.environmentInstrumentId).toBe(TMP_ID);
    expect(draft.environmentInstrument).toBeUndefined();

    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const stored = store().get(`records/${recordId}`)!.data.environmentInstrument;
    expect(typeof stored.dueDate.toDate).toBe('function');
    expect(typeof stored.capturedAt.toDate).toBe('function');

    const committed = (await calibrationRecordService.getRecordById(recordId))!;
    expect(committed.environmentInstrument!.dueDate).toBeInstanceOf(Date);
    expect(committed.environmentInstrument!.calibrationDate).toBeInstanceOf(Date);
    expect(committed.environmentInstrument!.capturedAt).toBeInstanceOf(Date);
  });

  it('a record without them loads with both undefined', async () => {
    const recordId = await setupDraft({ envTicked: true });
    const record = (await calibrationRecordService.getRecordById(recordId))!;
    expect(record.environmentInstrumentId).toBeUndefined();
    expect(record.environmentInstrument).toBeUndefined();
  });
});

describe('e. createRevision', () => {
  it('copies environmentInstrumentId and does NOT copy environmentInstrument', async () => {
    const recordId = await setupDraft({ envTicked: true, instrumentId: TMP_ID });
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const revisionId = await calibrationRecordService.createRevision(recordId, 'Correction', 'tech1');

    const stored = store().get(`records/${revisionId}`)!.data;
    expect(stored.environmentInstrumentId).toBe(TMP_ID);
    expect(stored).not.toHaveProperty('environmentInstrument');

    const revision = (await calibrationRecordService.getRecordById(revisionId))!;
    expect(revision.environmentInstrumentId).toBe(TMP_ID);
    expect(revision.environmentInstrument).toBeUndefined();
  });
});
