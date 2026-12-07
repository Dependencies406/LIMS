/** @vitest-environment jsdom */
/**
 * phase87aReportPhotos.test.ts
 *
 * Phase 87A (owner rulings V204-V207) - the calculator photo of each step's
 * LATEST entry in the HTML Verification Report:
 *   P1 content (verificationReportContent.ts: StepResultView.photo),
 *   P2 HTML (verificationReportHtml.ts: <img class="calc"> in the step's evidence row),
 *   P3-P7 download (verificationReportDownload.ts: loadReportPhotos, SHA-256 check, no file on failure),
 *   P8 bytesToBase64.
 * Mocks as phase80j2ReportDownload.test.ts:17-30, plus ../firebase and firebase/storage.
 * The record is built as phase80j1VerificationReport.test.ts:175-210 builds its records
 * (copied), E2658 only.
 */

import { createHash } from 'node:crypto';
import { beforeAll, beforeEach, afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../templateVerificationService', () => ({
  templateVerificationService: {
    listForTemplate: vi.fn(),
    getEntries: vi.fn(),
    getConfirmations: vi.fn(),
  },
}));
vi.mock('../companyInfoService', () => ({
  getCompanyInfo: vi.fn(),
  formatCompanyAddress: vi.fn(),
}));
vi.mock('../companyLogo', () => ({
  resolveCompanyLogo: vi.fn(),
}));
vi.mock('../firebase', () => ({
  storage: { fake: 'storage' },
  storageRef: vi.fn((_storage: unknown, path: string) => ({ fullPath: path })),
}));
vi.mock('firebase/storage', () => ({
  getBytes: vi.fn(),
}));

import { templateVerificationService } from '../templateVerificationService';
import { formatCompanyAddress, getCompanyInfo } from '../companyInfoService';
import { resolveCompanyLogo } from '../companyLogo';
import { storageRef } from '../firebase';
import { getBytes } from 'firebase/storage';
import {
  bytesToBase64,
  downloadVerificationReport,
  loadReportPhotos,
  loadVerificationReportInput,
} from '../verificationReportDownload';
import {
  buildVerificationReportContent,
  type VerificationReportContent,
  type VerificationReportInput,
} from '../templateVerification/verificationReportContent';
import { buildVerificationReportHtml } from '../templateVerification/verificationReportHtml';
import { buildDraftContent, entryIdOf, planFromSets } from '../templateVerification/verificationRecord';
import { isNumericStep } from '../templateVerification/verificationEvidence';
import type { CoverageReport } from '../templateVerification/mockupGenerator';
import type { MockInputSet } from '../templateVerification/mockupInputSet';
import type { SamplePlan } from '../templateVerification/samplePlan';
import type { FormulaValue } from '../../modules/recorder/formula';
import type { RecorderTemplate } from '../../types';
import type { HandEntry, TemplateVerification, VerificationEvidence } from '../../types/templateVerification';
import { CROSSHEAD_SPEED_CERT_TEMPLATE } from './fixtures/crossheadE2658CertificateTemplate';
import { E2658_RANGES } from './fixtures/templateVerificationRanges';

const SVC = templateVerificationService as unknown as {
  listForTemplate: ReturnType<typeof vi.fn>;
  getEntries: ReturnType<typeof vi.fn>;
  getConfirmations: ReturnType<typeof vi.fn>;
};
const getCompany = getCompanyInfo as unknown as ReturnType<typeof vi.fn>;
const formatAddress = formatCompanyAddress as unknown as ReturnType<typeof vi.fn>;
const resolveLogo = resolveCompanyLogo as unknown as ReturnType<typeof vi.fn>;
const getBytesMock = getBytes as unknown as ReturnType<typeof vi.fn>;
const storageRefMock = storageRef as unknown as ReturnType<typeof vi.fn>;

const PRINTED = new Date('2026-11-23T06:30:00Z');
const at = (minute: number): Date => new Date(Date.UTC(2026, 10, 23, 2, minute));
const userName = (id: string | null): string => (id === null ? '—' : `name of ${id}`);
const textOf = (appValue: FormulaValue): string => (typeof appValue === 'string' ? appValue : String(appValue));

const PREFIX = 'Calculator photos failed the check, so no report was made: ';

