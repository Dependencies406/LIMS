/** @vitest-environment jsdom */
/**
 * phase79dCorrections.test.tsx
 *
 * Phase 79D - corrections of a signed Template Validation Record (ADR-018 D11;
 * owner rulings R35-R39). Every Phase 79D test is in this file. No test reads a
 * file at runtime; no test writes to anything but the in-memory fake.
 *
 * Task 1e is the gate: each storage refusal (R36, R37) proven to write nothing,
 * the one-line chain, the copied deviations (R38), the reason (R37), and the
 * reset refusal (R35). Task 3: the page, with the services spied on (the 79B /
 * 79C harness pattern).
 */

import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

// Firebase faked as in phase79aDossierStorage.test.ts :14-50 (copied, not imported, as the 79C
// tests copy it): the shared fake plus Firestore's refusal of a transaction read after a write and
// of an undefined value. `auth` and `deleteField` are added because the page's imports read them.
vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  const fake = createFakeFirestore();
  const refuseUndefined = (value: unknown, trail: string): void => {
    if (value === undefined) throw new Error(`Unsupported field value: undefined (found in field ${trail})`);
    if (Array.isArray(value)) value.forEach((item, i) => refuseUndefined(item, `${trail}[${i}]`));
    else if (value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
      for (const [key, item] of Object.entries(value)) refuseUndefined(item, trail ? `${trail}.${key}` : key);
    }
  };
  const runTransaction = (db: unknown, updateFn: (transaction: any) => Promise<unknown>) =>
    fake.runTransaction(db, (transaction: any) => {
      let wrote = false;
      return updateFn({
        get: (ref: unknown) => {
          if (wrote) throw new Error('Firestore transactions require all reads to be executed before all writes.');
          return transaction.get(ref);
        },
        set: (ref: unknown, data: Record<string, unknown>) => {
          refuseUndefined(data, '');
          wrote = true;
          return transaction.set(ref, data);
        },
        update: (ref: unknown, data: Record<string, unknown>) => {
          refuseUndefined(data, '');
          wrote = true;
          return transaction.update(ref, data);
        },
        delete: (ref: unknown) => {
          wrote = true;
          return transaction.delete(ref);
        },
      });
    });
  return { ...fake, runTransaction, auth: {}, deleteField: () => ({ __deleteField: true }) };
});

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: { uid: 'admin1', role: 'admin', position: 'Quality Manager' }, loading: false, isAdmin: true }),
}));

vi.mock('../../hooks/useUsers', () => ({
  useUsers: () => ({
    users: [{ uid: 'admin1', email: 'admin1@example.com', firstName: 'Admin', lastName: 'One', role: 'admin' }],
    loading: false,
    error: null,
  }),
}));

vi.mock('../../hooks/usePermission', () => ({
  usePermission: () => ({ hasPermission: true, loading: false }),
}));

import * as firebaseMock from '../firebase';
import { validationDossierService } from '../validationDossierService';
import {
  recorderTemplateService,
  TemplateVersionResetBlockedError,
  TemplateVersionResetValidatedError,
} from '../recorderTemplateService';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import { FORCE_ISO_7500_REV3_CASE_1 } from '../referenceCases/forceIso7500Rev3Case1';
import { buildDossierEvidence, type DossierEvidence } from '../validationDossierBuild';
import { useToast } from '../../hooks/useToast';
import { TemplateValidationPage } from '../../pages/TemplateValidationPage';
import type { DigitalSignature, RecorderTemplate, RecorderTemplateVersion } from '../../types';
import type { DossierDeviation, DossierDirectionTrace, ValidationDossier } from '../../types/validationDossier';

const CASE_1 = FORCE_ISO_7500_REV3_CASE_1;
const TEMPLATE_ID = FORCE_REV3_TEMPLATE.id;
/** Running case no. 1 takes seconds; the 79C tests give such a test 120 s. */
const HEAVY = 120_000;
/** 80D (R73): the Platform Validation Report saved on a draft before it is signed. */
const PVR = 'platform-validation-local-2026-11-12T02-50-47-506Z-4cf4cb45941e.md';

// -- Task 1e: storage (Firebase faked) -------------------------------------------------

type FakeEntry = { data: Record<string, any>; version: number };
const fakeStore = (): Map<string, FakeEntry> => (firebaseMock as unknown as { store: Map<string, FakeEntry> }).store;
const fakeTimestamp = (date: Date): unknown =>
  (firebaseMock as unknown as { Timestamp: { fromDate(d: Date): unknown } }).Timestamp.fromDate(date);

const DOSSIERS = 'recorderTemplateValidations';
const V3 = `${TEMPLATE_ID}_v3`;
const C2 = `${V3}_c2`;
const C3 = `${V3}_c3`;
const REASON = 'The tolerance note of case no. 1 was wrong.';

/** Version `version` of the Rev.3 template in the fake store, as publishTemplate writes it (as the 79A tests). */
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

/** Everything stored - path, write count, data - to prove that a refusal wrote nothing (as the 79A tests). */
const storeCopy = () => [...fakeStore().entries()].map(([path, entry]) => [path, entry.version, JSON.stringify(entry.data)]);

