/**
 * phase80h2VerificationEvidence.test.ts
 *
 * Phase 80H2 Task 5b - the calculator photos of a template verification
 * (owner rulings V57-V60): the Task 1 gate (section 1), then
 * templateVerificationService.ts against the shared Firestore fake and the
 * Storage fake (fakeStorage.ts, which does not apply storage.rules), with the
 * Force ISO 7500-1 Rev.3 fixture published as version 1 (sections 2a-2i).
 */

import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// Firebase faked as phase80hVerificationService.test.ts:24-86 (copied, not
// imported): the shared Firestore fake, refusing a transaction read after a
// write and an undefined value; one request time per transaction; a count of
// runTransaction calls. Added here: two hooks on the next runTransaction - run
// a function first (another user's write meanwhile) or fail (a failed
// transaction after the upload) - and the Storage fake.
vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  const { sharedFakeStorage } = await import('./fakeStorage');
  const fake = createFakeFirestore();
  const storageFake = sharedFakeStorage();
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
  let beforeNext: (() => void) | null = null;
  let failNext: string | null = null;
  const runTransaction = (db: unknown, updateFn: (transaction: any) => Promise<unknown>) => {
    transactionCalls += 1;
    if (beforeNext !== null) {
      const run = beforeNext;
      beforeNext = null;
      run();
    }
    if (failNext !== null) {
      const message = failNext;
      failNext = null;
      return Promise.reject(new Error(message));
    }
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
  return {
    ...fake,
    runTransaction,
    transactionCalls: () => transactionCalls,
    beforeNextTransaction: (run: () => void) => {
      beforeNext = run;
    },
    failNextTransaction: (message: string) => {
      failNext = message;
    },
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
import { recorderTemplateService } from '../recorderTemplateService';
import type { RecorderTemplate } from '../../types';
import type { HandEntry, VerificationConclusion, VerificationSignature } from '../../types/templateVerification';
import { buildCalculationInventory, type CalculationInventory, type InventoryItem } from '../templateVerification/calculationInventory';
import { DEFAULT_TEMPLATE_RANGES } from '../templateVerification/defaultRanges';
import { generateMockupSets } from '../templateVerification/mockupGenerator';
import type { TemplateRanges } from '../templateVerification/mockupRanges';
import { buildSamplePlan, type SamplePlan, type SampleStep } from '../templateVerification/samplePlan';
import { sharedFakeStorage } from './fakeStorage';
import {
  EVIDENCE_CONTENT_TYPES,
  MAX_EVIDENCE_BYTES,
  evidenceFileNameOf,
  evidenceFolderOf,
  evidenceEntryFolderOf,
  evidenceIssue,
  evidencePathOf,
  isNumericStep,
  sha256HexOf,
} from '../templateVerification/verificationEvidence';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import { CROSSHEAD_REV2_TEMPLATE } from './fixtures/crossheadE2309Rev2Template';
import { CROSSHEAD_SPEED_CERT_TEMPLATE } from './fixtures/crossheadE2658CertificateTemplate';
import { E2309_RANGES, E2658_RANGES, FORCE_RANGES } from './fixtures/templateVerificationRanges';

const SLOW = 120_000;

describe('1 - Task 1 gate: the pure evidence module', () => {
  it('1-i sha256HexOf gives the known digests', async () => {
    expect(await sha256HexOf(new Uint8Array(0))).toBe('E3B0C44298FC1C149AFBF4C8996FB92427AE41E4649B934CA495991B7852B855');
    expect(await sha256HexOf(new TextEncoder().encode('abc'))).toBe(
      'BA7816BF8F01CFEA414140DE5DAE2223B00361A396177A9CB410FF61F20015AD',
    );
  });

  it('1-ii numeric and text steps of the three plans built as 80G2 builds them (Force 76 / 27, V39)', () => {
    const cases: Array<[string, RecorderTemplate, TemplateRanges]> = [
      ['Force', FORCE_REV3_TEMPLATE, FORCE_RANGES],
      ['E2309', CROSSHEAD_REV2_TEMPLATE, E2309_RANGES],
      ['E2658', CROSSHEAD_SPEED_CERT_TEMPLATE, E2658_RANGES],
    ];
    const counts: Record<string, { steps: number; numeric: number; text: number; boolean: number; nonFinite: number; other: number }> = {};
    for (const [name, template, ranges] of cases) {
      const plan = buildSamplePlan(template, generateMockupSets(template, ranges));
      const values = plan.steps.map((step) => step.appValue);
      counts[name] = {
        steps: plan.steps.length,
        numeric: plan.steps.filter(isNumericStep).length,
        text: values.filter((v) => typeof v === 'string').length,
        boolean: values.filter((v) => typeof v === 'boolean').length,
        nonFinite: values.filter((v) => typeof v === 'number' && !Number.isFinite(v)).length,
        other: values.filter((v) => typeof v !== 'number' && typeof v !== 'string' && typeof v !== 'boolean').length,
      };
    }
    // Printed for the RESULT (the E2309 and E2658 counts were not known to the planner).
    console.log(`[80H2 gate 1-ii] ${JSON.stringify(counts)}`);
    expect(counts.Force).toEqual({ steps: 103, numeric: 76, text: 27, boolean: 0, nonFinite: 0, other: 0 });
    for (const name of ['E2309', 'E2658']) {
      expect(counts[name].numeric + counts[name].text + counts[name].boolean).toBe(counts[name].steps);
      expect(counts[name].nonFinite).toBe(0);
      expect(counts[name].other).toBe(0);
    }
  }, SLOW);

  it('1-iii evidenceIssue: PNG and JPEG of 1 byte to exactly 10 MiB; nothing else', () => {
    expect(MAX_EVIDENCE_BYTES).toBe(10_485_760);
    expect(EVIDENCE_CONTENT_TYPES).toEqual(['image/png', 'image/jpeg']);
    for (const type of EVIDENCE_CONTENT_TYPES) {
      expect(evidenceIssue({ type, size: 1 })).toBeNull();
      expect(evidenceIssue({ type, size: MAX_EVIDENCE_BYTES })).toBeNull();
    }
    expect(evidenceIssue({ type: 'image/png', size: MAX_EVIDENCE_BYTES + 1 })).toBe(
      'the calculator photo is 10485761 bytes, over the 10485760 allowed',
    );
    expect(evidenceIssue({ type: 'image/jpeg', size: 0 })).toBe('the calculator photo is 0 bytes; it is empty');
    for (const type of ['image/gif', 'image/heic', 'application/pdf', '', 'IMAGE/PNG']) {
      expect(evidenceIssue({ type, size: 100 })).toBe(
        `the calculator photo is of type ${JSON.stringify(type)}; it must be image/png or image/jpeg`,
      );
    }
  });

  it('1-iv the path, the folder and the file name', () => {
    const sha256 = '497790947D4666760CE38F3C00E852C71FDB66CAE849BAE8E9EDE352719E1581';
    expect(evidencePathOf('force-iso-7500-1-rev3_v1', 's12_2', sha256)).toBe(`templateVerifications/force-iso-7500-1-rev3_v1/evidence/s12_2/${sha256}`);
    expect(evidenceEntryFolderOf('force-iso-7500-1-rev3_v1', 's12_2')).toBe('templateVerifications/force-iso-7500-1-rev3_v1/evidence/s12_2');
    for (const bad of [sha256.toLowerCase(), sha256.slice(1)]) {
      expect(() => evidencePathOf('force-iso-7500-1-rev3_v1', 's12_2', bad)).toThrow(
        `A calculator photo path needs the SHA-256 as 64 uppercase hex characters, not ${JSON.stringify(bad)}.`,
      );
    }
    expect(evidenceFolderOf('force-iso-7500-1-rev3_v1')).toBe('templateVerifications/force-iso-7500-1-rev3_v1/evidence');
    expect(evidenceFileNameOf('s12_2', 'image/png')).toBe('s12_2.png');
    expect(evidenceFileNameOf('s12_2', 'image/jpeg')).toBe('s12_2.jpg');
  });
});

// -- Sections 2: the service with the two fakes -------------------------------------------

type FakeEntry = { data: Record<string, any>; version: number };
const mock = firebaseMock as unknown as {
  store: Map<string, FakeEntry>;
  Timestamp: { fromDate(d: Date): unknown };
  transactionCalls(): number;
  beforeNextTransaction(run: () => void): void;
  failNextTransaction(message: string): void;
};
const files = sharedFakeStorage();

const TEMPLATE_ID = FORCE_REV3_TEMPLATE.id;
const ID = `${TEMPLATE_ID}_v1`;
const FOLDER = `templateVerifications/${ID}/evidence`;
const A = 'uid-preparer-a';
const B = 'uid-approver-b';
const CALCULATOR = 'Casio fx-991EX, 10 digits shown';
const PVR = 'PVR-LIMS-2026-01 Rev.0';

const refusal = (action: string, why: string): string => `Template verification '${ID}' ${action}: ${why} Nothing was written.`;
const entryAction = (stepNo: number): string => `cannot take a hand value for step ${stepNo}`;
const correctionAction = (stepNo: number): string => `cannot take a correction of step ${stepNo}`;

/** A 1 x 1 PNG (70 bytes, chunk CRCs checked), and a different one for a correction. */
const PNG_1X1 = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0));
const PNG_OTHER = Uint8Array.from([...PNG_1X1, 0x00]);
/** Bytes given as image/jpeg (the service does not decode a photo; it stores the bytes as given). */
const JPEG_BYTES = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xff, 0xd9]);
const png = (bytes: Uint8Array = PNG_1X1): Blob => new Blob([bytes], { type: 'image/png' });

