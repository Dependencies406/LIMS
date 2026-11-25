/** @vitest-environment jsdom */
/**
 * phase79cDeviationsSigning.test.tsx
 *
 * Phase 79C - Validation Dossier: deviations and signing (ADR-018 D7, D11, D12;
 * owner rulings R21-R26). Every Phase 79C test is in this file. No test reads a
 * file at runtime.
 *
 * Task 1 is the gate: the storage refusals that make a signature mean something
 * (a draft changed since it was opened, a failed case no deviation names, a
 * legacy case without the R6 statement, a deviation with no text or a shared id,
 * a signature too large), each proven to write nothing. Task 3: the page, with
 * the services spied on (the 79B harness pattern).
 */

import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

// Firebase faked as in phase79aDossierStorage.test.ts :14-50 (copied, not imported):
// the shared fake plus Firestore's refusal of a transaction read after a write and
// of an undefined value. `auth` and `deleteField` are added because the page's
// imports read them (as phase79bDossierScreen.test.tsx :20-23 adds them).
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

/** The signed-in admin of the page tests; each test sets the Position it needs. */
const signer = vi.hoisted(() => ({ position: 'Quality Manager' as string | undefined }));
vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    currentUser: { uid: 'admin1', role: 'admin', ...(signer.position !== undefined ? { position: signer.position } : {}) },
    loading: false,
    isAdmin: true,
  }),
}));

// The users the page names people from (as the 79B tests mock them).
vi.mock('../../hooks/useUsers', () => ({
  useUsers: () => ({
    users: [
      { uid: 'admin1', email: 'admin1@example.com', firstName: 'Admin', lastName: 'One', role: 'admin' },
      { uid: 'admin2', email: 'admin2@example.com', displayName: 'Second Admin', firstName: 'A', lastName: 'B', role: 'admin' },
    ],
    loading: false,
    error: null,
  }),
}));

vi.mock('../../hooks/usePermission', () => ({
  usePermission: () => ({ hasPermission: true, loading: false }),
}));

/**
 * RecordSignOffModal is drawn by a stand-in that records the props the page
 * gives it and confirms with `modal.signature`: a drawn signature cannot be made
 * in jsdom. One test renders the real modal with the recorded props.
 */
const modal = vi.hoisted(() => ({ props: null as null | Record<string, any>, signature: null as unknown }));
vi.mock('../../modules/recorder/components/RecordSignOffModal', async () => {
  const ReactModule = await import('react');
  const StandIn = (props: Record<string, any>) => {
    modal.props = props;
    return ReactModule.createElement(
      'div',
      { role: 'dialog', 'aria-label': props.title },
      ReactModule.createElement('button', { type: 'button', onClick: props.onCancel }, 'Cancel signing'),
      ReactModule.createElement('button', { type: 'button', onClick: () => props.onConfirm(modal.signature) }, 'Confirm'),
    );
  };
  return { RecordSignOffModal: StandIn, default: StandIn };
});

import * as firebaseMock from '../firebase';
import { validationDossierService } from '../validationDossierService';
import { recorderTemplateService } from '../recorderTemplateService';
import { runReferenceCase, type ReferenceCase } from '../referenceCaseComparison';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import { FORCE_ISO_7500_REV3_CASE_1 } from '../referenceCases/forceIso7500Rev3Case1';
import {
  buildDossierEvidence,
  documentBytes,
  failedCasesWithoutDeviation,
  LEGACY_WORKBOOK_STATEMENT,
  legacyCasesWithoutStatement,
  MAX_DOSSIER_DOCUMENT_BYTES,
  signatureDataRoom,
  type DossierEvidence,
} from '../validationDossierBuild';
import { useToast } from '../../hooks/useToast';
import { LEGACY_WORKBOOK_STATEMENT as PAGE_STATEMENT, TemplateValidationPage } from '../../pages/TemplateValidationPage';
import type { DigitalSignature, RecorderTemplate, RecorderTemplateVersion } from '../../types';
import type { DossierDeviation, DossierDirectionTrace, ValidationDossier } from '../../types/validationDossier';

/** The real RecordSignOffModal, past the stand-in above. */
const { RecordSignOffModal: RealModal } = await vi.importActual<
  typeof import('../../modules/recorder/components/RecordSignOffModal')
>('../../modules/recorder/components/RecordSignOffModal');

const CASE_1 = FORCE_ISO_7500_REV3_CASE_1;
const CASE_ID = 'force-iso-7500-1-rev3-case-1';
const TEMPLATE_ID = FORCE_REV3_TEMPLATE.id;

/** The 79B text, written out here so a change to the constant is seen. */
const R6_SENTENCE =
  'This case comes from a legacy workbook. It shows only that the application reproduces that workbook; ' +
  'it does not show that the workbook is right (ADR-018 D6, owner ruling R6).';

/** A RecorderTemplateVersion doc of the Rev.3 template whose snapshot says `version` (as the 79A/79B tests build it). */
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

/**
 * A failed case: a copy of case no. 1 with its own id and ONE expected stored
 * number changed (+1). `where` names the changed value.
 */
const ALTERED_ID = 'altered-copy-of-case-1';
const ALTERED: { referenceCase: ReferenceCase; where: string } = (() => {
  const copy = structuredClone(CASE_1) as ReferenceCase;
  copy.id = ALTERED_ID;
  for (const [directionId, expected] of Object.entries(copy.expected)) {
    for (const [rowIndex, row] of expected.rows.entries()) {
      for (const [key, value] of Object.entries(row)) {
        if (typeof value.stored === 'number') {
          value.stored += 1;
          return { referenceCase: copy, where: `${directionId} row ${rowIndex + 1} ${key}` };
        }
      }
    }
  }
  throw new Error('Case no. 1 has no expected stored number.');
})();