const SIGNATURE: DigitalSignature = {
  signatureData: 'data:image/png;base64,AAAA',
  signerName: 'Sample Signer',
  signerPosition: 'Technical Manager',
  signedDate: new Date('2026-11-12T03:00:00.000Z'),
};
const DEVIATION: DossierDeviation = { id: 'D1', text: 'Row 3 rounds differently in the workbook.', appliesTo: 'T row 3 M_F1' };

describe('Task 1e - corrections in storage (Firebase faked)', () => {
  const service = validationDossierService;

  beforeEach(() => {
    fakeStore().clear();
    publishVersion(3);
  });

  /** `_v3` saved, given `deviations`, and signed. */
  async function signedV3(deviations: DossierDeviation[] = []): Promise<void> {
    await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
    if (deviations.length > 0) await service.setDeviations(V3, deviations, 'uid-admin');
    await service.setPlatformValidationReport(V3, PVR, 'uid-admin'); // 80D (R73)
    await service.signDossier(V3, SIGNATURE, 'uid-signer');
  }

  it(
    'refusal 1 (unchanged): a draft is not corrected; nothing is written',
    async () => {
      await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
      const before = storeCopy();
      await expect(service.startCorrection(V3, [CASE_1], 'uid-admin', REASON)).rejects.toThrow(
        `Validation record '${V3}' is a draft. Only a signed validation record is corrected; change the draft itself.`,
      );
      expect(storeCopy()).toEqual(before);
    },
    HEAVY,
  );

  it(
    'refusal 2 (R37): no reason, an empty reason and a blank one are refused; nothing is written',
    async () => {
      await signedV3();
      const before = storeCopy();
      const message =
        `Validation record '${V3}' cannot be corrected without a reason: a correction needs a written reason ` +
        'why the signed validation record is corrected (R37). Nothing was written.';
      await expect(service.startCorrection(V3, [CASE_1], 'uid-admin')).rejects.toThrow(message);
      await expect(service.startCorrection(V3, [CASE_1], 'uid-admin', '')).rejects.toThrow(message);
      await expect(service.startCorrection(V3, [CASE_1], 'uid-admin', ' \n\t ')).rejects.toThrow(message);
      expect(storeCopy()).toEqual(before);
    },
    HEAVY,
  );

  it(
    'refusal 3 (R36): while the correction draft _c2 is open, _v3 is not corrected again; nothing is written',
    async () => {
      await signedV3();
      await service.startCorrection(V3, [CASE_1], 'uid-admin', REASON);
      const before = storeCopy();
      await expect(service.startCorrection(V3, [CASE_1], 'uid-admin', REASON)).rejects.toThrow(
        `Validation record '${V3}' cannot be corrected: the correction draft '${C2}' of template '${TEMPLATE_ID}' v3 is open. ` +
          'Continue that draft or delete it first; only one correction draft of a version is open at a time (R36). Nothing was written.',
      );
      expect(storeCopy()).toEqual(before);
    },
    HEAVY,
  );

  it(
    'the chain: sign _v3 -> correct -> sign _c2 -> correct _c2 gives _c3 superseding _c2; correcting _v3 after _c2 is signed is refused (rule 4), naming _c2',
    async () => {
      await signedV3();
      const c2 = await service.startCorrection(V3, [CASE_1], 'uid-admin', REASON);
      expect(c2).toMatchObject({ id: C2, correctionNo: 2, supersedes: V3, status: 'draft', correctionReason: REASON });
      await service.setPlatformValidationReport(C2, PVR, 'uid-admin'); // 80D (R73)
      await service.signDossier(C2, SIGNATURE, 'uid-signer');

      const before = storeCopy();
      await expect(service.startCorrection(V3, [CASE_1], 'uid-admin', REASON)).rejects.toThrow(
        `Validation record '${V3}' cannot be corrected: it is not the newest signed validation record of ` +
          `template '${TEMPLATE_ID}' v3. Only '${C2}' may be corrected (R36). Nothing was written.`,
      );
      expect(storeCopy()).toEqual(before);

      const c3 = await service.startCorrection(C2, [CASE_1], 'uid-admin', 'Second reason.');
      expect(c3).toMatchObject({ id: C3, correctionNo: 3, supersedes: C2, status: 'draft', correctionReason: 'Second reason.' });
      expect((await service.listDossiers(TEMPLATE_ID)).map((d) => [d.id, d.correctionNo, d.supersedes, d.status])).toEqual([
        [V3, 1, null, 'signed'],
        [C2, 2, V3, 'signed'],
        [C3, 3, C2, 'draft'],
      ]);
    },
    HEAVY,
  );

  it(
    'after a correction draft is deleted, the signed record may be corrected again (the same _c2 id)',
    async () => {
      await signedV3();
      await service.startCorrection(V3, [CASE_1], 'uid-admin', REASON);
      await service.deleteDraft(C2);
      const again = await service.startCorrection(V3, [CASE_1], 'uid-admin', 'Again.');
      expect(again).toMatchObject({ id: C2, supersedes: V3, correctionReason: 'Again.' });
    },
    HEAVY,
  );

  it(
    'R38: the correction starts with the deviations of the corrected record; changing them in the draft leaves the signed record as it is',
    async () => {
      const second: DossierDeviation = { id: 'D2', text: 'A note on the whole record.', appliesTo: null };
      await signedV3([DEVIATION, second]);
      const signedBefore = JSON.stringify(fakeStore().get(`${DOSSIERS}/${V3}`)!.data);

      const c2 = await service.startCorrection(V3, [CASE_1], 'uid-admin', REASON);
      expect(c2.deviations).toEqual([DEVIATION, second]);
      expect(fakeStore().get(`${DOSSIERS}/${C2}`)!.data.deviations).toEqual([DEVIATION, second]);

      const edited = await service.setDeviations(C2, [{ ...DEVIATION, text: 'Changed in the correction.' }], 'uid-admin');
      expect(edited.deviations).toEqual([{ ...DEVIATION, text: 'Changed in the correction.' }]);
      expect(JSON.stringify(fakeStore().get(`${DOSSIERS}/${V3}`)!.data)).toBe(signedBefore);
      expect((await service.getDossier(V3))!.deviations).toEqual([DEVIATION, second]);
    },
    HEAVY,
  );

  it(
    'R37: the reason is stored trimmed; a first record stores null',
    async () => {
      await signedV3();
      expect(fakeStore().get(`${DOSSIERS}/${V3}`)!.data.correctionReason).toBeNull();
      expect((await service.getDossier(V3))!.correctionReason).toBeNull();
      const c2 = await service.startCorrection(V3, [CASE_1], 'uid-admin', `  ${REASON}\n `);
      expect(c2.correctionReason).toBe(REASON);
      expect(fakeStore().get(`${DOSSIERS}/${C2}`)!.data.correctionReason).toBe(REASON);
    },
    HEAVY,
  );

  it(
    'R37: setCorrectionReason changes the reason of a correction draft (trimmed); saveCorrectionDraft keeps it; signing keeps it unchanged',
    async () => {
      await signedV3();
      await service.startCorrection(V3, [CASE_1], 'uid-admin', REASON);
      const changed = await service.setCorrectionReason(C2, '  A better reason.  ', 'uid-admin-2');
      expect(changed).toMatchObject({ correctionReason: 'A better reason.', updatedBy: 'uid-admin-2', status: 'draft' });

      const rebuilt = await service.saveCorrectionDraft(C2, [CASE_1], 'uid-admin');
      expect(rebuilt.correctionReason).toBe('A better reason.');

      await service.setPlatformValidationReport(C2, PVR, 'uid-admin'); // 80D (R73)
      const signed = await service.signDossier(C2, SIGNATURE, 'uid-signer');
      expect(signed.status).toBe('signed');
      expect(signed.correctionReason).toBe('A better reason.');
      expect(fakeStore().get(`${DOSSIERS}/${C2}`)!.data.correctionReason).toBe('A better reason.');
    },
    HEAVY,
  );

  it(
    'R37: setCorrectionReason refuses a blank reason, a first record and a signed record; nothing is written',
    async () => {
      await signedV3();
      await service.startCorrection(V3, [CASE_1], 'uid-admin', REASON);
      publishVersion(4);
      await service.saveDraft(TEMPLATE_ID, 4, [CASE_1], 'uid-admin');
      const before = storeCopy();

      await expect(service.setCorrectionReason(C2, '   ', 'uid-admin')).rejects.toThrow(
        `Validation record '${C2}': a correction needs a written reason why the signed validation record is ` +
          'corrected (R37); the reason given is blank. Nothing was written.',
      );
      await expect(service.setCorrectionReason(`${TEMPLATE_ID}_v4`, 'A reason.', 'uid-admin')).rejects.toThrow(
        `Validation record '${TEMPLATE_ID}_v4' is not a correction, so it has no reason for correction (R37). Nothing was written.`,
      );
      await expect(service.setCorrectionReason(V3, 'A reason.', 'uid-admin')).rejects.toThrow(
        `Validation record '${V3}' is signed. A signed validation record is never changed or deleted (R15); start a correction instead.`,
      );
      expect(storeCopy()).toEqual(before);

      await service.setPlatformValidationReport(C2, PVR, 'uid-admin'); // 80D (R73)
      await service.signDossier(C2, SIGNATURE, 'uid-signer');
      const signed = storeCopy();
      await expect(service.setCorrectionReason(C2, 'A reason.', 'uid-admin')).rejects.toThrow(`Validation record '${C2}' is signed.`);
      expect(storeCopy()).toEqual(signed);
    },
    HEAVY,
  );

  it(
    'a record stored without correctionReason (before 79D, as the live signed _v2) reads back as null and can be corrected',
    async () => {
      await signedV3();
      const entry = fakeStore().get(`${DOSSIERS}/${V3}`)!;
      const { correctionReason: _dropped, ...withoutField } = entry.data;
      fakeStore().set(`${DOSSIERS}/${V3}`, { ...entry, data: withoutField });
      expect('correctionReason' in fakeStore().get(`${DOSSIERS}/${V3}`)!.data).toBe(false);
      expect((await service.getDossier(V3))!.correctionReason).toBeNull();
      expect((await service.listDossiers(TEMPLATE_ID))[0].correctionReason).toBeNull();
      const c2 = await service.startCorrection(V3, [CASE_1], 'uid-admin', REASON);
      expect(c2.correctionReason).toBe(REASON);
    },
    HEAVY,
  );
});