const signatureOf = (uid: string, name: string): VerificationSignature => ({
  signatureData: 'data:image/png;base64,AAAA',
  signerName: name,
  signedDate: new Date('2026-11-18T07:00:00.000Z'),
  signedByUid: uid,
});
const conformingInput = (item: InventoryItem): FormulaConfirmationInput => ({
  conforms: true,
  cpClause: 'SCS-CP-01 clause 7.2',
  description: item.kind === 'function' ? `${item.key}: computed as the CP states.` : null,
  note: null,
  reason: null,
});
const textOf = (step: SampleStep): string => (typeof step.appValue === 'string' ? step.appValue : String(step.appValue));

let plan: SamplePlan;
let inventory: CalculationInventory;
let confirmedStage: Array<[string, FakeEntry]>;

const stepAt = (stepNo: number): SampleStep => plan.steps[stepNo - 1];
const firstStep = (numeric: boolean, after = 0): SampleStep =>
  plan.steps.find((step) => step.stepNo > after && isNumericStep(step) === numeric) as SampleStep;

/** Enters steps from..to in order, with a photo for every numeric step and null for every text step. */
async function enterSteps(from: number, to: number): Promise<void> {
  for (let stepNo = from; stepNo <= to; stepNo += 1) {
    const step = stepAt(stepNo);
    await service.submitEntry(ID, stepNo, textOf(step), A, isNumericStep(step) ? png() : null);
  }
}

