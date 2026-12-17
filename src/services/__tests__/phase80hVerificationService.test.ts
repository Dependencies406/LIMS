/**
 * phase80hVerificationService.test.ts
 *
 * Phase 80H Task 5 - templateVerificationService.ts against the shared
 * Firestore fake, with the Force ISO 7500-1 Rev.3 fixture published as
 * version 1. The stages of one verification (ranges, draft, edited sets,
 * lock, sample, hand values, confirmations, texts, the two signatures) are
 * built once (beforeAll, the happy path of 5a) and each test starts from the
 * stage it needs (the fake store restored). No test reads a file at runtime.
 */

import { beforeAll, describe, expect, it, vi } from 'vitest';

// Firebase faked as phase79aDossierStorage.test.ts:14-49 (copied, not
// imported): the shared fake, plus two Firestore refusals the shared fake does
// not make - a transaction read after a write, and an undefined value in a
// transaction write. Added here: (1) every serverTimestamp() written by one
// transaction resolves to ONE time from a test clock (Firestore's
// request.time), so a stored time reads back the same each time (the shared
// fake resolves each to Timestamp.now(), whose toDate() is a new Date on every
// call); (2) a serverTimestamp() that is not a top-level field is refused (the
// shared fake would store the placeholder itself); (3) a count of runTransaction
// calls (not attempts), to show that deleteDraft deletes in one transaction.
vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  const fake = createFakeFirestore();
  let clock = Date.parse('2026-11-18T06:00:00.000Z');
  const refuseUndefined = (value: unknown, trail: string): void => {
    if (value === undefined) throw new Error(`Unsupported field value: undefined (found in field ${trail})`);
    if (Array.isArray(value)) value.forEach((item, i) => refuseUndefined(item, `${trail}[${i}]`));
    else if (value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
      for (const [key, item] of Object.entries(value)) refuseUndefined(item, trail ? `${trail}.${key}` : key);
    }
  };
  const isServerTimestamp = (value: unknown): boolean =>
    value !== null && typeof value === 'object' && (value as { __serverTimestamp?: unknown }).__serverTimestamp === true;
  const refuseNestedServerTimestamp = (value: unknown, trail: string): void => {
    if (isServerTimestamp(value)) throw new Error(`serverTimestamp() is not a top-level field (found in field ${trail})`);
    if (Array.isArray(value)) value.forEach((item, i) => refuseNestedServerTimestamp(item, `${trail}[${i}]`));
    else if (value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
      for (const [key, item] of Object.entries(value)) refuseNestedServerTimestamp(item, `${trail}.${key}`);
    }
  };
  const resolveTopLevel = (data: Record<string, unknown>, requestTime: unknown): Record<string, unknown> => {
    const resolved: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data)) {
      if (isServerTimestamp(value)) {
        resolved[key] = requestTime;
      } else {
        refuseNestedServerTimestamp(value, key);
        resolved[key] = value;
      }
    }
    return resolved;
  };
  let transactionCalls = 0;
  const runTransaction = (db: unknown, updateFn: (transaction: any) => Promise<unknown>) => {
    transactionCalls += 1;
    return fake.runTransaction(db, (transaction: any) => {
      let wrote = false;
      clock += 1000;
      const requestTime = fake.Timestamp.fromDate(new Date(clock));
      return updateFn({
        get: (ref: unknown) => {
          if (wrote) throw new Error('Firestore transactions require all reads to be executed before all writes.');
          return transaction.get(ref);
        },
        set: (ref: unknown, data: Record<string, unknown>) => {
          refuseUndefined(data, '');
          wrote = true;
          return transaction.set(ref, resolveTopLevel(data, requestTime));
        },
        update: (ref: unknown, data: Record<string, unknown>) => {
          refuseUndefined(data, '');
          wrote = true;
          return transaction.update(ref, resolveTopLevel(data, requestTime));
        },
        delete: (ref: unknown) => {
          wrote = true;
          return transaction.delete(ref);
        },
      });
    });
  };
  // Phase 80H2 Task 4 (e1): the Storage fake for the calculator photos.
  const { sharedFakeStorage } = await import('./fakeStorage');
  const storageFake = sharedFakeStorage();
  return {
    ...fake,
    runTransaction,
    transactionCalls: () => transactionCalls,
    storage: storageFake.storage,
    storageRef: storageFake.storageRef,
    uploadBytesResumable: storageFake.uploadBytesResumable,
    deleteObject: storageFake.deleteObject,
  };
});
// Phase 80H2 Task 4 (e1): listAll, imported by the service from 'firebase/storage', from the same fake.
vi.mock('firebase/storage', async (importOriginal) => {
  const { sharedFakeStorage } = await import('./fakeStorage');
  return { ...(await importOriginal<Record<string, unknown>>()), listAll: sharedFakeStorage().listAll };
});

import * as firebaseMock from '../firebase';
import {
  MAX_TRANSACTION_WRITES,
  templateVerificationService as service,
  type FormulaConfirmationInput,
} from '../templateVerificationService';
import { recorderTemplateService } from '../recorderTemplateService';
import type { RecorderTemplate } from '../../types';
import type { HandEntry, TemplateVerification, VerificationSignature } from '../../types/templateVerification';
import type { FormulaValue } from '../../modules/recorder/formula';
import { buildCalculationInventory, type CalculationInventory, type InventoryItem } from '../templateVerification/calculationInventory';
import type { CoverageReport } from '../templateVerification/mockupGenerator';
import type { MockInputSet } from '../templateVerification/mockupInputSet';
import type { SamplePlan } from '../templateVerification/samplePlan';
import { DEFAULT_TEMPLATE_RANGES } from '../templateVerification/defaultRanges';
import { buildDraftContent, planFromSets } from '../templateVerification/verificationRecord';
import { isNumericStep } from '../templateVerification/verificationEvidence';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import { E2309_RANGES, FORCE_RANGES } from './fixtures/templateVerificationRanges';

// -- The fake store -----------------------------------------------------------------

type FakeEntry = { data: Record<string, any>; version: number };
const fakeStore = (): Map<string, FakeEntry> => (firebaseMock as unknown as { store: Map<string, FakeEntry> }).store;
const fakeTimestamp = (date: Date): unknown =>
  (firebaseMock as unknown as { Timestamp: { fromDate(d: Date): unknown } }).Timestamp.fromDate(date);
