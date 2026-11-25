/** @vitest-environment jsdom */
/**
 * phase80bReportDownloads.test.tsx
 *
 * Phase 80B Task 3 - the Template Validation Record page shows the SHA-256 of the
 * stored record's full-results file and downloads that file and the Verification
 * Report PDF (R46, R49, R52, R53). Mocks and spies as phase79bDossierScreen.test.tsx;
 * the shown records are the 80A fixtures (COPIED from phase80aReportContentHtml.test.ts),
 * whose SHA-256 values are known (80A RESULT §6).
 * Phase 80J3 (V121): the buttons and the SHA-256 line were removed; the tests below check they are gone.
 */

import React from 'react';
import { createHash, webcrypto } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const hoisted = vi.hoisted(() => ({
  getCompanyInfo: vi.fn(),
  buildPdf: vi.fn(),
}));

// Firebase faked as in phase79bDossierScreen.test.tsx; the services are spied on.
vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return { ...createFakeFirestore(), auth: {}, deleteField: () => ({ __deleteField: true }) };
});

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: { uid: 'admin1', role: 'admin' }, loading: false, isAdmin: true }),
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

vi.mock('../companyInfoService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../companyInfoService')>()),
  getCompanyInfo: (...args: unknown[]) => hoisted.getCompanyInfo(...args),
}));

// The PDF builder is replaced (its content is Task 1's); the company loader and the file name are real.
vi.mock('../validationReport/verificationReportPdf', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../validationReport/verificationReportPdf')>()),
  buildVerificationReportPdf: (...args: unknown[]) => hoisted.buildPdf(...args),
}));

// Whether jsdom gives crypto.subtle, read before anything can change it. The page needs it
// (sha256Hex); if it is missing, THIS FILE installs node:crypto's webcrypto. Production code gets no polyfill.
const SUBTLE_UNDER_JSDOM = typeof globalThis.crypto?.subtle?.digest === 'function';
if (!SUBTLE_UNDER_JSDOM) {
  Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true, writable: true });
}

import { buildDossierEvidence } from '../validationDossierBuild';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import { FORCE_ISO_7500_REV3_CASE_1 } from '../referenceCases/forceIso7500Rev3Case1';
import type { RecorderTemplate, RecorderTemplateVersion } from '../../types';
import type { DossierDirectionTrace, ValidationDossier } from '../../types/validationDossier';
import { recorderTemplateService } from '../recorderTemplateService';
import { validationDossierService } from '../validationDossierService';
import { useToast } from '../../hooks/useToast';
import { TemplateValidationPage } from '../../pages/TemplateValidationPage';

// -- Fixtures, COPIED from phase80aReportContentHtml.test.ts :28-81 -------------------------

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

const evidence = buildDossierEvidence(versionDoc(2), [FORCE_ISO_7500_REV3_CASE_1]);

function draftRecord(): ValidationDossier {
  return {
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
}

const PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

function signedRecord(): ValidationDossier {
  return {
    ...draftRecord(),
    status: 'signed',
    updatedAt: new Date('2026-11-12T02:00:00.000Z'),
    signature: {
      signatureData: PNG_DATA_URL,
      signerName: 'Somchai Signer',
      signerPosition: 'Quality Manager',
      signedDate: new Date('2026-11-12T02:00:00.000Z'),
      signedByUid: 'uid-signer',
    },
  };
}

// -- The page (as phase79bDossierScreen.test.tsx :397-470) -----------------------------------

const DRAFT_SHA256 = 'BB0F0F9428046395E212F1DBBC94C56931F5FCC28030D040C369675604CBBB42';
const SIGNED_SHA256 = '6AA31E579A104D146D724157D89A02C9066B80817C4914BA24DEAE9A7B721D81';
const TEMPLATE_ID = FORCE_REV3_TEMPLATE.id;
const PDF_BUTTON = 'Download Verification Report (PDF)';
const HTML_BUTTON = 'Download full results (HTML)';
/** Building the 420 kB file, its SHA-256 and the PDF flow can pass waitFor's 1 s default under the full suite's load. */
const SLOW = { timeout: 20000 };
const BLOCKED = 'Save or discard the changes on this page first: the files are made from the stored validation record.';

function templateAt(version: number): RecorderTemplate {
  return { ...FORCE_REV3_TEMPLATE, status: version > 0 ? 'active' : 'draft', version };
}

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

function spyServices(dossier: ValidationDossier) {
  const traces: DossierDirectionTrace[] = evidence.traces.map((t) => ({ ...t }));
  vi.spyOn(recorderTemplateService, 'getTemplateById').mockResolvedValue(templateAt(2));
  vi.spyOn(recorderTemplateService, 'getAllVersions').mockResolvedValue([versionDoc(1), versionDoc(2)]);
  vi.spyOn(validationDossierService, 'getDossier').mockImplementation(async () => dossier);
  vi.spyOn(validationDossierService, 'listDossiers').mockImplementation(async () => [dossier]);
  vi.spyOn(validationDossierService, 'getDossierTraces').mockImplementation(async () => traces);
}

async function renderPage(dossier: ValidationDossier) {
  spyServices(dossier);
  render(
    <MemoryRouter initialEntries={[`/recorder-templates/${TEMPLATE_ID}/validation`]}>
      <Routes>
        <Route path="/recorder-templates/:templateId/validation" element={<TemplateValidationPage />} />
      </Routes>
      <Toasts />
    </MemoryRouter>,
  );
  await waitFor(() => expect(screen.queryByText('Loading…')).toBeNull());
}

/** A button by its exact text (a DOM query: getByRole is far too slow over the 1116-line table). */
const button = (name: string): HTMLButtonElement => {
  const found = [...document.querySelectorAll('button')].find((b) => b.textContent === name);
  if (!found) throw new Error(`No button "${name}"`);
  return found;
};
const fingerprintShown = (): string | null =>
  document.querySelector('[data-testid="report-fingerprint"]')?.textContent ?? null;
const toastTexts = (): string[] =>
  [...(document.querySelector('[aria-label="toasts"]')?.querySelectorAll('li') ?? [])].map((li) => li.textContent ?? '');
const blockedShown = (): boolean => [...document.querySelectorAll('p')].some((p) => p.textContent === BLOCKED);

async function readBlob(blob: Blob): Promise<Uint8Array> {
  if (typeof blob.arrayBuffer === 'function') return new Uint8Array(await blob.arrayBuffer());
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(blob);
  });
}

