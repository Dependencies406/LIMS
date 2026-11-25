/**
 * phase80j2CpCodeService.test.ts
 *
 * Phase 80J2 Task 7a (owner rulings V116, V117): the CP code of a template
 * verification record in templateVerificationService.ts - read (a record
 * stored before 80J2 has no cpCode), created as null, saved by setCpCode while
 * the record is a draft or prepared, and needed by approve. The Firebase fake
 * and the stages of one verification are copied from
 * phase80hVerificationService.test.ts (not imported).
 */

import { beforeAll, describe, expect, it, vi } from 'vitest';

// Firebase faked as phase80hVerificationService.test.ts:24-102 (copied, not imported).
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
vi.mock('firebase/storage', async (importOriginal) => {
  const { sharedFakeStorage } = await import('./fakeStorage');
  return { ...(await importOriginal<Record<string, unknown>>()), listAll: sharedFakeStorage().listAll };
});

import * as firebaseMock from '../firebase';
import { templateVerificationService as service, type FormulaConfirmationInput } from '../templateVerificationService';
import type { RecorderTemplate } from '../../types';
import type { TemplateVerification, VerificationSignature } from '../../types/templateVerification';
import type { FormulaValue } from '../../modules/recorder/formula';
import { buildCalculationInventory, type CalculationInventory, type InventoryItem } from '../templateVerification/calculationInventory';
import type { SamplePlan } from '../templateVerification/samplePlan';
import { DEFAULT_TEMPLATE_RANGES } from '../templateVerification/defaultRanges';
import { isNumericStep } from '../templateVerification/verificationEvidence';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';

// -- The fake store (phase80hVerificationService.test.ts:126-146, copied) -------------

type FakeEntry = { data: Record<string, any>; version: number };
const fakeStore = (): Map<string, FakeEntry> => (firebaseMock as unknown as { store: Map<string, FakeEntry> }).store;
const fakeTimestamp = (date: Date): unknown =>
  (firebaseMock as unknown as { Timestamp: { fromDate(d: Date): unknown } }).Timestamp.fromDate(date);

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

// -- The fixture (phase80hVerificationService.test.ts:150-233, the parts used) ----------

const TEMPLATE_ID = FORCE_REV3_TEMPLATE.id;
const VERSION = 1;
const ID = `${TEMPLATE_ID}_v1`;
const C2 = `${TEMPLATE_ID}_v1_c2`;
/** The preparer, the approver. */
const A = 'uid-preparer-a';
const B = 'uid-approver-b';
const SLOW = 120_000;
const CP_CODE = 'SCS-CP-01 Issue 3';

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

const stages = new Map<string, StoreState>();
const stage = (name: string): void => restoreStore(stages.get(name) as StoreState);

let plan: SamplePlan;
let inventory: CalculationInventory;

const stored = (id = ID): Record<string, any> => fakeStore().get(`templateVerifications/${id}`)?.data as Record<string, any>;
const record = async (id = ID): Promise<TemplateVerification> => (await service.get(id)) as TemplateVerification;

// The stages of phase80hVerificationService.test.ts:235-276, without the set edit and the step correction.
beforeAll(async () => {
  fakeStore().clear();
  publishVersion(VERSION);
  await service.saveRanges(TEMPLATE_ID, DEFAULT_TEMPLATE_RANGES[0].ranges, A);
  await service.createDraft(TEMPLATE_ID, VERSION, A);
  stages.set('draft', saveStore());

  const locked = await service.lockSets(ID, A);
  plan = JSON.parse(locked.planJson as string) as SamplePlan;
  inventory = buildCalculationInventory(JSON.parse(locked.snapshotJson) as RecorderTemplate);
  await service.confirmSample(ID, A);
  for (const step of plan.steps) await service.submitEntry(ID, step.stepNo, textOf(step.appValue), A, photoFor(step.stepNo));
  for (const item of inventory.items) await service.confirmFormula(ID, item.key, conformingInput(item), B);
  await service.setCalculator(ID, 'Casio fx-991EX, 10 digits shown', A);
  await service.setPlatformValidationReport(ID, 'PVR-LIMS-2026-01 Rev.0', A);
  await service.signPrepared(ID, signatureOf(A, 'Preparer A'), A);
  stages.set('prepared', saveStore());

  await service.setCpCode(ID, CP_CODE, B);
  await service.approve(ID, signatureOf(B, 'Approver B'), B);
  stages.set('approved', saveStore());
}, 600_000);

// -- S1 ---------------------------------------------------------------------------------

describe('S1 - reading cpCode', () => {
  it('a stored record without the cpCode field reads with cpCode null', async () => {
    stage('draft');
    const data = { ...stored() };
    delete data.cpCode;
    fakeStore().set(`templateVerifications/${ID}`, { data, version: 1 });
    expect('cpCode' in stored()).toBe(false);
    expect((await record()).cpCode).toBeNull();
    expect((await service.listForTemplate(TEMPLATE_ID)).map((r) => r.cpCode)).toEqual([null]);
  });

  it('a stored cpCode of another type (5) makes the record unreadable', async () => {
    stage('draft');
    fakeStore().set(`templateVerifications/${ID}`, { data: { ...stored(), cpCode: 5 }, version: 1 });
    await expect(service.get(ID)).rejects.toThrow(`Template verification '${ID}' cannot be read: cpCode is missing or not of its type.`);
  });

  it('a stored null or string is read as it is', async () => {
    stage('draft');
    expect((await record()).cpCode).toBeNull();
    stage('approved');
    expect((await record()).cpCode).toBe(CP_CODE);
  });
});