const transactionCalls = (): number => (firebaseMock as unknown as { transactionCalls(): number }).transactionCalls();

type StoreState = Array<[string, FakeEntry]>;
const saveStore = (): StoreState => [...fakeStore().entries()].map(([path, entry]) => [path, { data: entry.data, version: entry.version }]);
function restoreStore(state: StoreState): void {
  fakeStore().clear();
  for (const [path, entry] of state) fakeStore().set(path, { data: entry.data, version: entry.version });
}

/** Everything stored - path, write count, data - to prove that a refusal wrote nothing. */
const storeCopy = () => [...fakeStore().entries()].map(([path, entry]) => [path, entry.version, JSON.stringify(entry.data)]);

async function refusedWritingNothing(act: () => Promise<unknown>, message: string | RegExp): Promise<void> {
  const before = storeCopy();
  await expect(act()).rejects.toThrow(message);
  expect(storeCopy()).toEqual(before);
}

// -- The fixture ----------------------------------------------------------------------

const TEMPLATE_ID = FORCE_REV3_TEMPLATE.id;
const VERSION = 1;
const ID = `${TEMPLATE_ID}_v1`;
const C2 = `${TEMPLATE_ID}_v1_c2`;
/** The preparer, the approver, someone else. */
const A = 'uid-preparer-a';
const B = 'uid-approver-b';
const C = 'uid-other-c';
const SLOW = 120_000;

/** Version `version` of the Rev.3 template in the fake store, as publishTemplate writes it (phase79aDossierStorage.test.ts:639). */
function publishVersion(version: number): void {
  const { createdAt, updatedAt, ...rest } = FORCE_REV3_TEMPLATE;
  fakeStore().set(`recorderTemplateVersions/${TEMPLATE_ID}_v${version}`, {
    data: {
      templateId: TEMPLATE_ID,
      version,
      snapshot: { ...rest, version, status: 'active', createdAt: fakeTimestamp(createdAt), updatedAt: fakeTimestamp(updatedAt) },
      publishedAt: fakeTimestamp(new Date('2026-11-11T00:00:00.000Z')),
      publishedBy: 'uid-admin',
    },
    version: 0,
  });
}

const signatureOf = (uid: string, name: string): VerificationSignature => ({
  signatureData: 'data:image/png;base64,AAAA',
  signerName: name,
  signerPosition: 'Laboratory Manager',
  signedDate: new Date('2026-11-18T07:00:00.000Z'),
  signedByUid: uid,
});

const textOf = (appValue: FormulaValue): string => (typeof appValue === 'string' ? appValue : String(appValue));

/** Phase 80H2 Task 4 (e2): a small valid PNG (1 x 1 pixel) for a numeric step of the plan (isNumericStep), null otherwise. */
const PNG_1X1 = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0));
const photoFor = (stepNo: number): Blob | null => {
  const step = plan.steps.find((candidate) => candidate.stepNo === stepNo);
  return step !== undefined && isNumericStep(step) ? new Blob([PNG_1X1], { type: 'image/png' }) : null;
};

const conformingInput = (item: InventoryItem): FormulaConfirmationInput => ({
  conforms: true,
  cpClause: 'SCS-CP-01 clause 7.2',
  description: item.kind === 'function' ? `${item.key}: computed as the CP states.` : null,
  note: null,
  reason: null,
});

const CALCULATOR = 'Casio fx-991EX, 10 digits shown';
const PVR = 'PVR-LIMS-2026-01 Rev.0';
const CORRECTED_STEP = 19;
const CORRECTION_REASON = 'Rounded as the calculator shows it.';
const EDIT_PATH = 'directions.T.rows.0.M_U1';

const stages = new Map<string, StoreState>();
const stage = (name: string): void => restoreStore(stages.get(name) as StoreState);

let publishedTemplate: RecorderTemplate;
let plan: SamplePlan;
let inventory: CalculationInventory;
const returned: {
  draft?: TemplateVerification;
  edited?: TemplateVerification;
  locked?: TemplateVerification;
  confirmed?: TemplateVerification;
  ready?: TemplateVerification;
  prepared?: TemplateVerification;
  approved?: TemplateVerification;
  entries: HandEntry[];
} = { entries: [] };

const record = async (id = ID): Promise<TemplateVerification> => (await service.get(id)) as TemplateVerification;

async function enterAllSteps(uid: string, valueFor: (stepNo: number, appValue: FormulaValue) => string = (_, v) => textOf(v)): Promise<void> {
  for (const step of plan.steps) await service.submitEntry(ID, step.stepNo, valueFor(step.stepNo, step.appValue), uid, photoFor(step.stepNo));
}

async function confirmAll(uid: string, keys: readonly string[] = inventory.items.map((item) => item.key)): Promise<void> {
  for (const key of keys) {
    await service.confirmFormula(ID, key, conformingInput(inventory.items.find((item) => item.key === key) as InventoryItem), uid);
  }
}

beforeAll(async () => {
  fakeStore().clear();
  publishVersion(VERSION);
  publishedTemplate = ((await recorderTemplateService.getVersion(TEMPLATE_ID, VERSION)) as { snapshot: RecorderTemplate }).snapshot;
  stages.set('published', saveStore());

  await service.saveRanges(TEMPLATE_ID, DEFAULT_TEMPLATE_RANGES[0].ranges, A);
  stages.set('ranges', saveStore());

  returned.draft = await service.createDraft(TEMPLATE_ID, VERSION, A);
  stages.set('draft', saveStore());

  const sets = JSON.parse(returned.draft.setsJson) as MockInputSet[];
  (sets.find((set) => set.setId === 'S01') as MockInputSet).directions.T.rows[0].M_U1 = 30.01;
  returned.edited = await service.saveSets(ID, sets, A);
  stages.set('edited', saveStore());

  returned.locked = await service.lockSets(ID, A);
  plan = JSON.parse(returned.locked.planJson as string) as SamplePlan;
  inventory = buildCalculationInventory(JSON.parse(returned.locked.snapshotJson) as RecorderTemplate);
  stages.set('locked', saveStore());

  returned.confirmed = await service.confirmSample(ID, A);
  stages.set('confirmed', saveStore());

  for (const step of plan.steps) returned.entries.push(await service.submitEntry(ID, step.stepNo, textOf(step.appValue), A, photoFor(step.stepNo)));
  returned.entries.push(await service.submitCorrection(ID, CORRECTED_STEP, '5.4', CORRECTION_REASON, A, photoFor(CORRECTED_STEP)));
  stages.set('entered', saveStore());

  await confirmAll(B);
  stages.set('confirmedAll', saveStore());

  await service.setCalculator(ID, CALCULATOR, A);
  returned.ready = await service.setPlatformValidationReport(ID, PVR, A);
  stages.set('ready', saveStore());

  returned.prepared = await service.signPrepared(ID, signatureOf(A, 'Preparer A'), A);
  stages.set('prepared', saveStore());

  await service.setCpCode(ID, 'SCS-CP-01', B);
  returned.approved = await service.approve(ID, signatureOf(B, 'Approver B'), B);
  stages.set('approved', saveStore());
}, 600_000);