const PREFIX = 'data:image/png;base64,';
/** signatureData of exactly `length` characters, as SignatureCanvas writes a PNG. */
const signatureData = (length: number): string => PREFIX + 'A'.repeat(length - PREFIX.length);

const SIGNATURE: DigitalSignature = {
  signatureData: 'data:image/png;base64,AAAA',
  signerName: 'Sample Signer',
  signerPosition: 'Technical Manager',
  signedDate: new Date('2026-11-11T03:00:00.000Z'),
};

const HEAVY = 120_000;
/** 80D (R73): the Platform Validation Report saved on a draft before it is signed. */
const PVR = 'platform-validation-local-2026-11-12T02-50-47-506Z-4cf4cb45941e.md';

// -- Task 1a: the R6 statement in the evidence ------------------------------------------

describe('Task 1a - R23: the R6 statement is stored with the evidence', () => {
  it('the constant is the 79B text unchanged, now in validationDossierBuild.ts; the page exports the same value', () => {
    expect(LEGACY_WORKBOOK_STATEMENT).toBe(R6_SENTENCE);
    expect(PAGE_STATEMENT).toBe(LEGACY_WORKBOOK_STATEMENT);
  });

  it(
    'case no. 1 evidence carries the exact constant; a copy with source hand-calculation carries null',
    () => {
      expect(CASE_1.source).toBe('legacy-workbook');
      const handCopy: ReferenceCase = { ...CASE_1, id: 'hand-calculation-copy', source: 'hand-calculation' };
      const [legacy, hand] = buildDossierEvidence(versionDoc(3), [CASE_1, handCopy]).cases;
      expect(legacy.caseId).toBe(CASE_ID);
      expect(legacy.sourceStatement).toBe(R6_SENTENCE);
      expect(hand.source).toBe('hand-calculation');
      expect(hand.sourceStatement).toBeNull();
    },
    HEAVY,
  );

  it('the checks the screen shares with signDossier: a failed case named by no deviation; a legacy case without the statement', () => {
    const base = {
      caseTitle: 't',
      counts: { stored: { pass: 0, fail: 0 }, reported: { pass: 0, fail: 0 } },
      referenceCaseJson: '{}',
      runJson: '{}',
      traceDocIds: [],
    };
    const cases = [
      { ...base, caseId: 'c-pass', source: 'legacy-workbook' as const, sourceStatement: R6_SENTENCE, passed: true },
      { ...base, caseId: 'c-fail', source: 'hand-calculation' as const, sourceStatement: null, passed: false },
      { ...base, caseId: 'c-old', source: 'legacy-workbook' as const, sourceStatement: null, passed: true },
    ];
    expect(failedCasesWithoutDeviation(cases, [])).toEqual(['c-fail']);
    expect(failedCasesWithoutDeviation(cases, [{ id: 'D1', text: 'x', appliesTo: null }])).toEqual(['c-fail']);
    expect(failedCasesWithoutDeviation(cases, [{ id: 'D1', text: 'x', appliesTo: 'c-pass' }])).toEqual(['c-fail']);
    expect(failedCasesWithoutDeviation(cases, [{ id: 'D1', text: 'x', appliesTo: 'row 3 of c-fail' }])).toEqual([]);
    expect(legacyCasesWithoutStatement(cases)).toEqual(['c-old']);
  });
});

// -- Task 1b-1e: the service (Firebase faked) ---------------------------------------------

type FakeEntry = { data: Record<string, any>; version: number };
const fakeStore = (): Map<string, FakeEntry> => (firebaseMock as unknown as { store: Map<string, FakeEntry> }).store;
const fakeTimestamp = (date: Date): unknown =>
  (firebaseMock as unknown as { Timestamp: { fromDate(d: Date): unknown } }).Timestamp.fromDate(date);

const DOSSIERS = 'recorderTemplateValidations';
const V3 = `${TEMPLATE_ID}_v3`;
const V3_PATH = `${DOSSIERS}/${V3}`;

/** Version `version` of the Rev.3 template in the fake store, as publishTemplate writes it (copied from the 79A tests). */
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

