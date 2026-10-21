/**
 * phase49g2DirectionInputs.test.ts
 *
 * Phase 49G2 Task 1 (the GATE): residual-zero inputs per direction, on the
 * services side, before any screen work.
 *   - parseDirectionInput: blank is null, never 0; '0' is a real 0
 *   - environmentToEnvMap adds DIR_IN_<id> only when `inputs` is given
 *   - the template converters carry directionInputs; verifyTemplate checks them
 *   - the record converters carry a direction's `inputs`
 *   - commitRecord (owner decision G2-1): a ticked direction with a blank or
 *     unparsable box is refused; filled boxes are frozen as typed; a template
 *     without directionInputs commits exactly as before
 *   - createRevision copies `inputs`, independently of the original
 *
 * Same fake Firestore and fixture shape as phase49f2EmptyDirection.test.ts.
 * The formulas here do not read DIR_IN_* (that is Task 2's validator work);
 * the env map tests prove the values reach evaluation.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type {
  DirectionInputField,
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
import { directionInputIds, verifyTemplate } from '../recorderTemplateValidation';
import { environmentToEnvMap, parseDirectionInput } from '../recordEnvironment';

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

const JOB_ID = 'job1';
const ITEM_ID = 'item1';
const EQTYPE_ID = 'eqtype1';
const TMP_ID = 'CAL-TMP-001';

const RECORD_INPUTS: RecordInputField[] = [
  { id: 'TENS', label: 'Tension performed', type: 'checkbox' },
  { id: 'COMP', label: 'Compression performed', type: 'checkbox' },
];

const DIRECTIONS: TemplateDirection[] = [
  { id: 'T', label: 'Tension', enabledBy: 'TENS' },
  { id: 'C', label: 'Compression', enabledBy: 'COMP' },
];

const ZEROS: DirectionInputField[] = [
  { id: 'Z1', label: 'Zero after Run 1' },
  { id: 'Z2', label: 'Zero after Run 2' },
  { id: 'Z3', label: 'Zero after Run 3' },
];

function templateInput(
  directionInputs: DirectionInputField[] | undefined = ZEROS,
): Omit<RecorderTemplate, 'id' | 'status' | 'version' | 'createdAt' | 'updatedAt'> {
  return {
    name: 'Direction inputs test',
    equipmentTypeId: EQTYPE_ID,
    roundCount: 1,
    defaultRowCount: 2,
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
          { id: 'NOM', label: 'Nominal', order: 0, type: 'number' },
          { id: 'R', label: 'Reading', order: 1, type: 'number' },
          { id: 'D', label: 'Direction code', order: 2, type: 'formula', expression: '1 if DIR_IS_T == 1 else 2' },
        ],
      },
    ],
    summaryFields: [],
    customFunctions: [],
    recordInputs: RECORD_INPUTS,
    directions: DIRECTIONS,
    ...(directionInputs !== undefined ? { directionInputs } : {}),
    createdBy: 'u1',
    updatedBy: 'u1',
  } as any;
}

function fullTemplate(overrides: Partial<RecorderTemplate> = {}): RecorderTemplate {
  return {
    ...(templateInput() as any),
    id: 't1',
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

function seedJob() {
  store().set(`jobs/${JOB_ID}`, {
    data: {
      jobId: JOB_ID,
      title: 'Direction Inputs Job',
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
          name: 'Compression Testing Machine',
          manufacturer: 'Acme',
          model: 'X100',
          serialNumber: 'SN-1',
          assetTag: 'AT-1',
          accessories: 'None',
          machineLocation: 'Lab A',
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
  // Phase 49H: the temperature instrument every draft names (H2).
  store().set(`equipmentControl/${TMP_ID}`, {
    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active' },
    version: 0,
  });
}

async function setupDraft(
  recordInputs: Record<string, boolean>,
  directions: Record<string, RecordDirectionData>,
  directionInputs: DirectionInputField[] | undefined = ZEROS,
): Promise<string> {
  seedJob();
  const id = await recorderTemplateService.createTemplate(templateInput(directionInputs) as any);
  await recorderTemplateService.publishTemplate(id, 'admin1');
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  await calibrationRecordService.updateDraftRecord(recordId, {
    directions,
    environment: [{ roundIndex: 1, temperatureC: 21.5 }],
    recordInputs,
    environmentInstrumentId: TMP_ID,
  });
  return recordId;
}

async function commitIssues(recordId: string): Promise<string[]> {
  const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
  expect(error).toBeInstanceOf(RecordNotCommittableError);
  return (error as RecordNotCommittableError).issues;
}

const POINT = [{ M_NOM: 10, M_R: 10.1 }];
const FILLED = { Z1: '0.01', Z2: '0', Z3: '-0.02' };

// ── Parsing ─────────────────────────────────────────────────────────────────

describe('parseDirectionInput — blank is never 0', () => {
  it('blank, whitespace, undefined and text that is not a number give null', () => {
    expect(parseDirectionInput('')).toBeNull();
    expect(parseDirectionInput('  ')).toBeNull();
    expect(parseDirectionInput(undefined)).toBeNull();
    expect(parseDirectionInput(null)).toBeNull();
    expect(parseDirectionInput('abc')).toBeNull();
    expect(parseDirectionInput('0.01N')).toBeNull();
  });

  it("'0' is a real reading of 0, negatives are allowed, and the text is trimmed", () => {
    expect(parseDirectionInput('0')).toBe(0);
    expect(parseDirectionInput('-0.02')).toBe(-0.02);
    expect(parseDirectionInput(' 0.01 ')).toBe(0.01);
  });
});

// ── Env map ─────────────────────────────────────────────────────────────────

describe('environmentToEnvMap — DIR_IN_<ID>', () => {
  const ENVIRONMENT = [{ roundIndex: 1, temperatureC: 20 }];
  const UUC = { uucResolution: '0.01', uucUnit: 'kN' };
  const REC = { checkboxIds: ['TENS', 'COMP'], values: { TENS: true } };
  const BEFORE_49G2 = [
    'ENV_TEMP_R1', 'REPORT_TO_N', 'UUC_RES', 'UUC_TO_N', 'REC_TENS', 'REC_COMP', 'DIR_IS_T', 'DIR_IS_C',
  ];

  it('adds DIR_IN_Z1..Z3 after DIR_IS_*, from the evaluated direction\'s own text; a blank one is null, never 0', () => {
    const env = environmentToEnvMap(ENVIRONMENT, 'kN', UUC, REC, {
      directionIds: ['T', 'C'],
      current: 'T',
      inputs: { ids: ['Z1', 'Z2', 'Z3'], values: { Z1: ' 0.5 ', Z3: '0' } },
    });
    expect(Object.keys(env)).toEqual([...BEFORE_49G2, 'DIR_IN_Z1', 'DIR_IN_Z2', 'DIR_IN_Z3']);
    expect(env.DIR_IN_Z1).toBe(0.5);
    expect(env.DIR_IN_Z2).toBeNull();
    expect(env.DIR_IN_Z3).toBe(0);
  });

  it('a box holding text that is not a number is null too', () => {
    const env = environmentToEnvMap(ENVIRONMENT, 'kN', UUC, REC, {
      directionIds: ['T'],
      current: 'T',
      inputs: { ids: ['Z1'], values: { Z1: 'abc' } },
    });
    expect(env.DIR_IN_Z1).toBeNull();
  });

  it('with no values at all, every declared id is present and null', () => {
    const env = environmentToEnvMap(ENVIRONMENT, 'kN', UUC, REC, {
      directionIds: ['T'],
      current: 'T',
      inputs: { ids: ['Z1', 'Z2'] },
    });
    expect([env.DIR_IN_Z1, env.DIR_IN_Z2]).toEqual([null, null]);
  });

  it('without `inputs` the key list is identical to before 49G2', () => {
    const env = environmentToEnvMap(ENVIRONMENT, 'kN', UUC, REC, { directionIds: ['T', 'C'], current: 'T' });
    expect(Object.keys(env)).toEqual(BEFORE_49G2);
    const noDirection = environmentToEnvMap(ENVIRONMENT, 'kN', UUC, REC);
    expect(Object.keys(noDirection)).toEqual(BEFORE_49G2.slice(0, 6));
  });
});

// ── Template ────────────────────────────────────────────────────────────────

describe('directionInputs — template converters', () => {
  it('round-trip through createTemplate / getTemplateById', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput() as any);
    expect((await recorderTemplateService.getTemplateById(id))!.directionInputs).toEqual(ZEROS);
  });

  it("round-trip through updateTemplate (the builder's Save)", async () => {
    const id = await recorderTemplateService.createTemplate(templateInput([]) as any);
    await recorderTemplateService.updateTemplate(id, { directionInputs: ZEROS.slice(0, 2) });
    expect((await recorderTemplateService.getTemplateById(id))!.directionInputs).toEqual(ZEROS.slice(0, 2));
  });

  it('an update that does not name directionInputs leaves them alone', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput() as any);
    await recorderTemplateService.updateTemplate(id, { name: 'Renamed' });
    expect((await recorderTemplateService.getTemplateById(id))!.directionInputs).toEqual(ZEROS);
  });

  it('are frozen into the published version snapshot', async () => {
    seedJob();
    const id = await recorderTemplateService.createTemplate(templateInput() as any);
    await recorderTemplateService.publishTemplate(id, 'admin1');
    expect(store().get(`recorderTemplateVersions/${id}_v1`)!.data.snapshot.directionInputs).toEqual(ZEROS);
  });

  it('a template document written before 49G2 (no directionInputs key) loads with []', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput(undefined) as any);
    delete store().get(`recorderTemplates/${id}`)!.data.directionInputs;
    expect((await recorderTemplateService.getTemplateById(id))!.directionInputs).toEqual([]);
  });
});

describe('verifyTemplate — direction inputs', () => {
  const messages = (template: RecorderTemplate) => verifyTemplate(template).map((issue) => issue.message);

  it('the fixture template verifies clean, with or without direction inputs', () => {
    expect(verifyTemplate(fullTemplate())).toEqual([]);
    expect(verifyTemplate(fullTemplate({ directionInputs: [] }))).toEqual([]);
    expect(verifyTemplate(fullTemplate({ directionInputs: undefined }))).toEqual([]);
  });

  it('a duplicate id is an issue', () => {
    expect(messages(fullTemplate({ directionInputs: [...ZEROS, { id: 'Z2', label: 'Again' }] }))).toEqual([
      "Direction input id 'Z2' is used more than once.",
    ]);
  });

  it('an id that does not match ID_PATTERN is an issue', () => {
    expect(messages(fullTemplate({ directionInputs: [{ id: 'z1', label: 'Zero' }] }))).toEqual([
      "Direction input id 'z1' must be uppercase letters/digits, starting with a letter (e.g. 'CAL', 'R1').",
    ]);
  });

  it('a blank label is an issue', () => {
    expect(messages(fullTemplate({ directionInputs: [{ id: 'Z1', label: '   ' }] }))).toEqual([
      "Direction input 'Z1' has no label.",
    ]);
  });

  it('inputs without any direction give one issue for the whole list', () => {
    const template = fullTemplate({
      directions: [],
      sections: [
        {
          id: 'M',
          label: 'Measurement',
          order: 0,
          columns: [{ id: 'R', label: 'Reading', order: 0, type: 'number' }],
        },
      ],
    });
    expect(messages(template)).toEqual(['Direction inputs need at least one direction.']);
  });

  it('directionInputIds lists the ids in template order', () => {
    expect(directionInputIds(fullTemplate())).toEqual(['Z1', 'Z2', 'Z3']);
    expect(directionInputIds({})).toEqual([]);
  });
});

// ── Record converters ───────────────────────────────────────────────────────

describe('a direction\'s inputs — record converters', () => {
  it('updateDraftRecord saves each direction\'s inputs and reads them back', async () => {
    const recordId = await setupDraft({ TENS: true }, {
      T: { rows: [], inputs: { Z1: '0.1' } },
      C: { rows: [], inputs: { Z1: '0.5' } },
    });
    const record = await calibrationRecordService.getRecordById(recordId);
    expect(record!.directions!.T.inputs).toEqual({ Z1: '0.1' });
    expect(record!.directions!.C.inputs).toEqual({ Z1: '0.5' });
  });

  it('a direction without inputs has no inputs key, and nothing undefined is written', async () => {
    const recordId = await setupDraft({ TENS: true }, { T: { rows: [], inputs: undefined }, C: { rows: [] } });
    const stored = store().get(`records/${recordId}`)!.data;
    expect('inputs' in stored.directions.T).toBe(false);
    expect(undefinedPaths(stored)).toEqual([]);
    const record = await calibrationRecordService.getRecordById(recordId);
    expect('inputs' in record!.directions!.T).toBe(false);
  });
});

// ── Commit (G2-1) ───────────────────────────────────────────────────────────

describe('commitRecord — a blank direction input blocks commit (G2-1)', () => {
  it('Z2 blank in ticked Tension is refused with exactly "Tension: Zero after Run 2 has no value."', async () => {
    const recordId = await setupDraft({ TENS: true }, { T: { rows: POINT, inputs: { Z1: '0.01', Z3: '0.02' } }, C: { rows: [] } });
    expect(await commitIssues(recordId)).toEqual(['Tension: Zero after Run 2 has no value.']);
    expect(store().get(`records/${recordId}`)!.data.status).toBe('draft');
  });

  it('a box holding only spaces has no value too', async () => {
    const recordId = await setupDraft({ TENS: true }, { T: { rows: POINT, inputs: { ...FILLED, Z2: '   ' } }, C: { rows: [] } });
    expect(await commitIssues(recordId)).toEqual(['Tension: Zero after Run 2 has no value.']);
  });

  it("'x' is refused with \"... is not a number.\"", async () => {
    const recordId = await setupDraft({ TENS: true }, { T: { rows: POINT, inputs: { ...FILLED, Z2: 'x' } }, C: { rows: [] } });
    expect(await commitIssues(recordId)).toEqual(['Tension: Zero after Run 2 is not a number.']);
  });

  it('every blank box is listed, in template order, before the F5 check', async () => {
    const recordId = await setupDraft({ TENS: true }, { T: { rows: [] }, C: { rows: [] } });
    expect(await commitIssues(recordId)).toEqual([
      'Tension: Zero after Run 1 has no value.',
      'Tension: Zero after Run 2 has no value.',
      'Tension: Zero after Run 3 has no value.',
      'Tension: no calibration point entered.',
    ]);
  });

  it('an input with a blank label is named by its id', async () => {
    seedJob();
    const input = templateInput() as any;
    const id = await recorderTemplateService.createTemplate(input);
    await recorderTemplateService.publishTemplate(id, 'admin1');
    // A label can only be blank in a snapshot Verify never saw; name it by its id.
    store().get(`recorderTemplateVersions/${id}_v1`)!.data.snapshot.directionInputs = [{ id: 'Z1', label: '  ' }];
    const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
    await calibrationRecordService.updateDraftRecord(recordId, {
      directions: { T: { rows: POINT }, C: { rows: [] } },
      environment: [{ roundIndex: 1, temperatureC: 21.5 }],
      recordInputs: { TENS: true },
      environmentInstrumentId: TMP_ID,
    });
    expect(await commitIssues(recordId)).toEqual(['Tension: Z1 has no value.']);
  });

  it('an unticked Compression with blank zeros is NOT checked', async () => {
    const recordId = await setupDraft({ TENS: true, COMP: false }, { T: { rows: POINT, inputs: FILLED }, C: { rows: [] } });
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const record = await calibrationRecordService.getRecordById(recordId);
    expect(record!.status).toBe('committed');
    expect(Object.keys(record!.directions!)).toEqual(['T']);
  });

  it('both ticked: each direction is checked on its own, prefixed with its label', async () => {
    const recordId = await setupDraft(
      { TENS: true, COMP: true },
      { T: { rows: POINT, inputs: FILLED }, C: { rows: POINT, inputs: { Z1: '0.5', Z2: '0.4' } } },
    );
    expect(await commitIssues(recordId)).toEqual(['Compression: Zero after Run 3 has no value.']);
  });

  it('all filled (one of them 0) commits and stores inputs exactly as typed, declared ids only', async () => {
    const recordId = await setupDraft(
      { TENS: true, COMP: true },
      {
        T: { rows: POINT, inputs: { Z1: ' 0.01 ', Z2: '0', Z3: '-0.02', STRAY: '9' } },
        C: { rows: POINT, inputs: { Z1: '0.5', Z2: '0.4', Z3: '0.3' } },
      },
    );
    const { recordNumber } = await calibrationRecordService.commitRecord(recordId, 'tech1');
    expect(recordNumber).toBe('FRC-001');
    const record = await calibrationRecordService.getRecordById(recordId);
    expect(record!.status).toBe('committed');
    expect(record!.directions!.T.inputs).toEqual({ Z1: ' 0.01 ', Z2: '0', Z3: '-0.02' });
    expect(record!.directions!.C.inputs).toEqual({ Z1: '0.5', Z2: '0.4', Z3: '0.3' });
    expect(Object.keys(record!.directions!.T)).toEqual(['rows', 'uucResolution', 'uucUnit', 'inputs', 'summary', 'conversionSnapshots']);
    expect(undefinedPaths(store().get(`records/${recordId}`)!.data)).toEqual([]);
  });
});

describe('commitRecord — a direction template WITHOUT directionInputs is unchanged', () => {
  it('the committed direction document has no inputs key, even if the draft held some', async () => {
    const recordId = await setupDraft({ TENS: true }, { T: { rows: POINT, inputs: { Z1: '1' } }, C: { rows: [] } }, []);
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const stored = store().get(`records/${recordId}`)!.data;
    expect(stored.status).toBe('committed');
    expect(Object.keys(stored.directions.T)).toEqual(['rows', 'uucResolution', 'uucUnit', 'summary', 'conversionSnapshots']);
  });

  it('a snapshot published before 49G2 (no directionInputs key) commits the same way', async () => {
    seedJob();
    const id = await recorderTemplateService.createTemplate(templateInput(undefined) as any);
    await recorderTemplateService.publishTemplate(id, 'admin1');
    delete store().get(`recorderTemplateVersions/${id}_v1`)!.data.snapshot.directionInputs;
    const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
    await calibrationRecordService.updateDraftRecord(recordId, {
      directions: { T: { rows: POINT }, C: { rows: [] } },
      environment: [{ roundIndex: 1, temperatureC: 21.5 }],
      recordInputs: { TENS: true },
      environmentInstrumentId: TMP_ID,
    });
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const stored = store().get(`records/${recordId}`)!.data;
    expect(stored.status).toBe('committed');
    expect('inputs' in stored.directions.T).toBe(false);
  });

  it('the issue lists are unchanged (F5 alone, and no direction ticked)', async () => {
    const emptyId = await setupDraft({ TENS: true }, { T: { rows: [] }, C: { rows: [] } }, []);
    expect(await commitIssues(emptyId)).toEqual(['Tension: no calibration point entered.']);

    store().clear();
    const noneId = await setupDraft({}, { T: { rows: POINT }, C: { rows: [] } }, []);
    expect(await commitIssues(noneId)).toEqual([
      "No direction is ticked. Tick at least one of: 'Tension performed', 'Compression performed'.",
    ]);
  });
});

// ── Revision ────────────────────────────────────────────────────────────────

describe('createRevision — direction inputs', () => {
  it('copies each direction\'s inputs; editing the copy does not change the original', async () => {
    const recordId = await setupDraft(
      { TENS: true, COMP: true },
      { T: { rows: POINT, inputs: FILLED }, C: { rows: POINT, inputs: { Z1: '0.5', Z2: '0.4', Z3: '0.3' } } },
    );
    await calibrationRecordService.commitRecord(recordId, 'tech1');

    const revisionId = await calibrationRecordService.createRevision(recordId, 'wrong zero', 'tech1');
    const revision = await calibrationRecordService.getRecordById(revisionId);
    expect(revision!.directions!.T.inputs).toEqual(FILLED);
    expect(revision!.directions!.C.inputs).toEqual({ Z1: '0.5', Z2: '0.4', Z3: '0.3' });

    const original = store().get(`records/${recordId}`)!.data;
    const copied = store().get(`records/${revisionId}`)!.data;
    expect(copied.directions.T.inputs).not.toBe(original.directions.T.inputs);

    await calibrationRecordService.updateDraftRecord(revisionId, {
      directions: { ...revision!.directions!, T: { ...revision!.directions!.T, inputs: { ...FILLED, Z2: '0.9' } } },
    });
    expect((await calibrationRecordService.getRecordById(revisionId))!.directions!.T.inputs!.Z2).toBe('0.9');
    expect((await calibrationRecordService.getRecordById(recordId))!.directions!.T.inputs).toEqual(FILLED);
    expect(undefinedPaths(store().get(`records/${revisionId}`)!.data)).toEqual([]);
  });

  it('a direction committed without inputs gets none in the revision', async () => {
    const recordId = await setupDraft({ TENS: true }, { T: { rows: POINT }, C: { rows: [] } }, []);
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const revisionId = await calibrationRecordService.createRevision(recordId, 'reason', 'tech1');
    expect('inputs' in store().get(`records/${revisionId}`)!.data.directions.T).toBe(false);
  });
});