// -- 5a ---------------------------------------------------------------------------------

describe('Task 5a - the happy path: ranges, draft, one set edit, lock, sample, 103 hand values + a correction, 57 confirmations, texts, two signatures', () => {
  it('the ranges are stored as JSON text under the template id and read back equal', async () => {
    stage('ranges');
    const stored = await service.getRanges(TEMPLATE_ID);
    expect(stored).toMatchObject({ templateId: TEMPLATE_ID, updatedBy: A });
    expect(stored?.ranges).toStrictEqual(FORCE_RANGES);
    expect(stored?.updatedAt).toBeInstanceOf(Date);
    expect(fakeStore().get(`templateVerificationRanges/${TEMPLATE_ID}`)?.data.rangesJson).toBe(JSON.stringify(FORCE_RANGES));
    expect(await service.getRanges('no-such-template')).toBeNull();
  });

  it('the draft holds the content generated from the published snapshot and the stored ranges (gate 1b ruling: the stored form)', () => {
    const draft = returned.draft as TemplateVerification;
    const content = buildDraftContent(publishedTemplate, FORCE_RANGES);
    expect(draft).toMatchObject({
      id: ID,
      templateId: TEMPLATE_ID,
      templateName: FORCE_REV3_TEMPLATE.name,
      version: 1,
      correctionNo: 1,
      supersedes: null,
      correctionReason: null,
      status: 'draft',
      ...content,
      setEdits: [],
      setsLockedAt: null,
      setsLockedBy: null,
      planJson: null,
      sampleConfirmedAt: null,
      sampleConfirmedBy: null,
      calculatorUsed: null,
      platformValidationReport: null,
      preparedSignature: null,
      approvedSignature: null,
      conclusionJson: null,
      createdBy: A,
      updatedBy: A,
    });
    expect(draft.snapshotJson).toBe(JSON.stringify(publishedTemplate));
    expect(draft.seed).toBe(8007);
    expect(JSON.parse(draft.acceptanceCriterionJson)).toEqual({ relativeLimit: 1e-8, zeroHandAbsoluteLimit: 1e-8, text: 'identical', calculatorMinDigits: 10 });
    expect(draft.createdAt.getTime()).toBe(draft.updatedAt.getTime());
  });

  it('the set edit is stored as one SetEdit by the preparer, the sets in the generated key order', () => {
    const edited = returned.edited as TemplateVerification;
    expect(edited.setEdits).toEqual([
      { setId: 'S01', path: EDIT_PATH, originalJson: '30', valueJson: '30.01', editedBy: A, editedAt: expect.any(Date) },
    ]);
    const generated = (JSON.parse(edited.generatedReportJson) as CoverageReport).sets.map(({ set }) => set);
    (generated.find((set) => set.setId === 'S01') as MockInputSet).directions.T.rows[0].M_U1 = 30.01;
    expect(edited.setsJson).toBe(JSON.stringify(generated));
  });

  it('the lock stores the plan built from the locked (edited) sets: 103 steps, step 19 = 5.399999999999999', () => {
    const locked = returned.locked as TemplateVerification;
    expect(locked.setsLockedBy).toBe(A);
    expect(locked.setsLockedAt).toBeInstanceOf(Date);
    expect(plan.steps).toHaveLength(103);
    expect(plan.totals).toEqual({ items: 57, outcomes: 104, steps: 103 });
    expect(plan.steps[CORRECTED_STEP - 1].appValue).toBe(5.399999999999999);
    const rebuilt = planFromSets(
      JSON.parse(locked.snapshotJson) as RecorderTemplate,
      JSON.parse(locked.setsJson) as MockInputSet[],
      JSON.parse(locked.generatedReportJson) as CoverageReport,
    );
    expect(locked.planJson).toBe(JSON.stringify(rebuilt));
    expect((plan.sets.find((set) => set.setId === 'S01') as MockInputSet).directions.T.rows[0].M_U1).toBe(30.01);
  });

  it('the sample is confirmed by the preparer', () => {
    expect(returned.confirmed).toMatchObject({ sampleConfirmedBy: A, status: 'draft' });
    expect(returned.confirmed?.sampleConfirmedAt).toBeInstanceOf(Date);
  });

  it('104 hand values read back as written: 103 entries in step order, then the correction of step 19', async () => {
    stage('approved');
    const entries = await service.getEntries(ID);
    expect(entries).toHaveLength(104);
    expect(entries).toEqual(
      [...returned.entries].sort((a, b) => a.stepNo - b.stepNo || a.n - b.n),
    );
    for (const step of plan.steps) {
      expect(entries.find((entry) => entry.stepNo === step.stepNo && entry.n === 1)).toMatchObject({
        id: `s${step.stepNo}_1`,
        kind: 'entry',
        valueText: textOf(step.appValue),
        correctsEntryId: null,
        reason: null,
        enteredBy: A,
      });
    }
    expect(entries.find((entry) => entry.n === 2)).toEqual({
      id: 's19_2',
      stepNo: 19,
      n: 2,
      kind: 'correction',
      valueText: '5.4',
      correctsEntryId: 's19_1',
      reason: CORRECTION_REASON,
      enteredBy: A,
      enteredAt: expect.any(Date),
      evidence: { path: `templateVerifications/${ID}/evidence/s19_2/497790947D4666760CE38F3C00E852C71FDB66CAE849BAE8E9EDE352719E1581`, fileName: 's19_2.png', contentType: 'image/png', bytes: 70, sha256: '497790947D4666760CE38F3C00E852C71FDB66CAE849BAE8E9EDE352719E1581' }, // Phase 80H2 e3 (owner ruling A)
    });
    const times = returned.entries.map((entry) => entry.enteredAt.getTime());
    expect([...times].sort((a, b) => a - b)).toEqual(times);
  });

  it('57 confirmations by the approver read back: CP clause, the item numberFormat, a description for each of the 6 functions', async () => {
    stage('approved');
    const confirmations = await service.getConfirmations(ID);
    expect(confirmations).toHaveLength(57);
    expect(inventory.items.filter((item) => item.kind === 'function').map((item) => item.key)).toEqual(['poly', 'cls', 'cmc', 'sig2', 'f0cls', 'llv']);
    for (const item of inventory.items) {
      expect(confirmations.find((confirmation) => confirmation.itemKey === item.key)).toEqual({
        id: `${item.key}_1`,
        itemKey: item.key,
        n: 1,
        conforms: true,
        cpClause: 'SCS-CP-01 clause 7.2',
        numberFormatJson: JSON.stringify(item.numberFormat ?? null),
        description: item.kind === 'function' ? `${item.key}: computed as the CP states.` : null,
        note: null,
        reason: null,
        confirmedBy: B,
        confirmedAt: expect.any(Date),
      });
    }
  });

  it('the approved record reads back as approve returned it: two signatures, the conclusion all agree', async () => {
    stage('approved');
    const approved = await record();
    expect(approved).toStrictEqual(returned.approved);
    expect(approved).toMatchObject({
      status: 'approved',
      calculatorUsed: CALCULATOR,
      platformValidationReport: PVR,
      preparedSignature: signatureOf(A, 'Preparer A'),
      approvedSignature: signatureOf(B, 'Approver B'),
      createdBy: A,
      updatedBy: B,
    });
    expect(JSON.parse(approved.conclusionJson as string)).toEqual({
      stepsTotal: 103,
      stepsDisagree: [],
      itemsTotal: 57,
      itemsNotConforming: [],
      allAgree: true,
    });
    const prepared = returned.prepared as TemplateVerification;
    expect(prepared).toMatchObject({ status: 'prepared', preparedSignature: signatureOf(A, 'Preparer A'), approvedSignature: null, conclusionJson: null });
    const locked = returned.locked as TemplateVerification;
    for (const key of ['snapshotJson', 'rangesJson', 'seed', 'generatedReportJson', 'acceptanceCriterionJson', 'setsJson', 'setEdits', 'planJson', 'setsLockedAt', 'setsLockedBy', 'createdAt', 'createdBy'] as const) {
      expect(approved[key]).toEqual(locked[key]);
    }
    expect(approved.sampleConfirmedAt).toEqual((returned.confirmed as TemplateVerification).sampleConfirmedAt);
    expect(approved.sampleConfirmedBy).toBe(A);
    expect(approved.setsJson).toBe((returned.edited as TemplateVerification).setsJson);
    expect(approved.updatedAt.getTime()).toBeGreaterThan(prepared.updatedAt.getTime());
  });

  it('the stored signature date is a Timestamp of the signed date, and listForTemplate finds the record', async () => {
    stage('approved');
    const stored = fakeStore().get(`templateVerifications/${ID}`)?.data as Record<string, any>;
    expect(stored.approvedSignature.signedDate.toDate().toISOString()).toBe('2026-11-18T07:00:00.000Z');
    expect('id' in stored).toBe(false);
    expect((await service.listForTemplate(TEMPLATE_ID)).map((r) => r.id)).toEqual([ID]);
    expect(await service.listForTemplate('another-template')).toEqual([]);
    expect(await service.get('force-iso-7500-1-rev3_v9')).toBeNull();
  });

  it('a signature whose signerPosition is undefined is stored without the key (Firestore refuses undefined) and reads back without it', async () => {
    stage('ready');
    const signature: VerificationSignature = { ...signatureOf(A, 'Preparer A'), signerPosition: undefined };
    const prepared = await service.signPrepared(ID, signature, A);
    const stored = fakeStore().get(`templateVerifications/${ID}`)?.data as Record<string, any>;
    expect(Object.keys(stored.preparedSignature).sort()).toEqual(['signatureData', 'signedByUid', 'signedDate', 'signerName']);
    expect(Object.keys(prepared.preparedSignature as VerificationSignature).sort()).toEqual(['signatureData', 'signedByUid', 'signedDate', 'signerName']);
    expect(prepared.preparedSignature?.signedDate.toISOString()).toBe('2026-11-18T07:00:00.000Z');
  });

  it('saving the sets again keeps an unchanged SetEdit (its editedBy and editedAt), adds a new one, and drops a reverted one', async () => {
    stage('edited');
    const before = (await record()).setEdits[0];
    const sets = JSON.parse((await record()).setsJson) as MockInputSet[];
    (sets.find((set) => set.setId === 'S02') as MockInputSet).directions.T.rows[0].M_U1 = 12.5;
    const again = await service.saveSets(ID, sets, C);
    expect(again.setEdits).toHaveLength(2);
    expect(again.setEdits[0]).toEqual(before);
    expect(again.setEdits[1]).toMatchObject({ setId: 'S02', path: EDIT_PATH, valueJson: '12.5', editedBy: C });
    const reverted = JSON.parse(again.setsJson) as MockInputSet[];
    (reverted.find((set) => set.setId === 'S01') as MockInputSet).directions.T.rows[0].M_U1 = 30;
    const third = await service.saveSets(ID, reverted, C);
    expect(third.setEdits.map((edit) => edit.setId)).toEqual(['S02']);
    expect(third.setEdits[0]).toEqual(again.setEdits[1]);
  });
});