describe('Task 1 - validationDossierService refusals (Firebase faked)', () => {
  const service = validationDossierService;

  // The shared fake's serverTimestamp() is a Timestamp whose toDate() reads the clock
  // on every call (fakeFirestore.ts Timestamp.now), so a stored updatedAt would move
  // between two reads; a real Firestore Timestamp does not. The clock is frozen here,
  // and a test that needs time to pass moves it.
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-11T08:00:00.000Z'));
    fakeStore().clear();
    publishVersion(3);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it(
    '1a. saveDraft stores the statement; a stored draft without the field reads as null and signing it is refused',
    async () => {
      await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
      await service.setPlatformValidationReport(V3, PVR, 'uid-admin'); // 80D (R73)
      const stored = fakeStore().get(V3_PATH)!.data;
      expect(stored.cases[0].sourceStatement).toBe(R6_SENTENCE);

      // The live `_v2` draft was stored before 79C: no such field at all.
      delete stored.cases[0].sourceStatement;
      expect(Object.hasOwn(stored.cases[0], 'sourceStatement')).toBe(false);
      const read = await service.getDossier(V3);
      expect(read!.cases[0].sourceStatement).toBeNull();

      const before = storeCopy();
      await expect(service.signDossier(V3, SIGNATURE, 'uid-signer', read!.updatedAt)).rejects.toThrow(
        `Validation record '${V3}' cannot be signed: these legacy-workbook cases were stored without the R6 statement: ` +
          `'${CASE_ID}'. Run the reference cases again before signing (R23). Nothing was written.`,
      );
      await expect(service.signDossier(V3, SIGNATURE, 'uid-signer')).rejects.toThrow('(R23)');
      expect(storeCopy()).toEqual(before);

      // Running again stores the statement, and then it can be signed.
      const rerun = await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
      expect(rerun.cases[0].sourceStatement).toBe(R6_SENTENCE);
      const signed = await service.signDossier(V3, SIGNATURE, 'uid-signer', rerun.updatedAt);
      expect(signed.status).toBe('signed');
    },
    HEAVY,
  );

  it(
    '1b. setDeviations refuses a deviation with no text and two with the same id; nothing is written',
    async () => {
      await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
      await service.setDeviations(V3, [{ id: 'D1', text: 'Kept.', appliesTo: null }], 'uid-admin');
      const before = storeCopy();

      await expect(
        service.setDeviations(
          V3,
          [
            { id: 'D1', text: 'Fine.', appliesTo: null },
            { id: 'D2', text: '  \n\t ', appliesTo: CASE_ID },
            { id: 'D3', text: '', appliesTo: null },
          ],
          'uid-admin',
        ),
      ).rejects.toThrow(
        `Validation record '${V3}': a deviation must say what differs and why that is acceptable; these have no text: ` +
          `'D2', 'D3'. Nothing was written.`,
      );
      await expect(
        service.setDeviations(
          V3,
          [
            { id: 'D1', text: 'First.', appliesTo: null },
            { id: 'D2', text: 'Second.', appliesTo: null },
            { id: 'D1', text: 'Third.', appliesTo: null },
          ],
          'uid-admin',
        ),
      ).rejects.toThrow(
        `Validation record '${V3}': each deviation needs its own id; more than one has the id 'D1'. Nothing was written.`,
      );
      expect(storeCopy()).toEqual(before);
      expect((await service.getDossier(V3))!.deviations).toEqual([{ id: 'D1', text: 'Kept.', appliesTo: null }]);
    },
    HEAVY,
  );

  it(
    "1b. setDeviations stores 'appliesTo' trimmed, an empty one as null; the text as given",
    async () => {
      await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
      const deviations: DossierDeviation[] = [
        { id: 'D1', text: '  Row 3 rounds differently.  ', appliesTo: `  ${CASE_ID} T row 3 M_F1 \n` },
        { id: 'D2', text: 'The whole dossier.', appliesTo: '   ' },
        { id: 'D3', text: 'Also the whole dossier.', appliesTo: null },
      ];
      const saved = await service.setDeviations(V3, deviations, 'uid-admin');
      const expected = [
        { id: 'D1', text: '  Row 3 rounds differently.  ', appliesTo: `${CASE_ID} T row 3 M_F1` },
        { id: 'D2', text: 'The whole dossier.', appliesTo: null },
        { id: 'D3', text: 'Also the whole dossier.', appliesTo: null },
      ];
      expect(saved.deviations).toEqual(expected);
      expect(fakeStore().get(V3_PATH)!.data.deviations).toEqual(expected);
    },
    HEAVY,
  );

  it(
    '1c. signDossier refuses a draft rebuilt after the signer opened it; it signs with the matching viewedUpdatedAt',
    async () => {
      vi.setSystemTime(new Date('2026-11-11T09:00:00.000Z'));
      const viewed = await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
      expect(viewed.updatedAt.toISOString()).toBe('2026-11-11T09:00:00.000Z');

      // Someone runs the cases again (or changes the deviations) while the signer looks.
      vi.setSystemTime(new Date('2026-11-11T09:01:00.000Z'));
      const rebuilt = await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-other');
      expect(rebuilt.updatedAt.toISOString()).toBe('2026-11-11T09:01:00.000Z');
      await service.setPlatformValidationReport(V3, PVR, 'uid-admin'); // 80D (R73)

      const before = storeCopy();
      await expect(service.signDossier(V3, SIGNATURE, 'uid-signer', viewed.updatedAt)).rejects.toThrow(
        `Validation record '${V3}' changed since you opened it (you opened the version of 2026-11-11T09:00:00.000Z; ` +
          'it was updated at 2026-11-11T09:01:00.000Z). Reload the page and check it again before signing. ' +
          'Nothing was written.',
      );
      expect(storeCopy()).toEqual(before);

      const signed = await service.signDossier(V3, SIGNATURE, 'uid-signer', new Date(rebuilt.updatedAt.getTime()));
      expect(signed.status).toBe('signed');
      expect(signed.signature).toEqual({ ...SIGNATURE, signedByUid: 'uid-signer' });
    },
    HEAVY,
  );

  it(
    '1c. the existing refusals stay: a signed dossier is not signed again (with or without viewedUpdatedAt)',
    async () => {
      const draft = await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
      await service.setPlatformValidationReport(V3, PVR, 'uid-admin'); // 80D (R73)
      const signed = await service.signDossier(V3, SIGNATURE, 'uid-signer', draft.updatedAt);
      const before = storeCopy();
      const refusal = `Validation record '${V3}' is signed. A signed validation record is never changed or deleted (R15); start a correction instead.`;
      await expect(service.signDossier(V3, SIGNATURE, 'uid-signer', signed.updatedAt)).rejects.toThrow(refusal);
      await expect(service.signDossier(V3, SIGNATURE, 'uid-signer')).rejects.toThrow(refusal);
      await expect(service.setDeviations(V3, [{ id: 'D1', text: 'Late.', appliesTo: null }], 'uid-admin')).rejects.toThrow(refusal);
      expect(storeCopy()).toEqual(before);
    },
    HEAVY,
  );

  it('1e. the failed case: one changed expected value makes the run fail', () => {
    const run = runReferenceCase(versionDoc(3).snapshot, ALTERED.referenceCase);
    expect(run.passed).toBe(false);
    expect(run.counts.stored.fail).toBe(1);
    expect(run.counts.reported.fail).toBe(0);
    const failed = run.lines.filter((l) => l.outcome === 'fail');
    expect(failed).toHaveLength(1);
    expect(`${failed[0].direction} row ${(failed[0].row ?? -1) + 1} ${failed[0].key}`).toBe(ALTERED.where);
    console.info(`[79C Task 1] the altered case fails at ${ALTERED.where}: ${failed[0].detail}`);
  }, HEAVY);

  it(
    '1c. R22: a failed case is refused with no deviation and with a deviation for another case; signed once one names it',
    async () => {
      const draft = await service.saveDraft(TEMPLATE_ID, 3, [ALTERED.referenceCase], 'uid-admin');
      expect(draft.cases[0]).toMatchObject({ caseId: ALTERED_ID, passed: false });
      await service.setPlatformValidationReport(V3, PVR, 'uid-admin'); // 80D (R73)
      const refusal =
        `Validation record '${V3}' cannot be signed: these cases did not pass and no deviation names them in 'Applies to': ` +
        `'${ALTERED_ID}'. Record why each difference is acceptable as a deviation first (R22). Nothing was written.`;

      let before = storeCopy();
      await expect(service.signDossier(V3, SIGNATURE, 'uid-signer', draft.updatedAt)).rejects.toThrow(refusal);
      expect(storeCopy()).toEqual(before);

      const otherCase = await service.setDeviations(
        V3,
        [
          { id: 'D1', text: 'Applies to case no. 1, not to the altered copy.', appliesTo: `${CASE_ID} T row 1` },
          { id: 'D2', text: 'Applies to the whole dossier.', appliesTo: null },
        ],
        'uid-admin',
      );
      before = storeCopy();
      await expect(service.signDossier(V3, SIGNATURE, 'uid-signer', otherCase.updatedAt)).rejects.toThrow(refusal);
      expect(storeCopy()).toEqual(before);

      const named = await service.setDeviations(
        V3,
        [
          ...otherCase.deviations,
          { id: 'D3', text: 'The expected value was changed on purpose, to test R22.', appliesTo: `${ALTERED_ID}, ${ALTERED.where}` },
        ],
        'uid-admin',
      );
      const signed = await service.signDossier(V3, SIGNATURE, 'uid-signer', named.updatedAt);
      expect(signed.status).toBe('signed');
      expect(signed.deviations.map((d) => d.id)).toEqual(['D1', 'D2', 'D3']);
    },
    HEAVY,
  );

  it(
    '1d. signDossier accepts signatureData of exactly signatureDataRoom characters and refuses one more',
    async () => {
      await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
      const draft = await service.setPlatformValidationReport(V3, PVR, 'uid-admin'); // 80D (R73)
      const room = signatureDataRoom(draft, 'uid-signer', SIGNATURE);
      expect(room).toBeGreaterThan(600_000);

      const before = storeCopy();
      const tooLarge = { ...SIGNATURE, signatureData: signatureData(room + 1) };
      expect(signatureDataRoom(draft, 'uid-signer', tooLarge)).toBe(room);
      await expect(service.signDossier(V3, tooLarge, 'uid-signer', draft.updatedAt)).rejects.toThrow(
        `Validation record '${V3}': the signed validation record document would be ${MAX_DOSSIER_DOCUMENT_BYTES + 1} bytes, over the ` +
          `${MAX_DOSSIER_DOCUMENT_BYTES} a validation record document may hold (R16). Nothing was written.`,
      );
      expect(storeCopy()).toEqual(before);

      const signed = await service.signDossier(V3, { ...SIGNATURE, signatureData: signatureData(room) }, 'uid-signer', draft.updatedAt);
      expect(signed.status).toBe('signed');
      expect(signed.signature!.signatureData).toHaveLength(room);
      expect(documentBytes(signed)).toBe(MAX_DOSSIER_DOCUMENT_BYTES);
    },
    HEAVY,
  );

  it(
    '1d. the room depends on the signer: a Thai name of the same length leaves 2 bytes less per letter',
    async () => {
      const draft = await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
      const latin = signatureDataRoom(draft, 'uid-signer', { signerName: 'abcd', signedDate: SIGNATURE.signedDate });
      const thai = signatureDataRoom(draft, 'uid-signer', {
        signerName: String.fromCharCode(0x0e01, 0x0e02, 0x0e03, 0x0e04),
        signedDate: SIGNATURE.signedDate,
      });
      expect(latin - thai).toBe(8);
      const withPosition = signatureDataRoom(draft, 'uid-signer', {
        signerName: 'abcd',
        signerPosition: 'QM',
        signedDate: SIGNATURE.signedDate,
      });
      expect(latin - withPosition).toBe(',"signerPosition":"QM"'.length);
    },
    HEAVY,
  );

  it(
    'Task 4 figures: the room for case no. 1 (30-character name, 20-character position) and the size with a 100,000-character signature',
    async () => {
      const NAME_30 = 'Signer Name With Thirty Chars.';
      const POSITION_20 = 'Quality Manager, QMS';
      expect(NAME_30).toHaveLength(30);
      expect(POSITION_20).toHaveLength(20);
      const draft = await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
      const room = signatureDataRoom(draft, 'uid-signer', {
        signerName: NAME_30,
        signerPosition: POSITION_20,
        signedDate: SIGNATURE.signedDate,
      });

      // The main document of case no. 1 as the 79A test 3d measured it (same fields and dates),
      // with a 100,000-character signature. 79A gave 367,778 bytes; the difference is the new field.
      const evidence: DossierEvidence = buildDossierEvidence(versionDoc(3), [CASE_1]);
      const main = documentBytes({
        id: V3,
        templateId: TEMPLATE_ID,
        templateName: 'Force ISO 7500-1 Rev.3',
        version: 3,
        correctionNo: 1,
        supersedes: null,
        status: 'signed',
        snapshotJson: evidence.snapshotJson,
        cases: evidence.cases,
        deviations: [],
        createdAt: new Date('2026-11-11T01:00:00.000Z'),
        createdBy: 'uid-admin',
        updatedAt: new Date('2026-11-11T02:00:00.000Z'),
        updatedBy: 'uid-admin',
        signature: {
          signatureData: signatureData(100_000),
          signerName: 'Sample Signer',
          signerPosition: 'Technical Manager',
          signedDate: new Date('2026-11-11T02:00:00.000Z'),
          signedByUid: 'uid-admin',
        },
      });
      const added = `,"sourceStatement":${JSON.stringify(R6_SENTENCE)}`.length;
      console.info(
        `[79C Task 4] signatureDataRoom of case no. 1 (stored draft ${V3}, 30-character name, 20-character position): ` +
          `${room} characters; main document with a 100,000-character signature: ${main} bytes ` +
          `(79A: 367,778; + ${added} for sourceStatement)`,
      );
      expect(main).toBe(367_778 + added);
      expect(main).toBeLessThan(MAX_DOSSIER_DOCUMENT_BYTES);
    },
    HEAVY,
  );
});

