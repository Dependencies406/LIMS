/** @vitest-environment jsdom */
/**
 * phase80dPlatformValidationField.test.tsx
 *
 * Phase 80D - the Platform Validation Report a Template Validation Record relies on
 * (ADR-018 D1; owner rulings R64, R69-R72). Every Phase 80D test is in this file. No
 * test reads a file at runtime; no test writes to anything but the in-memory fake.
 *
 * Task 1e is the gate: the stored field (read, written, chosen per draft mode), its
 * setter's refusals and the signing refusal, each refusal proven to write nothing.
 * Task 2d: the page, with the services spied on (the 79C / 79D harness pattern).
 */

import React from 'react';
import { webcrypto } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

// Firebase faked as in phase79aDossierStorage.test.ts :14-50 (copied, not imported, as the 79C /
// 79D tests copy it): the shared fake plus Firestore's refusal of a transaction read after a write
// and of an undefined value. `auth` and `deleteField` are added because the page's imports read them.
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

// The page computes a SHA-256 (sha256Hex). If jsdom gives no crypto.subtle, THIS FILE installs
// node:crypto's webcrypto, as phase80bReportDownloads.test.tsx does. Production code gets no polyfill.
if (typeof globalThis.crypto?.subtle?.digest !== 'function') {
  Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true, writable: true });
}

import * as firebaseMock from '../firebase';
import { validationDossierService } from '../validationDossierService';
import { recorderTemplateService } from '../recorderTemplateService';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import { FORCE_ISO_7500_REV3_CASE_1 } from '../referenceCases/forceIso7500Rev3Case1';
import type { ReferenceCase } from '../referenceCaseComparison';
import { buildDossierEvidence, type DossierEvidence } from '../validationDossierBuild';
import { buildFullResultsFile } from '../validationReport/fullResultsHtml';
import { useToast } from '../../hooks/useToast';
import { TemplateValidationPage } from '../../pages/TemplateValidationPage';
import type { DigitalSignature, RecorderTemplate, RecorderTemplateVersion } from '../../types';
import type { DossierDirectionTrace, ValidationDossier } from '../../types/validationDossier';

const CASE_1 = FORCE_ISO_7500_REV3_CASE_1;
const TEMPLATE_ID = FORCE_REV3_TEMPLATE.id;
/** Running case no. 1 takes seconds; the 79C / 79D tests give such a test 120 s. */
const HEAVY = 120_000;
/** The example file name of the hint (QMS procedure 5.1; docs/validation-reports). */
const REPORT = 'platform-validation-local-2026-11-12T02-50-47-506Z-4cf4cb45941e.md';

// -- Task 1e: storage (Firebase faked) -------------------------------------------------

type FakeEntry = { data: Record<string, any>; version: number };
const fakeStore = (): Map<string, FakeEntry> => (firebaseMock as unknown as { store: Map<string, FakeEntry> }).store;
const fakeTimestamp = (date: Date): unknown =>
  (firebaseMock as unknown as { Timestamp: { fromDate(d: Date): unknown } }).Timestamp.fromDate(date);

const DOSSIERS = 'recorderTemplateValidations';
const V3 = `${TEMPLATE_ID}_v3`;
const C2 = `${V3}_c2`;
const V3_PATH = `${DOSSIERS}/${V3}`;
const C2_PATH = `${DOSSIERS}/${C2}`;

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

/** A failed case: a copy of case no. 1 with its own id and ONE expected stored number changed (+1), as the 79C tests build it. */
const ALTERED: ReferenceCase = (() => {
  const copy = structuredClone(CASE_1) as ReferenceCase;
  copy.id = 'altered-copy-of-case-1';
  for (const expected of Object.values(copy.expected)) {
    for (const row of expected.rows) {
      for (const value of Object.values(row)) {
        if (typeof value.stored === 'number') {
          value.stored += 1;
          return copy;
        }
      }
    }
  }
  throw new Error('Case no. 1 has no expected stored number.');
})();

const blankRefusal = (id: string) =>
  `Validation record '${id}': the Platform Validation Report cannot be blank (R64); give the file name of the ` +
  'Platform Validation Report this record relies on. Nothing was written.';
const tooLongRefusal = (id: string, length: number) =>
  `Validation record '${id}': the Platform Validation Report is ${length} characters, over the 300 it may hold (R64). ` +
  'Nothing was written.';
