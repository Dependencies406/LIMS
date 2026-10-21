/**
 * phase50d1DirectionPages.test.ts
 *
 * Phase 50D1 Task 1 (gate): a PDF template page, or a single element, can be
 * set to print only when a direction was performed (or, for an element, was
 * NOT performed). "Performed" = the record's `directions` holds that id —
 * commit (and the 50C2 draft preview) never stores an unticked direction.
 *
 * Pages that do not print are dropped before pagination, so "Page x of y"
 * counts only the pages that print (footer.total_pages, read through the
 * `page.counter` data source — pdfDataResolver.ts resolveDataSource). Data on
 * a page or element that does not print is not reported as missing. A
 * template with no rule prints, and validates, exactly as before.
 *
 * Fake jsPDF and the full-render pattern copied from
 * phase50bDirectionRecordTable.test.ts.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const hoisted = vi.hoisted(() => {
  const state = {
    page: 0,
    texts: [] as Array<{ s: string; page: number }>,
  };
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
vi.mock('../../companyInfoService', () => ({
  getCompanyInfo: vi.fn().mockResolvedValue({ companyName: 'Test Co' }),
  formatCompanyAddress: vi.fn(() => ''),
}));
vi.mock('../../customerService', () => ({
  customerService: { getCustomerByCode: vi.fn().mockResolvedValue(null) },
}));
vi.mock('../../userService', () => ({
  userService: { getUserById: vi.fn().mockResolvedValue({ displayName: 'Staff' }) },
}));
vi.mock('../../documentIndexService', () => ({
  documentIndexService: { list: vi.fn().mockResolvedValue([]) },
}));

import jsPDF from 'jspdf';
import { pdfTemplateRenderer } from '../../pdfTemplateRenderer';
import { pdfDataResolver } from '../../pdfDataResolver';
import type { PdfElement, PdfPage, PdfTemplate } from '../../../modules/pdf-template-builder/types';
import type { CalibrationRecord, RecorderTemplate } from '../../../types';

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })) as any);
  hoisted.state.page = 0;
  hoisted.state.texts = [];
});
afterEach(() => {
  vi.unstubAllGlobals();
});

// ── Fixtures ────────────────────────────────────────────────────────────────

const END = '- End of Certificate -';

function text(id: string, staticText: string, y: number, extra: Partial<PdfElement> = {}): PdfElement {
  return { id, type: 'text', x: 20, y, width: 400, fontSize: 12, staticText, ...extra } as PdfElement;
}

/** Prints "Page x of y" from footer.page_number / footer.total_pages. */
function counter(id: string): PdfElement {
  return { id, type: 'text', x: 20, y: 800, width: 400, fontSize: 10, dataSource: { type: 'text', key: 'page.counter' } } as PdfElement;
}

function page(id: string, pageNumber: number, elements: PdfElement[], extra: Partial<PdfPage> = {}): PdfPage {
  return { id, pageNumber, pageSize: 'A4', orientation: 'portrait', elements, ...extra } as PdfPage;
}

function certificateTemplate(): PdfTemplate {
  return {
    name: 'Phase 50D1',
    description: '',
    pageSize: 'A4',
    elements: [],
    pages: [
      page('p1', 1, [text('front', 'FRONT', 20), counter('n1')]),
      page('p2', 2, [
        text('tension', 'TENSION PAGE', 20),
        text('end-t', END, 400, { directionRule: { directionId: 'C', when: 'notPerformed' } }),
        counter('n2'),
      ], { directionRule: { directionId: 'T', when: 'performed' } }),
      page('p3', 3, [
        text('compression', 'COMPRESSION PAGE', 20),
        text('end-c', END, 400),
        counter('n3'),
      ], { directionRule: { directionId: 'C', when: 'performed' } }),
    ],
  } as unknown as PdfTemplate;
}

