/**
 * Phase 54B — the data record's own layout lock, watermark and version-reset refusal.
 * - Reviewed, Approved and Superseded records lock into dataRecordLayouts / dataRecordLayoutEvents;
 *   Draft, Committed and Voided are refused;
 * - a data-record lock writes nothing to certificateLayouts*, and a certificate lock nothing to
 *   dataRecordLayouts*; one Approved record holds both, each to its own template;
 * - the Admin change works as in 50G2, with "data record" in every message;
 * - generatePdfBlob document 'dataRecord': DRAFT for draft/committed, none for reviewed/approved,
 *   the superseded stamp; the certificate (named or omitted) still stamps a reviewed record DRAFT;
 * - resetVersions is refused when only dataRecordLayoutEvents names the template.
 *
 * `firebase/firestore` is the in-memory fake of phase50g2CertificateLayout.test.ts. The print
 * service's own collaborators are mocked as in recordTemplatePrintService.test.ts.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getVersion: vi.fn(),
  renderTemplateWithContext: vi.fn(),
  addWatermark: vi.fn(),
}));

vi.mock('firebase/firestore', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  const fake = createFakeFirestore();
  class Timestamp {
    constructor(private readonly date: Date) {}
    toDate() { return this.date; }
    static now() { return new Timestamp(new Date()); }
    static fromDate(d: Date) { return new Timestamp(d); }
  }
  const setDoc = async (ref: { path: string }, data: Record<string, unknown>, options?: { merge?: boolean }) => {
    const existing = options?.merge ? fake.store.get(ref.path)?.data ?? {} : {};
    return fake.setDoc(ref as never, { ...existing, ...data });
  };
  return { ...fake, Timestamp, setDoc };
});

vi.mock('../firebase', () => ({ db: {} }));

vi.mock('../recorderTemplateService', () => ({
  recorderTemplateService: { getVersion: (...args: unknown[]) => mocks.getVersion(...args) },
}));

vi.mock('../pdfTemplateRenderer', () => ({
  pdfTemplateRenderer: {
    renderTemplateWithContext: (...args: unknown[]) => mocks.renderTemplateWithContext(...args),
  },
}));

vi.mock('../companyInfoService', () => ({
  getCompanyInfo: async () => null,
  formatCompanyAddress: () => '',
}));

vi.mock('../documentPdfService', () => ({
  addWatermark: (...args: unknown[]) => mocks.addWatermark(...args),
}));

vi.mock('../unitConversionRuleService', () => ({
  unitConversionRuleService: { getAll: async () => [] },
}));

import * as firestoreMock from 'firebase/firestore';
import { pdfTemplateService } from '../pdfTemplateService';
import { certificateLayoutService, dataRecordLayoutService } from '../certificateLayoutService';
import { recordTemplatePrintService } from '../recordTemplatePrintService';
import type { PdfTemplate } from '../../modules/pdf-template-builder/types';
import type { CalibrationRecord, RecordStatus } from '../../types';

const store = (firestoreMock as unknown as { store: Map<string, { data: Record<string, any>; version: number }> }).store;

const SOMCHAI = { uid: 'u1', name: 'Somchai' };
const ADMIN = { uid: 'a1', name: 'Admin Anan' };

const recordOf = (status: RecordStatus, id = 'rec-1') => ({ id, status }) as CalibrationRecord;

const elementsOf = (content: string) => [{ id: 'e1', type: 'text', x: 10, y: 20, width: 50, height: 8, content }];

function newTemplate(name: string, content: string): Omit<PdfTemplate, 'id'> {
  return {
    name,
    description: '',
    scope: 'calibrationDataRecords',
    pageSize: 'A4',
    orientation: 'portrait',
    elements: elementsOf(content) as never,
    metadata: { author: 'author-1' },
  };
}

/** A template saved once since version history: currentVersion 2. */
async function templateAtVersion2(name = 'Force data record'): Promise<PdfTemplate> {
  const id = await pdfTemplateService.createTemplate(newTemplate(name, 'v1 text'));
  await pdfTemplateService.updateTemplate(id, { elements: elementsOf('v2 text') as never }, SOMCHAI);
  return (await pdfTemplateService.getTemplate(id))!;
}

const paths = (prefix: string) => [...store.keys()].filter((p) => p.startsWith(prefix)).sort();
const data = (path: string) => store.get(path)?.data;
const snapshotOf = (prefix: string) =>
  structuredClone(paths(prefix).map((p) => [p, store.get(p)!.data, store.get(p)!.version]));
/** Every path, document and write counter, as text: "byte-identical" before/after. */
const snapshot = () => JSON.stringify([...store.entries()]);