// -- 5b ---------------------------------------------------------------------------------

describe('Task 5b - refusals, each writing nothing (the store compared before and after)', () => {
  const recordAction = (action: string, why: string) =>
    `Template verification '${ID}' ${action}: ${why} Nothing was written.`;

  it('the before / after comparison sees a write even when the data reads the same (the write count)', async () => {
    stage('ranges');
    const before = storeCopy();
    await service.saveRanges(TEMPLATE_ID, FORCE_RANGES, A);
    const after = storeCopy();
    expect(after).not.toEqual(before);
    expect(after.map(([path, , json]) => [path, json])).toEqual(before.map(([path, , json]) => [path, json]));
  });

  it('createDraft without ranges, twice, with stored ranges of another template, and with ranges of another template re-keyed', async () => {
    stage('published');
    await refusedWritingNothing(
      () => service.createDraft(TEMPLATE_ID, VERSION, A),
      recordAction('was not created', `no ranges are stored for template '${TEMPLATE_ID}' (templateVerificationRanges/${TEMPLATE_ID}); save the ranges first.`),
    );
    stage('draft');
    await refusedWritingNothing(() => service.createDraft(TEMPLATE_ID, VERSION, A), recordAction('was not created', "it already exists (status 'draft')."));
    stage('published');
    fakeStore().set(`templateVerificationRanges/${TEMPLATE_ID}`, {
      data: { templateId: TEMPLATE_ID, rangesJson: JSON.stringify(E2309_RANGES), updatedAt: fakeTimestamp(new Date()), updatedBy: A },
      version: 0,
    });
    await refusedWritingNothing(
      () => service.createDraft(TEMPLATE_ID, VERSION, A),
      recordAction('was not created', `The ranges stored for template '${TEMPLATE_ID}' cannot be used: they are the ranges of template 'crosshead-astm-e2309-rev2'.`),
    );
    stage('published');
    await service.saveRanges(TEMPLATE_ID, { ...E2309_RANGES, templateId: TEMPLATE_ID }, A);
    await refusedWritingNothing(
      () => service.createDraft(TEMPLATE_ID, VERSION, A),
      /^Template verification 'force-iso-7500-1-rev3_v1' was not created: Ranges for force-iso-7500-1-rev3: M_B1 is not a typed column\./,
    );
  }, SLOW);

  it('createDraft of a version that is not published', async () => {
    stage('ranges');
    await refusedWritingNothing(
      () => service.createDraft(TEMPLATE_ID, 2, A),
      `Template verification '${TEMPLATE_ID}_v2' was not created: version 2 of template '${TEMPLATE_ID}' is not published. Nothing was written.`,
    );
    await refusedWritingNothing(() => service.createDraft(TEMPLATE_ID, 0, A), /the version 0 is not a whole number of 1 or more/);
  });

  it('saveRanges: ranges of another template, ranges that are not JSON-safe', async () => {
    stage('published');
    await refusedWritingNothing(
      () => service.saveRanges(TEMPLATE_ID, E2309_RANGES, A),
      `The ranges of template '${TEMPLATE_ID}' were not saved: they are the ranges of template 'crosshead-astm-e2309-rev2'. Nothing was written.`,
    );
    await refusedWritingNothing(
      () => service.saveRanges(TEMPLATE_ID, { ...FORCE_RANGES, temperature: { kind: 'fixed', value: Number.NaN } } as typeof FORCE_RANGES, A),
      /^The ranges of template 'force-iso-7500-1-rev3' were not saved: The range set is not JSON-safe: 'temperature\.value' is NaN\. Nothing was written\.$/,
    );
  });

  it('saveSets and lockSets after the lock; confirmSample twice', async () => {
    stage('locked');
    const sets = JSON.parse((await record()).setsJson) as MockInputSet[];
    await refusedWritingNothing(
      () => service.saveSets(ID, sets, A),
      /^Template verification 'force-iso-7500-1-rev3_v1' cannot take edited test sets: its test sets were locked at \S+ by 'uid-preparer-a', and locked sets never change\. Nothing was written\.$/,
    );
    await refusedWritingNothing(() => service.lockSets(ID, A), /cannot have its test sets locked: its test sets were locked at \S+ by 'uid-preparer-a'/);
    stage('confirmed');
    await refusedWritingNothing(() => service.confirmSample(ID, A), /cannot have its sample confirmed: the sample was confirmed already, at \S+ by 'uid-preparer-a'/);
  });

  it('saveSets with another set list or shape; lockSets of sets that lose a branch outcome; confirmSample before the lock', async () => {
    stage('draft');
    const sets = JSON.parse((await record()).setsJson) as MockInputSet[];
    await refusedWritingNothing(() => service.saveSets(ID, sets.slice(1), A), /cannot take edited test sets: The edited sets are not the generated ones/);
    const reshaped = JSON.parse((await record()).setsJson) as MockInputSet[];
    (reshaped[0].directions.T.rows[0] as Record<string, unknown>).EXTRA = 1;
    await refusedWritingNothing(() => service.saveSets(ID, reshaped, A), /Set S01: 'directions\.T\.rows\.0' gained 'EXTRA'/);
    await refusedWritingNothing(() => service.confirmSample(ID, A), recordAction('cannot have its sample confirmed', 'its test sets are not locked yet, so it has no plan.'));
    const losing = JSON.parse((await record()).setsJson) as MockInputSet[];
    (losing.find((set) => set.setId === 'S11') as MockInputSet).directions.C.rows[1].M_PT = 25;
    await service.saveSets(ID, losing, A);
    await refusedWritingNothing(
      () => service.lockSets(ID, A),
      /cannot have its test sets locked: no plan can be built from its test sets: .*not covered: M_B20#0:true\. Nothing was written\.$/,
    );
  }, SLOW);

  it('submitEntry before confirmSample, out of order (step 3 before 2), twice for a step, outside the plan', async () => {
    stage('locked');
    await refusedWritingNothing(
      () => service.submitEntry(ID, 1, '1', A, photoFor(1)),
      recordAction('cannot take a hand value for step 1', 'its sample (the plan) is not confirmed yet.'),
    );
    stage('confirmed');
    await service.submitEntry(ID, 1, textOf(plan.steps[0].appValue), A, photoFor(1));
    await refusedWritingNothing(
      () => service.submitEntry(ID, 3, '1', A, photoFor(3)),
      recordAction('cannot take a hand value for step 3', 'step 2 has no hand value yet; hand values are entered in step order (V7).'),
    );
    await refusedWritingNothing(
      () => service.submitEntry(ID, 1, '1', A, photoFor(1)),
      recordAction('cannot take a hand value for step 1', "the step has a hand value already ('s1_1'), which never changes; enter a correction instead."),
    );
    await refusedWritingNothing(() => service.submitEntry(ID, 104, '1', A, photoFor(104)), recordAction('cannot take a hand value for step 104', 'its plan has steps 1 to 103.'));
    await refusedWritingNothing(() => service.submitEntry(ID, 0, '1', A, photoFor(0)), /the step number is not a whole number of 1 or more/);
  });

  it('submitEntry with a blank, a spaced or a 65-character value', async () => {
    stage('confirmed');
    const refusedValue = (valueText: string, why: string) =>
      refusedWritingNothing(
        () => service.submitEntry(ID, 1, valueText, A, photoFor(1)),
        recordAction('cannot take a hand value for step 1', `the hand value cannot be stored as typed: ${why}.`),
      );
    await refusedValue('', 'it is empty');
    await refusedValue(' 5.4', 'it has spaces before or after it; type the value exactly, without them');
    await refusedValue('5.4 ', 'it has spaces before or after it; type the value exactly, without them');
    await refusedValue('x'.repeat(65), 'it is 65 characters, over the 64 a hand value may hold');
  });

  it('submitCorrection without a reason, of a step with no entry, before the sample is confirmed', async () => {
    stage('entered');
    await refusedWritingNothing(
      () => service.submitCorrection(ID, 1, '1', '   ', A, photoFor(1)),
      recordAction('cannot take a correction of step 1', 'the reason for the correction is blank.'),
    );
    await refusedWritingNothing(
      () => service.submitCorrection(ID, 1, '1', null as unknown as string, A, photoFor(1)),
      recordAction('cannot take a correction of step 1', 'the reason for the correction is not text.'),
    );
    stage('confirmed');
    await refusedWritingNothing(
      () => service.submitCorrection(ID, 5, '1', 'Typing error.', A, photoFor(5)),
      recordAction('cannot take a correction of step 5', 'the step has no hand value to correct.'),
    );
    stage('locked');
    await refusedWritingNothing(
      () => service.submitCorrection(ID, 5, '1', 'Typing error.', A, photoFor(5)),
      recordAction('cannot take a correction of step 5', 'its sample (the plan) is not confirmed yet.'),
    );
  });

  it('confirmFormula with an unknown key, a blank clause, a function without description, a column with one, a reason on the first, none on the second', async () => {
    stage('entered');
    const column = inventory.items.find((item) => item.kind === 'column') as InventoryItem;
    const fn = inventory.items.find((item) => item.kind === 'function') as InventoryItem;
    const refused = (key: string, input: FormulaConfirmationInput, why: string) =>
      refusedWritingNothing(
        () => service.confirmFormula(ID, key, input, B),
        recordAction(`cannot take a confirmation of formula '${key}'`, why),
      );
    await refused('NOT_A_FORMULA', conformingInput(column), "the template's inventory has no formula 'NOT_A_FORMULA'.");
    await refused(column.key, { ...conformingInput(column), cpClause: '  ' }, 'the CP clause is blank.');
    await refused(fn.key, { ...conformingInput(fn), description: null }, 'the description of the function (V51) is not text.');
    await refused(fn.key, { ...conformingInput(fn), description: '' }, 'the description of the function (V51) is blank.');
    await refused(column.key, { ...conformingInput(column), description: 'A column.' }, `'${column.key}' is a column, not a function, so it has no description (give null).`);
    await refused(column.key, { ...conformingInput(column), reason: 'First.' }, 'the first confirmation of a formula has no reason (give null).');
    await refused(column.key, { ...conformingInput(column), conforms: 'yes' as unknown as boolean }, 'whether the formula conforms is not yes or no.');
    await service.confirmFormula(ID, column.key, conformingInput(column), B);
    await refused(column.key, conformingInput(column), 'the reason it replaces confirmation 1 is not text.');
    const second = await service.confirmFormula(ID, column.key, { ...conformingInput(column), conforms: false, reason: 'Decimals differ from CP table 3.' }, B);
    expect(second).toMatchObject({ id: `${column.key}_2`, n: 2, conforms: false, reason: 'Decimals differ from CP table 3.' });
  });

  it('signPrepared with a missing step, with no calculator, with no Platform Validation Report, with another user\'s signature', async () => {
    stage('confirmed');
    for (const step of plan.steps.slice(0, 102)) await service.submitEntry(ID, step.stepNo, textOf(step.appValue), A, photoFor(step.stepNo));
    await service.setCalculator(ID, CALCULATOR, A);
    await service.setPlatformValidationReport(ID, PVR, A);
    await refusedWritingNothing(
      () => service.signPrepared(ID, signatureOf(A, 'Preparer A'), A),
      recordAction('cannot be signed by the preparer', 'these steps have no hand value: 103.'),
    );
    stage('entered');
    await service.setPlatformValidationReport(ID, PVR, A);
    await refusedWritingNothing(
      () => service.signPrepared(ID, signatureOf(A, 'Preparer A'), A),
      recordAction('cannot be signed by the preparer', 'the calculator used is not filled in.'),
    );
    stage('entered');
    await service.setCalculator(ID, CALCULATOR, A);
    await refusedWritingNothing(
      () => service.signPrepared(ID, signatureOf(A, 'Preparer A'), A),
      recordAction('cannot be signed by the preparer', 'the Platform Validation Report it relies on is not filled in (R64).'),
    );
    stage('ready');
    await refusedWritingNothing(
      () => service.signPrepared(ID, signatureOf(C, 'Other C'), A),
      recordAction('cannot be signed by the preparer', "the signature is of user 'uid-other-c', not of the user signing ('uid-preparer-a')."),
    );
    await refusedWritingNothing(
      () => service.signPrepared(ID, { ...signatureOf(A, 'Preparer A'), signatureData: '' }, A),
      recordAction('cannot be signed by the preparer', 'the signature has no drawing.'),
    );
  }, SLOW);

  it('approve by the preparer, by the approver who entered a value, with a missing confirmation, with a confirmation by someone else', async () => {
    stage('prepared');
    await refusedWritingNothing(
      () => service.approve(ID, signatureOf(A, 'Preparer A'), A),
      recordAction('cannot be approved', "'uid-preparer-a' signed it as its preparer, and the approver is someone else (V49)."),
    );

    stage('confirmed');
    await service.submitEntry(ID, 1, textOf(plan.steps[0].appValue), C, photoFor(1));
    for (const step of plan.steps.slice(1)) await service.submitEntry(ID, step.stepNo, textOf(step.appValue), A, photoFor(step.stepNo));
    await service.setCalculator(ID, CALCULATOR, A);
    await service.setPlatformValidationReport(ID, PVR, A);
    await service.signPrepared(ID, signatureOf(A, 'Preparer A'), A);
    await confirmAll(C);
    await refusedWritingNothing(
      () => service.approve(ID, signatureOf(C, 'Other C'), C),
      recordAction('cannot be approved', "'uid-other-c' entered hand values ('s1_1'), and the approver enters none (V43)."),
    );

    stage('entered');
    await service.setCalculator(ID, CALCULATOR, A);
    await service.setPlatformValidationReport(ID, PVR, A);
    await service.signPrepared(ID, signatureOf(A, 'Preparer A'), A);
    const keys = inventory.items.map((item) => item.key);
    await confirmAll(B, keys.slice(0, -1));
    await refusedWritingNothing(
      () => service.approve(ID, signatureOf(B, 'Approver B'), B),
      recordAction('cannot be approved', `these formulas have no confirmation against the CP: ${keys[keys.length - 1]}.`),
    );

    stage('prepared');
    const item = inventory.items[3];
    await service.confirmFormula(ID, item.key, { ...conformingInput(item), reason: 'Checked again by C.' }, C);
    // 2026-11-27 (owner): the latest confirmation may be another holder's; the approver need not hold every one.
    await service.setCpCode(ID, 'SCS-CP-01', B);
    const approved = await service.approve(ID, signatureOf(B, 'Approver B'), B);
    expect(approved.status).toBe('approved');
  }, SLOW);

  it('approve a draft; every write to an approved record; deleteDraft of a prepared record', async () => {
    stage('ready');
    await refusedWritingNothing(
      () => service.approve(ID, signatureOf(B, 'Approver B'), B),
      recordAction('cannot be approved', 'it is a draft; the preparer signs it first.'),
    );

    stage('approved');
    const never = 'it is approved, and an approved record never changes (start a correction instead).';
    const sets = JSON.parse((await record()).setsJson) as MockInputSet[];
    const column = inventory.items.find((it) => it.kind === 'column') as InventoryItem;
    const writes: Array<[string, () => Promise<unknown>]> = [
      ['cannot take edited test sets', () => service.saveSets(ID, sets, A)],
      ['cannot have its test sets locked', () => service.lockSets(ID, A)],
      ['cannot have its sample confirmed', () => service.confirmSample(ID, A)],
      ['cannot take the calculator used', () => service.setCalculator(ID, CALCULATOR, A)],
      ['cannot take the Platform Validation Report', () => service.setPlatformValidationReport(ID, PVR, A)],
      ['cannot take the reason for the correction', () => service.setCorrectionReason(ID, 'Reason.', A)],
      ['cannot take a hand value for step 1', () => service.submitEntry(ID, 1, '1', A, photoFor(1))],
      ['cannot take a correction of step 1', () => service.submitCorrection(ID, 1, '1', 'Reason.', A, photoFor(1))],
      [`cannot take a confirmation of formula '${column.key}'`, () => service.confirmFormula(ID, column.key, { ...conformingInput(column), reason: 'Again.' }, B)],
      ['cannot be signed by the preparer', () => service.signPrepared(ID, signatureOf(A, 'Preparer A'), A)],
      ['cannot be approved', () => service.approve(ID, signatureOf(B, 'Approver B'), B)],
      ['cannot be deleted', () => service.deleteDraft(ID, A)],
    ];
    for (const [action, write] of writes) await refusedWritingNothing(write, recordAction(action, never));

    stage('prepared');
    await refusedWritingNothing(
      () => service.deleteDraft(ID, A),
      recordAction('cannot be deleted', 'it is prepared (signed by the preparer), and only a draft can be changed or deleted.'),
    );
    await refusedWritingNothing(
      () => service.setCalculator(ID, CALCULATOR, A),
      recordAction('cannot take the calculator used', 'it is prepared (signed by the preparer), and only a draft can be changed or deleted.'),
    );
  }, SLOW);

  it('the texts: blank, over 300 characters, a reason on a record that is not a correction; a missing record', async () => {
    stage('draft');
    await refusedWritingNothing(() => service.setCalculator(ID, '   ', A), recordAction('cannot take the calculator used', 'the calculator used is blank.'));
    await refusedWritingNothing(
      () => service.setPlatformValidationReport(ID, 'P'.repeat(301), A),
      recordAction('cannot take the Platform Validation Report', 'the Platform Validation Report is 301 characters, over the 300 allowed.'),
    );
    await refusedWritingNothing(
      () => service.setCorrectionReason(ID, 'Reason.', A),
      recordAction('cannot take the reason for the correction', 'it is the first verification of its version, not a correction; only a correction has a reason.'),
    );
    const stored = await service.setCalculator(ID, `  ${'C'.repeat(300)}  `, A);
    expect(stored.calculatorUsed).toBe('C'.repeat(300));
    await refusedWritingNothing(
      () => service.lockSets(`${TEMPLATE_ID}_v7`, A),
      `Template verification '${TEMPLATE_ID}_v7' cannot have its test sets locked: it does not exist. Nothing was written.`,
    );
    await refusedWritingNothing(() => service.lockSets(ID, ''), recordAction('cannot have its test sets locked', 'no signed-in user was given.'));
  });
});

