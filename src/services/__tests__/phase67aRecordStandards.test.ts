/**
 * phase67aRecordStandards.test.ts
 *
 * Phase 67A: per-record standards (the stopwatch), on the real services over
 * the fake Firestore — the same fixture shape as phase49hCertificateStandards.
 *   a. validation of `recordStandards`
 *   b. toRecordStandardSnapshot (constants + manufacturer; {} when none)
 *   c. the template field survives create / Builder-style save / publish / import
 *   d. draft save keeps the pick; the converters round-trip it
 *   e. commit: refused without a pick, frozen with constants, fail-closed
 *   f. draft preview and createRevision (owner ruling R3)
 *   g. templates WITHOUT recordStandards (Force, Displacement): no new key anywhere
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { EquipmentRecord, RecorderTemplate, RecordStandardSetting } from '../../types';

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return createFakeFirestore();
});

import * as firebaseMock from '../firebase';
import { calibrationRecordService, RecordNotCommittableError } from '../calibrationRecordService';
import { recorderTemplateService } from '../recorderTemplateService';
import { verifyTemplate } from '../recorderTemplateValidation';
import { toEnvironmentInstrumentSnapshot, toRecordStandardSnapshot } from '../certificateStandards';
import { equipmentControlService } from '../equipmentControlService';
import { unitConversionRuleService } from '../unitConversionRuleService';
import { buildTemplateDocument } from '../../../scripts/importRecorderTemplate';
import { FORCE_TEMPLATE } from './fixtures/forceIso7500Template';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import { CROSSHEAD_TEMPLATE } from './fixtures/crossheadE2309Template';
import { CROSSHEAD_REV2_TEMPLATE } from './fixtures/crossheadE2309Rev2Template';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

beforeEach(() => {
  store().clear();
  vi.restoreAllMocks();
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

const STOPWATCH: RecordStandardSetting = { id: 'SW', label: 'Stopwatch', categories: ['ELC'] };

// ── a. Validation ───────────────────────────────────────────────────────────

function minimalTemplate(recordStandards?: RecordStandardSetting[]): RecorderTemplate {
  return {
    id: 't1',
    name: 'Validation',
    equipmentTypeId: 'eqtype1',
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['V'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [{ id: 'M', label: 'M', order: 0, columns: [{ id: 'R', label: 'Reading', order: 0, type: 'number' }] }],
    summaryFields: [],
    customFunctions: [],
    ...(recordStandards !== undefined ? { recordStandards } : {}),
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u1',
    updatedBy: 'u1',
  } as RecorderTemplate;
}

const messages = (template: RecorderTemplate) => verifyTemplate(template).map((issue) => issue.message);

describe('a. validation of recordStandards', () => {
  it('a valid entry, an absent field and an empty list pass', () => {
    expect(messages(minimalTemplate([STOPWATCH]))).toEqual([]);
    expect(messages(minimalTemplate())).toEqual([]);
    expect(messages(minimalTemplate([]))).toEqual([]);
  });

  it('a bad id is refused', () => {
    expect(messages(minimalTemplate([{ ...STOPWATCH, id: 'sw' }]))).toEqual([
      "Record standard id 'sw' must be uppercase letters/digits, starting with a letter (e.g. 'CAL', 'R1').",
    ]);
    expect(messages(minimalTemplate([{ ...STOPWATCH, id: '1SW' }]))).toHaveLength(1);
    expect(messages(minimalTemplate([{ ...STOPWATCH, id: 'S_W' }]))).toHaveLength(1);
  });

  it('a duplicate id is refused', () => {
    expect(messages(minimalTemplate([STOPWATCH, { ...STOPWATCH, label: 'Second' }]))).toEqual([
      "Record standard id 'SW' is used more than once.",
    ]);
  });

  it('an empty label is refused', () => {
    expect(messages(minimalTemplate([{ ...STOPWATCH, label: '   ' }]))).toEqual(["Record standard 'SW' has no label."]);
  });

  it('empty or blank categories are refused', () => {
    expect(messages(minimalTemplate([{ ...STOPWATCH, categories: [] }]))).toEqual([
      "Record standard 'SW' has no Equipment Control category.",
    ]);
    expect(messages(minimalTemplate([{ ...STOPWATCH, categories: ['  '] }]))).toEqual([
      "Record standard 'SW' has no Equipment Control category.",
    ]);
  });
});

// ── b. toRecordStandardSnapshot ─────────────────────────────────────────────

function elc(overrides: Partial<EquipmentRecord> = {}): EquipmentRecord {
  return {
    id: 'CAL-ELC-001',
    name: 'Digital stopwatch',
    category: 'ELC',
    manufacturer: 'Casio',
    model: 'HS-80TW',
    serialNumber: 'ELC-SN-1',
    location: 'Lab A',
    status: 'active',
    custodian: 'tech@lab.test',
    authorizedUsers: [],
    requiresCalibration: true,
    externalProvider: false,
    capacity: '0-10 h',
    traceability: 'NIMT',
    registrationDate: '2025-01-01',
    lastCalibrationDate: '2026-02-01',
    nextCalibrationDate: '2027-02-01',
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'admin1',
    ...overrides,
  };
}

describe('b. toRecordStandardSnapshot', () => {
  it('holds everything the thermometer snapshot holds, plus the constants', () => {
    const constants = { k1: 0.0000018, k2: 0.00336, k3: 0.01 };
    const result = toRecordStandardSnapshot(elc(), constants);
    const { capturedAt: _a, ...withoutTime } = result;
    const { capturedAt: _b, ...thermometerShape } = toEnvironmentInstrumentSnapshot(elc());
    expect(withoutTime).toEqual({ ...thermometerShape, constants });
    expect(result.manufacturer).toBe('Casio');
    expect(result.constants).not.toBe(constants); // a copy, not the caller's object
  });

  it('constants is {} when the equipment has none (owner ruling R2)', () => {
    expect(toRecordStandardSnapshot(elc(), {}).constants).toEqual({});
  });

  it('toEnvironmentInstrumentSnapshot is unchanged: no constants key', () => {
    expect(toEnvironmentInstrumentSnapshot(elc())).not.toHaveProperty('constants');
  });
});

// ── Firestore fixtures ──────────────────────────────────────────────────────

const JOB_ID = 'job1';
const ITEM_ID = 'item1';
const EQTYPE_ID = 'eqtype1';
const SW_ID = 'CAL-ELC-001';

function templateInput(recordStandards?: RecordStandardSetting[]) {
  return {
    name: 'Speed test',
    equipmentTypeId: EQTYPE_ID,
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['SPD'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [{ id: 'M', label: 'M', order: 0, columns: [{ id: 'R', label: 'Reading', order: 0, type: 'number' }] }],
    summaryFields: [],
    customFunctions: [],
    recordInputs: [{ id: 'ENV', label: 'Temperature recorded', type: 'checkbox' }],
    environmentRounds: [{ label: 'Start', requiredWhen: ['ENV'] }],
    ...(recordStandards !== undefined ? { recordStandards } : {}),
    createdBy: 'u1',
    updatedBy: 'u1',
  } as any;
}

function seedJob() {
  store().set(`jobs/${JOB_ID}`, {
    data: {
      jobId: JOB_ID,
      title: 'Speed Job',
      customerName: 'Acme Labs',
      startDate: '2026-01-01',
      assignedStaff: 'Tech One',
      equipment: [
        {
          id: ITEM_ID,
          name: 'Universal Testing Machine',
          serialNumber: 'SN-1',
          resolution: '0.01',
          unit: 'mm/min',
          certificateNumber: 'CERT-TEST-001',
          calibrationDate: '2026-10-01',
          equipmentTypeId: EQTYPE_ID,
        },
      ],
    },
    version: 0,
  });
}

function seedStopwatch(id = SW_ID, data: Record<string, unknown> = {}, constants: Record<string, number> = {}) {
  store().set(`equipmentControl/${id}`, {
    data: {
      name: 'Digital stopwatch',
      category: 'ELC',
      manufacturer: 'Casio',
      serialNumber: 'ELC-SN-1',
      status: 'active',
      capacity: '0-10 h',
      traceability: 'NIMT',
      lastCalibrationDate: '2026-02-01',
      nextCalibrationDate: '2027-02-01',
      ...data,
    },
    version: 0,
  });
  Object.entries(constants).forEach(([key, value], i) => {
    store().set(`equipmentControl/${id}/constants/${key}`, {
      data: { key, value, createdAt: new Date(2026, 0, 1, 0, 0, i) },
      version: 0,
    });
  });
}

const SW_CONSTANTS = { k1: 0.0000018, k2: 0.00336, k3: 0.01 };

async function setupDraft(options: { recordStandards?: RecordStandardSetting[]; pick?: string } = {}): Promise<string> {
  seedJob();
  const templateId = await recorderTemplateService.createTemplate(
    templateInput('recordStandards' in options ? options.recordStandards : [STOPWATCH]),
  );
  await recorderTemplateService.publishTemplate(templateId, 'admin1');
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  await calibrationRecordService.updateDraftRecord(recordId, {
    rows: [{ M_R: 5 }],
    environment: [],
    recordInputs: { ENV: false },
    ...(options.pick !== undefined ? { recordStandardIds: { SW: options.pick } } : {}),
  });
  return recordId;
}

async function commitIssues(recordId: string): Promise<string[]> {
  const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
  expect(error).toBeInstanceOf(RecordNotCommittableError);
  return (error as RecordNotCommittableError).issues;
}

// ── c. Persistence of the template field ────────────────────────────────────

describe('c. recordStandards survives every template path', () => {
  it('create, read, Builder-style save (draft without the key), publish', async () => {
    const templateId = await recorderTemplateService.createTemplate(templateInput([STOPWATCH]));
    expect(store().get(`recorderTemplates/${templateId}`)!.data.recordStandards).toEqual([STOPWATCH]);
    expect((await recorderTemplateService.getTemplateById(templateId))!.recordStandards).toEqual([STOPWATCH]);

    // The Builder sends its whole EditableTemplate draft, which has no recordStandards.
    const { recordStandards: _omit, ...builderDraft } = (await recorderTemplateService.getTemplateById(templateId))!;
    await recorderTemplateService.updateTemplate(templateId, { ...builderDraft, name: 'Renamed', updatedBy: 'admin1' } as any);
    expect(store().get(`recorderTemplates/${templateId}`)!.data.recordStandards).toEqual([STOPWATCH]);

    await recorderTemplateService.publishTemplate(templateId, 'admin1');
    expect(store().get(`recorderTemplateVersions/${templateId}_v1`)!.data.snapshot.recordStandards).toEqual([STOPWATCH]);
    expect((await recorderTemplateService.getVersion(templateId, 1))!.snapshot.recordStandards).toEqual([STOPWATCH]);
  });

  it('updateTemplate writes it when given', async () => {
    const templateId = await recorderTemplateService.createTemplate(templateInput());
    await recorderTemplateService.updateTemplate(templateId, { recordStandards: [STOPWATCH] });
    expect(store().get(`recorderTemplates/${templateId}`)!.data.recordStandards).toEqual([STOPWATCH]);
  });

  it('archive, restore and a second publish keep it', async () => {
    const templateId = await recorderTemplateService.createTemplate(templateInput([STOPWATCH]));
    await recorderTemplateService.publishTemplate(templateId, 'admin1');
    await recorderTemplateService.archiveTemplate(templateId, 'admin1');
    await recorderTemplateService.restoreTemplate(templateId, 'admin1');
    await recorderTemplateService.publishTemplate(templateId, 'admin1');
    expect(store().get(`recorderTemplates/${templateId}`)!.data.recordStandards).toEqual([STOPWATCH]);
    expect(store().get(`recorderTemplateVersions/${templateId}_v2`)!.data.snapshot.recordStandards).toEqual([STOPWATCH]);
  });

  it('the import script writes it', () => {
    const document = buildTemplateDocument({ ...minimalTemplate([STOPWATCH]) }, EQTYPE_ID, 'admin1', () => 'TS');
    expect(document.recordStandards).toEqual([STOPWATCH]);
  });
});

// ── d. Draft save ───────────────────────────────────────────────────────────

describe('d. draft save keeps the pick', () => {
  it('updateDraftRecord stores the map and getRecordById reads it back', async () => {
    seedStopwatch();
    const recordId = await setupDraft({ pick: SW_ID });
    expect(store().get(`records/${recordId}`)!.data.recordStandardIds).toEqual({ SW: SW_ID });
    const draft = (await calibrationRecordService.getRecordById(recordId))!;
    expect(draft.recordStandardIds).toEqual({ SW: SW_ID });
    expect(draft.recordStandardSnapshots).toBeUndefined();
  });

  it('a later save without the key leaves the stored pick alone', async () => {
    seedStopwatch();
    const recordId = await setupDraft({ pick: SW_ID });
    await calibrationRecordService.updateDraftRecord(recordId, { rows: [{ M_R: 6 }] });
    expect(store().get(`records/${recordId}`)!.data.recordStandardIds).toEqual({ SW: SW_ID });
  });

  it('a record without a pick reads back with both fields undefined', async () => {
    const recordId = await setupDraft();
    const draft = (await calibrationRecordService.getRecordById(recordId))!;
    expect(draft.recordStandardIds).toBeUndefined();
    expect(draft.recordStandardSnapshots).toBeUndefined();
  });
});

// ── e. Commit ───────────────────────────────────────────────────────────────

describe('e. commitRecord — per-record standards', () => {
  it('no pick: refused with exactly "Select the Stopwatch before committing."', async () => {
    const recordId = await setupDraft();
    expect(await commitIssues(recordId)).toEqual(['Select the Stopwatch before committing.']);
    expect(store().get(`records/${recordId}`)!.data.status).toBe('draft');
  });

  it('a cleared pick ("") is the same as no pick', async () => {
    seedStopwatch();
    const recordId = await setupDraft({ pick: SW_ID });
    await calibrationRecordService.updateDraftRecord(recordId, { recordStandardIds: { SW: '' } });
    expect(await commitIssues(recordId)).toEqual(['Select the Stopwatch before committing.']);
  });

  it('a pick that does not exist is refused', async () => {
    const recordId = await setupDraft({ pick: 'CAL-ELC-999' });
    expect(await commitIssues(recordId)).toEqual(['Stopwatch CAL-ELC-999 was not found in Equipment Control.']);
  });

  it('picked: commit freezes the snapshot with K1–K3 and the manufacturer', async () => {
    seedStopwatch(SW_ID, {}, SW_CONSTANTS);
    const recordId = await setupDraft({ pick: SW_ID });
    await calibrationRecordService.commitRecord(recordId, 'tech1');

    const stored = store().get(`records/${recordId}`)!.data;
    expect(undefinedPaths(stored)).toEqual([]);
    expect(stored.status).toBe('committed');
    expect(stored.recordStandardIds).toEqual({ SW: SW_ID });
    expect(typeof stored.recordStandardSnapshots.SW.dueDate.toDate).toBe('function');
    expect(typeof stored.recordStandardSnapshots.SW.capturedAt.toDate).toBe('function');

    const record = (await calibrationRecordService.getRecordById(recordId))!;
    expect(record.recordStandardSnapshots).toEqual({
      SW: {
        equipmentId: SW_ID,
        name: 'Digital stopwatch',
        capacity: '0-10 h',
        serialNumber: 'ELC-SN-1',
        calibrationDate: new Date('2026-02-01'),
        dueDate: new Date('2027-02-01'),
        traceability: 'NIMT',
        manufacturer: 'Casio',
        constants: SW_CONSTANTS,
        capturedAt: expect.any(Date),
      },
    });
  });

  it('an equipment with no constants commits with constants: {} (not blocked)', async () => {
    seedStopwatch();
    const recordId = await setupDraft({ pick: SW_ID });
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    expect(store().get(`records/${recordId}`)!.data.recordStandardSnapshots.SW.constants).toEqual({});
  });

  it('an overdue stopwatch is not refused (warn only, owner ruling 3)', async () => {
    seedStopwatch(SW_ID, { status: 'overdue', nextCalibrationDate: '2020-01-01' }, SW_CONSTANTS);
    const recordId = await setupDraft({ pick: SW_ID });
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    expect(store().get(`records/${recordId}`)!.data.status).toBe('committed');
  });

  it('a later edit to the equipment does not change the committed snapshot', async () => {
    seedStopwatch(SW_ID, {}, SW_CONSTANTS);
    const recordId = await setupDraft({ pick: SW_ID });
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    store().get(`equipmentControl/${SW_ID}`)!.data.name = 'Renamed';
    store().get(`equipmentControl/${SW_ID}/constants/k1`)!.data.value = 99;
    const record = (await calibrationRecordService.getRecordById(recordId))!;
    expect(record.recordStandardSnapshots!.SW.name).toBe('Digital stopwatch');
    expect(record.recordStandardSnapshots!.SW.constants.k1).toBe(0.0000018);
  });

  it('a pick changed after the pre-read is refused (fails closed)', async () => {
    seedStopwatch(SW_ID, {}, SW_CONSTANTS);
    seedStopwatch('CAL-ELC-002', { name: 'Second stopwatch' });
    const recordId = await setupDraft({ pick: SW_ID });

    // Change the pick right after the stopwatch's pre-read, before the
    // transaction re-reads the record.
    const realGet = equipmentControlService.getEquipmentById.bind(equipmentControlService);
    const spy = vi.spyOn(equipmentControlService, 'getEquipmentById').mockImplementation(async (id: string) => {
      const result = await realGet(id);
      if (id === SW_ID) {
        const entry = store().get(`records/${recordId}`)!;
        store().set(`records/${recordId}`, {
          data: { ...entry.data, recordStandardIds: { SW: 'CAL-ELC-002' } },
          version: entry.version + 1,
        });
      }
      return result;
    });

    try {
      expect(await commitIssues(recordId)).toEqual([
        'Stopwatch changed while committing. Reopen the record and try again.',
      ]);
      expect(store().get(`records/${recordId}`)!.data.status).toBe('draft');
      expect(store().get(`records/${recordId}`)!.data).not.toHaveProperty('recordStandardSnapshots');
    } finally {
      spy.mockRestore();
    }
  });

  it('a pick ADDED after the pre-read is refused too', async () => {
    seedStopwatch();
    const recordId = await setupDraft();
    // No pick at pre-read time. The conversion rule library is read after the
    // per-record standards' pre-read and before the transaction: add the pick there.
    const realGetAll = unitConversionRuleService.getAll.bind(unitConversionRuleService);
    const spy = vi.spyOn(unitConversionRuleService, 'getAll').mockImplementation(async () => {
      const rules = await realGetAll();
      const entry = store().get(`records/${recordId}`)!;
      store().set(`records/${recordId}`, {
        data: { ...entry.data, recordStandardIds: { SW: SW_ID } },
        version: entry.version + 1,
      });
      return rules;
    });
    try {
      expect(await commitIssues(recordId)).toEqual([
        'Stopwatch changed while committing. Reopen the record and try again.',
      ]);
    } finally {
      spy.mockRestore();
    }
  });

  it('a pick for an id the template does not declare is neither required nor frozen', async () => {
    seedStopwatch();
    seedJob();
    const templateId = await recorderTemplateService.createTemplate(templateInput([STOPWATCH]));
    await recorderTemplateService.publishTemplate(templateId, 'admin1');
    const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
    await calibrationRecordService.updateDraftRecord(recordId, {
      rows: [{ M_R: 5 }],
      recordInputs: { ENV: false },
      recordStandardIds: { SW: SW_ID, OTHER: SW_ID },
    });
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    expect(Object.keys(store().get(`records/${recordId}`)!.data.recordStandardSnapshots)).toEqual(['SW']);
  });
});

// ── f. Draft preview and revision ───────────────────────────────────────────

describe('f. draft preview and createRevision', () => {
  it('the preview gives the same refusal, and the snapshot when picked', async () => {
    seedStopwatch(SW_ID, {}, SW_CONSTANTS);
    const recordId = await setupDraft();
    const empty = await calibrationRecordService.buildDraftPreview((await calibrationRecordService.getRecordById(recordId))!);
    expect(empty.issues).toEqual(['Select the Stopwatch before committing.']);

    await calibrationRecordService.updateDraftRecord(recordId, { recordStandardIds: { SW: SW_ID } });
    const picked = await calibrationRecordService.buildDraftPreview((await calibrationRecordService.getRecordById(recordId))!);
    expect(picked.issues).toEqual([]);
    expect(picked.record.recordStandardSnapshots!.SW.constants).toEqual(SW_CONSTANTS);
  });

  it('a revision copies recordStandardIds and NOT the frozen snapshots (owner ruling R3)', async () => {
    seedStopwatch(SW_ID, {}, SW_CONSTANTS);
    const recordId = await setupDraft({ pick: SW_ID });
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const revisionId = await calibrationRecordService.createRevision(recordId, 'Correction', 'tech1');

    const stored = store().get(`records/${revisionId}`)!.data;
    expect(stored.recordStandardIds).toEqual({ SW: SW_ID });
    expect(stored).not.toHaveProperty('recordStandardSnapshots');
  });
});

// ── g. Templates without recordStandards ────────────────────────────────────

/** Every key templateToDocument wrote before 67A (createTemplate's own fields). */
const PRE_67A_TEMPLATE_KEYS = [
  'allowRowAdd', 'createdAt', 'createdBy', 'customFunctions', 'defaultRowCount', 'directionInputs', 'directions',
  'environmentRounds', 'equipmentTypeId', 'equipmentTypeIds', 'name', 'recordInputs', 'recordNumberFormat',
  'reportBlocks', 'roundCount', 'sections', 'standardCategories', 'status', 'summaryFields', 'updatedAt',
  'updatedBy', 'version',
];