// -- Task 1e: reset refused by a signed validation record (R35) ------------------------

/** The plain template of the reset tests in recorderTemplateService.test.ts (that file's newTemplate()). */
function resetTestTemplate(): Omit<RecorderTemplate, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'version'> {
  return {
    name: 'UTM Calibration',
    description: 'Universal testing machine',
    equipmentTypeId: 'eqtype1',
    roundCount: 2,
    defaultRowCount: 5,
    allowRowAdd: true,
    recordNumberFormat: {
      parts: ['UTM'],
      separator: '-',
      includeYear: true,
      yearDigits: 2,
      numberPadding: 3,
      resetPolicy: 'never',
    },
    sections: [
      {
        id: 'CAL',
        label: 'Calibration',
        order: 0,
        columns: [
          { id: 'NOM', label: 'Nominal', order: 0, type: 'number', numberFormat: { notation: 'fixed', decimals: 2 } },
          { id: 'IND', label: 'Indicated', order: 1, type: 'number', numberFormat: { notation: 'fixed', decimals: 2 } },
          { id: 'ERR', label: 'Error', order: 2, type: 'formula', expression: 'error(CAL_NOM, CAL_IND)' },
        ],
      },
    ],
    summaryFields: [{ id: 'MAXDEV', label: 'Max Deviation', type: 'number', expression: 'col_max(CAL_ERR)' }],
    customFunctions: [{ name: 'error', params: ['nominal', 'indicated'], expression: 'indicated - nominal' }],
    createdBy: 'user1',
    updatedBy: 'user1',
  } as Omit<RecorderTemplate, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'version'>;
}