/** Firestore and Storage, compared before and after. */
const everything = () => ({
  documents: [...mock.store.entries()].map(([path, entry]) => [path, entry.version, JSON.stringify(entry.data)]),
  files: files.paths().map((path) => [path, Array.from((files.readObject(path) as { bytes: Uint8Array }).bytes)]),
});
async function refusedStoringNothing(act: () => Promise<unknown>, message: string): Promise<void> {
  const before = everything();
  await expect(act()).rejects.toThrow(message);
  expect(everything()).toEqual(before);
}
const entryDocument = (stepNo: number, n: number): Record<string, any> | undefined =>
  mock.store.get(`templateVerifications/${ID}/entries/s${stepNo}_${n}`)?.data;
const filesUnder = (): string[] => files.paths().filter((path) => path.startsWith(`${FOLDER}/`));

beforeAll(async () => {
  mock.store.clear();
  files.clear();
  const { createdAt, updatedAt, ...rest } = FORCE_REV3_TEMPLATE;
  mock.store.set(`recorderTemplateVersions/${TEMPLATE_ID}_v1`, {
    data: {
      templateId: TEMPLATE_ID,
      version: 1,
      snapshot: { ...rest, version: 1, status: 'active', createdAt: mock.Timestamp.fromDate(createdAt), updatedAt: mock.Timestamp.fromDate(updatedAt) },
      publishedAt: mock.Timestamp.fromDate(new Date('2026-11-11T00:00:00.000Z')),
      publishedBy: 'uid-admin',
    },
    version: 0,
  });
  await recorderTemplateService.getVersion(TEMPLATE_ID, 1);
  await service.saveRanges(TEMPLATE_ID, DEFAULT_TEMPLATE_RANGES[0].ranges, A);
  await service.createDraft(TEMPLATE_ID, 1, A);
  const locked = await service.lockSets(ID, A);
  plan = JSON.parse(locked.planJson as string) as SamplePlan;
  inventory = buildCalculationInventory(JSON.parse(locked.snapshotJson) as RecorderTemplate);
  await service.confirmSample(ID, A);
  confirmedStage = [...mock.store.entries()].map(([path, entry]) => [path, { data: entry.data, version: entry.version }]);
}, SLOW);

/** Every test starts from the confirmed sample, with no hand value and no file. */
beforeEach(() => {
  mock.store.clear();
  for (const [path, entry] of confirmedStage) mock.store.set(path, { data: entry.data, version: entry.version });
  files.clear();
});