const hasRecordStandardKey = (value: unknown) => JSON.stringify(value).includes('recordStandard');

describe('g. Force and Displacement templates: no new key', () => {
  const fixtures: Array<[string, RecorderTemplate]> = [
    ['Force (forceIso7500Template)', FORCE_TEMPLATE],
    ['Force Rev.3 (forceIso7500Rev3Template)', FORCE_REV3_TEMPLATE],
    ['Displacement (crossheadE2309Template)', CROSSHEAD_TEMPLATE],
    ['Displacement Rev.2 (crossheadE2309Rev2Template)', CROSSHEAD_REV2_TEMPLATE],
  ];

  for (const [name, fixture] of fixtures) {
    it(`${name}: the fixture has no recordStandards`, () => {
      expect(fixture).not.toHaveProperty('recordStandards');
    });

    it(`${name}: template document and published snapshot keep exactly the pre-67A keys`, async () => {
      const { description, ...input } = fixture as any;
      const templateId = await recorderTemplateService.createTemplate({ ...input, equipmentTypeId: EQTYPE_ID } as any);
      const stored = store().get(`recorderTemplates/${templateId}`)!.data;
      expect(Object.keys(stored).sort()).toEqual(PRE_67A_TEMPLATE_KEYS);
      expect(hasRecordStandardKey(stored)).toBe(false);

      // Adding the field changes nothing else: the document is the old one plus one key.
      const withField = await recorderTemplateService.createTemplate({ ...input, equipmentTypeId: EQTYPE_ID, recordStandards: [STOPWATCH] } as any);
      // createdAt/updatedAt are server-timestamp sentinels, one per write, so they are compared by key only.
      const { recordStandards, createdAt: _c1, updatedAt: _u1, ...rest } = store().get(`recorderTemplates/${withField}`)!.data;
      const { createdAt: _c2, updatedAt: _u2, ...storedRest } = stored;
      expect(recordStandards).toEqual([STOPWATCH]);
      expect(rest).toEqual(storedRest);

      await recorderTemplateService.publishTemplate(templateId, 'admin1').catch(() => undefined);
      const version = store().get(`recorderTemplateVersions/${templateId}_v1`);
      if (version) expect(hasRecordStandardKey(version.data.snapshot)).toBe(false);
      const read = (await recorderTemplateService.getTemplateById(templateId))!;
      expect(read).not.toHaveProperty('recordStandards');
    });

    it(`${name}: the import document has no new key`, () => {
      const document = buildTemplateDocument(fixture, EQTYPE_ID, 'admin1', () => 'TS');
      expect(hasRecordStandardKey(document)).toBe(false);
      const withField = buildTemplateDocument({ ...fixture, recordStandards: [STOPWATCH] }, EQTYPE_ID, 'admin1', () => 'TS');
      const { recordStandards: _r, ...rest } = withField;
      expect(rest).toEqual(document);
    });
  }

  it('a record of a template without recordStandards: no new read, refusal or key — draft, commit, revision', async () => {
    const getById = vi.spyOn(equipmentControlService, 'getEquipmentById');
    const recordId = await setupDraft({ recordStandards: undefined });
    const preview = await calibrationRecordService.buildDraftPreview((await calibrationRecordService.getRecordById(recordId))!);
    expect(preview.issues).toEqual([]);
    expect(preview.record).not.toHaveProperty('recordStandardSnapshots');

    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const stored = store().get(`records/${recordId}`)!.data;
    expect(stored.status).toBe('committed');
    expect(hasRecordStandardKey(stored)).toBe(false);
    // Nothing picked anywhere, so no equipment was read at all (thermometer included: none picked).
    expect(getById).not.toHaveBeenCalled();

    const revisionId = await calibrationRecordService.createRevision(recordId, 'Correction', 'tech1');
    expect(hasRecordStandardKey(store().get(`records/${revisionId}`)!.data)).toBe(false);
  });
});