const sha = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex').toUpperCase();
const fakePhoto = (label: string): Uint8Array => new TextEncoder().encode(`\xFF\xD8 fake jpeg of ${label} \xFF\xD9`);

/** A jpeg evidence for `entryId` whose stored SHA-256 is that of `bytes`. */
function evidenceOf(recordId: string, entryId: string, bytes: Uint8Array): VerificationEvidence {
  const sha256 = sha(bytes);
  return {
    path: `templateVerifications/${recordId}/evidence/${entryId}/${sha256}`,
    fileName: `${entryId}.jpg`,
    contentType: 'image/jpeg',
    bytes: bytes.length,
    sha256,
  };
}

let record: TemplateVerification;
let plan: SamplePlan;
/** Bytes served by the mocked getBytes, by Storage path. */
let served: Map<string, Uint8Array>;

/** One entry n=1 per step; number steps carry a jpeg photo; the first number step is corrected (n=2, new photo). */
function buildEntries(): { entries: HandEntry[]; corrected: { stepNo: number; first: HandEntry; second: HandEntry } } {
  const entries: HandEntry[] = [];
  for (const step of plan.steps) {
    const id = entryIdOf(step.stepNo, 1);
    let evidence: VerificationEvidence | null = null;
    if (isNumericStep(step)) {
      const bytes = fakePhoto(id);
      evidence = evidenceOf(record.id, id, bytes);
      served.set(evidence.path, bytes);
    }
    entries.push({
      id,
      stepNo: step.stepNo,
      n: 1,
      kind: 'entry',
      valueText: textOf(step.appValue),
      correctsEntryId: null,
      reason: null,
      enteredBy: 'u-prep',
      enteredAt: at(10),
      evidence,
    });
  }
  const firstNumber = plan.steps.filter((step) => isNumericStep(step)).sort((a, b) => a.stepNo - b.stepNo)[0];
  const first = entries.find((entry) => entry.stepNo === firstNumber.stepNo) as HandEntry;
  const secondId = entryIdOf(firstNumber.stepNo, 2);
  const secondBytes = fakePhoto(secondId);
  const second: HandEntry = {
    ...first,
    id: secondId,
    n: 2,
    kind: 'correction',
    correctsEntryId: first.id,
    reason: 'typing error',
    enteredAt: at(12),
    evidence: evidenceOf(record.id, secondId, secondBytes),
  };
  served.set((second.evidence as VerificationEvidence).path, secondBytes);
  entries.push(second);
  return { entries, corrected: { stepNo: firstNumber.stepNo, first, second } };
}

function inputFor(entries: HandEntry[], photoDataUrls?: Record<string, string>): VerificationReportInput {
  const input: VerificationReportInput = {
    record,
    entries,
    confirmations: [],
    userName,
    company: { name: 'Test Lab Co., Ltd.', address: '1 Test Road, Bangkok', logoDataUrl: null },
    cpCode: 'SCS-CP-01',
    supersededBy: null,
    printedAt: PRINTED,
  };
  return photoDataUrls === undefined ? input : { ...input, photoDataUrls };
}

/** A distinct png data URL per entry id. */
const pngOf = (entryId: string): string => `data:image/png;base64,${btoa(`png of ${entryId}`)}`;

beforeAll(() => {
  const content = buildDraftContent(CROSSHEAD_SPEED_CERT_TEMPLATE, E2658_RANGES);
  const stored = JSON.parse(content.snapshotJson) as RecorderTemplate;
  const sets = JSON.parse(content.setsJson) as MockInputSet[];
  plan = planFromSets(stored, sets, JSON.parse(content.generatedReportJson) as CoverageReport);
  record = {
    id: `${stored.id}_v${stored.version}`,
    templateId: stored.id,
    templateName: stored.name,
    version: stored.version,
    correctionNo: 1,
    supersedes: null,
    correctionReason: null,
    status: 'draft',
    ...content,
    setEdits: [],
    setsLockedAt: at(1),
    setsLockedBy: 'u-lock',
    planJson: JSON.stringify(plan),
    sampleConfirmedAt: at(2),
    sampleConfirmedBy: 'u-prep',
    calculatorUsed: 'Casio fx-991EX',
    platformValidationReport: 'PVR-2026-01, 2026-11-20',
    cpCode: 'SCS-CP-01 Issue 3',
    preparedSignature: null,
    approvedSignature: null,
    conclusionJson: null,
    createdAt: at(0),
    createdBy: 'u-prep',
    updatedAt: at(0),
    updatedBy: 'u-prep',
  };
}, 300_000);