// -- 5c ---------------------------------------------------------------------------------

describe('Task 5c - deleteDraft', () => {
  const underRecord = (id: string) => [...fakeStore().keys()].filter((path) => path === `templateVerifications/${id}` || path.startsWith(`templateVerifications/${id}/`));

  it('a draft with 104 hand values and 57 confirmations is deleted with all of them, in one transaction (V55)', async () => {
    stage('confirmedAll');
    expect(underRecord(ID)).toHaveLength(1 + 104 + 57);
    const others = [...fakeStore().keys()].filter((path) => !underRecord(ID).includes(path));
    const transactionsBefore = transactionCalls();
    await service.deleteDraft(ID, A);
    expect(transactionCalls() - transactionsBefore).toBe(1);
    expect(underRecord(ID)).toEqual([]);
    expect([...fakeStore().keys()]).toEqual(others);
    expect(await service.get(ID)).toBeNull();
    expect(await service.getRanges(TEMPLATE_ID)).not.toBeNull();
  });

  it('a draft with no plan yet, and documents found under it that no id names, are deleted too', async () => {
    stage('draft');
    fakeStore().set(`templateVerifications/${ID}/entries/stray`, { data: { note: 'not written by the service' }, version: 0 });
    await service.deleteDraft(ID, A);
    expect(underRecord(ID)).toEqual([]);
  });

  it('refused, writing nothing, when that is over 500 writes', async () => {
    stage('draft');
    for (let i = 0; i < MAX_TRANSACTION_WRITES; i += 1) {
      fakeStore().set(`templateVerifications/${ID}/entries/x${i}`, { data: {}, version: 0 });
    }
    await refusedWritingNothing(
      () => service.deleteDraft(ID, A),
      `Template verification '${ID}' cannot be deleted: that is 501 deletions (500 hand values, 0 formula confirmations and the record), ` +
        'over the 500 writes one transaction may make. Nothing was written.',
    );
  });
});

