/**
 * phase50d1aDirectionTestPdfTemplate.test.ts
 *
 * Phase 50D1A: scripts/createDirectionTestPdfTemplate.ts writes the 3-page
 * PDF template the owner uses for the 50D1 on-screen check. Proven here, with
 * the in-memory fake, no real Firestore:
 *   1. the pages and elements, with the direction ids read from the recorder
 *      template (also with ids other than 'T'/'C');
 *   2. the document reads back through the app's own pdfTemplateService
 *      (createTemplate → getTemplate, i.e. templateToDocument →
 *      documentToTemplate, which are not exported) with every directionRule,
 *      directionId and recorderTemplateId kept; the script's document equals
 *      createTemplate's key for key, createdAt/updatedAt aside;
 *   3. wrong directions throw;
 *   4. rendered for a Tension-only record: 2 pages, "Page 2 of 2", End of
 *      Certificate on page 2;
 *   5. the run: report only by default, one document with --apply, and the
 *      refusals.
 *
 * `vitest.config` includes only `src/**`, so this test sits next to the 49I2
 * test (phase49i2ImportTemplate.test.ts), not in scripts/__tests__/.
 * firebase/firestore mock as in pdfTemplateService.phase48f.test.ts; fake
 * jsPDF as in phase50d1DirectionPages.test.ts.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { Timestamp as AdminTimestamp } from 'firebase-admin/firestore';

const hoisted = vi.hoisted(() => {
  const state = { page: 0, texts: [] as Array<{ s: string; page: number }> };
  function makePdf() {
    let fontSize = 10;
    return {
      setFontSize: vi.fn((s: number) => { fontSize = s; }),
      getFontSize: () => fontSize,
      setFont: vi.fn(),
      setTextColor: vi.fn(),
      setDrawColor: vi.fn(),
      setLineWidth: vi.fn(),
      setFillColor: vi.fn(),
      text: vi.fn((s: unknown) => {
        if (typeof s === 'string') state.texts.push({ s, page: state.page });
      }),
      addPage: vi.fn(() => { state.page += 1; }),
      rect: vi.fn(),
      line: vi.fn(),
      addFileToVFS: vi.fn(),
      addFont: vi.fn(),
      output: vi.fn(() => ({ arraybuffer: new ArrayBuffer(0) })),
      getTextWidth: (s: string) => String(s ?? '').length * fontSize * 0.5,
      internal: { pageSize: { width: 595, height: 842 } },
    } as any;
  }
  return { state, makePdf };
});

vi.mock('jspdf', () => ({
  default: vi.fn().mockImplementation(() => hoisted.makePdf()),
}));

vi.mock('firebase/firestore', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  const fake = createFakeFirestore();
  class Timestamp {
    private readonly date: Date;
    constructor(date: Date) { this.date = date; }
    toDate() { return this.date; }
    static now() { return new Timestamp(new Date()); }
    static fromDate(d: Date) { return new Timestamp(d); }
  }
  return { ...fake, Timestamp, setDoc: vi.fn(fake.setDoc) };
});
vi.mock('../firebase', () => ({ db: {} }));
vi.mock('../companyInfoService', () => ({
  getCompanyInfo: vi.fn().mockResolvedValue({ companyName: 'Test Co' }),
  formatCompanyAddress: vi.fn(() => ''),
}));
vi.mock('../customerService', () => ({
  customerService: { getCustomerByCode: vi.fn().mockResolvedValue(null) },
}));
vi.mock('../userService', () => ({
  userService: { getUserById: vi.fn().mockResolvedValue({ displayName: 'Staff' }) },
}));
vi.mock('../documentIndexService', () => ({
  documentIndexService: { list: vi.fn().mockResolvedValue([]) },
}));

import * as firestoreMock from 'firebase/firestore';
import { pdfTemplateService } from '../pdfTemplateService';
import { pdfTemplateRenderer } from '../pdfTemplateRenderer';
import {
  TEST_TEMPLATE_NAME,
  buildDirectionTestPdfTemplate,
  buildPdfTemplateDocument,
  createDirectionTestPdfTemplate,
  parseArgs,
  type ScriptDb,
} from '../../../scripts/createDirectionTestPdfTemplate';
import type { PdfElement, PdfTemplate } from '../../modules/pdf-template-builder/types';
import type { CalibrationRecord, RecorderTemplate } from '../../types';

type Store = Map<string, { data: Record<string, any>; version: number }>;
const fake = firestoreMock as any;
const store = () => fake.store as Store;
const setDocSpy = () => fake.setDoc as ReturnType<typeof vi.fn>;

const FORCE = {
  id: 'forceTplId',
  name: 'Force ISO 7500-1',
  directions: [
    { id: 'T', label: 'Tension', enabledBy: 'TENS' },
    { id: 'C', label: 'Compression', enabledBy: 'COMP' },
  ],
};
/** Other ids, in the other order: nothing may be hard-coded. */
const ODD_IDS = {
  id: 'otherTplId',
  name: 'Other',
  directions: [
    { id: 'CMP9', label: 'Compression', enabledBy: 'A' },
    { id: 'TEN7', label: 'Tension', enabledBy: 'B' },
  ],
};