/** Every page and element rule removed (positive control). */
function withoutRules(template: PdfTemplate): PdfTemplate {
  const strip = <T extends object>(o: T): T => {
    const { directionRule: _drop, ...rest } = o as any;
    return rest as T;
  };
  return {
    ...template,
    pages: template.pages!.map((p) => ({ ...strip(p), elements: p.elements.map(strip) })),
  };
}

const RECORDER_TEMPLATE = {
  id: 'force',
  name: 'Force',
  sections: [],
  directions: [{ id: 'T', label: 'Tension' }, { id: 'C', label: 'Compression' }],
} as unknown as RecorderTemplate;

function record(directionIdsPerformed: string[] | null, extra: Record<string, unknown> = {}): CalibrationRecord {
  const directions = directionIdsPerformed === null
    ? undefined
    : Object.fromEntries(directionIdsPerformed.map((id) => [id, { rows: [], summary: { FN: 1 } }]));
  return {
    id: 'rec-50d1',
    status: 'approved',
    rows: [],
    summary: {},
    ...(directions ? { directions } : {}),
    conversionSnapshots: {},
    columnUnits: {},
    ...extra,
  } as unknown as CalibrationRecord;
}

/** Shaped like recordTemplatePrintService.prepareRecordDataContext builds it. */
function context(rec: CalibrationRecord, recordTemplate: RecorderTemplate = RECORDER_TEMPLATE) {
  return {
    record: rec,
    recordTemplate,
    conversionRules: [],
    company: { name: 'Test Co', address: '', phone: '', email: '', website: '', fax: '', logo: '', taxId: '', registrationNumber: '', businessLicense: '' },
    footer: { text: '', page_number: 1, total_pages: 1 },
  };
}

async function render(template: PdfTemplate, rec: CalibrationRecord, recordTemplate?: RecorderTemplate) {
  const result = await pdfTemplateRenderer.renderTemplateWithContext(template, context(rec, recordTemplate) as any);
  const pageCount = (result.pdf.addPage as any).mock.calls.length + 1;
  const texts = hoisted.state.texts;
  const pageTexts = (n: number) => texts.filter((t) => t.page === n).map((t) => t.s);
  return { result, pageCount, texts, pageTexts };
}

// ── 1–3. Pages that print only when their direction was performed ───────────

describe('pages with a direction rule', () => {
  it('1. T and C performed: 3 pages in order, "of 3", End of Certificate once, on page 3', async () => {
    const { pageCount, texts, pageTexts } = await render(certificateTemplate(), record(['T', 'C']));
    expect(pageCount).toBe(3);
    expect(pageTexts(0)).toEqual(['FRONT', 'Page 1 of 3']);
    expect(pageTexts(1)).toEqual(['TENSION PAGE', 'Page 2 of 3']);
    expect(pageTexts(2)).toEqual(['COMPRESSION PAGE', END, 'Page 3 of 3']);
    expect(texts.filter((t) => t.s === END)).toEqual([{ s: END, page: 2 }]);
  });

  it('2. T only: 2 pages (Front, Tension), "of 2", End of Certificate on the Tension page, nothing from page 3', async () => {
    const { pageCount, texts, pageTexts } = await render(certificateTemplate(), record(['T']));
    expect(pageCount).toBe(2);
    expect(pageTexts(0)).toEqual(['FRONT', 'Page 1 of 2']);
    expect(pageTexts(1)).toEqual(['TENSION PAGE', END, 'Page 2 of 2']);
    expect(texts.map((t) => t.s)).not.toContain('COMPRESSION PAGE');
    expect(texts.filter((t) => t.s === END)).toEqual([{ s: END, page: 1 }]);
    expect(texts.some((t) => t.page > 1)).toBe(false);
  });

  it('3. C only: 2 pages (Front, Compression)', async () => {
    const { pageCount, texts, pageTexts } = await render(certificateTemplate(), record(['C']));
    expect(pageCount).toBe(2);
    expect(pageTexts(0)).toEqual(['FRONT', 'Page 1 of 2']);
    expect(pageTexts(1)).toEqual(['COMPRESSION PAGE', END, 'Page 2 of 2']);
    expect(texts.map((t) => t.s)).not.toContain('TENSION PAGE');
  });

  it('the jsPDF is created from the first page that prints', async () => {
    const template = certificateTemplate();
    template.pages = [
      page('p0', 1, [text('l', 'LANDSCAPE', 20)], { orientation: 'landscape', directionRule: { directionId: 'C', when: 'performed' } }),
      page('p1', 2, [text('p', 'PORTRAIT', 20)]),
    ];
    (jsPDF as any).mockClear();
    const { pageCount, texts } = await render(template, record(['T']));
    expect(pageCount).toBe(1);
    expect(texts.map((t) => t.s)).toEqual(['PORTRAIT']);
    expect((jsPDF as any).mock.calls[0][0].orientation).toBe('portrait');
  });
});