// -- S2 ---------------------------------------------------------------------------------

describe('S2 - a new record stores cpCode: null', () => {
  it('createDraft', () => {
    stage('draft');
    expect('cpCode' in stored()).toBe(true);
    expect(stored().cpCode).toBeNull();
  });

  it('createCorrection (nothing copied from the approved record it corrects)', async () => {
    stage('approved');
    expect(stored().cpCode).toBe(CP_CODE);
    const correction = await service.createCorrection(TEMPLATE_ID, VERSION, 'The CP clause of M_B20 was revised.', A);
    expect(correction.id).toBe(C2);
    expect(correction.cpCode).toBeNull();
    expect('cpCode' in stored(C2)).toBe(true);
    expect(stored(C2).cpCode).toBeNull();
    expect(stored().cpCode).toBe(CP_CODE);
  }, SLOW);
});

// -- S3 ---------------------------------------------------------------------------------

describe('S3 - setCpCode on a draft and on a prepared record', () => {
  for (const name of ['draft', 'prepared'] as const) {
    it(`${name}: stores the trimmed text with updatedBy = the caller (only cpCode, updatedAt, updatedBy change); a second call replaces it`, async () => {
      stage(name);
      const before = stored();
      const saved = await service.setCpCode(ID, `  ${CP_CODE}  `, B);
      expect(saved.cpCode).toBe(CP_CODE);
      expect(saved.updatedBy).toBe(B);
      expect(saved.status).toBe(name);
      const after = stored();
      expect(after.cpCode).toBe(CP_CODE);
      expect(after.updatedBy).toBe(B);
      // A fake Timestamp ({ toDate }) is compared by its time (JSON.stringify does not show it).
      const comparable = (value: any): string =>
        typeof value?.toDate === 'function' ? `time:${(value.toDate() as Date).toISOString()}` : JSON.stringify(value);
      const changed = Object.keys(after).filter((key) => comparable(after[key]) !== comparable(before[key]));
      expect(Object.keys(after).sort()).toEqual(Object.keys(before).sort());
      expect(changed.sort()).toEqual(['cpCode', 'updatedAt', 'updatedBy']);

      const again = await service.setCpCode(ID, 'SCS-CP-02 Issue 1', A);
      expect(again.cpCode).toBe('SCS-CP-02 Issue 1');
      expect(again.updatedBy).toBe(A);
      expect(stored().cpCode).toBe('SCS-CP-02 Issue 1');
    });
  }
});

// -- S4 ---------------------------------------------------------------------------------

describe('S4 - setCpCode refusals write nothing', () => {
  it('an approved record', async () => {
    stage('approved');
    await refusedWritingNothing(
      () => service.setCpCode(ID, 'SCS-CP-09', B),
      `Template verification '${ID}' cannot take the CP code: it is approved, and an approved record never changes (start a correction instead). Nothing was written.`,
    );
  });

  it('a blank text', async () => {
    stage('draft');
    await refusedWritingNothing(
      () => service.setCpCode(ID, '   ', B),
      `Template verification '${ID}' cannot take the CP code: the CP code is blank. Nothing was written.`,
    );
  });

  it('301 characters after trimming (300 are taken)', async () => {
    stage('draft');
    await refusedWritingNothing(
      () => service.setCpCode(ID, 'X'.repeat(301), B),
      `Template verification '${ID}' cannot take the CP code: the CP code is 301 characters, over the 300 allowed. Nothing was written.`,
    );
    expect((await service.setCpCode(ID, ` ${'X'.repeat(300)} `, B)).cpCode).toBe('X'.repeat(300));
  });

  it('a missing record', async () => {
    stage('draft');
    await refusedWritingNothing(
      () => service.setCpCode(`${TEMPLATE_ID}_v9`, 'SCS-CP-01', B),
      `Template verification '${TEMPLATE_ID}_v9' cannot take the CP code: it does not exist. Nothing was written.`,
    );
  });
});

// -- S5 ---------------------------------------------------------------------------------

describe('S5 - approve needs a saved CP code (V117)', () => {
  it('refuses a prepared record that meets everything else but has no CP code; after setCpCode it approves and the CP code is unchanged', async () => {
    stage('prepared');
    expect(stored().cpCode).toBeNull();
    await refusedWritingNothing(
      () => service.approve(ID, signatureOf(B, 'Approver B'), B),
      `Template verification '${ID}' cannot be approved: the CP code is not saved; the approver saves it in the formula confirmation section (V117). Nothing was written.`,
    );

    await service.setCpCode(ID, CP_CODE, B);
    const approved = await service.approve(ID, signatureOf(B, 'Approver B'), B);
    expect(approved.status).toBe('approved');
    expect(approved.cpCode).toBe(CP_CODE);
    expect(stored().cpCode).toBe(CP_CODE);
  }, SLOW);

  it('a stored blank CP code is refused as well', async () => {
    stage('prepared');
    fakeStore().set(`templateVerifications/${ID}`, { data: { ...stored(), cpCode: '   ' }, version: 1 });
    await refusedWritingNothing(() => service.approve(ID, signatureOf(B, 'Approver B'), B), /the CP code is not saved/);
  }, SLOW);
});