let clock = Date.parse('2026-10-20T09:00:00.000Z');
const tick = () => {
  clock += 60_000;
  vi.setSystemTime(clock);
};

beforeEach(() => {
  store.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  tick();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Phase 54B — the data record locks at its first final print', () => {
  it.each<RecordStatus>(['reviewed', 'approved', 'superseded'])(
    '1. a %s record: one lock and one locked event, in the data-record collections only',
    async (status) => {
      const template = await templateAtVersion2();
      const lock = await dataRecordLayoutService.lockOnFirstFinalPrint(recordOf(status), template, SOMCHAI);

      expect(lock).toEqual({
        recordId: 'rec-1',
        templateId: template.id,
        templateName: 'Force data record',
        version: 2,
        setAt: new Date(clock).toISOString(),
        setByUid: 'u1',
        setByName: 'Somchai',
      });
      expect(paths('dataRecordLayouts/')).toEqual(['dataRecordLayouts/rec-1']);
      expect(data('dataRecordLayouts/rec-1')).toEqual(lock);
      expect(paths('dataRecordLayoutEvents/')).toEqual([`dataRecordLayoutEvents/rec-1_${clock}_locked`]);
      expect(data(`dataRecordLayoutEvents/rec-1_${clock}_locked`)).toEqual({
        recordId: 'rec-1',
        action: 'locked',
        templateId: template.id,
        templateName: 'Force data record',
        version: 2,
        at: new Date(clock).toISOString(),
        byUid: 'u1',
        byName: 'Somchai',
      });
      // KEY: nothing reaches the certificate's lock.
      expect(paths('certificateLayout')).toEqual([]);
      expect(await dataRecordLayoutService.getLayout('rec-1')).toEqual(lock);
      expect(await certificateLayoutService.getLayout('rec-1')).toBeNull();
    },
  );

  it.each<RecordStatus>(['draft', 'committed', 'voided'])(
    '2. a %s record is refused and nothing is written',
    async (status) => {
      const template = await templateAtVersion2();
      await expect(
        dataRecordLayoutService.lockOnFirstFinalPrint(recordOf(status), template, SOMCHAI),
      ).rejects.toThrow('Only a reviewed, approved or superseded data record is locked.');
      expect(paths('dataRecordLayout')).toEqual([]);
      expect(paths('certificateLayout')).toEqual([]);
    },
  );

  it('3. a reviewed record: the data record locks, the certificate is still refused (its message unchanged)', async () => {
    const template = await templateAtVersion2();
    await dataRecordLayoutService.lockOnFirstFinalPrint(recordOf('reviewed'), template, SOMCHAI);
    await expect(
      certificateLayoutService.lockOnFirstFinalPrint(recordOf('reviewed'), template, SOMCHAI),
    ).rejects.toThrow('Only an approved or superseded certificate is locked.');
    expect(paths('certificateLayout')).toEqual([]);
    expect(paths('dataRecordLayouts/')).toEqual(['dataRecordLayouts/rec-1']);
  });

  it('4. a certificate lock writes nothing to the data-record collections', async () => {
    const template = await templateAtVersion2('Force certificate');
    await certificateLayoutService.lockOnFirstFinalPrint(recordOf('approved'), template, SOMCHAI);
    expect(paths('certificateLayouts/')).toEqual(['certificateLayouts/rec-1']);
    expect(paths('certificateLayoutEvents/')).toHaveLength(1);
    expect(paths('dataRecordLayout')).toEqual([]);
    expect(await dataRecordLayoutService.getLayout('rec-1')).toBeNull();
    expect(await dataRecordLayoutService.getLayoutEvents('rec-1')).toEqual([]);
  });

  it('5. one approved record holds both locks, each to its own template; neither decides the other', async () => {
    const certificate = await templateAtVersion2('Force certificate');
    const dataRecord = await templateAtVersion2('Force data record');
    const certLock = await certificateLayoutService.lockOnFirstFinalPrint(recordOf('approved'), certificate, SOMCHAI);
    tick();
    const dataLock = await dataRecordLayoutService.lockOnFirstFinalPrint(recordOf('approved'), dataRecord, SOMCHAI);

    expect(certLock.templateId).toBe(certificate.id);
    expect(dataLock.templateId).toBe(dataRecord.id);
    expect((await certificateLayoutService.getLayout('rec-1'))?.templateId).toBe(certificate.id);
    expect((await dataRecordLayoutService.getLayout('rec-1'))?.templateId).toBe(dataRecord.id);
    expect((await certificateLayoutService.getLayoutEvents('rec-1')).map((e) => e.templateName)).toEqual(['Force certificate']);
    expect((await dataRecordLayoutService.getLayoutEvents('rec-1')).map((e) => e.templateName)).toEqual(['Force data record']);

    // A second data-record lock call with the certificate's template returns the data record's lock.
    const before = snapshot();
    tick();
    const again = await dataRecordLayoutService.lockOnFirstFinalPrint(recordOf('approved'), certificate, ADMIN);
    expect(again).toEqual(dataLock);
    expect(snapshot()).toBe(before);
  });

  it('6. a template never saved cannot be locked; the message names the data record', async () => {
    const unsaved = { ...(await templateAtVersion2()), id: undefined };
    await expect(
      dataRecordLayoutService.lockOnFirstFinalPrint(recordOf('reviewed'), unsaved, SOMCHAI),
    ).rejects.toThrow('This template has not been saved, so it cannot be used for a data record.');
    expect(paths('dataRecordLayout')).toEqual([]);
  });
});