const signRefusal = (id: string) =>
  `Validation record '${id}' cannot be signed: the Platform Validation Report it relies on is not filled in (R64). ` +
  'Fill in the Platform Validation Report and save it, then sign. Nothing was written.';
const signedRefusal = (id: string) =>
  `Validation record '${id}' is signed. A signed validation record is never changed or deleted (R15); start a correction instead.`;

describe('Task 1e - the Platform Validation Report in storage (Firebase faked)', () => {
  const service = validationDossierService;

  beforeEach(() => {
    fakeStore().clear();
    publishVersion(3);
  });

  /** `_v3` saved, its Platform Validation Report saved as `report`, and signed. */
  async function signedV3(report = REPORT): Promise<void> {
    await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
    await service.setPlatformValidationReport(V3, report, 'uid-admin');
    await service.signDossier(V3, SIGNATURE, 'uid-signer');
  }

  it(
    'a new first draft stores null; setPlatformValidationReport stores the text trimmed, and it reads back so',
    async () => {
      const draft = await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
      expect(draft.platformValidationReport).toBeNull();
      expect(fakeStore().get(V3_PATH)!.data.platformValidationReport).toBeNull();

      const saved = await service.setPlatformValidationReport(V3, `  ${REPORT}\n `, 'uid-admin-2');
      expect(saved).toMatchObject({ platformValidationReport: REPORT, updatedBy: 'uid-admin-2', status: 'draft' });
      expect(fakeStore().get(V3_PATH)!.data.platformValidationReport).toBe(REPORT);
      expect((await service.getDossier(V3))!.platformValidationReport).toBe(REPORT);
    },
    HEAVY,
  );

  it(
    'setPlatformValidationReport refuses a blank text and one of 301 characters, writing nothing; 300 characters are stored',
    async () => {
      await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
      await service.setPlatformValidationReport(V3, REPORT, 'uid-admin');
      const before = storeCopy();

      for (const blank of ['', '   ', ' \n\t ']) {
        await expect(service.setPlatformValidationReport(V3, blank, 'uid-admin')).rejects.toThrow(blankRefusal(V3));
      }
      // 301 characters after trimming (the spaces around it are not counted).
      await expect(service.setPlatformValidationReport(V3, `  ${'a'.repeat(301)}  `, 'uid-admin')).rejects.toThrow(
        tooLongRefusal(V3, 301),
      );
      expect(storeCopy()).toEqual(before);
      expect((await service.getDossier(V3))!.platformValidationReport).toBe(REPORT);

      const longest = 'b'.repeat(300);
      const saved = await service.setPlatformValidationReport(V3, ` ${longest} `, 'uid-admin');
      expect(saved.platformValidationReport).toBe(longest);
      expect(fakeStore().get(V3_PATH)!.data.platformValidationReport).toBe(longest);
    },
    HEAVY,
  );

  it(
    'setPlatformValidationReport refuses a missing record, writing nothing',
    async () => {
      const before = storeCopy();
      await expect(service.setPlatformValidationReport(`${TEMPLATE_ID}_v9`, REPORT, 'uid-admin')).rejects.toThrow(
        `Validation record '${TEMPLATE_ID}_v9' does not exist.`,
      );
      expect(storeCopy()).toEqual(before);
    },
    HEAVY,
  );

  it(
    'Run again on a first draft (saveDraft again) keeps the saved value; a rerun of a correction draft keeps it',
    async () => {
      await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
      await service.setPlatformValidationReport(V3, REPORT, 'uid-admin');
      const again = await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
      expect(again.platformValidationReport).toBe(REPORT);
      expect(fakeStore().get(V3_PATH)!.data.platformValidationReport).toBe(REPORT);

      await service.signDossier(V3, SIGNATURE, 'uid-signer');
      await service.startCorrection(V3, [CASE_1], 'uid-admin', 'A reason.');
      await service.setPlatformValidationReport(C2, 'second-report.md', 'uid-admin');
      const rerun = await service.saveCorrectionDraft(C2, [CASE_1], 'uid-admin');
      expect(rerun.platformValidationReport).toBe('second-report.md');
      expect(fakeStore().get(C2_PATH)!.data.platformValidationReport).toBe('second-report.md');
    },
    HEAVY,
  );

  it(
    'R71: a new correction of a signed record starts null, although the corrected record has a value',
    async () => {
      await signedV3();
      expect(fakeStore().get(V3_PATH)!.data.platformValidationReport).toBe(REPORT);
      const c2 = await service.startCorrection(V3, [CASE_1], 'uid-admin', 'A reason.');
      expect(c2.platformValidationReport).toBeNull();
      expect(fakeStore().get(C2_PATH)!.data.platformValidationReport).toBeNull();
      // The signed record keeps its own.
      expect((await service.getDossier(V3))!.platformValidationReport).toBe(REPORT);
    },
    HEAVY,
  );

  it(
    'signDossier refuses while the field is null and while it is blank, writing nothing; it signs once the field is saved',
    async () => {
      await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
      let before = storeCopy();
      await expect(service.signDossier(V3, SIGNATURE, 'uid-signer')).rejects.toThrow(signRefusal(V3));
      expect(storeCopy()).toEqual(before);

      // A blank value cannot be saved through the service; stored by hand, signing is still refused.
      for (const blank of ['', '   ']) {
        fakeStore().get(V3_PATH)!.data.platformValidationReport = blank;
        before = storeCopy();
        await expect(service.signDossier(V3, SIGNATURE, 'uid-signer')).rejects.toThrow(signRefusal(V3));
        expect(storeCopy()).toEqual(before);
      }

      const filled = await service.setPlatformValidationReport(V3, REPORT, 'uid-admin');
      const signed = await service.signDossier(V3, SIGNATURE, 'uid-signer', filled.updatedAt);
      expect(signed.status).toBe('signed');
      expect(signed.platformValidationReport).toBe(REPORT);
    },
    HEAVY,
  );

  it(
    'the refusal comes after the viewedUpdatedAt check and before the R22 check',
    async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      try {
        vi.setSystemTime(new Date('2026-11-12T08:00:00.000Z'));
        const viewed = await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
        vi.setSystemTime(new Date('2026-11-12T08:01:00.000Z'));
        await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-other');
        // Changed since viewed AND blank: the changed-since refusal is the one given.
        await expect(service.signDossier(V3, SIGNATURE, 'uid-signer', viewed.updatedAt)).rejects.toThrow('changed since you opened it');

        // A failed case named by no deviation AND blank: the R64 refusal is the one given.
        await service.saveDraft(TEMPLATE_ID, 3, [ALTERED], 'uid-admin');
        expect((await service.getDossier(V3))!.cases[0].passed).toBe(false);
        await expect(service.signDossier(V3, SIGNATURE, 'uid-signer')).rejects.toThrow(signRefusal(V3));
        await service.setPlatformValidationReport(V3, REPORT, 'uid-admin');
        await expect(service.signDossier(V3, SIGNATURE, 'uid-signer')).rejects.toThrow('(R22)');
      } finally {
        vi.useRealTimers();
      }
    },
    HEAVY,
  );

  it(
    'after signing, setPlatformValidationReport is refused and the stored value is unchanged',
    async () => {
      await signedV3();
      const before = storeCopy();
      await expect(service.setPlatformValidationReport(V3, 'another-report.md', 'uid-admin')).rejects.toThrow(signedRefusal(V3));
      expect(storeCopy()).toEqual(before);
      expect(fakeStore().get(V3_PATH)!.data.platformValidationReport).toBe(REPORT);
    },
    HEAVY,
  );

  it(
    'a record stored without the field (before 80D, as the live signed _v2) reads as null and can be corrected',
    async () => {
      await signedV3();
      const entry = fakeStore().get(V3_PATH)!;
      const { platformValidationReport: _dropped, ...withoutField } = entry.data;
      fakeStore().set(V3_PATH, { ...entry, data: withoutField });
      expect('platformValidationReport' in fakeStore().get(V3_PATH)!.data).toBe(false);
      expect((await service.getDossier(V3))!.platformValidationReport).toBeNull();
      expect((await service.listDossiers(TEMPLATE_ID))[0].platformValidationReport).toBeNull();
      const c2 = await service.startCorrection(V3, [CASE_1], 'uid-admin', 'A reason.');
      expect(c2.platformValidationReport).toBeNull();
    },
    HEAVY,
  );
});