let created: Blob[];
let clicked: Array<{ download: string; href: string; inDocument: boolean }>;

beforeEach(() => {
  vi.clearAllMocks();
  served = new Map();
  SVC.listForTemplate.mockImplementation(async () => [record]);
  SVC.getConfirmations.mockResolvedValue([]);
  getCompany.mockResolvedValue(null);
  formatAddress.mockReturnValue('');
  resolveLogo.mockResolvedValue('');
  storageRefMock.mockImplementation((_storage: unknown, path: string) => ({ fullPath: path }));
  getBytesMock.mockImplementation(async (ref: { fullPath: string }) => {
    const bytes = served.get(ref.fullPath);
    if (bytes === undefined) throw new Error(`storage/object-not-found: ${ref.fullPath}`);
    return bytes.slice().buffer;
  });

  created = [];
  clicked = [];
  (URL as unknown as { createObjectURL: (b: Blob) => string }).createObjectURL = vi.fn((blob: Blob) => {
    created.push(blob);
    return `blob:report-${created.length}`;
  });
  (URL as unknown as { revokeObjectURL: (u: string) => void }).revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    clicked.push({ download: this.download, href: this.getAttribute('href') ?? '', inDocument: document.body.contains(this) });
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

function blobText(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

const noFileSaved = (): void => {
  expect(URL.createObjectURL).not.toHaveBeenCalled();
  expect(created).toHaveLength(0);
  expect(clicked).toHaveLength(0);
  expect(document.querySelectorAll('a')).toHaveLength(0);
};

async function rejectionOf(promise: Promise<unknown>): Promise<Error> {
  try {
    await promise;
  } catch (error) {
    return error as Error;
  }
  throw new Error('expected a rejection');
}

/** The latest entry of every step with a photo, ascending stepNo. */
function latestWithPhoto(entries: HandEntry[]): HandEntry[] {
  const latest = new Map<number, HandEntry>();
  for (const entry of entries) {
    const current = latest.get(entry.stepNo);
    if (!current || entry.n > current.n) latest.set(entry.stepNo, entry);
  }
  return [...latest.values()].filter((entry) => entry.evidence !== null).sort((a, b) => a.stepNo - b.stepNo);
}

// -- P1 ---------------------------------------------------------------------------------

describe('P1 - content: the photo of the latest entry of each step', () => {
  it('a step with evidence and a png data URL -> that URL; a text step -> null', () => {
    const { entries, corrected } = buildEntries();
    const urls = Object.fromEntries(entries.map((entry) => [entry.id, pngOf(entry.id)]));
    const content = buildVerificationReportContent(inputFor(entries, urls));
    const steps = content.formulaSteps.steps;
    expect(steps.length).toBe(plan.steps.length);
    let withPhoto = 0;
    let textSteps = 0;
    for (const view of steps) {
      const step = plan.steps.find((s) => s.stepNo === view.stepNo);
      expect(view.result).not.toBeNull();
      const latestId = view.stepNo === corrected.stepNo ? corrected.second.id : entryIdOf(view.stepNo, 1);
      if (step !== undefined && isNumericStep(step)) {
        expect(view.result?.photo).toBe(pngOf(latestId));
        withPhoto += 1;
      } else {
        expect(view.result?.photo).toBeNull();
        textSteps += 1;
      }
    }
    expect(withPhoto).toBeGreaterThan(0);
    expect(textSteps).toBeGreaterThan(0);
  });

  it('no photoDataUrls -> every photo null and every evidence text equal to the text without 87A', () => {
    const { entries } = buildEntries();
    const content = buildVerificationReportContent(inputFor(entries));
    for (const view of content.formulaSteps.steps) {
      expect(view.result?.photo).toBeNull();
      const latest = latestWithPhoto(entries).find((entry) => entry.stepNo === view.stepNo);
      if (latest !== undefined) {
        const evidence = latest.evidence as VerificationEvidence;
        expect(view.result?.evidence).toBe(`${evidence.fileName} · SHA-256 ${evidence.sha256}`);
      }
    }
    // the evidence text does not depend on the photos
    const urls = Object.fromEntries(entries.map((entry) => [entry.id, pngOf(entry.id)]));
    const withUrls = buildVerificationReportContent(inputFor(entries, urls));
    expect(withUrls.formulaSteps.steps.map((s) => s.result?.evidence)).toEqual(content.formulaSteps.steps.map((s) => s.result?.evidence));
  });

  it('a corrected step (n=1 and n=2, different evidence) -> the n=2 photo, never n=1\'s', () => {
    const { entries, corrected } = buildEntries();
    const onlyFirst = buildVerificationReportContent(inputFor(entries, { [corrected.first.id]: pngOf(corrected.first.id) }));
    expect(onlyFirst.formulaSteps.steps.find((s) => s.stepNo === corrected.stepNo)?.result?.photo).toBeNull();
    const both = buildVerificationReportContent(
      inputFor(entries, { [corrected.first.id]: pngOf(corrected.first.id), [corrected.second.id]: pngOf(corrected.second.id) }),
    );
    const view = both.formulaSteps.steps.find((s) => s.stepNo === corrected.stepNo);
    expect(view?.result?.photo).toBe(pngOf(corrected.second.id));
    expect(view?.result?.evidence).toContain(corrected.second.evidence?.fileName as string);
  });

  it('a data:text/html value (or a non-image URL) -> null', () => {
    const { entries } = buildEntries();
    const id = latestWithPhoto(entries)[0].id;
    for (const bad of ['data:text/html,<script>alert(1)</script>', 'https://example.com/a.jpg', 'data:image/svg+xml;base64,PHN2Zz4=']) {
      const content = buildVerificationReportContent(inputFor(entries, { [id]: bad }));
      for (const view of content.formulaSteps.steps) expect(view.result?.photo).toBeNull();
    }
  });
});

// -- P2 ---------------------------------------------------------------------------------

describe('P2 - HTML: the photo inside its own step block, under the evidence text', () => {
  let entries: HandEntry[];
  let content: VerificationReportContent;
  let html: string;

  beforeEach(() => {
    entries = buildEntries().entries;
    const urls = Object.fromEntries(entries.map((entry) => [entry.id, pngOf(entry.id)]));
    content = buildVerificationReportContent(inputFor(entries, urls));
    html = buildVerificationReportHtml(content);
  });

  it('each <img class="calc"> sits in its own step block, after the evidence text; one per step with a photo', () => {
    const stepLabel = content.formulaSteps.labels.step;
    const blocks = html.split('<div class="step">').slice(1);
    let found = 0;
    for (const view of content.formulaSteps.steps) {
      const block = blocks.find((b) => b.startsWith(`<div class="sh">${stepLabel} ${view.stepNo} · `));
      expect(block, `block of step ${view.stepNo}`).toBeDefined();
      const imgs = (block as string).split('<img class="calc"').length - 1;
      if (view.result?.photo) {
        expect(imgs).toBe(1);
        const img = (block as string).indexOf(`<img class="calc" src="${view.result.photo}" alt="">`);
        expect(img).toBeGreaterThan(0);
        expect((block as string).indexOf(view.result.evidence)).toBeLessThan(img);
        expect((block as string).slice(0, img)).toMatch(/<td>[^<]*SHA-256 [0-9A-F]{64}$/);
        found += 1;
      } else {
        expect(imgs).toBe(0);
      }
    }
    const withPhoto = content.formulaSteps.steps.filter((view) => view.result?.photo).length;
    expect(withPhoto).toBe(latestWithPhoto(entries).length);
    expect(found).toBe(withPhoto);
    expect(html.split('<img class="calc"').length - 1).toBe(withPhoto);
  });

  it('STYLE limits the photo to 80 mm x 60 mm; no external URL, no script', () => {
    expect(html).toContain('.calc{display:block;max-width:80mm;max-height:60mm;width:auto;height:auto;margin:4px 0 0}');
    expect(html).not.toContain('http://');
    expect(html).not.toContain('https://');
    expect(html).not.toContain('<script');
  });

  it('the JSON round trip of the content gives the same HTML string', () => {
    const roundTrip = JSON.parse(JSON.stringify(content)) as VerificationReportContent;
    expect(buildVerificationReportHtml(roundTrip)).toBe(html);
  });

  it('with no photos the HTML equals the HTML built without the field', () => {
    const without = buildVerificationReportHtml(buildVerificationReportContent(inputFor(entries)));
    const empty = buildVerificationReportHtml(buildVerificationReportContent(inputFor(entries, {})));
    expect(empty).toBe(without);
    expect(without).not.toContain('<img class="calc"');
  });
});

// -- P3 ---------------------------------------------------------------------------------

describe('P3 - download, every photo good', () => {
  it('saves one Blob holding data:image/jpeg;base64 of every latest photo, none of the corrected one', async () => {
    const { entries, corrected } = buildEntries();
    SVC.getEntries.mockResolvedValue(entries);
    const result = await downloadVerificationReport(record, userName, PRINTED);
    expect(result.fileName).toBe(`${record.id}_verification-report.html`);
    expect(created).toHaveLength(1);
    expect(clicked).toHaveLength(1);
    const text = await blobText(created[0]);
    const latest = latestWithPhoto(entries);
    expect(latest.length).toBeGreaterThan(0);
    for (const entry of latest) {
      const bytes = served.get((entry.evidence as VerificationEvidence).path) as Uint8Array;
      expect(text).toContain(`data:image/jpeg;base64,${bytesToBase64(bytes)}`);
    }
    const firstBytes = served.get((corrected.first.evidence as VerificationEvidence).path) as Uint8Array;
    expect(text).not.toContain(bytesToBase64(firstBytes));
    expect(text.split('<img class="calc"').length - 1).toBe(latest.length);
    expect(getBytesMock).toHaveBeenCalledTimes(latest.length);
  }, 120_000);
});

// -- P4 ---------------------------------------------------------------------------------

describe('P4 - one SHA-256 mismatch', () => {
  it('rejects with the exact message and saves no file', async () => {
    const { entries } = buildEntries();
    const target = latestWithPhoto(entries)[2];
    const evidence = target.evidence as VerificationEvidence;
    const actual = sha(served.get(evidence.path) as Uint8Array);
    const tampered = 'B'.repeat(64);
    const changed = entries.map((entry) => (entry === target ? { ...entry, evidence: { ...evidence, sha256: tampered } } : entry));
    SVC.getEntries.mockResolvedValue(changed);

    const error = await rejectionOf(downloadVerificationReport(record, userName, PRINTED));
    expect(error.message).toBe(
      `${PREFIX}step ${target.stepNo} (${evidence.fileName}): SHA-256 does not match (stored ${tampered.slice(0, 12)}…, file ${actual.slice(0, 12)}…)`,
    );
    noFileSaved();
  }, 120_000);
});

// -- P5 ---------------------------------------------------------------------------------

describe('P5 - one download failure and one mismatch', () => {
  it('rejects with ONE error naming both, in step order; no file saved', async () => {
    const { entries } = buildEntries();
    const latest = latestWithPhoto(entries);
    const mismatched = latest[1];
    const missing = latest[latest.length - 1];
    const mEvidence = mismatched.evidence as VerificationEvidence;
    const xEvidence = missing.evidence as VerificationEvidence;
    const actual = sha(served.get(mEvidence.path) as Uint8Array);
    const tampered = 'C'.repeat(64);
    served.delete(xEvidence.path);
    const changed = entries.map((entry) => (entry === mismatched ? { ...entry, evidence: { ...mEvidence, sha256: tampered } } : entry));
    SVC.getEntries.mockResolvedValue(changed);

    const error = await rejectionOf(downloadVerificationReport(record, userName, PRINTED));
    expect(error.message).toBe(
      PREFIX +
        `step ${mismatched.stepNo} (${mEvidence.fileName}): SHA-256 does not match (stored ${tampered.slice(0, 12)}…, file ${actual.slice(0, 12)}…)` +
        '; ' +
        `step ${missing.stepNo} (${xEvidence.fileName}): could not be downloaded (storage/object-not-found: ${xEvidence.path})`,
    );
    expect(mismatched.stepNo).toBeLessThan(missing.stepNo);
    noFileSaved();
  }, 120_000);

  it('a photo stored with a content type other than png / jpeg is named too', async () => {
    const { entries } = buildEntries();
    const target = latestWithPhoto(entries)[0];
    const evidence = target.evidence as VerificationEvidence;
    const changed = entries.map((entry) =>
      entry === target ? { ...entry, evidence: { ...evidence, contentType: 'image/gif' as unknown as 'image/png' } } : entry,
    );
    await expect(loadReportPhotos(changed, async (path) => served.get(path) as Uint8Array)).rejects.toThrow(
      `${PREFIX}step ${target.stepNo} (${evidence.fileName}): content type image/gif is not png or jpeg`,
    );
  });
});

// -- P6 ---------------------------------------------------------------------------------

describe('P6 - a corrected step', () => {
  it('downloads the n=2 photo only, never the n=1 photo', async () => {
    const { entries, corrected } = buildEntries();
    SVC.getEntries.mockResolvedValue(entries);
    await loadVerificationReportInput(record, userName, PRINTED);
    const paths = storageRefMock.mock.calls.map((call) => call[1] as string);
    expect(paths).toContain((corrected.second.evidence as VerificationEvidence).path);
    expect(paths).not.toContain((corrected.first.evidence as VerificationEvidence).path);
    const read: string[] = getBytesMock.mock.calls.map((call) => (call[0] as { fullPath: string }).fullPath);
    expect(read).toContain((corrected.second.evidence as VerificationEvidence).path);
    expect(read).not.toContain((corrected.first.evidence as VerificationEvidence).path);
    expect(new Set(read).size).toBe(read.length);
  }, 120_000);
});

// -- P7 ---------------------------------------------------------------------------------

describe('P7 - entries without any photo', () => {
  it('evidence null on every entry -> getBytes never called, the report is saved', async () => {
    const { entries } = buildEntries();
    const noPhotos = entries.map((entry) => ({ ...entry, evidence: null }));
    SVC.getEntries.mockResolvedValue(noPhotos);
    await downloadVerificationReport(record, userName, PRINTED);
    expect(getBytesMock).not.toHaveBeenCalled();
    expect(storageRefMock).not.toHaveBeenCalled();
    expect(created).toHaveLength(1);
    const text = await blobText(created[0]);
    expect(text).not.toContain('<img class="calc"');
  }, 120_000);

  it('evidence undefined -> nothing is downloaded and photoDataUrls is empty', async () => {
    const undefinedEvidence = [
      { id: 's1_1', stepNo: 1, n: 1 },
      { id: 's2_1', stepNo: 2, n: 1, evidence: undefined },
    ] as unknown as HandEntry[];
    const readBytes = vi.fn(async () => new Uint8Array());
    expect(await loadReportPhotos(undefinedEvidence, readBytes)).toEqual({});
    expect(readBytes).not.toHaveBeenCalled();

    SVC.getEntries.mockResolvedValue(undefinedEvidence);
    const { input } = await loadVerificationReportInput(record, userName, PRINTED);
    expect(input.photoDataUrls).toEqual({});
    expect(getBytesMock).not.toHaveBeenCalled();
    expect(storageRefMock).not.toHaveBeenCalled();
  });
});

// -- P8 ---------------------------------------------------------------------------------

describe('P8 - bytesToBase64', () => {
  it('[0,1,2,253,254,255] -> AAEC/f7/', () => {
    expect(bytesToBase64(new Uint8Array([0, 1, 2, 253, 254, 255]))).toBe('AAEC/f7/');
    expect(bytesToBase64(new Uint8Array([]))).toBe('');
  });

  it('200 000 random bytes round-trip through atob', () => {
    const bytes = new Uint8Array(200_000);
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    const decoded = atob(bytesToBase64(bytes));
    expect(decoded.length).toBe(bytes.length);
    for (let i = 0; i < bytes.length; i += 1) {
      if (decoded.charCodeAt(i) !== bytes[i]) throw new Error(`byte ${i} differs`);
    }
    expect(bytesToBase64(bytes)).toBe(Buffer.from(bytes).toString('base64'));
  });

  it('10 MiB does not overflow the stack', () => {
    const bytes = new Uint8Array(10 * 1024 * 1024).fill(7);
    expect(bytesToBase64(bytes)).toBe(Buffer.from(bytes).toString('base64'));
  });
});