describe('2 - the service with the calculator photos (V57-V60)', () => {
  it('the plan of the stored draft is the Force plan of the gate: 103 steps, 76 numeric, 27 text', () => {
    expect(plan.steps).toHaveLength(103);
    expect(plan.steps.filter(isNumericStep)).toHaveLength(76);
    expect(plan.steps.filter((step) => typeof step.appValue === 'string')).toHaveLength(27);
  });

  it('2a a numeric step without a photo is refused (V58); a text step with null, and a text step with a photo, are stored', async () => {
    const numeric = firstStep(true);
    await enterSteps(1, numeric.stepNo - 1);
    await refusedStoringNothing(
      () => service.submitEntry(ID, numeric.stepNo, textOf(numeric), A, null),
      refusal(entryAction(numeric.stepNo), `step ${numeric.stepNo} is a number; its calculator photo is required (V58).`),
    );
    expect(entryDocument(numeric.stepNo, 1)).toBeUndefined();
    expect(files.readObject(evidencePathOf(ID, `s${numeric.stepNo}_1`, await sha256HexOf(PNG_1X1)))).toBeUndefined();

    const text = firstStep(false, numeric.stepNo);
    await enterSteps(numeric.stepNo, text.stepNo - 1);
    const withoutPhoto = await service.submitEntry(ID, text.stepNo, textOf(text), A, null);
    expect(withoutPhoto.evidence).toBeNull();
    expect(entryDocument(text.stepNo, 1)?.evidence).toBeNull();
    expect(files.readObject(evidencePathOf(ID, `s${text.stepNo}_1`, await sha256HexOf(PNG_1X1)))).toBeUndefined();

    const text2 = firstStep(false, text.stepNo);
    await enterSteps(text.stepNo + 1, text2.stepNo - 1);
    const withPhoto = await service.submitEntry(ID, text2.stepNo, textOf(text2), A, png());
    const path = evidencePathOf(ID, `s${text2.stepNo}_1`, await sha256HexOf(PNG_1X1));
    expect(withPhoto.evidence).toEqual({ path, fileName: `s${text2.stepNo}_1.png`, contentType: 'image/png', bytes: 70, sha256: await sha256HexOf(PNG_1X1) });
    expect(files.readObject(path)?.bytes).toEqual(PNG_1X1);
  }, SLOW);

  it('2b the stored evidence is the photo as given: path, file name, type, size, SHA-256 of the stored bytes (PNG and JPEG)', async () => {
    const pngStep = firstStep(true);
    await enterSteps(1, pngStep.stepNo - 1);
    const pngEntry = await service.submitEntry(ID, pngStep.stepNo, textOf(pngStep), A, png());
    const jpegStep = firstStep(true, pngStep.stepNo);
    await enterSteps(pngStep.stepNo + 1, jpegStep.stepNo - 1);
    const jpeg = new Blob([JPEG_BYTES], { type: 'image/jpeg' });
    const jpegEntry = await service.submitEntry(ID, jpegStep.stepNo, textOf(jpegStep), A, jpeg);

    for (const [entry, blob, bytes, contentType, extension] of [
      [pngEntry, png(), PNG_1X1, 'image/png', 'png'],
      [jpegEntry, jpeg, JPEG_BYTES, 'image/jpeg', 'jpg'],
    ] as Array<[HandEntry, Blob, Uint8Array, string, string]>) {
      const path = evidencePathOf(ID, entry.id, await sha256HexOf(bytes));
      const stored = files.readObject(path);
      expect(stored?.bytes).toEqual(bytes);
      const sha256 = await sha256HexOf(stored?.bytes as Uint8Array);
      expect(entry.evidence).toEqual({ path, fileName: `${entry.id}.${extension}`, contentType, bytes: blob.size, sha256 });
      expect(stored?.contentType).toBe(contentType);
      expect(stored?.customMetadata).toEqual({ sha256 });
      expect(entryDocument(entry.stepNo, 1)?.evidence).toEqual(entry.evidence);
    }
    expect(jpegEntry.evidence?.sha256).not.toBe(pngEntry.evidence?.sha256);
  }, SLOW);

  it('2c refused, storing nothing: GIF, PDF, no type, 0 bytes, 10 MiB + 1, not a Blob, undefined; exactly 10 MiB is stored', async () => {
    const numeric = firstStep(true);
    await enterSteps(1, numeric.stepNo - 1);
    const submit = (evidence: unknown) => () => service.submitEntry(ID, numeric.stepNo, textOf(numeric), A, evidence as Blob | null);
    const action = entryAction(numeric.stepNo);
    for (const type of ['image/gif', 'application/pdf', '']) {
      await refusedStoringNothing(
        submit(new Blob([PNG_1X1], { type })),
        refusal(action, `the calculator photo is of type ${JSON.stringify(type)}; it must be image/png or image/jpeg.`),
      );
    }
    await refusedStoringNothing(submit(new Blob([], { type: 'image/png' })), refusal(action, 'the calculator photo is 0 bytes; it is empty.'));
    await refusedStoringNothing(
      submit(new Blob([new Uint8Array(MAX_EVIDENCE_BYTES + 1)], { type: 'image/jpeg' })),
      refusal(action, `the calculator photo is ${MAX_EVIDENCE_BYTES + 1} bytes, over the ${MAX_EVIDENCE_BYTES} allowed.`),
    );
    await refusedStoringNothing(submit('a photo'), refusal(action, 'the calculator photo is not a file (a Blob).'));
    await refusedStoringNothing(submit(undefined), refusal(action, 'the photo is not given; pass null for none.'));

    const largest = new Uint8Array(MAX_EVIDENCE_BYTES);
    largest[0] = 0xff;
    largest[MAX_EVIDENCE_BYTES - 1] = 0xd9;
    const entry = await service.submitEntry(ID, numeric.stepNo, textOf(numeric), A, new Blob([largest], { type: 'image/jpeg' }));
    expect(entry.evidence?.bytes).toBe(MAX_EVIDENCE_BYTES);
    expect(files.readObject(evidencePathOf(ID, entry.id, await sha256HexOf(largest)))?.bytes.length).toBe(MAX_EVIDENCE_BYTES);
    expect(entry.evidence?.sha256).toBe(await sha256HexOf(largest));
  }, SLOW);

  it('2d a correction of a numeric step: refused without a photo; with one, s{k}_2 has its own path and SHA-256, and s{k}_1 keeps its photo', async () => {
    const numeric = firstStep(true);
    await enterSteps(1, numeric.stepNo);
    const first = entryDocument(numeric.stepNo, 1)?.evidence;
    await refusedStoringNothing(
      () => service.submitCorrection(ID, numeric.stepNo, '5.4', 'Typing error.', A, null),
      refusal(correctionAction(numeric.stepNo), `step ${numeric.stepNo} is a number; its calculator photo is required (V58).`),
    );
    const correction = await service.submitCorrection(ID, numeric.stepNo, '5.4', 'Typing error.', A, png(PNG_OTHER));
    expect(correction.id).toBe(`s${numeric.stepNo}_2`);
    expect(correction.evidence).toEqual({
      path: evidencePathOf(ID, `s${numeric.stepNo}_2`, await sha256HexOf(PNG_OTHER)),
      fileName: `s${numeric.stepNo}_2.png`,
      contentType: 'image/png',
      bytes: PNG_OTHER.length,
      sha256: await sha256HexOf(PNG_OTHER),
    });
    expect(correction.evidence?.sha256).not.toBe(first.sha256);
    expect(files.readObject(evidencePathOf(ID, `s${numeric.stepNo}_1`, first.sha256))?.bytes).toEqual(PNG_1X1);
    expect(entryDocument(numeric.stepNo, 1)?.evidence).toEqual(first);
    expect(files.readObject(evidencePathOf(ID, `s${numeric.stepNo}_2`, await sha256HexOf(PNG_OTHER)))?.bytes).toEqual(PNG_OTHER);
  }, SLOW);

  it('2d another correction of the step entered between the pre-check and the transaction: refused, the photo removed', async () => {
    const numeric = firstStep(true);
    await enterSteps(1, numeric.stepNo);
    const path2 = evidencePathOf(ID, `s${numeric.stepNo}_2`, await sha256HexOf(PNG_OTHER));
    mock.beforeNextTransaction(() => {
      mock.store.set(`templateVerifications/${ID}/entries/s${numeric.stepNo}_2`, {
        data: {
          stepNo: numeric.stepNo,
          n: 2,
          kind: 'correction',
          valueText: '5.3',
          correctsEntryId: `s${numeric.stepNo}_1`,
          reason: 'Entered meanwhile.',
          enteredBy: A,
          enteredAt: mock.Timestamp.fromDate(new Date('2026-11-18T08:00:00.000Z')),
          evidence: null,
        },
        version: 0,
      });
    });
    await expect(service.submitCorrection(ID, numeric.stepNo, '5.4', 'Typing error.', A, png(PNG_OTHER))).rejects.toThrow(
      `${refusal(correctionAction(numeric.stepNo), `another correction of step ${numeric.stepNo} was entered meanwhile.`)} ` +
        `The calculator photo uploaded to '${path2}' was removed.`,
    );
    expect(entryDocument(numeric.stepNo, 3)).toBeUndefined();
    expect(files.readObject(path2)).toBeUndefined();
  }, SLOW);

  it('2e the transaction fails after the upload: no entry, the photo removed; with the delete failing too, the error names the path left', async () => {
    const numeric = firstStep(true);
    await enterSteps(1, numeric.stepNo - 1);
    const path = evidencePathOf(ID, `s${numeric.stepNo}_1`, await sha256HexOf(PNG_1X1));
    const submit = () => service.submitEntry(ID, numeric.stepNo, textOf(numeric), A, png());

    mock.failNextTransaction('Simulated transaction failure.');
    await expect(submit()).rejects.toThrow(`Simulated transaction failure. The calculator photo uploaded to '${path}' was removed.`);
    expect(entryDocument(numeric.stepNo, 1)).toBeUndefined();
    expect(files.readObject(path)).toBeUndefined();

    mock.failNextTransaction('Simulated transaction failure.');
    files.failNextDelete('Simulated delete failure.');
    await expect(submit()).rejects.toThrow(
      `Simulated transaction failure. The calculator photo uploaded to '${path}' could not be removed (Simulated delete failure.); ` +
        'deleting the draft (deleteDraft) removes it.',
    );
    expect(entryDocument(numeric.stepNo, 1)).toBeUndefined();
    expect(files.readObject(path)?.bytes).toEqual(PNG_1X1);

    // The upload itself fails: nothing stored. The stored size differs: refused, the photo removed.
    files.clear();
    files.failNextUpload('Simulated upload failure.');
    await refusedStoringNothing(
      submit,
      refusal(entryAction(numeric.stepNo), `the calculator photo could not be stored at '${path}': Simulated upload failure.`),
    );
    files.nextUploadReportsSize(69);
    await expect(submit()).rejects.toThrow(
      `Template verification '${ID}' ${entryAction(numeric.stepNo)}: the calculator photo was stored with 69 bytes, not the 70 given. ` +
        `The calculator photo uploaded to '${path}' was removed. The hand value was not written.`,
    );
    expect(entryDocument(numeric.stepNo, 1)).toBeUndefined();
    expect(files.readObject(path)).toBeUndefined();

    // A retry stores it.
    const entry = await submit();
    expect(entry.evidence?.path).toBe(path);
    expect(files.readObject(path)?.bytes).toEqual(PNG_1X1);
  }, SLOW);

  it('2f signPrepared refuses a numeric step whose latest entry has no photo (written past the service); after a correction with a photo it signs', async () => {
    await enterSteps(1, 103);
    await service.setCalculator(ID, CALCULATOR, A);
    await service.setPlatformValidationReport(ID, PVR, A);
    const numeric = firstStep(true, 10);
    mock.store.set(`templateVerifications/${ID}/entries/s${numeric.stepNo}_2`, {
      data: {
        stepNo: numeric.stepNo,
        n: 2,
        kind: 'correction',
        valueText: textOf(numeric),
        correctsEntryId: `s${numeric.stepNo}_1`,
        reason: 'Written by a client past the service.',
        enteredBy: A,
        enteredAt: mock.Timestamp.fromDate(new Date('2026-11-18T08:00:00.000Z')),
        evidence: null,
      },
      version: 0,
    });
    await refusedStoringNothing(
      () => service.signPrepared(ID, signatureOf(A, 'Preparer A'), A),
      refusal('cannot be signed by the preparer', `these number steps have no calculator photo: ${numeric.stepNo}.`),
    );
    await service.submitCorrection(ID, numeric.stepNo, textOf(numeric), 'The photo was missing.', A, png(PNG_OTHER));
    const prepared = await service.signPrepared(ID, signatureOf(A, 'Preparer A'), A);
    expect(prepared.status).toBe('prepared');
  }, SLOW);

  it('2g deleteDraft deletes the record, entries and confirmations in one transaction, then every photo and an orphan; deleteLeftoverEvidence', async () => {
    await enterSteps(1, 12);
    const item = inventory.items[0];
    await service.confirmFormula(ID, item.key, conformingInput(item), B);
    const orphan = `${FOLDER}/s99_1`;
    files.putObject(orphan, PNG_OTHER);
    const photos = filesUnder();
    expect(photos.length).toBe(plan.steps.slice(0, 12).filter(isNumericStep).length + 1);

    const before = mock.transactionCalls();
    await service.deleteDraft(ID, A);
    expect(mock.transactionCalls() - before).toBe(1);
    expect([...mock.store.keys()].filter((path) => path.startsWith(`templateVerifications/${ID}`))).toEqual([]);
    expect(filesUnder()).toEqual([]);

    // Again, with the first delete failing: the error names the file left; deleteLeftoverEvidence removes it.
    mock.store.clear();
    for (const [path, entry] of confirmedStage) mock.store.set(path, { data: entry.data, version: entry.version });
    await enterSteps(1, 12);
    files.putObject(orphan, PNG_OTHER);
    await expect(service.deleteLeftoverEvidence(ID, A)).rejects.toThrow(
      refusal('cannot have its leftover calculator photos deleted', 'it still exists; delete the draft with deleteDraft.'),
    );
    const first = filesUnder()[0];
    files.failNextDelete('Simulated delete failure.');
    await expect(service.deleteDraft(ID, A)).rejects.toThrow(
      `Template verification '${ID}' was deleted with its hand values and confirmations, but these calculator photos could not be deleted: ` +
        `'${first}' (Simulated delete failure.); remove them with deleteLeftoverEvidence.`,
    );
    expect([...mock.store.keys()].filter((path) => path.startsWith(`templateVerifications/${ID}`))).toEqual([]);
    expect(filesUnder()).toEqual([first]);
    expect(await service.deleteLeftoverEvidence(ID, A)).toBe(1);
    expect(filesUnder()).toEqual([]);
    expect(await service.deleteLeftoverEvidence(ID, A)).toBe(0);
  }, SLOW);

  it('2h the strict reader refuses an entry whose evidence is missing, has a sixth key, names another path, has a lowercase SHA-256, or a wrong file name', async () => {
    const entry = await service.submitEntry(ID, 1, textOf(stepAt(1)), A, png());
    const stored = entryDocument(1, 1) as Record<string, any>;
    const good = { ...stored.evidence };
    expect(await service.getEntries(ID)).toEqual([entry]);
    const unreadable = `Hand value 's1_1' of Template verification '${ID}' cannot be read: evidence is missing or not of its type.`;
    const { evidence: _missing, ...withoutEvidence } = stored;
    const cases: Array<Record<string, any>> = [
      withoutEvidence,
      { ...stored, evidence: { ...good, note: 'a sixth key' } },
      { ...stored, evidence: { ...good, path: evidencePathOf(ID, 's2_1', good.sha256) } },
      { ...stored, evidence: { ...good, sha256: good.sha256.toLowerCase() } },
      { ...stored, evidence: { ...good, contentType: 'image/jpeg' } },
      { ...stored, evidence: { ...good, bytes: 0 } },
      { ...stored, evidence: 'a photo' },
    ];
    for (const data of cases) {
      mock.store.set(`templateVerifications/${ID}/entries/s1_1`, { data, version: 9 });
      await expect(service.getEntries(ID)).rejects.toThrow(unreadable);
    }
  });

  it('2i full Force run: 103 hand values (76 photos), sign, every formula confirmed by another user, approve: all agree, 76 files', async () => {
    await enterSteps(1, 103);
    await service.setCalculator(ID, CALCULATOR, A);
    await service.setPlatformValidationReport(ID, PVR, A);
    await service.signPrepared(ID, signatureOf(A, 'Preparer A'), A);
    for (const item of inventory.items) await service.confirmFormula(ID, item.key, conformingInput(item), B);
    await service.setCpCode(ID, 'SCS-CP-01', B);
    const approved = await service.approve(ID, signatureOf(B, 'Approver B'), B);
    expect(approved.status).toBe('approved');
    const conclusion = JSON.parse(approved.conclusionJson as string) as VerificationConclusion;
    expect(conclusion).toMatchObject({ stepsTotal: 103, stepsDisagree: [], itemsNotConforming: [], allAgree: true });
    expect(filesUnder()).toHaveLength(76);
    const entries = await service.getEntries(ID);
    expect(entries.filter((entry) => entry.evidence !== null)).toHaveLength(76);
    for (const entry of entries) {
      expect(entry.evidence === null).toBe(!isNumericStep(stepAt(entry.stepNo)));
      if (entry.evidence !== null) {
        expect(await sha256HexOf(files.readObject(entry.evidence.path)?.bytes as Uint8Array)).toBe(entry.evidence.sha256);
      }
    }
  }, SLOW);
});