const texts = (els: PdfElement[]) => els.filter((e) => e.type === 'text');
const byId = (t: PdfTemplate) => new Map(t.pages!.flatMap((p) => p.elements).map((e) => [e.id, e]));

// ── 1. The pages and elements ───────────────────────────────────────────────

describe('1. buildDirectionTestPdfTemplate', () => {
  it.each([
    ['T / C', FORCE, 'T', 'C'],
    ['other ids, other order', ODD_IDS, 'TEN7', 'CMP9'],
  ] as const)('%s: three pages in order, each element and rule where described', (_name, rt, tension, compression) => {
    const t = buildDirectionTestPdfTemplate(rt);
    expect(t.name).toBe(TEST_TEMPLATE_NAME);
    expect(t.scope).toBe('calibrationRecords');
    expect(t.pageSize).toBe('A4');
    expect(t.orientation).toBe('portrait');
    expect(t.pages).toHaveLength(3);
    const [p1, p2, p3] = t.pages!;
    expect(t.pages!.map((p) => p.pageNumber)).toEqual([1, 2, 3]);

    // Page 1: FRONT and a counter, no rule.
    expect(p1.directionRule).toBeUndefined();
    expect(p1.elements.map((e) => [e.type, e.staticText ?? e.dataSource?.key])).toEqual([
      ['text', 'FRONT'],
      ['text', 'page.counter'],
    ]);

    // Page 2: Tension performed; table for Tension; End of Certificate unless Compression; counter.
    expect(p2.directionRule).toEqual({ directionId: tension, when: 'performed' });
    expect(p2.elements.map((e) => e.type)).toEqual(['record-table', 'text', 'text']);
    expect(p2.elements[0]).toMatchObject({ recorderTemplateId: rt.id, directionId: tension });
    expect(p2.elements[1]).toMatchObject({ staticText: '- End of Certificate -', directionRule: { directionId: compression, when: 'notPerformed' } });
    expect(p2.elements[2].dataSource).toEqual({ type: 'text', key: 'page.counter' });

    // Page 3: Compression performed; table for Compression; End of Certificate with no rule; counter.
    expect(p3.directionRule).toEqual({ directionId: compression, when: 'performed' });
    expect(p3.elements.map((e) => e.type)).toEqual(['record-table', 'text', 'text']);
    expect(p3.elements[0]).toMatchObject({ recorderTemplateId: rt.id, directionId: compression });
    expect(p3.elements[1].staticText).toBe('- End of Certificate -');
    expect(p3.elements[1].directionRule).toBeUndefined();
    expect(p3.elements[2].dataSource).toEqual({ type: 'text', key: 'page.counter' });

    // No rule on any other element.
    for (const el of [...p1.elements, p2.elements[0], p2.elements[2], ...p3.elements]) {
      expect(el.directionRule).toBeUndefined();
    }
  });

  it('record tables carry what the builder writes: the factory defaults, the template and direction, sections/columns undefined (= every column)', () => {
    const table = buildDirectionTestPdfTemplate(FORCE).pages![1].elements[0];
    expect(table).toMatchObject({
      type: 'record-table',
      paginationMode: 'dynamic',
      repeatOnOverflowPages: true,
      showSectionHeaders: true,
      recorderTemplateId: 'forceTplId',
      directionId: 'T',
    });
    expect(table.sections).toBeUndefined();
    expect(table.columns).toBeUndefined();
    expect(table.height).toBeGreaterThan(0);
  });

  it('element ids and page ids are unique', () => {
    const t = buildDirectionTestPdfTemplate(FORCE);
    const ids = t.pages!.flatMap((p) => p.elements.map((e) => e.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(t.pages!.map((p) => p.id)).size).toBe(3);
  });

  it('top-level elements are page 1\'s, as the builder saves them', () => {
    const t = buildDirectionTestPdfTemplate(FORCE);
    expect(t.elements).toEqual(t.pages![0].elements);
  });
});

// ── 2. Read back through the app's own service ─────────────────────────────

describe('2. the document reads back through pdfTemplateService', () => {
  beforeEach(() => {
    store().clear();
    setDocSpy().mockClear();
  });

  it('createTemplate → getTemplate keeps every directionRule, directionId and recorderTemplateId', async () => {
    const built = buildDirectionTestPdfTemplate(ODD_IDS);
    const id = await pdfTemplateService.createTemplate(built);
    const read = (await pdfTemplateService.getTemplate(id))!;

    expect(read.name).toBe(TEST_TEMPLATE_NAME);
    expect(read.scope).toBe('calibrationRecords');
    expect(read.pages!.map((p) => p.directionRule)).toEqual([
      undefined,
      { directionId: 'TEN7', when: 'performed' },
      { directionId: 'CMP9', when: 'performed' },
    ]);
    const els = byId(read);
    const builtEls = byId(built);
    expect([...els.keys()]).toEqual([...builtEls.keys()]);
    for (const [elId, el] of builtEls) {
      expect(els.get(elId)!.directionRule).toEqual(el.directionRule);
      expect(els.get(elId)!.directionId).toEqual(el.directionId);
      expect(els.get(elId)!.recorderTemplateId).toEqual(el.recorderTemplateId);
    }
    expect(els.get(built.pages![1].elements[1].id)!.directionRule).toEqual({ directionId: 'CMP9', when: 'notPerformed' });
  });

  it('the script\'s document equals createTemplate\'s, key for key; createdAt/updatedAt are admin Timestamps', async () => {
    const built = buildDirectionTestPdfTemplate(FORCE);
    await pdfTemplateService.createTemplate(built);
    expect(setDocSpy()).toHaveBeenCalledTimes(1);
    const service = setDocSpy().mock.calls[0][1] as Record<string, any>;

    const script = buildPdfTemplateDocument(built);
    expect(Object.keys(script).sort()).toEqual(Object.keys(service).sort());
    const { createdAt: sc, updatedAt: su, ...scriptRest } = script;
    const { createdAt: _vc, updatedAt: _vu, ...serviceRest } = service;
    expect(scriptRest).toStrictEqual(serviceRest);
    expect(sc).toBeInstanceOf(AdminTimestamp);
    expect(su).toBeInstanceOf(AdminTimestamp);
  });
});

// ── 3. Wrong directions ────────────────────────────────────────────────────

describe('3. wrong directions throw', () => {
  const dir = (id: string, label: string) => ({ id, label, enabledBy: id });
  it.each([
    ['none', undefined],
    ['one', [dir('T', 'Tension')]],
    ['three', [dir('T', 'Tension'), dir('C', 'Compression'), dir('X', 'Extra')]],
    ['labels not Tension/Compression', [dir('T', 'Tension'), dir('S', 'Shear')]],
    ['Tension twice', [dir('T', 'Tension'), dir('T2', 'Tension')]],
  ])('%s', (_name, directions) => {
    expect(() => buildDirectionTestPdfTemplate({ id: 'x', name: 'X', directions } as any))
      .toThrow(/exactly two directions, labelled "Tension" and "Compression"/);
  });
});

// ── 4. Rendered for a Tension-only record ──────────────────────────────────

describe('4. renderTemplateWithContext, Tension-only record', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })) as any);
    hoisted.state.page = 0;
    hoisted.state.texts = [];
  });
  afterEach(() => vi.unstubAllGlobals());

  it('2 pages, "Page 2 of 2", the Tension rows and End of Certificate on page 2', async () => {
    const recorderTemplate = {
      ...ODD_IDS,
      sections: [{ id: 'M', label: 'Measurement', order: 0, columns: [{ id: 'PT', label: 'Cal. point', order: 0, type: 'number' }] }],
      summaryFields: [],
    } as unknown as RecorderTemplate;
    const record = {
      id: 'rec',
      status: 'draft',
      rows: [],
      summary: {},
      directions: { TEN7: { rows: [{ M_PT: 111 }, { M_PT: 222 }], summary: {}, conversionSnapshots: {} } },
      conversionSnapshots: {},
      columnUnits: {},
    } as unknown as CalibrationRecord;
    const context = { record, recordTemplate: recorderTemplate, conversionRules: [], footer: { text: '', page_number: 1, total_pages: 1 } };

    const result = await pdfTemplateRenderer.renderTemplateWithContext(buildDirectionTestPdfTemplate(ODD_IDS), context as any);

    expect((result.pdf.addPage as any).mock.calls.length + 1).toBe(2);
    const onPage = (n: number) => hoisted.state.texts.filter((t) => t.page === n).map((t) => t.s);
    expect(onPage(0)).toEqual(['FRONT', 'Page 1 of 2']);
    expect(onPage(1)).toEqual(['Measurement', 'Cal. point', '111', '222', '- End of Certificate -', 'Page 2 of 2']);
  });
});