// -- Task 3 evidence: the full-results file does not see the field ----------------------

/** A RecorderTemplateVersion doc of the Rev.3 template whose snapshot says `version` (as the 79B-80B tests build it). */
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

let evidenceMemo: DossierEvidence | undefined;
/** buildDossierEvidence(version 2 of the Rev.3 template, [case no. 1]), built once. */
function evidenceV2(): DossierEvidence {
  evidenceMemo ??= buildDossierEvidence(versionDoc(2), [CASE_1]);
  return evidenceMemo;
}

describe('Task 3 - the full-results file is unchanged by the field', () => {
  it(
    "the 80A draft fixture (COPIED from phase80bReportDownloads.test.tsx) has the same SHA-256 with and without a value",
    async () => {
      const evidence = evidenceV2();
      const draft: ValidationDossier = {
        id: 'force-iso-7500-1-rev3_v2',
        templateId: 'force-iso-7500-1-rev3',
        templateName: FORCE_REV3_TEMPLATE.name,
        version: 2,
        correctionNo: 1,
        supersedes: null,
        correctionReason: null,
        status: 'draft',
        snapshotJson: evidence.snapshotJson,
        cases: evidence.cases.map((c) => ({ ...c, counts: structuredClone(c.counts) })),
        deviations: [],
        createdAt: new Date('2026-11-11T03:00:00.000Z'),
        createdBy: 'uid-admin',
        updatedAt: new Date('2026-11-11T04:15:30.000Z'),
        updatedBy: 'uid-admin',
        signature: null,
      };
      const DRAFT_SHA256 = 'BB0F0F9428046395E212F1DBBC94C56931F5FCC28030D040C369675604CBBB42';
      expect((await buildFullResultsFile(draft)).sha256).toBe(DRAFT_SHA256);
      expect((await buildFullResultsFile({ ...draft, platformValidationReport: null })).sha256).toBe(DRAFT_SHA256);
      expect((await buildFullResultsFile({ ...draft, platformValidationReport: REPORT })).sha256).toBe(DRAFT_SHA256);
    },
    HEAVY,
  );
});