describe('Task 1e - resetTemplateVersion and signed validation records (R35)', () => {
  beforeEach(() => {
    fakeStore().clear();
  });

  async function publishedTwice(): Promise<string> {
    const id = await recorderTemplateService.createTemplate(resetTestTemplate());
    await recorderTemplateService.publishTemplate(id, 'admin1');
    await recorderTemplateService.publishTemplate(id, 'admin1'); // v2
    return id;
  }

  it('the 4th parameter returning 1: TemplateVersionResetValidatedError (signedCount 1, the plain message); nothing is deleted', async () => {
    const id = await publishedTwice();
    const before = storeCopy();
    const countRecords = vi.fn().mockResolvedValue(0);
    const countSigned = vi.fn().mockResolvedValue(1);
    const error = await recorderTemplateService.resetTemplateVersion(id, 'admin1', countRecords, countSigned).catch((e: Error) => e);
    expect(error).toBeInstanceOf(TemplateVersionResetValidatedError);
    expect((error as TemplateVersionResetValidatedError).signedCount).toBe(1);
    expect((error as Error).message).toBe(
      "Cannot reset this template's version — the template has 1 signed Template Validation Record(s). " +
        "A signed validation record is never deleted, so this template's versions cannot be reset. " +
        'Publish a new version instead (ADR-018 D11, R35).',
    );
    expect(countSigned).toHaveBeenCalledWith(id);
    expect(storeCopy()).toEqual(before);
    expect((await recorderTemplateService.getTemplateById(id))!.version).toBe(2);
    expect(await recorderTemplateService.getVersion(id, 1)).not.toBeNull();
    expect(await recorderTemplateService.getVersion(id, 2)).not.toBeNull();
  });

  it('a signed record appearing between the two checks is caught by the re-check; nothing is deleted', async () => {
    const id = await publishedTwice();
    const before = storeCopy();
    const countSigned = vi.fn().mockResolvedValueOnce(0).mockResolvedValueOnce(2);
    await expect(
      recorderTemplateService.resetTemplateVersion(id, 'admin1', vi.fn().mockResolvedValue(0), countSigned),
    ).rejects.toThrow(TemplateVersionResetValidatedError);
    expect(countSigned).toHaveBeenCalledTimes(2);
    expect(storeCopy()).toEqual(before);
  });

  it('records are still checked first: a referencing record gives TemplateVersionResetBlockedError', async () => {
    const id = await publishedTwice();
    await expect(
      recorderTemplateService.resetTemplateVersion(id, 'admin1', vi.fn().mockResolvedValue(3), vi.fn().mockResolvedValue(1)),
    ).rejects.toThrow(TemplateVersionResetBlockedError);
  });

  it('the 4th parameter returning 0: the reset happens as before (version 0, every version document deleted), both counts asked twice', async () => {
    const id = await publishedTwice();
    const countRecords = vi.fn().mockResolvedValue(0);
    const countSigned = vi.fn().mockResolvedValue(0);
    await recorderTemplateService.resetTemplateVersion(id, 'admin1', countRecords, countSigned);
    expect((await recorderTemplateService.getTemplateById(id))!.version).toBe(0);
    expect(await recorderTemplateService.getVersion(id, 1)).toBeNull();
    expect(await recorderTemplateService.getVersion(id, 2)).toBeNull();
    expect(countRecords).toHaveBeenCalledTimes(2);
    expect(countSigned).toHaveBeenCalledTimes(2);
  });

  it('without the 4th parameter: the reset behaves exactly as before', async () => {
    const id = await publishedTwice();
    const countRecords = vi.fn().mockResolvedValue(0);
    await recorderTemplateService.resetTemplateVersion(id, 'admin1', countRecords);
    expect((await recorderTemplateService.getTemplateById(id))!.version).toBe(0);
    expect(await recorderTemplateService.getVersion(id, 1)).toBeNull();
    expect(countRecords).toHaveBeenCalledTimes(2);
  });
});