describe('Phase 54B — Admin changes the data-record layout (as 50G2)', () => {
  it('7. another template: the lock moves, one changed event with from/to, the locked event untouched', async () => {
    const first = await templateAtVersion2('First');
    const second = await templateAtVersion2('Second');
    await dataRecordLayoutService.lockOnFirstFinalPrint(recordOf('reviewed'), first, SOMCHAI);
    const lockedEventPath = paths('dataRecordLayoutEvents/')[0];
    const lockedEvent = structuredClone(data(lockedEventPath));

    tick();
    const changed = await dataRecordLayoutService.changeLayout(recordOf('reviewed'), second, ADMIN);
    expect(changed).toMatchObject({ templateId: second.id, templateName: 'Second', version: 2, setByName: 'Admin Anan' });
    expect(data('dataRecordLayouts/rec-1')).toEqual(changed);

    const events = await dataRecordLayoutService.getLayoutEvents('rec-1');
    expect(events.map((e) => e.action)).toEqual(['locked', 'changed']);
    expect(events[1]).toMatchObject({
      id: `rec-1_${clock}_changed`,
      templateId: second.id,
      fromTemplateId: first.id,
      fromTemplateName: 'First',
      fromVersion: 2,
      byUid: 'a1',
    });
    expect(data(lockedEventPath)).toEqual(lockedEvent);
    expect(paths('certificateLayout')).toEqual([]);
  });

  it('8. the same template at the same version is refused, saying "data record"; nothing is written', async () => {
    const template = await templateAtVersion2('Same');
    await dataRecordLayoutService.lockOnFirstFinalPrint(recordOf('approved'), template, SOMCHAI);
    const before = snapshotOf('dataRecordLayout');
    tick();
    await expect(dataRecordLayoutService.changeLayout(recordOf('approved'), template, ADMIN)).rejects.toThrow(
      'This data record already uses "Same" Version 2.',
    );
    expect(snapshotOf('dataRecordLayout')).toEqual(before);
  });

  it('9. no data-record lock yet → refused, even when the certificate has one; nothing is written', async () => {
    const template = await templateAtVersion2();
    await certificateLayoutService.lockOnFirstFinalPrint(recordOf('approved'), template, SOMCHAI);
    const before = snapshot();
    await expect(dataRecordLayoutService.changeLayout(recordOf('approved'), template, ADMIN)).rejects.toThrow(
      'This data record has no locked layout yet. Print it first.',
    );
    expect(snapshot()).toBe(before);
  });

  it('10. a lock whose version can no longer be found → the data-record message', async () => {
    const lock = {
      recordId: 'rec-1', templateId: 'gone', templateName: 'Deleted one', version: 4,
      setAt: '', setByUid: 'u1', setByName: 'Somchai',
    };
    await expect(dataRecordLayoutService.resolveLockedTemplate(lock)).rejects.toThrow(
      'The layout locked to this data record ("Deleted one" Version 4) no longer exists — it cannot be printed.',
    );
  });

  it('11. the locked version resolves to its own content after the template is saved again', async () => {
    const template = await templateAtVersion2();
    const lock = await dataRecordLayoutService.lockOnFirstFinalPrint(recordOf('reviewed'), template, SOMCHAI);
    await pdfTemplateService.updateTemplate(template.id!, { elements: elementsOf('v3 MOVED') as never }, SOMCHAI);
    const resolved = await dataRecordLayoutService.resolveLockedTemplate(lock);
    expect((resolved.elements[0] as unknown as { content: string }).content).toBe('v2 text');
    expect(resolved.metadata?.version).toBe(2);
  });
});