// ── 4. A dynamic record table on a hidden page ──────────────────────────────

describe('4. a dynamic record table on a hidden page', () => {
  const plainTemplate = {
    id: 'tpl1',
    name: 'Plain',
    sections: [{ id: 'CAL', label: 'Calibration', order: 0, columns: [{ id: 'R1', label: 'Round 1', order: 0, type: 'number' }] }],
    summaryFields: [],
  } as unknown as RecorderTemplate;
  // No `directions`, so the table prints record.rows whatever its directionId:
  // 40 rows in 100 pt split over several sub-pages when the page prints.
  const manyRows = record(null, { rows: Array.from({ length: 40 }, (_, i) => ({ CAL_R1: i + 1 })) });
  const table = {
    id: 'rt-C',
    type: 'record-table',
    x: 20,
    y: 20,
    width: 400,
    height: 100,
    paginationMode: 'dynamic',
    recorderTemplateId: 'tpl1',
    directionId: 'C',
    showSectionHeaders: false,
  } as unknown as PdfElement;
  const template = (rule: boolean) => ({
    name: 'Phase 50D1 table',
    description: '',
    pageSize: 'A4',
    elements: [],
    pages: [
      page('p1', 1, [text('front', 'FRONT', 20), counter('n1')]),
      page('p2', 2, [table, counter('n2')], rule ? { directionRule: { directionId: 'C', when: 'performed' } } : {}),
    ],
  } as unknown as PdfTemplate);

  it('control: without the rule the table page splits into several sub-pages', async () => {
    const { pageCount } = await render(template(false), manyRows, plainTemplate);
    expect(pageCount).toBeGreaterThan(2);
  });

  it('with the rule the page adds no sub-page and the table is never planned or measured', async () => {
    const plan = vi.spyOn(pdfTemplateRenderer as any, 'planRecordTableElement');
    const measure = vi.spyOn(pdfTemplateRenderer as any, 'measureRecordTableHeights');
    const { pageCount, pageTexts } = await render(template(true), manyRows, plainTemplate);
    expect(pageCount).toBe(1);
    expect(pageTexts(0)).toEqual(['FRONT', 'Page 1 of 1']);
    expect(plan).not.toHaveBeenCalled();
    expect(measure).not.toHaveBeenCalled();
    plan.mockRestore();
    measure.mockRestore();
  });
});

// ── 5. Positive control: the rules alone cause the hiding ───────────────────

describe('5. the same template with every rule removed', () => {
  it('T only: 3 pages, as before this phase', async () => {
    const { pageCount, pageTexts } = await render(withoutRules(certificateTemplate()), record(['T']));
    expect(pageCount).toBe(3);
    expect(pageTexts(0)).toEqual(['FRONT', 'Page 1 of 3']);
    expect(pageTexts(1)).toEqual(['TENSION PAGE', END, 'Page 2 of 3']);
    expect(pageTexts(2)).toEqual(['COMPRESSION PAGE', END, 'Page 3 of 3']);
  });
});

// ── 6–7. No directions on the record; nothing prints ────────────────────────