// -- Task 3: the page (services spied on, the 79B / 79C harness pattern) ---------------

/** A RecorderTemplateVersion doc of the Rev.3 template whose snapshot says `version` (as the 79B/79C tests build it). */
function versionDoc(version: number): RecorderTemplateVersion {
  const snapshot: RecorderTemplate = { ...FORCE_REV3_TEMPLATE, version };
  return {
    id: `${snapshot.id}_v${version}`,
    templateId: snapshot.id,
    version,
    snapshot,
    publishedAt: new Date('2026-11-11T00:00:00.000Z'),
    publishedBy: 'uid-admin',
  };
}

function templateAt(version: number): RecorderTemplate {
  return { ...FORCE_REV3_TEMPLATE, status: version > 0 ? 'active' : 'draft', version };
}

const V2 = `${TEMPLATE_ID}_v2`;
const V2_C2 = `${V2}_c2`;

let evidenceMemo: DossierEvidence | undefined;
/** buildDossierEvidence(version 2 of the Rev.3 template, [case no. 1]), built once. */
function evidenceV2(): DossierEvidence {
  evidenceMemo ??= buildDossierEvidence(versionDoc(2), [CASE_1]);
  return evidenceMemo;
}

interface Stored {
  dossier: ValidationDossier;
  traces: DossierDirectionTrace[];
}

const SIGNED_BY_ADMIN1 = {
  signatureData: 'data:image/png;base64,QUJD',
  signerName: 'Admin One',
  signerPosition: 'Quality Manager',
  signedDate: new Date('2026-11-11T10:00:00.000Z'),
  signedByUid: 'admin1',
};

/** A record of version 2 as the service reads it (the 79B / 79C tests build `_v2` the same way). */
function record(options: {
  correctionNo?: number;
  status?: ValidationDossier['status'];
  deviations?: DossierDeviation[];
  correctionReason?: string | null;
  /** 80D (R73): the Platform Validation Report saved on the record; absent when not given. */
  report?: string;
}): Stored {
  const evidence = evidenceV2();
  const correctionNo = options.correctionNo ?? 1;
  const status = options.status ?? 'signed';
  const dossier: ValidationDossier = {
    id: correctionNo === 1 ? V2 : `${V2}_c${correctionNo}`,
    templateId: TEMPLATE_ID,
    templateName: FORCE_REV3_TEMPLATE.name,
    version: 2,
    correctionNo,
    supersedes: correctionNo === 1 ? null : correctionNo === 2 ? V2 : `${V2}_c${correctionNo - 1}`,
    correctionReason: options.correctionReason ?? null,
    ...(options.report !== undefined ? { platformValidationReport: options.report } : {}),
    status,
    snapshotJson: evidence.snapshotJson,
    cases: evidence.cases.map((c) => ({ ...c, counts: structuredClone(c.counts), traceDocIds: [...c.traceDocIds] })),
    deviations: options.deviations ?? [],
    createdAt: new Date('2026-11-11T08:00:00.000Z'),
    createdBy: 'admin1',
    updatedAt: new Date('2026-11-11T08:05:00.000Z'),
    updatedBy: 'admin1',
    signature: status === 'signed' ? { ...SIGNED_BY_ADMIN1 } : null,
  };
  return { dossier, traces: evidence.traces.map((t) => ({ ...t })) };
}

/** Draws the shared toast list, as App's ToastContainer does (as the 79B tests). */
function Toasts() {
  const { toasts } = useToast();
  return (
    <ul aria-label="toasts">
      {toasts.map((t) => (
        <li key={t.id}>{t.message}</li>
      ))}
    </ul>
  );
}