// -- Section 3: the shared-path race (Phase 80H2 correction, V62) ---------------------------

const PREPARER_B = 'uid-preparer-b';

/** A promise and its resolve, to hold one submission while the other goes on. */
function deferred(): { promise: Promise<void>; resolve: () => void } {
  let resolve: () => void = () => undefined;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

/** Every stored photo of one entry: a file at the flat path `${FOLDER}/${entryId}`, or any file in the folder of that name. */
const photosOfEntry = (entryId: string): string[] =>
  files.paths().filter((path) => path === `${FOLDER}/${entryId}` || path.startsWith(`${FOLDER}/${entryId}/`));

/** The SHA-256 of the stored file at `path`, or null when there is none. */
async function hashAt(path: string): Promise<string | null> {
  const stored = files.readObject(path);
  return stored === undefined ? null : sha256HexOf(stored.bytes);
}

/**
 * Two preparers submit the same numeric step k through submitEntry, A with photoA and B with photoB, in this
 * order: (1) A's pre-check and upload; (2) B's pre-check and upload; (3) A's transaction commits; (4) B's
 * transaction is refused; (5) B's clean-up runs. The Storage fake's afterNextUpload holds each upload after its
 * bytes are stored; beforeNextTransaction takes the file at A's path when B's transaction starts (4).
 */
async function raceSameStep(photoA: Uint8Array, photoB: Uint8Array) {
  const step = firstStep(true);
  await enterSteps(1, step.stepNo - 1);
  const bUploaded = deferred();
  const aCommitted = deferred();
  const race: { b?: Promise<HandEntry> } = {};
  files.afterNextUpload(async () => {
    // (1) done: A's photo is stored; A waits here until B's photo is stored too.
    files.afterNextUpload(async () => {
      // (2) done: B's photo is stored; B waits here until A's transaction has committed.
      bUploaded.resolve();
      await aCommitted.promise;
    });
    const b = service.submitEntry(ID, step.stepNo, textOf(step), PREPARER_B, png(photoB));
    race.b = b;
    b.catch(() => undefined).finally(() => bUploaded.resolve());
    await bUploaded.promise;
  });
  const entryA = await service.submitEntry(ID, step.stepNo, textOf(step), A, png(photoA)); // (3)
  const pathA = entryA.evidence?.path as string;
  let atB: Uint8Array | null = null;
  mock.beforeNextTransaction(() => {
    // (4) B's transaction starts: the file at A's path now.
    const stored = files.readObject(pathA);
    atB = stored === undefined ? null : new Uint8Array(stored.bytes);
  });
  aCommitted.resolve();
  const errorB = await (race.b as Promise<HandEntry>).then(
    () => null,
    (error: unknown) => error as Error,
  ); // (5) B's clean-up has run when B's submission settles.
  return { step, entryA, pathA, errorB, atB: atB as Uint8Array | null };
}

describe('3 - the shared-path race (V62)', () => {
  it('3-i the gate: two submissions of one step with different photos; the file at the entry path is the photo its SHA-256 names, and no other photo of the entry is left', async () => {
    const { step, entryA, pathA, errorB, atB } = await raceSameStep(PNG_1X1, PNG_OTHER);
    expect(errorB?.message).toContain(
      refusal(entryAction(step.stepNo), `the step has a hand value already ('s${step.stepNo}_1'), which never changes; enter a correction instead.`),
    );
    const shaA = await sha256HexOf(PNG_1X1);
    const observed = {
      entrySha256: entryA.evidence?.sha256,
      atBTransaction: atB === null ? null : await sha256HexOf(atB),
      afterCleanUp: await hashAt(pathA),
      otherPhotosOfEntry: photosOfEntry(entryA.id).filter((path) => path !== pathA),
    };
    expect(observed).toEqual({ entrySha256: shaA, atBTransaction: shaA, afterCleanUp: shaA, otherPhotosOfEntry: [] });
  }, SLOW);

  it('3-ii the gate scenario: A stored at its own path with its SHA-256; B refused, its photo removed; one file left in the entry folder', async () => {
    const { step, entryA, pathA, errorB } = await raceSameStep(PNG_1X1, PNG_OTHER);
    const entryId = `s${step.stepNo}_1`;
    const shaA = await sha256HexOf(PNG_1X1);
    const pathB = evidencePathOf(ID, entryId, await sha256HexOf(PNG_OTHER));
    expect(pathA).toBe(evidencePathOf(ID, entryId, shaA));
    expect(entryA.evidence).toEqual({ path: pathA, fileName: `${entryId}.png`, contentType: 'image/png', bytes: PNG_1X1.length, sha256: shaA });
    expect(entryA.enteredBy).toBe(A);
    expect(errorB?.message).toBe(
      `${refusal(entryAction(step.stepNo), `the step has a hand value already ('${entryId}'), which never changes; enter a correction instead.`)} ` +
        `The calculator photo uploaded to '${pathB}' was removed.`,
    );
    expect(entryDocument(step.stepNo, 1)?.enteredBy).toBe(A);
    expect(entryDocument(step.stepNo, 2)).toBeUndefined();
    expect(files.readObject(pathB)).toBeUndefined();
    expect(files.readObject(pathA)?.bytes).toEqual(PNG_1X1);
    expect(await hashAt(pathA)).toBe(entryA.evidence?.sha256);
    expect(photosOfEntry(entryId)).toEqual([pathA]);
    expect(files.paths().filter((path) => path.startsWith(`${evidenceEntryFolderOf(ID, entryId)}/`))).toEqual([pathA]);
  }, SLOW);

  it('3-iii the same photo sent twice: one entry; the loser keeps the file the stored entry names, and says so; one file left', async () => {
    const { step, entryA, pathA, errorB } = await raceSameStep(PNG_1X1, PNG_1X1);
    const entryId = `s${step.stepNo}_1`;
    expect(pathA).toBe(evidencePathOf(ID, entryId, await sha256HexOf(PNG_1X1)));
    expect(errorB?.message).toBe(
      `${refusal(entryAction(step.stepNo), `the step has a hand value already ('${entryId}'), which never changes; enter a correction instead.`)} ` +
        `The calculator photo uploaded to '${pathA}' was kept: the stored entry '${entryId}' names it.`,
    );
    expect(entryDocument(step.stepNo, 1)?.evidence).toEqual(entryA.evidence);
    expect(entryDocument(step.stepNo, 2)).toBeUndefined();
    expect(await hashAt(pathA)).toBe(entryA.evidence?.sha256);
    expect(photosOfEntry(entryId)).toEqual([pathA]);
  }, SLOW);

  it('3-iv deleteDraft removes the photos in entry folders (two entries, one corrected) and an orphan in the old flat shape; deleteLeftoverEvidence lists entry folders too', async () => {
    const first = firstStep(true);
    const second = firstStep(true, first.stepNo);
    await enterSteps(1, second.stepNo);
    await service.submitCorrection(ID, first.stepNo, '5.4', 'Typing error.', A, png(PNG_OTHER));
    const sha1 = await sha256HexOf(PNG_1X1);
    const sha2 = await sha256HexOf(PNG_OTHER);
    expect(photosOfEntry(`s${first.stepNo}_1`)).toEqual([evidencePathOf(ID, `s${first.stepNo}_1`, sha1)]);
    expect(photosOfEntry(`s${first.stepNo}_2`)).toEqual([evidencePathOf(ID, `s${first.stepNo}_2`, sha2)]);
    expect(photosOfEntry(`s${second.stepNo}_1`)).toEqual([evidencePathOf(ID, `s${second.stepNo}_1`, sha1)]);
    const orphan = `${FOLDER}/s99_1`;
    files.putObject(orphan, PNG_OTHER);
    expect(filesUnder()).toContain(orphan);
    expect(filesUnder()).toHaveLength(plan.steps.slice(0, second.stepNo).filter(isNumericStep).length + 2);

    await service.deleteDraft(ID, A);
    expect([...mock.store.keys()].filter((path) => path.startsWith(`templateVerifications/${ID}`))).toEqual([]);
    expect(filesUnder()).toEqual([]);

    // Left behind after the record is gone: two in entry folders and one flat orphan.
    files.putObject(evidencePathOf(ID, 's1_1', sha1), PNG_1X1);
    files.putObject(evidencePathOf(ID, 's1_2', sha2), PNG_OTHER);
    files.putObject(orphan, PNG_OTHER);
    expect(await service.deleteLeftoverEvidence(ID, A)).toBe(3);
    expect(filesUnder()).toEqual([]);
  }, SLOW);
});