describe('a record with no `directions`', () => {
  it('6. a page with a rule is hidden, a page without one prints', async () => {
    const { pageCount, pageTexts } = await render(certificateTemplate(), record(null));
    expect(pageCount).toBe(1);
    expect(pageTexts(0)).toEqual(['FRONT', 'Page 1 of 1']);
  });

  it('7. every page hidden: throws, no empty PDF', async () => {
    const template = certificateTemplate();
    template.pages = template.pages!.slice(1);
    await expect(pdfTemplateRenderer.renderTemplateWithContext(template, context(record(null)) as any))
      .rejects.toThrow(new Error('No page of this PDF template applies to this record.'));
  });
});

// ── 8–9. Missing-data validation ────────────────────────────────────────────

describe('validateTemplate', () => {
  const C_KEY = 'record.directions.C.summary.FN';
  const keyed = (id: string, extra: Partial<PdfElement> = {}) =>
    ({ id, type: 'text', x: 0, y: 0, dataSource: { type: 'text', key: C_KEY }, ...extra } as PdfElement);

  it('8. T only: data on a hidden page or a hidden element is not reported; the same on page 1 is', () => {
    const template = certificateTemplate();
    template.pages![0].elements.push(keyed('c-on-front'));
    template.pages![1].elements.push(keyed('c-hidden-element', { directionRule: { directionId: 'C', when: 'performed' } }));
    template.pages![2].elements.push(keyed('c-on-hidden-page'));

    const reports = pdfDataResolver.validateTemplate(template, context(record(['T'])) as any);
    expect(reports.map((r) => r.elementId)).toEqual(['c-on-front']);
    expect(reports[0].dataSource).toBe(C_KEY);
  });

  it('8b. control: with C performed, nothing is missing', () => {
    const template = certificateTemplate();
    template.pages![0].elements.push(keyed('c-on-front'));
    template.pages![2].elements.push(keyed('c-on-page-3'));
    expect(pdfDataResolver.validateTemplate(template, context(record(['T', 'C'])) as any)).toEqual([]);
  });

  // The resolver tests isEmpty before exists, so an absent key reports 'empty' (pdfDataResolver.ts :534-540).
  it('9. a Job-shaped object and a template without rules: the exact list as before', () => {
    const job = { jobNumber: 'J-1', zz: { present: 'yes', empty: '', nul: null } };
    const els: PdfElement[] = [
      { id: 'a', type: 'text', x: 0, y: 0, dataSource: { type: 'text', key: 'zz.present' } } as PdfElement,
      { id: 'b', type: 'text', x: 0, y: 0, dataSource: { type: 'text', key: 'zz.empty' } } as PdfElement,
      { id: 'c', type: 'text', x: 0, y: 0, dataSource: { type: 'text', key: 'zz.nul' } } as PdfElement,
      { id: 'd', type: 'text', x: 0, y: 0, dataSource: { type: 'date', key: 'zz.absent' } } as PdfElement,
      { id: 'e', type: 'text', x: 0, y: 0, staticText: 'no key' } as PdfElement,
    ];
    const expected = [
      { elementId: 'b', elementType: 'text', elementName: 'zz.empty', dataSource: 'zz.empty', section: 'unknown', reason: 'empty', expectedType: 'text' },
      { elementId: 'c', elementType: 'text', elementName: 'zz.nul', dataSource: 'zz.nul', section: 'unknown', reason: 'null', expectedType: 'text' },
      { elementId: 'd', elementType: 'text', elementName: 'zz.absent', dataSource: 'zz.absent', section: 'unknown', reason: 'empty', expectedType: 'date' },
    ];

    const single = { name: 'Job', pageSize: 'A4', elements: els } as unknown as PdfTemplate;
    expect(pdfDataResolver.validateTemplate(single, job as any)).toEqual(expected);

    const multi = {
      name: 'Job',
      pageSize: 'A4',
      elements: [],
      pages: [page('p1', 1, els.slice(0, 2)), page('p2', 2, els.slice(2))],
    } as unknown as PdfTemplate;
    expect(pdfDataResolver.validateTemplate(multi, job as any)).toEqual(expected);
  });
});