// -- 5d ---------------------------------------------------------------------------------

describe('Task 5d - one step answered wrongly (V54; app fix 42: NOT all agree is refused)', () => {
  it('approve refuses a record with a step that disagrees, writing nothing', async () => {
    stage('confirmed');
    const wrongStep = 31;
    expect(plan.steps[wrongStep - 1].appValue).toBe(0);
    await enterAllSteps(A, (stepNo, appValue) => (stepNo === wrongStep ? '0.000001' : textOf(appValue)));
    await confirmAll(B);
    await service.setCalculator(ID, CALCULATOR, A);
    await service.setPlatformValidationReport(ID, PVR, A);
    await service.signPrepared(ID, signatureOf(A, 'Preparer A'), A);
    await service.setCpCode(ID, 'SCS-CP-01', B);
    await refusedWritingNothing(
      () => service.approve(ID, signatureOf(B, 'Approver B'), B),
      `its conclusion is NOT all agree (steps that do not agree: ${wrongStep})`,
    );
  }, SLOW);

  it('a formula confirmed as not conforming: approve refuses, naming it', async () => {
    stage('prepared');
    const item = inventory.items[0];
    await service.confirmFormula(ID, item.key, { ...conformingInput(item), conforms: false, reason: 'Not as CP clause 7.2 states.' }, B);
    await service.setCpCode(ID, 'SCS-CP-01', B);
    await refusedWritingNothing(
      () => service.approve(ID, signatureOf(B, 'Approver B'), B),
      `formulas that do not conform to the CP: ${item.key}`,
    );
  }, SLOW);

  it('returnToDraft: a prepared record becomes a draft with the reason kept, the signature removed, the hand values kept', async () => {
    stage('prepared');
    const before = await service.getEntries(ID);
    await expect(service.returnToDraft(ID, '   ', B)).rejects.toThrow('the reason is blank');
    const back = await service.returnToDraft(ID, '  Step 31 was typed wrongly.  ', B);
    expect(back.status).toBe('draft');
    expect(back.preparedSignature).toBeNull();
    expect(back.returnsToDraft).toHaveLength(1);
    expect(back.returnsToDraft![0]).toMatchObject({ reason: 'Step 31 was typed wrongly.', byUid: B, preparerUid: A });
    expect(await service.getEntries(ID)).toEqual(before);
    await expect(service.returnToDraft(ID, 'again', B)).rejects.toThrow('it is a draft; the preparer signs it first');
  }, SLOW);
});