let blobs: Blob[] = [];
let downloads: Array<{ name: string; href: string }> = [];
let revoked: string[] = [];
const savedCreate = URL.createObjectURL;
const savedRevoke = URL.revokeObjectURL;

beforeEach(() => {
  blobs = [];
  downloads = [];
  revoked = [];
  URL.createObjectURL = (blob: Blob) => {
    blobs.push(blob);
    return `blob:phase80b-${blobs.length}`;
  };
  URL.revokeObjectURL = (url: string) => {
    revoked.push(url);
  };
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    downloads.push({ name: this.download, href: this.getAttribute('href') ?? '' });
  });
  vi.spyOn(window, 'open');
  hoisted.getCompanyInfo.mockReset();
  hoisted.getCompanyInfo.mockResolvedValue({
    companyName: 'Test Calibration Laboratory',
    logoUrl: '',
    address: { street: '1 Test Road', city: 'Bangkok', state: '', postalCode: '10500', country: 'Thailand' },
  });
  hoisted.buildPdf.mockReset();
  hoisted.buildPdf.mockResolvedValue(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]));
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  URL.createObjectURL = savedCreate;
  URL.revokeObjectURL = savedRevoke;
});

describe('Phase 80J3 (V121) - the old page has no report downloads and no SHA-256 line', () => {
  it('a. the draft record is shown with Add deviation; no download button, no SHA-256 line, no blocked sentence', async () => {
    await renderPage(draftRecord());
    expect(document.querySelector('[aria-label="Validation record"]')?.textContent).toContain('force-iso-7500-1-rev3_v2');
    expect(button('Add deviation')).toBeTruthy();
    const buttonTexts = [...document.querySelectorAll('button')].map((b) => b.textContent);
    expect(buttonTexts).not.toContain(PDF_BUTTON);
    expect(buttonTexts).not.toContain(HTML_BUTTON);
    expect(document.querySelector('[aria-label="Verification Report"]')).toBeNull();
    expect(document.querySelector('[data-testid="report-fingerprint"]')).toBeNull();
    expect(document.body.textContent).not.toContain('SHA-256 of the full-results file');
    expect(document.body.textContent).not.toContain(BLOCKED);
  });

  it('b. the signed record: the same absences; the signed sentence is shown', async () => {
    await renderPage(signedRecord());
    const buttonTexts = [...document.querySelectorAll('button')].map((b) => b.textContent);
    expect(buttonTexts).not.toContain(PDF_BUTTON);
    expect(buttonTexts).not.toContain(HTML_BUTTON);
    expect(document.querySelector('[aria-label="Verification Report"]')).toBeNull();
    expect(document.querySelector('[data-testid="report-fingerprint"]')).toBeNull();
    expect(document.body.textContent).not.toContain('SHA-256 of the full-results file');
    expect(document.body.textContent).not.toContain(BLOCKED);
    expect(screen.getByText('Signed. A signed validation record is never changed or deleted.')).toBeTruthy();
  });

  it('c. a record the old report builder refused (snapshotJson "[]"): the page renders, no fingerprint alert', async () => {
    await renderPage({ ...draftRecord(), snapshotJson: '[]' });
    expect(document.querySelector('[aria-label="Validation record"]')?.textContent).toContain('force-iso-7500-1-rev3_v2');
    expect(
      [...document.querySelectorAll('[role="alert"]')].some((a) => (a.textContent ?? '').startsWith('The fingerprint cannot be computed')),
    ).toBe(false);
  });

  it('d. nothing of the old report runs: no PDF build, no company read, no blob, no download', async () => {
    await renderPage(draftRecord());
    await new Promise((r) => setTimeout(r, 50));
    expect(hoisted.buildPdf).not.toHaveBeenCalled();
    expect(hoisted.getCompanyInfo).not.toHaveBeenCalled();
    expect(blobs).toEqual([]);
    expect(downloads).toEqual([]);
  });
});