/** The services spied on over an in-memory list of records (no Firestore at all). */
function spyServices(records: Stored[]) {
  const state = new Map(records.map((r) => [r.dossier.id, r]));
  const bump = (d: ValidationDossier): ValidationDossier => ({ ...d, updatedAt: new Date(d.updatedAt.getTime() + 60_000) });
  const spies = {
    getTemplateById: vi.spyOn(recorderTemplateService, 'getTemplateById').mockResolvedValue(templateAt(2)),
    getAllVersions: vi.spyOn(recorderTemplateService, 'getAllVersions').mockResolvedValue([versionDoc(1), versionDoc(2)]),
    getDossier: vi.spyOn(validationDossierService, 'getDossier').mockImplementation(async (id) => state.get(id)?.dossier ?? null),
    listDossiers: vi
      .spyOn(validationDossierService, 'listDossiers')
      .mockImplementation(async () =>
        [...state.values()].map((r) => r.dossier).sort((a, b) => a.version - b.version || a.correctionNo - b.correctionNo),
      ),
    getDossierTraces: vi.spyOn(validationDossierService, 'getDossierTraces').mockImplementation(async (id) => state.get(id)?.traces ?? []),
    saveDraft: vi.spyOn(validationDossierService, 'saveDraft').mockImplementation(async () => {
      throw new Error('saveDraft is not expected in these tests');
    }),
    saveCorrectionDraft: vi.spyOn(validationDossierService, 'saveCorrectionDraft').mockImplementation(async (id) => {
      const r = state.get(id)!;
      r.dossier = bump(r.dossier);
      return r.dossier;
    }),
    startCorrection: vi.spyOn(validationDossierService, 'startCorrection').mockImplementation(async (id, _cases, uid, reason) => {
      const corrected = state.get(id)!.dossier;
      const next = record({
        correctionNo: corrected.correctionNo + 1,
        status: 'draft',
        deviations: structuredClone(corrected.deviations),
        correctionReason: (reason ?? '').trim(),
      });
      next.dossier = { ...next.dossier, supersedes: id, createdBy: uid, updatedBy: uid };
      state.set(next.dossier.id, next);
      return next.dossier;
    }),
    setCorrectionReason: vi.spyOn(validationDossierService, 'setCorrectionReason').mockImplementation(async (id, reason) => {
      const r = state.get(id)!;
      r.dossier = bump({ ...r.dossier, correctionReason: reason.trim() });
      return r.dossier;
    }),
    setDeviations: vi.spyOn(validationDossierService, 'setDeviations').mockImplementation(async (id, deviations) => {
      const r = state.get(id)!;
      r.dossier = bump({ ...r.dossier, deviations: structuredClone(deviations) });
      return r.dossier;
    }),
    deleteDraft: vi.spyOn(validationDossierService, 'deleteDraft').mockImplementation(async (id) => {
      state.delete(id);
    }),
  };
  return { spies, state };
}

async function renderPage(records: Stored[]) {
  const services = spyServices(records);
  render(
    <MemoryRouter initialEntries={[`/recorder-templates/${TEMPLATE_ID}/validation`]}>
      <Routes>
        <Route path="/recorder-templates/:templateId/validation" element={<TemplateValidationPage />} />
      </Routes>
      <Toasts />
    </MemoryRouter>,
  );
  await waitFor(() => expect(screen.queryByText('Loading…')).toBeNull());
  return services;
}

/** A button by its exact text or aria-label. A DOM query: getByRole is far too slow over the 1116-line table (79B). */
const buttonNamed = (name: string, root: ParentNode = document.body): HTMLButtonElement | null =>
  [...root.querySelectorAll('button')].find((b) => b.textContent === name || b.getAttribute('aria-label') === name) ?? null;
const button = (name: string, root?: ParentNode): HTMLButtonElement => {
  const found = buttonNamed(name, root);
  if (!found) throw new Error(`No button "${name}"`);
  return found;
};
const labelled = (label: string): HTMLElement => {
  const found = document.querySelector(`[aria-label="${label}"]`);
  if (!found) throw new Error(`Nothing labelled "${label}"`);
  return found as HTMLElement;
};
const hasText = (root: ParentNode, text: string): boolean => [...root.querySelectorAll('*')].some((el) => el.textContent === text);
const typeInto = (label: string, value: string) => fireEvent.change(labelled(label), { target: { value } });
const signReasons = (): string[] =>
  [...(document.querySelector('[aria-label="Why the validation record cannot be signed yet"]')?.querySelectorAll('li') ?? [])].map(
    (li) => li.textContent ?? '',
  );
/** The text of the validation record shown (its header box). */
const header = (): HTMLElement => labelled('Validation record');

const CORRECT = 'Correct this validation record';
const SIGNED_TEXT = 'Signed. A signed validation record is never changed or deleted.';
const D1: DossierDeviation = { id: 'D1', text: 'Row 3 rounds differently in the workbook.', appliesTo: null };
const REASON_UNSAVED = 'Save or discard the change to the reason for correction first.';