// -- Task 3: the page (services spied on, the 79B harness pattern) -------------------------

const DOSSIER_ID = `${TEMPLATE_ID}_v2`;

function templateAt(version: number): RecorderTemplate {
  return { ...FORCE_REV3_TEMPLATE, status: version > 0 ? 'active' : 'draft', version };
}

const evidenceMemo = new Map<string, DossierEvidence>();
/** buildDossierEvidence(version 2 of the Rev.3 template, [referenceCase]), built once per case. */
function evidenceV2(referenceCase: ReferenceCase): DossierEvidence {
  if (!evidenceMemo.has(referenceCase.id)) evidenceMemo.set(referenceCase.id, buildDossierEvidence(versionDoc(2), [referenceCase]));
  return evidenceMemo.get(referenceCase.id)!;
}

/** The dossier and its trace documents as the service stores and reads them (as the 79B tests build them). */
function storedDossier(
  options: {
    status?: ValidationDossier['status'];
    referenceCase?: ReferenceCase;
    deviations?: DossierDeviation[];
    signature?: ValidationDossier['signature'];
    /** 80D (R73): the Platform Validation Report saved on the draft; absent when not given. */
    report?: string;
  } = {},
): { dossier: ValidationDossier; traces: DossierDirectionTrace[] } {
  const evidence = evidenceV2(options.referenceCase ?? CASE_1);
  const dossier: ValidationDossier = {
    id: DOSSIER_ID,
    templateId: TEMPLATE_ID,
    templateName: FORCE_REV3_TEMPLATE.name,
    version: 2,
    correctionNo: 1,
    supersedes: null,
    ...(options.report !== undefined ? { platformValidationReport: options.report } : {}),
    status: options.status ?? 'draft',
    snapshotJson: evidence.snapshotJson,
    cases: evidence.cases.map((c) => ({ ...c, counts: structuredClone(c.counts), traceDocIds: [...c.traceDocIds] })),
    deviations: options.deviations ?? [],
    createdAt: new Date('2026-11-11T08:00:00.000Z'),
    createdBy: 'admin1',
    updatedAt: new Date('2026-11-11T08:05:00.000Z'),
    updatedBy: 'admin1',
    signature: options.signature ?? null,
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

function spyServices(stored: { dossier: ValidationDossier; traces: DossierDirectionTrace[] }) {
  const state = { dossier: stored.dossier, traces: stored.traces };
  const spies = {
    getTemplateById: vi.spyOn(recorderTemplateService, 'getTemplateById').mockResolvedValue(templateAt(2)),
    getAllVersions: vi.spyOn(recorderTemplateService, 'getAllVersions').mockResolvedValue([versionDoc(1), versionDoc(2)]),
    getDossier: vi.spyOn(validationDossierService, 'getDossier').mockImplementation(async () => state.dossier),
    listDossiers: vi.spyOn(validationDossierService, 'listDossiers').mockImplementation(async () => [state.dossier]),
    getDossierTraces: vi.spyOn(validationDossierService, 'getDossierTraces').mockImplementation(async () => state.traces),
    // Never settles: the one test that runs it looks at the page while the work is in progress.
    saveDraft: vi.spyOn(validationDossierService, 'saveDraft').mockImplementation(() => new Promise<ValidationDossier>(() => {})),
    setDeviations: vi.spyOn(validationDossierService, 'setDeviations').mockImplementation(async (_id, deviations) => {
      state.dossier = {
        ...state.dossier,
        deviations: structuredClone(deviations),
        updatedAt: new Date(state.dossier.updatedAt.getTime() + 60_000),
      };
      return state.dossier;
    }),
    signDossier: vi.spyOn(validationDossierService, 'signDossier').mockImplementation(async (_id, signature, uid) => {
      state.dossier = { ...state.dossier, status: 'signed', signature: { ...signature, signedByUid: uid } };
      return state.dossier;
    }),
  };
  return { spies, state };
}

async function renderPage(stored: { dossier: ValidationDossier; traces: DossierDirectionTrace[] }) {
  const services = spyServices(stored);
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
/** The reasons listed under Sign dossier ([] when there are none). */
const signReasons = (): string[] =>
  [...(document.querySelector('[aria-label="Why the validation record cannot be signed yet"]')?.querySelectorAll('li') ?? [])].map(
    (li) => li.textContent ?? '',
  );
const typeInto = (label: string, value: string) => fireEvent.change(labelled(label), { target: { value } });
const toastTexts = (): string[] => [...labelled('toasts').querySelectorAll('li')].map((li) => li.textContent ?? '');

const POSITION_BLANK = 'Your Position is blank in User Management. Ask an admin to fill it in, then sign.';
const UNSAVED = 'Save or discard the deviation changes first.';
const WORKING = 'Wait for the current work to finish.';
const failedReason = (caseId: string) =>
  `Case ${caseId} did not pass and no saved deviation names it in 'Applies to'. ` +
  'Record why the difference is acceptable as a deviation, then save it.';
const legacyReason = (caseId: string) =>
  `Case ${caseId} was stored before the R6 statement was kept with the evidence. ` +
  "Run the reference cases again first ('Run again').";
const EDIT_CONTROLS = ['Add deviation', 'Edit', 'Remove', 'Save deviations', 'Discard changes', 'Sign validation record'];

const SIGNED_BY_ADMIN2 = {
  signatureData: 'data:image/png;base64,QUJD',
  signerName: 'Second Admin',
  signerPosition: 'Quality Manager',
  signedDate: new Date('2026-11-11T10:00:00.000Z'),
  signedByUid: 'admin2',
};

describe('Task 3 - TemplateValidationPage: deviations and signing', () => {
  beforeEach(() => {
    signer.position = 'Quality Manager';
    modal.props = null;
    modal.signature = null;
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it(
    'a draft whose cases passed: the once-signed rule, the size limit, Sign dossier enabled, "No deviations"; 79B buttons kept',
    async () => {
      const stored = storedDossier({ report: PVR });
      await renderPage(stored);
      const signing = labelled('Signing');
      expect(hasText(signing, 'Once signed, this validation record can never be changed or deleted.')).toBe(true);
      const room = signatureDataRoom(stored.dossier, 'admin1', {
        signerName: 'Admin One',
        signerPosition: 'Quality Manager',
        signedDate: new Date(),
      });
      expect(room).toBeGreaterThan(600_000);
      expect(screen.getByTestId('signature-room').textContent).toBe(
        `The largest signature this validation record can hold is ${room.toLocaleString('en-US')} characters ` +
          `(roughly ${Math.floor((room * 3) / 4 / 1000).toLocaleString('en-US')} kB of an uploaded image).`,
      );
      expect(button('Sign validation record').disabled).toBe(false);
      expect(signReasons()).toEqual([]);
      expect(hasText(labelled('Deviations'), 'No deviations')).toBe(true);
      expect(buttonNamed('Run again (replaces this draft)')).not.toBeNull();
      expect(buttonNamed('Delete draft')).not.toBeNull();
      // 3e: the page says signing is done here.
      expect(document.body.textContent).not.toContain('Signing comes later.');
      expect(document.body.textContent).toContain('the deviations are written and the validation record is signed on this page');
    },
    HEAVY,
  );

  it.each([
    ['no Position at all', undefined],
    ['a Position of spaces', '   '],
  ])(
    "%s: Sign dossier is disabled with the record page's message",
    async (_label, position) => {
      signer.position = position;
      await renderPage(storedDossier({ report: PVR }));
      expect(button('Sign validation record').disabled).toBe(true);
      expect(signReasons()).toEqual([POSITION_BLANK]);
    },
    HEAVY,
  );

  it(
    'unsaved deviation changes disable signing; Discard changes drops them and writes nothing',
    async () => {
      const { spies } = await renderPage(storedDossier({ report: PVR }));
      fireEvent.click(button('Add deviation'));
      expect(button('Sign validation record').disabled).toBe(true);
      expect(signReasons()).toEqual([UNSAVED]);
      const form = labelled('Deviation form');
      expect(hasText(form, 'New deviation D1')).toBe(true);
      expect(hasText(labelled('Cases that did not pass'), 'None. Every case passed.')).toBe(true);
      typeInto('Deviation text', 'A test text.');
      fireEvent.click(button('Add to list'));
      expect(hasText(labelled('Deviation list'), 'Whole validation record')).toBe(true);
      expect(signReasons()).toEqual([UNSAVED]);

      fireEvent.click(button('Discard changes'));
      expect(hasText(labelled('Deviations'), 'No deviations')).toBe(true);
      expect(button('Sign validation record').disabled).toBe(false);
      expect(signReasons()).toEqual([]);
      expect(spies.setDeviations).not.toHaveBeenCalled();
    },
    HEAVY,
  );

  it(
    "'Add deviation' / 'Save deviations': the new id is one above the highest; Edit and Remove; setDeviations gets the list",
    async () => {
      const { spies } = await renderPage(
        storedDossier({
          report: PVR,
          deviations: [
            { id: 'D1', text: 'First.', appliesTo: null },
            { id: 'D7', text: 'Seventh.', appliesTo: 'x' },
          ],
        }),
      );
      fireEvent.click(button('Add deviation'));
      expect(hasText(labelled('Deviation form'), 'New deviation D8')).toBe(true);
      expect(button('Save deviations').disabled).toBe(true); // the form is still open
      typeInto('Deviation text', 'Row 3 rounds differently in the workbook.');
      typeInto('Applies to', `  ${CASE_ID} T row 3  `);
      fireEvent.click(button('Add to list'));

      fireEvent.click(button('Remove D1'));
      fireEvent.click(button('Edit D7'));
      expect(hasText(labelled('Deviation form'), 'Edit deviation D7')).toBe(true);
      expect((labelled('Deviation text') as HTMLTextAreaElement).value).toBe('Seventh.');
      expect((labelled('Applies to') as HTMLInputElement).value).toBe('x');
      typeInto('Deviation text', 'Seventh, changed.');
      typeInto('Applies to', '');
      fireEvent.click(button('Update in list'));

      fireEvent.click(button('Save deviations'));
      await waitFor(() => expect(spies.setDeviations).toHaveBeenCalledTimes(1));
      expect(spies.setDeviations).toHaveBeenCalledWith(
        DOSSIER_ID,
        [
          { id: 'D7', text: 'Seventh, changed.', appliesTo: null },
          { id: 'D8', text: 'Row 3 rounds differently in the workbook.', appliesTo: `${CASE_ID} T row 3` },
        ],
        'admin1',
      );
      await waitFor(() => expect(spies.getDossier).toHaveBeenCalledTimes(2));
      await waitFor(() => expect(buttonNamed('Save deviations')).toBeNull());
      const list = labelled('Deviation list');
      expect(hasText(list, 'D7')).toBe(true);
      expect(hasText(list, 'D8')).toBe(true);
      expect(hasText(list, 'D1')).toBe(false);
      expect(signReasons()).toEqual([]);
    },
    HEAVY,
  );

  it(
    'a failed case no saved deviation names: signing disabled with its id, the form lists it; enabled once a saved deviation names it',
    async () => {
      const { spies } = await renderPage(storedDossier({ referenceCase: ALTERED.referenceCase, report: PVR }));
      expect(button('Sign validation record').disabled).toBe(true);
      expect(signReasons()).toEqual([failedReason(ALTERED_ID)]);

      fireEvent.click(button('Add deviation'));
      expect(hasText(labelled('Cases that did not pass'), ALTERED_ID)).toBe(true);
      typeInto('Deviation text', 'The expected value was changed on purpose.');
      typeInto('Applies to', `${ALTERED_ID} ${ALTERED.where}`);
      fireEvent.click(button('Add to list'));
      // Not saved yet: the saved deviations still name no case.
      expect(signReasons()).toEqual([UNSAVED, failedReason(ALTERED_ID)]);

      fireEvent.click(button('Save deviations'));
      await waitFor(() => expect(spies.getDossier).toHaveBeenCalledTimes(2));
      await waitFor(() => expect(signReasons()).toEqual([]));
      expect(button('Sign validation record').disabled).toBe(false);
    },
    HEAVY,
  );

  it(
    "a legacy case stored before 79C (no statement): signing disabled, 'Run again' first; the case still shows the R6 sentence",
    async () => {
      const stored = storedDossier({ report: PVR });
      stored.dossier.cases[0].sourceStatement = null;
      await renderPage(stored);
      expect(button('Sign validation record').disabled).toBe(true);
      expect(signReasons()).toEqual([legacyReason(CASE_ID)]);
      expect(hasText(labelled(`Case ${CASE_ID}`), LEGACY_WORKBOOK_STATEMENT)).toBe(true);
    },
    HEAVY,
  );

  it(
    '3d. the case shows the stored statement when there is one',
    async () => {
      const stored = storedDossier();
      stored.dossier.cases[0].sourceStatement = 'A stored statement, not the constant.';
      await renderPage(stored);
      const article = labelled(`Case ${CASE_ID}`);
      expect(hasText(article, 'A stored statement, not the constant.')).toBe(true);
      expect(hasText(article, LEGACY_WORKBOOK_STATEMENT)).toBe(false);
    },
    HEAVY,
  );

  it(
    'work in progress disables Sign dossier',
    async () => {
      vi.spyOn(window, 'confirm').mockReturnValue(true);
      const { spies } = await renderPage(storedDossier({ report: PVR }));
      fireEvent.click(button('Run again (replaces this draft)'));
      await waitFor(() => expect(spies.saveDraft).toHaveBeenCalledTimes(1));
      expect(button('Sign validation record').disabled).toBe(true);
      expect(signReasons()).toEqual([WORKING]);
    },
    HEAVY,
  );

  it(
    'Sign dossier opens RecordSignOffModal with the title, the name and the Position; the real modal shows them',
    async () => {
      await renderPage(storedDossier({ report: PVR }));
      fireEvent.click(button('Sign validation record'));
      expect(modal.props).toMatchObject({
        title: `Sign Template Validation Record ${DOSSIER_ID}`,
        signerName: 'Admin One',
        signerPosition: 'Quality Manager',
      });
      const props = modal.props as React.ComponentProps<typeof RealModal>;
      cleanup();

      render(<RealModal {...props} />);
      expect(screen.getByText(`Sign Template Validation Record ${DOSSIER_ID}`)).toBeTruthy();
      expect(screen.getByText('Admin One')).toBeTruthy();
      expect(screen.getByTestId('signer-position').textContent).toBe('Quality Manager');
      expect((screen.getByRole('button', { name: 'Confirm' }) as HTMLButtonElement).disabled).toBe(true); // nothing drawn yet
    },
    HEAVY,
  );

  it(
    'Confirm calls signDossier(dossier.id, signature, uid, dossier.updatedAt), then reloads and shows the signed dossier',
    async () => {
      const stored = storedDossier({ report: PVR });
      const { spies } = await renderPage(stored);
      fireEvent.click(button('Sign validation record'));
      const signature: DigitalSignature = {
        signatureData: 'data:image/png;base64,AAAA',
        signerName: 'Admin One',
        signerPosition: 'Quality Manager',
        signedDate: new Date('2026-11-11T09:00:00.000Z'),
      };
      modal.signature = signature;
      fireEvent.click(button('Confirm'));
      await waitFor(() => expect(spies.signDossier).toHaveBeenCalledTimes(1));
      const [id, given, uid, viewed] = spies.signDossier.mock.calls[0];
      expect(id).toBe(DOSSIER_ID);
      expect(given).toBe(signature);
      expect(uid).toBe('admin1');
      expect(viewed).toBeInstanceOf(Date);
      expect(viewed!.getTime()).toBe(stored.dossier.updatedAt.getTime());

      await screen.findByText('Signed. A signed validation record is never changed or deleted.');
      expect(spies.getDossier).toHaveBeenCalledTimes(2);
      expect(document.querySelector('[role="dialog"]')).toBeNull();
      expect(buttonNamed('Sign validation record')).toBeNull();
    },
    HEAVY,
  );

  it(
    'an over-size signature is refused on screen: the size message, no service call, the modal stays open',
    async () => {
      const stored = storedDossier({ report: PVR });
      const { spies } = await renderPage(stored);
      fireEvent.click(button('Sign validation record'));
      const base = {
        signerName: 'Admin One',
        signerPosition: 'Quality Manager',
        signedDate: new Date('2026-11-11T09:00:00.000Z'),
      };
      const room = signatureDataRoom(stored.dossier, 'admin1', base);
      modal.signature = { ...base, signatureData: signatureData(room + 1) };
      fireEvent.click(button('Confirm'));
      await waitFor(() =>
        expect(toastTexts()).toContain(
          `The signature is ${(room + 1).toLocaleString('en-US')} characters, but this validation record can hold at most ` +
            `${room.toLocaleString('en-US')}. Draw it again, or upload a smaller image.`,
        ),
      );
      expect(spies.signDossier).not.toHaveBeenCalled();
      expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    },
    HEAVY,
  );

  it(
    "a service refusal is shown as a toast, as 79B shows errors; the dossier stays a draft",
    async () => {
      const { spies } = await renderPage(storedDossier({ report: PVR }));
      const refusal = `Dossier '${DOSSIER_ID}' changed since you opened it. Reload the page and check it again before signing.`;
      spies.signDossier.mockRejectedValueOnce(new Error(refusal));
      fireEvent.click(button('Sign validation record'));
      modal.signature = { ...SIGNATURE, signerName: 'Admin One', signerPosition: 'Quality Manager' };
      fireEvent.click(button('Confirm'));
      await waitFor(() => expect(toastTexts()).toContain(refusal));
      expect(spies.signDossier).toHaveBeenCalledTimes(1);
      expect(buttonNamed('Sign validation record')).not.toBeNull();
    },
    HEAVY,
  );

  it(
    'the signed view: signer, Position, date, signature image, then the deviations; the signed line word for word; no edit control',
    async () => {
      const deviations: DossierDeviation[] = [
        { id: 'D1', text: 'Applies to the whole dossier.', appliesTo: null },
        { id: 'D2', text: 'Row 3 rounds differently.', appliesTo: `${CASE_ID} T row 3` },
      ];
      await renderPage(storedDossier({ status: 'signed', deviations, signature: SIGNED_BY_ADMIN2 }));
      expect(screen.getByText('Signed. A signed validation record is never changed or deleted.')).toBeTruthy();

      const signature = labelled('Signature');
      expect(hasText(signature, 'Signed by Second Admin')).toBe(true);
      expect(hasText(signature, 'Position: Quality Manager')).toBe(true);
      expect(hasText(signature, `Signed at ${SIGNED_BY_ADMIN2.signedDate.toLocaleString()}`)).toBe(true);
      const image = signature.querySelector('img') as HTMLImageElement;
      expect(image.getAttribute('src')).toBe(SIGNED_BY_ADMIN2.signatureData);
      expect(image.getAttribute('alt')).toBe('Signature of Second Admin');

      const section = labelled('Deviations');
      expect(signature.compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      for (const text of ['D1', 'Whole validation record', deviations[0].text, 'D2', `${CASE_ID} T row 3`, deviations[1].text]) {
        expect(hasText(section, text), text).toBe(true);
      }
      for (const name of [...EDIT_CONTROLS, 'Edit D1', 'Remove D1', 'Edit D2', 'Remove D2']) {
        expect(buttonNamed(name), name).toBeNull();
      }
      expect(document.querySelector('textarea')).toBeNull();
      expect(document.querySelector('[aria-label="Signing"]')).toBeNull();
    },
    HEAVY,
  );

  it(
    "the signed view of a dossier with no deviations reads 'No deviations'",
    async () => {
      await renderPage(storedDossier({ status: 'signed', signature: { ...SIGNED_BY_ADMIN2, signerPosition: undefined } }));
      expect(hasText(labelled('Deviations'), 'No deviations')).toBe(true);
      expect(hasText(labelled('Signature'), 'Signed by Second Admin')).toBe(true);
      expect(labelled('Signature').textContent).not.toContain('Position');
      expect(buttonNamed('Add deviation')).toBeNull();
    },
    HEAVY,
  );
});