// ── 5. The run ─────────────────────────────────────────────────────────────

describe('5. createDirectionTestPdfTemplate (the run)', () => {
  let writes: Array<{ collection: string; id: string; data: Record<string, any> }> = [];

  function adminDb(): ScriptDb {
    return {
      collection: (name) => ({
        where: (field, op, value) => ({
          get: async () => fake.getDocs(fake.query(fake.collection(fake.db, name), fake.where(field, op, value))),
        }),
        doc: () => {
          const ref = fake.doc(fake.collection(fake.db, name));
          return {
            id: ref.id,
            set: async (data: Record<string, any>) => {
              writes.push({ collection: name, id: ref.id, data });
              store().set(ref.path, { data, version: 0 });
            },
          };
        },
      }),
    };
  }
  const seed = (path: string, data: Record<string, any>) => store().set(path, { data, version: 0 });
  const snapshot = () => JSON.stringify([...store().entries()].sort(([a], [b]) => a.localeCompare(b)));

  beforeEach(() => {
    store().clear();
    writes = [];
    seed('recorderTemplates/forceTplId', { name: FORCE.name, status: 'active', version: 2, directions: FORCE.directions });
    seed('recorderTemplates/utm', { name: 'UTM', status: 'active', version: 1 });
    seed('pdf_templates/existing', { name: 'Calibration certificate', scope: 'calibrationRecords' });
  });

  it('report only by default: the ids and labels, the counts, and nothing written', async () => {
    const before = snapshot();
    const outcome = await createDirectionTestPdfTemplate(adminDb(), { recorderTemplateName: FORCE.name, apply: false });
    expect(outcome.kind).toBe('report');
    expect(outcome.lines).toEqual(expect.arrayContaining([
      'Recorder template: Force ISO 7500-1 (id forceTplId)',
      'Tension:           id T',
      'Compression:       id C',
      'Pages:             3',
      'Elements:          8',
      'Report only - nothing written. Add --apply to write.',
    ]));
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it('--apply writes ONE document, to pdf_templates, and reports its id', async () => {
    const outcome = await createDirectionTestPdfTemplate(adminDb(), { recorderTemplateName: FORCE.name, apply: true });
    expect(outcome.kind).toBe('written');
    expect(writes).toHaveLength(1);
    expect(writes[0].collection).toBe('pdf_templates');
    expect(writes[0].data.name).toBe(TEST_TEMPLATE_NAME);
    expect(writes[0].data.pages[1].directionRule).toEqual({ directionId: 'T', when: 'performed' });
    expect(outcome.lines).toContain(`Written: pdf_templates/${writes[0].id}`);
    // The other documents are untouched.
    expect(store().get('pdf_templates/existing')!.data).toEqual({ name: 'Calibration certificate', scope: 'calibrationRecords' });
  });

  it('a second --apply stops on the name it just wrote', async () => {
    await createDirectionTestPdfTemplate(adminDb(), { recorderTemplateName: FORCE.name, apply: true });
    const again = await createDirectionTestPdfTemplate(adminDb(), { recorderTemplateName: FORCE.name, apply: true });
    expect(again.kind).toBe('stopped');
    expect(again.lines.join('\n')).toContain(`already exists`);
    expect(writes).toHaveLength(1);
  });

  it.each([
    ['no recorder template has the name', 'Force', /0 match/],
    ['two recorder templates have the name', FORCE.name, /2 match/],
    ['the recorder template has one direction', 'UTM', /exactly two directions/],
  ])('stops, writes nothing: %s', async (name, given, message) => {
    if (name.startsWith('two')) seed('recorderTemplates/forceCopy', { name: FORCE.name, status: 'draft', version: 0, directions: FORCE.directions });
    const before = snapshot();
    const outcome = await createDirectionTestPdfTemplate(adminDb(), { recorderTemplateName: given, apply: true });
    expect(outcome.kind).toBe('stopped');
    expect(outcome.lines.join('\n')).toMatch(message);
    expect(outcome.lines[outcome.lines.length - 1]).toBe('STOPPED - nothing written.');
    expect(writes).toEqual([]);
    expect(snapshot()).toBe(before);
  });

  it('the stop for two matches lists what was found', async () => {
    seed('recorderTemplates/forceCopy', { name: FORCE.name, status: 'draft', version: 0, directions: FORCE.directions });
    const outcome = await createDirectionTestPdfTemplate(adminDb(), { recorderTemplateName: FORCE.name, apply: false });
    const text = outcome.lines.join('\n');
    expect(text).toContain('forceTplId');
    expect(text).toContain('forceCopy');
  });

  it('parses the documented command line; --apply is off unless given', () => {
    expect(parseArgs(['--recorder-template', 'Force ISO 7500-1'])).toEqual({ recorderTemplateName: 'Force ISO 7500-1', apply: false });
    expect(parseArgs(['--recorder-template', 'Force ISO 7500-1', '--apply'])).toEqual({ recorderTemplateName: 'Force ISO 7500-1', apply: true });
    expect(parseArgs([])).toHaveProperty('error');
    expect(parseArgs(['--recorder-template', '--apply'])).toHaveProperty('error');
  });
});