describe('Task 3 - TemplateValidationPage: corrections', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it(
    '3c. the newest signed record (_v2 alone) shows "Correct this validation record"; the signed text stays; no form until it is clicked',
    async () => {
      const { spies } = await renderPage([record({})]);
      expect(hasText(header(), V2)).toBe(true);
      expect(screen.getByText(SIGNED_TEXT)).toBeTruthy();
      expect(buttonNamed(CORRECT)).not.toBeNull();
      expect(document.querySelector('textarea')).toBeNull();
      expect(spies.getDossier.mock.calls.map((c) => c[0])).toEqual([V2]);
    },
    HEAVY,
  );

  it(
    '3c. Start correction with no reason (or a blank one) is refused on screen and calls nothing; Cancel closes the form',
    async () => {
      const { spies } = await renderPage([record({})]);
      fireEvent.click(button(CORRECT));
      expect(buttonNamed(CORRECT)).toBeNull();
      fireEvent.click(button('Start correction'));
      const refusal = 'Write the reason for the correction first: a correction needs a written reason (R37).';
      expect(screen.getByText(refusal)).toBeTruthy();
      typeInto('Reason for the correction', '   ');
      fireEvent.click(button('Start correction'));
      expect(screen.getByText(refusal)).toBeTruthy();
      expect(spies.startCorrection).not.toHaveBeenCalled();
      fireEvent.click(button('Cancel'));
      expect(document.querySelector('textarea')).toBeNull();
      expect(buttonNamed(CORRECT)).not.toBeNull();
    },
    HEAVY,
  );

  it(
    '3c/3b. with a reason: startCorrection(_v2, the built-in cases, uid, reason); the draft _c2 shows "Corrects _v2", the reason and the copied deviations; _v2 is "Replaced by" _c2',
    async () => {
      const { spies } = await renderPage([record({ deviations: [D1] })]);
      fireEvent.click(button(CORRECT));
      typeInto('Reason for the correction', 'The case title was wrong.');
      fireEvent.click(button('Start correction'));
      await waitFor(() => expect(spies.startCorrection).toHaveBeenCalledTimes(1));
      expect(spies.startCorrection).toHaveBeenCalledWith(V2, [CASE_1], 'admin1', 'The case title was wrong.');
      expect(spies.startCorrection.mock.calls[0][1][0]).toBe(FORCE_ISO_7500_REV3_CASE_1);

      await waitFor(() => expect(hasText(header(), V2_C2)).toBe(true));
      expect(spies.getDossier).toHaveBeenCalledWith(V2_C2);
      expect(hasText(header(), `Corrects ${V2}`)).toBe(true);
      expect(hasText(header(), 'Reason for correction: The case title was wrong.')).toBe(true);
      expect(hasText(labelled('Deviations'), D1.text)).toBe(true);
      expect(buttonNamed(CORRECT)).toBeNull();
      expect(buttonNamed('Run again (replaces this draft)')).not.toBeNull();
      expect(buttonNamed('Delete draft')).not.toBeNull();

      const table = screen.getByText('Other validation records of this template').parentElement as HTMLElement;
      expect(within(table).getByText('Replaced by')).toBeTruthy();
      expect(within(table).getByText(V2)).toBeTruthy();
      expect(screen.getByTestId(`replaced-by-${V2}`).textContent).toBe(V2_C2);
    },
    HEAVY,
  );

  it(
    '3a/3c. an open correction draft is shown instead of the signed record, with no Correct button anywhere',
    async () => {
      await renderPage([record({}), record({ correctionNo: 2, status: 'draft', correctionReason: 'Why.' })]);
      expect(hasText(header(), V2_C2)).toBe(true);
      expect(buttonNamed(CORRECT)).toBeNull();
      expect(screen.queryByText(SIGNED_TEXT)).toBeNull();
    },
    HEAVY,
  );

  it(
    '3a. signed _v2 and signed _c2: _c2 is shown with the Correct button; the table lists _v2, replaced by _c2',
    async () => {
      await renderPage([record({}), record({ correctionNo: 2, status: 'signed', correctionReason: 'Why.' })]);
      expect(hasText(header(), V2_C2)).toBe(true);
      expect(hasText(header(), 'Reason for correction: Why.')).toBe(true);
      expect(buttonNamed(CORRECT)).not.toBeNull();
      expect(screen.getByText(SIGNED_TEXT)).toBeTruthy();
      expect(screen.getByTestId(`replaced-by-${V2}`).textContent).toBe(V2_C2);
      expect(screen.queryByTestId(`replaced-by-${V2_C2}`)).toBeNull();
      // A signed correction's reason is shown, not editable.
      expect(document.querySelector('textarea')).toBeNull();
      expect(buttonNamed('Change reason')).toBeNull();
    },
    HEAVY,
  );

  it(
    '3d. Run again on a correction draft calls saveCorrectionDraft(_c2, cases, uid), never saveDraft',
    async () => {
      const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
      const { spies } = await renderPage([record({}), record({ correctionNo: 2, status: 'draft', correctionReason: 'Why.' })]);
      fireEvent.click(button('Run again (replaces this draft)'));
      await waitFor(() => expect(spies.saveCorrectionDraft).toHaveBeenCalledTimes(1));
      expect(spies.saveCorrectionDraft).toHaveBeenCalledWith(V2_C2, [CASE_1], 'admin1');
      expect(spies.saveDraft).not.toHaveBeenCalled();
      expect(confirm).toHaveBeenCalledTimes(1);
      expect(confirm).toHaveBeenCalledWith(
        `Run the reference cases again on v2? This replaces the draft "${V2_C2}" and its stored evidence.`,
      );
      await waitFor(() => expect(screen.getByText(`Draft "${V2_C2}" saved`)).toBeTruthy());
    },
    HEAVY,
  );

  it(
    '3d/R39. Delete draft with no unsaved change asks only the 79B question; after it the signed _v2 is shown again with the Correct button',
    async () => {
      const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
      const { spies } = await renderPage([record({}), record({ correctionNo: 2, status: 'draft', correctionReason: 'Why.' })]);
      fireEvent.click(button('Delete draft'));
      await waitFor(() => expect(spies.deleteDraft).toHaveBeenCalledWith(V2_C2));
      expect(confirm).toHaveBeenCalledTimes(1);
      expect(confirm).toHaveBeenCalledWith(`Delete the draft "${V2_C2}" and its trace documents? This cannot be undone.`);
      await waitFor(() => expect(hasText(header(), V2)).toBe(true));
      expect(screen.getByText(SIGNED_TEXT)).toBeTruthy();
      expect(buttonNamed(CORRECT)).not.toBeNull();
    },
    HEAVY,
  );

  it(
    'R39. with an unsaved deviation, Delete draft and Run again first ask whether to throw it away; Cancel calls nothing and keeps the change',
    async () => {
      const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
      const { spies } = await renderPage([record({}), record({ correctionNo: 2, status: 'draft', correctionReason: 'Why.' })]);
      fireEvent.click(button('Add deviation'));
      typeInto('Deviation text', 'Not saved yet.');
      fireEvent.click(button('Add to list'));
      expect(hasText(labelled('Deviations'), 'Not saved yet.')).toBe(true);

      fireEvent.click(button('Delete draft'));
      expect(confirm).toHaveBeenCalledTimes(1);
      expect(confirm).toHaveBeenLastCalledWith('Delete draft throws away your unsaved changes to the deviations. Throw them away?');
      fireEvent.click(button('Run again (replaces this draft)'));
      expect(confirm).toHaveBeenCalledTimes(2);
      expect(confirm).toHaveBeenLastCalledWith('Run again throws away your unsaved changes to the deviations. Throw them away?');
      expect(spies.deleteDraft).not.toHaveBeenCalled();
      expect(spies.saveCorrectionDraft).not.toHaveBeenCalled();
      expect(hasText(labelled('Deviations'), 'Not saved yet.')).toBe(true);
      expect(screen.getByText('Unsaved changes: the list above is not stored yet.')).toBeTruthy();

      // Agreeing to both questions deletes the draft.
      confirm.mockReturnValue(true);
      fireEvent.click(button('Delete draft'));
      await waitFor(() => expect(spies.deleteDraft).toHaveBeenCalledWith(V2_C2));
      expect(confirm).toHaveBeenCalledTimes(4);
    },
    HEAVY,
  );

  it(
    '3b/R39. the reason of a correction draft: a blank one cannot be saved; an unsaved change blocks signing and is warned about; Save calls setCorrectionReason',
    async () => {
      const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
      const { spies } = await renderPage([record({}), record({ correctionNo: 2, status: 'draft', correctionReason: 'Why.', report: PVR })]);
      expect(hasText(labelled('Reason for correction'), 'Why.')).toBe(true);
      expect(signReasons()).toEqual([]);

      fireEvent.click(button('Change reason'));
      expect(signReasons()).toEqual([REASON_UNSAVED]);
      typeInto('Reason for correction text', '  ');
      expect(screen.getByText('The reason cannot be blank: a correction needs a written reason (R37).')).toBeTruthy();
      expect(button('Save reason').disabled).toBe(true);

      typeInto('Reason for correction text', 'A clearer reason.');
      fireEvent.click(button('Run again (replaces this draft)'));
      expect(confirm).toHaveBeenCalledTimes(1);
      expect(confirm).toHaveBeenLastCalledWith('Run again throws away your unsaved changes to the reason for correction. Throw them away?');
      expect(spies.saveCorrectionDraft).not.toHaveBeenCalled();

      expect(button('Save reason').disabled).toBe(false);
      fireEvent.click(button('Save reason'));
      await waitFor(() => expect(spies.setCorrectionReason).toHaveBeenCalledWith(V2_C2, 'A clearer reason.', 'admin1'));
      await waitFor(() => expect(hasText(header(), 'Reason for correction: A clearer reason.')).toBe(true));
      expect(document.querySelector('[aria-label="Reason for correction text"]')).toBeNull();
      expect(signReasons()).toEqual([]);
    },
    HEAVY,
  );

  it(
    '3b. Save reason waits while the deviations have unsaved changes (saving the reason reads the record again)',
    async () => {
      await renderPage([record({}), record({ correctionNo: 2, status: 'draft', correctionReason: 'Why.', report: PVR })]);
      fireEvent.click(button('Add deviation'));
      typeInto('Deviation text', 'Not saved yet.');
      fireEvent.click(button('Add to list'));
      fireEvent.click(button('Change reason'));
      typeInto('Reason for correction text', 'Another reason.');
      expect(button('Save reason').disabled).toBe(true);
      expect(signReasons()).toEqual(['Save or discard the deviation changes first.', REASON_UNSAVED]);
    },
    HEAVY,
  );
});