// -- 5e ---------------------------------------------------------------------------------

describe('Task 5e - createCorrection', () => {
  const REASON = 'The CP clause of M_B20 was revised.';

  it('refused while the version has no approved record, or its record is still a draft or prepared', async () => {
    stage('ranges');
    await refusedWritingNothing(
      () => service.createCorrection(TEMPLATE_ID, VERSION, REASON, A),
      `A correction of template '${TEMPLATE_ID}' version 1 was not created: the version has no approved record to correct. Nothing was written.`,
    );
    for (const name of ['draft', 'prepared'] as const) {
      stage(name);
      await refusedWritingNothing(
        () => service.createCorrection(TEMPLATE_ID, VERSION, REASON, A),
        `A correction of template '${TEMPLATE_ID}' version 1 was not created: '${ID}' (${name}) is not approved yet; ` +
          'one open record per version: approve or delete it first. Nothing was written.',
      );
    }
    stage('approved');
    await refusedWritingNothing(
      () => service.createCorrection(TEMPLATE_ID, VERSION, '  ', A),
      `A correction of template '${TEMPLATE_ID}' version 1 was not created: the reason for the correction is blank. Nothing was written.`,
    );
  });

  it('after approval: `_v1_c2`, superseding `_v1`, with the reason, generated afresh (nothing copied); a second one refused while it is open', async () => {
    stage('approved');
    const original = await record();
    const correction = await service.createCorrection(TEMPLATE_ID, VERSION, `  ${REASON}  `, A);
    expect(correction).toMatchObject({
      id: C2,
      templateId: TEMPLATE_ID,
      version: 1,
      correctionNo: 2,
      supersedes: ID,
      correctionReason: REASON,
      status: 'draft',
      snapshotJson: original.snapshotJson,
      rangesJson: original.rangesJson,
      seed: original.seed,
      generatedReportJson: original.generatedReportJson,
      acceptanceCriterionJson: original.acceptanceCriterionJson,
      setEdits: [],
      setsLockedAt: null,
      planJson: null,
      calculatorUsed: null,
      platformValidationReport: null,
      preparedSignature: null,
      approvedSignature: null,
      conclusionJson: null,
      createdBy: A,
    });
    expect(correction.setsJson).toBe(JSON.stringify((JSON.parse(original.generatedReportJson) as CoverageReport).sets.map(({ set }) => set)));
    expect(correction.setsJson).not.toBe(original.setsJson);
    expect(await service.getEntries(C2)).toEqual([]);
    expect(await service.getConfirmations(C2)).toEqual([]);
    expect(await record()).toStrictEqual(original);
    expect((await service.listForTemplate(TEMPLATE_ID)).map((r) => r.id)).toEqual([ID, C2]);

    await refusedWritingNothing(
      () => service.createCorrection(TEMPLATE_ID, VERSION, REASON, A),
      `A correction of template '${TEMPLATE_ID}' version 1 was not created: '${C2}' (draft) is not approved yet; ` +
        'one open record per version: approve or delete it first. Nothing was written.',
    );
    const changed = await service.setCorrectionReason(C2, 'A clearer reason.', A);
    expect(changed.correctionReason).toBe('A clearer reason.');
  }, SLOW);
});