describe('Phase 54B — watermark by document', () => {
  const pdfTemplate: PdfTemplate = { name: 't', description: '', pageSize: 'A4', elements: [] };
  const printable = (status: RecordStatus) =>
    ({ id: 'rec-1', status, templateId: 'tpl1', templateVersion: 2 }) as CalibrationRecord;

  beforeEach(() => {
    mocks.addWatermark.mockReset();
    mocks.getVersion.mockReset().mockResolvedValue({ id: 'v2', templateId: 'tpl1', version: 2, snapshot: {} });
    mocks.renderTemplateWithContext.mockReset().mockResolvedValue({
      pdf: { output: vi.fn(() => new Blob(['pdf'])), getNumberOfPages: vi.fn(() => 2), setPage: vi.fn() },
      missingData: [],
    });
  });

  it.each([
    ['draft', 'DRAFT'],
    ['committed', 'DRAFT'],
    ['superseded', 'SUPERSEDED — SEE REVISION'],
  ] as const)('12. data record, %s: "%s" on every page', async (status, expected) => {
    await recordTemplatePrintService.generatePdfBlob(pdfTemplate, printable(status), { document: 'dataRecord' });
    expect(mocks.addWatermark).toHaveBeenCalledTimes(2);
    expect(mocks.addWatermark.mock.calls.map((call) => call[1])).toEqual([expected, expected]);
  });

  it.each<RecordStatus>(['reviewed', 'approved'])('13. data record, %s: no watermark', async (status) => {
    await recordTemplatePrintService.generatePdfBlob(pdfTemplate, printable(status), { document: 'dataRecord' });
    expect(mocks.addWatermark).not.toHaveBeenCalled();
  });

  it.each([
    ['certificate named', { document: 'certificate' as const }],
    ['document omitted', {}],
  ])('14. %s: a reviewed record is still stamped DRAFT; approved still clean', async (_name, options) => {
    await recordTemplatePrintService.generatePdfBlob(pdfTemplate, printable('reviewed'), options);
    expect(mocks.addWatermark.mock.calls.map((call) => call[1])).toEqual(['DRAFT', 'DRAFT']);
    mocks.addWatermark.mockReset();
    await recordTemplatePrintService.generatePdfBlob(pdfTemplate, printable('approved'), options);
    expect(mocks.addWatermark).not.toHaveBeenCalled();
  });

  it('15. a voided record is refused for the data record too; nothing is rendered', async () => {
    await expect(
      recordTemplatePrintService.generatePdfBlob(pdfTemplate, printable('voided'), { document: 'dataRecord' }),
    ).rejects.toThrow('This record is voided. A voided record cannot be printed.');
    expect(mocks.renderTemplateWithContext).not.toHaveBeenCalled();
  });
});

describe('Phase 54B — the version reset also refuses a data-record layout', () => {
  // Phase 54B correction (owner decision 2026-10-20)
  const USED_MESSAGE =
    'This template has been used for a certificate or data record, so its versions cannot be reset. Use Duplicate instead.';

  function addDataRecordEvent(eventId: string, fields: Record<string, unknown>) {
    store.set(`dataRecordLayoutEvents/${eventId}`, {
      data: {
        recordId: 'rec-1', action: 'locked', templateName: 'Some template', version: 1,
        at: '2026-10-20T08:00:00.000Z', byUid: 'u9', byName: 'Someone', ...fields,
      },
      version: 0,
    });
  }

  it.each(['templateId', 'fromTemplateId'])(
    '16. only a dataRecordLayoutEvents line naming it as %s → refused; store byte-identical',
    async (field) => {
      const template = await templateAtVersion2();
      addDataRecordEvent('rec-1_1_x', { templateId: 'another', [field]: template.id });
      expect(paths('certificateLayoutEvents/')).toEqual([]);
      const before = snapshot();
      await expect(pdfTemplateService.resetVersions(template.id!, ADMIN)).rejects.toThrow(USED_MESSAGE);
      expect(snapshot()).toBe(before);
    },
  );

  it('17. a real data-record lock blocks the reset; a line for another template does not', async () => {
    const locked = await templateAtVersion2('Locked');
    const free = await templateAtVersion2('Free');
    await dataRecordLayoutService.lockOnFirstFinalPrint(recordOf('reviewed'), locked, SOMCHAI);

    await expect(pdfTemplateService.resetVersions(locked.id!, ADMIN)).rejects.toThrow(USED_MESSAGE);
    await pdfTemplateService.resetVersions(free.id!, ADMIN);
    expect(paths(`pdfTemplateVersions/${free.id}_`)).toEqual([`pdfTemplateVersions/${free.id}_v1`]);
  });
});