// -- Task 2d: the page (services spied on, the 79C / 79D harness pattern) ---------------

const V2 = `${TEMPLATE_ID}_v2`;
const V2_C2 = `${V2}_c2`;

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

/**
 * A record of version 2 as the service reads it (the 79D tests build `_v2` the same way).
 * `report` undefined = the field absent from the object (a literal written before 80D).
 */
function record(options: {
  correctionNo?: number;
  status?: ValidationDossier['status'];
  report?: string | null;
}): Stored {
  const evidence = evidenceV2();
  const correctionNo = options.correctionNo ?? 1;
  const status = options.status ?? 'draft';
  const dossier: ValidationDossier = {
    id: correctionNo === 1 ? V2 : `${V2}_c${correctionNo}`,
    templateId: TEMPLATE_ID,
    templateName: FORCE_REV3_TEMPLATE.name,
    version: 2,
    correctionNo,
    supersedes: correctionNo === 1 ? null : correctionNo === 2 ? V2 : `${V2}_c${correctionNo - 1}`,
    correctionReason: correctionNo === 1 ? null : 'Why.',
    ...(options.report !== undefined ? { platformValidationReport: options.report } : {}),
    status,
    snapshotJson: evidence.snapshotJson,
    cases: evidence.cases.map((c) => ({ ...c, counts: structuredClone(c.counts), traceDocIds: [...c.traceDocIds] })),
    deviations: [],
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
    getTemplateById: vi.spyOn(recorderTemplateService, 'getTemplateById').mockResolvedValue(
      { ...FORCE_REV3_TEMPLATE, status: 'active', version: 2 } as RecorderTemplate,
    ),
    getAllVersions: vi.spyOn(recorderTemplateService, 'getAllVersions').mockResolvedValue([versionDoc(1), versionDoc(2)]),
    getDossier: vi.spyOn(validationDossierService, 'getDossier').mockImplementation(async (id) => state.get(id)?.dossier ?? null),
    listDossiers: vi
      .spyOn(validationDossierService, 'listDossiers')
      .mockImplementation(async () =>
        [...state.values()].map((r) => r.dossier).sort((a, b) => a.version - b.version || a.correctionNo - b.correctionNo),
      ),
    getDossierTraces: vi.spyOn(validationDossierService, 'getDossierTraces').mockImplementation(async (id) => state.get(id)?.traces ?? []),
    setPlatformValidationReport: vi
      .spyOn(validationDossierService, 'setPlatformValidationReport')
      .mockImplementation(async (id, text) => {
        const r = state.get(id)!;
        r.dossier = bump({ ...r.dossier, platformValidationReport: text.trim() });
        return r.dossier;
      }),
    setDeviations: vi.spyOn(validationDossierService, 'setDeviations').mockImplementation(async (id, deviations) => {
      const r = state.get(id)!;
      r.dossier = bump({ ...r.dossier, deviations: structuredClone(deviations) });
      return r.dossier;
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
/** The header box of the validation record shown. */
const header = (): HTMLElement => labelled('Validation record');
const section = (): HTMLElement => labelled('Platform Validation Report');
const fingerprintShown = (): string | null =>
  document.querySelector('[data-testid="report-fingerprint"]')?.textContent ?? null;

// The on-screen sentences, written out here so a change to the page is seen.
const NOT_FILLED_SIGN = 'The Platform Validation Report is not filled in. Fill it in and save it, then sign.';
const UNSAVED_SIGN = 'Save or discard the change to the Platform Validation Report first.';
const BLANK_LINE = 'The Platform Validation Report cannot be blank (R64).';
const HINT =
  "The file name of the Platform Validation Report (in docs/validation-reports) for the app release this record's cases " +
  'were run on, e.g. platform-validation-local-2026-11-12T02-50-47-506Z-4cf4cb45941e.md';
const R72 = 'Platform Validation Report: Not stated (signed before this field existed)';
const DOWNLOADS_BLOCKED = 'Save or discard the changes on this page first: the files are made from the stored validation record.';
const PDF_BUTTON = 'Download Verification Report (PDF)';
const HTML_BUTTON = 'Download full results (HTML)';
/** Building the 420 kB file and its SHA-256 can pass waitFor's 1 s default under the full suite's load (80B). */
const SLOW = { timeout: 20000 };

describe('Task 2d - TemplateValidationPage: the Platform Validation Report', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it(
    'a draft with the field blank: "Not filled in yet.", "Fill in", the header line, Sign disabled with the R64 sentence',
    async () => {
      await renderPage([record({ report: null })]);
      expect(hasText(section(), 'Platform Validation Report')).toBe(true);
      expect(hasText(section(), 'Not filled in yet.')).toBe(true);
      expect(buttonNamed('Fill in')).not.toBeNull();
      expect(buttonNamed('Change')).toBeNull();
      expect(hasText(header(), 'Platform Validation Report: not filled in yet')).toBe(true);
      expect(button('Sign validation record').disabled).toBe(true);
      expect(signReasons()).toEqual([NOT_FILLED_SIGN]);
      expect(screen.getByTestId('signing-platform-report').textContent).toBe('Platform Validation Report: not filled in yet');
      // Placed directly before the Deviations section.
      expect(section().nextElementSibling).toBe(labelled('Deviations'));
    },
    HEAVY,
  );

  it(
    'a draft literal without the field at all (written before 80D) reads as not filled in',
    async () => {
      await renderPage([record({})]);
      expect(hasText(section(), 'Not filled in yet.')).toBe(true);
      expect(signReasons()).toEqual([NOT_FILLED_SIGN]);
    },
    HEAVY,
  );

  it(
    'Fill in: the hint word for word; a blank text cannot be saved (red line); Save calls the service, reloads, and Sign is enabled',
    async () => {
      const { spies } = await renderPage([record({ report: null })]);
      fireEvent.click(button('Fill in'));
      expect(hasText(section(), HINT)).toBe(true);
      expect(signReasons()).toEqual([UNSAVED_SIGN, NOT_FILLED_SIGN]);
      expect(hasText(section(), BLANK_LINE)).toBe(true);
      expect(button('Save Platform Validation Report').disabled).toBe(true);
      typeInto('Platform Validation Report text', '   ');
      expect(hasText(section(), BLANK_LINE)).toBe(true);
      expect(button('Save Platform Validation Report').disabled).toBe(true);

      typeInto('Platform Validation Report text', ` ${REPORT} `);
      expect(hasText(section(), BLANK_LINE)).toBe(false);
      expect(button('Save Platform Validation Report').disabled).toBe(false);
      fireEvent.click(button('Save Platform Validation Report'));
      await waitFor(() => expect(spies.setPlatformValidationReport).toHaveBeenCalledWith(V2, ` ${REPORT} `, 'admin1'));
      await waitFor(() => expect(hasText(header(), `Platform Validation Report: ${REPORT}`)).toBe(true));
      expect(spies.getDossier).toHaveBeenCalledTimes(2);
      expect(screen.getByText(`Platform Validation Report of "${V2}" saved`)).toBeTruthy();
      expect(hasText(section(), REPORT)).toBe(true);
      expect(buttonNamed('Change')).not.toBeNull();
      expect(buttonNamed('Fill in')).toBeNull();
      expect(document.querySelector('[aria-label="Platform Validation Report text"]')).toBeNull();
      expect(signReasons()).toEqual([]);
      expect(button('Sign validation record').disabled).toBe(false);
      // R69: the signer sees the saved value next to the Sign button.
      expect(screen.getByTestId('signing-platform-report').textContent).toBe(`Platform Validation Report: ${REPORT}`);
      expect(labelled('Signing').contains(screen.getByTestId('signing-platform-report'))).toBe(true);
    },
    HEAVY,
  );

  it(
    'an unsaved edit blocks Sign with its sentence; Discard brings back the saved value',
    async () => {
      const { spies } = await renderPage([record({ report: REPORT })]);
      expect(signReasons()).toEqual([]);

      fireEvent.click(button('Change'));
      expect((labelled('Platform Validation Report text') as HTMLInputElement).value).toBe(REPORT);
      typeInto('Platform Validation Report text', 'another-report.md');
      expect(screen.getByText('Unsaved change: the Platform Validation Report above is not stored yet.')).toBeTruthy();
      expect(button('Sign validation record').disabled).toBe(true);
      expect(signReasons()).toEqual([UNSAVED_SIGN]);

      fireEvent.click(button('Discard Platform Validation Report change'));
      expect(document.querySelector('[aria-label="Platform Validation Report text"]')).toBeNull();
      expect(hasText(section(), REPORT)).toBe(true);
      expect(signReasons()).toEqual([]);
      expect(spies.setPlatformValidationReport).not.toHaveBeenCalled();
    },
    HEAVY,
  );

  it(
    'Save waits while the deviations have unsaved changes (saving reads the record again)',
    async () => {
      await renderPage([record({ report: null })]);
      fireEvent.click(button('Add deviation'));
      typeInto('Deviation text', 'Not saved yet.');
      fireEvent.click(button('Add to list'));
      fireEvent.click(button('Fill in'));
      typeInto('Platform Validation Report text', REPORT);
      expect(button('Save Platform Validation Report').disabled).toBe(true);
      expect(
        screen.getByText('Save or discard the deviation changes first: saving the Platform Validation Report reads the validation record again.'),
      ).toBeTruthy();
      expect(signReasons()).toEqual(['Save or discard the deviation changes first.', UNSAVED_SIGN, NOT_FILLED_SIGN]);
    },
    HEAVY,
  );

  it(
    'a correction draft has the section too, after the reason for correction; its header shows both lines',
    async () => {
      await renderPage([record({ status: 'signed', report: REPORT }), record({ correctionNo: 2, status: 'draft', report: null })]);
      expect(hasText(header(), V2_C2)).toBe(true);
      expect(hasText(header(), 'Reason for correction: Why.')).toBe(true);
      expect(hasText(header(), 'Platform Validation Report: not filled in yet')).toBe(true);
      expect(hasText(section(), 'Not filled in yet.')).toBe(true);
      expect(labelled('Reason for correction').nextElementSibling).toBe(section());
      expect(signReasons()).toEqual([NOT_FILLED_SIGN]);
    },
    HEAVY,
  );

  it(
    'a signed record with a value: the header line shows it; no section, no Fill in / Change',
    async () => {
      await renderPage([record({ status: 'signed', report: REPORT })]);
      expect(hasText(header(), `Platform Validation Report: ${REPORT}`)).toBe(true);
      expect(document.querySelector('[aria-label="Platform Validation Report"]')).toBeNull();
      expect(buttonNamed('Fill in')).toBeNull();
      expect(buttonNamed('Change')).toBeNull();
      expect(document.querySelector('[aria-label="Platform Validation Report text"]')).toBeNull();
    },
    HEAVY,
  );

  it.each([
    ['stored null', null],
    ['no such field (the live signed _v2)', undefined],
  ])(
    'a signed record with %s: the R72 sentence; no Fill in / Change',
    async (_label, report) => {
      await renderPage([record({ status: 'signed', report })]);
      expect(hasText(header(), R72)).toBe(true);
      expect(buttonNamed('Fill in')).toBeNull();
      expect(buttonNamed('Change')).toBeNull();
    },
    HEAVY,
  );
});
