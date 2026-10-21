# Phase 50D1 — Result: pages and elements that print only when a direction was performed

Date: 2026-10-13. Model: Claude Opus 5.5. Worked only in `C:\Users\seela\Desktop\LIMS-New`, branch `feature/trace-ui`.
Nothing committed, stashed or deployed. No dev server, no Firestore, no login.

## 1. Pre-work and baseline

```
git branch            → * feature/trace-ui   (others: feature/analysis-module, feature/calculation-trace,
                         feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145,
                         recovery/20251128-115142)
git worktree list     → C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]   (the only worktree)
git status            → 230 entries (earlier phases' uncommitted work; saved before editing)
node processes        → 23132  "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs\node_modules\npm\bin\npx-cli.js" -y @modelcontextprotocol/server-pdf --stdio
                        21284  "node" "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\.bin\..\@modelcontextprotocol\server-pdf\dist\index.js" --stdio
                        24888  "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs\node_modules\npm\bin\npx-cli.js" "-y" "@modelcontextprotocol/server-pdf" "--stdio"
```
No dev server is running. No node process runs from `LIMS-New-Backup`. The three are a PDF-viewer MCP helper, not the app.

The 4 files to edit were copied to the session temp folder before editing.

Baseline: `npm test` → **173 files, 3143 tests passed**. `npx tsc --noEmit` → **0 errors**.

## 2. Task 1: failing, then passing

The first run failed partly because of mistakes in the test itself, not because the rules were missing:
`vi.restoreAllMocks()` cleared the jsPDF mock after the first test (`pdf.setFont is not a function`), and
test 9 expected `'missing'` for an absent key, but the resolver reports `'empty'`: it checks `isEmpty`
before `exists` (`pdfDataResolver.ts` :534-540). I fixed both in the test. After that, every control
passed and only the rule tests failed:

```
   × 1. T and C performed … → expected [ 'TENSION PAGE', …(2) ] to deeply equal [ 'TENSION PAGE', 'Page 2 of 3' ]   (End of Certificate drawn on page 2)
   × 2. T only …              → expected 3 to be 2
   × 3. C only …              → expected 3 to be 2
   × the jsPDF is created from the first page that prints → expected 2 to be 1
   ✓ 4. control: without the rule the table page splits into several sub-pages
   × 4. with the rule the page adds no sub-page …           → expected 11 to be 1
   ✓ 5. the same template with every rule removed > T only: 3 pages, as before this phase
   × 6. a page with a rule is hidden, a page without one prints → expected 3 to be 1
   × 7. every page hidden: throws, no empty PDF → promise resolved "{ pdf: { …(16) }, missingData: [] }" instead of rejecting
   × 8. T only: data on a hidden page or a hidden element is not reported … → expected [ 'c-on-front', …(2) ] to deeply equal [ 'c-on-front' ]
   ✓ 8b. control: with C performed, nothing is missing
   ✓ 9. a Job-shaped object and a template without rules: the exact list as before
      Tests  8 failed | 4 passed (12)
```

After Task 2:
```
 ✓ src/services/pdf-renderers/__tests__/phase50d1DirectionPages.test.ts (12 tests)
      Tests  12 passed (12)
```

## 3. Where the page count is printed

There is no renderer code that reads `template.pagePattern`. The template stores it (types.ts `PdfTemplate.pagePattern`)
and the panel edits it, but nothing prints it. The page number reaches the PDF through a **text element's data source**:

- `pdfTemplateRenderer.ts` `renderTemplateWithContext` sets `jobData.footer.total_pages` (now :291) and, per
  physical page, `footer.page_number` / `footer.total_pages` (now :305-306).
- A text element calls `pdfDataResolver.resolveDataSource(element.dataSource.key, jobData)`
  (`resolveTextElementContent`, `pdfTemplateRenderer.ts` :891 area).
- `pdfDataResolver.ts` :131-143 resolves `footer.page_number` / `page.current`, `footer.total_pages` /
  `page.total`, and `page.counter` (`Page ${current} of ${total}`).

The test puts a text element with `dataSource.key = 'page.counter'` on each page and reads the drawn strings
(`'Page 2 of 2'` …) from the fake jsPDF's `text()` calls, grouped by `addPage()` count.

## 4. Source changes

| File | Lines (now) | Reason |
|---|---|---|
| `src/modules/pdf-template-builder/types.ts` | 62-66, 70-74, 508-513 | `directionRule?` on `PdfElement` and `PdfPage`; new exported `PdfDirectionRule`. `ConditionalRule` untouched. |
| `src/services/pdf-renderers/directionRule.ts` | new, 25 lines | `directionRuleMet` and `visibleElements`: the one place a rule is read. |
| `src/services/pdfTemplateRenderer.ts` | 13 (import `PdfPage`), 43 (import helper), 241-260 | `renderTemplateWithContext` only: drop hidden pages/elements before jsPDF creation, planning, counting and drawing; throw when none prints. `renderTemplate` (Job path), `countSubPagesFromPlans` and `buildElementSlicePlansForTemplatePage` are not edited. |
| `src/services/pdfDataResolver.ts` | 9 (import), 520-529 | `validateTemplate`: skip pages and elements whose rule is not met. |
| `src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx` | 406-429, 480-502, 656-660, 2757-2797 | Direction list, "Print this page", the one-place wrap, "Print this element". |

`renderTemplateWithContext`, page handling (new code at :241-260; the rest of the method is unchanged):
```ts
    const templatePages: PdfPage[] = template.pages && template.pages.length > 0
      ? template.pages
      : [{
          id: 'page_1',
          pageNumber: 1,
          pageSize: template.pageSize,
          orientation: template.orientation ?? 'portrait',
          elements: template.elements || [],
          backgroundPdf: template.backgroundPdf,
        }];

    // Phase 50D1: a page or element whose direction rule is not met is dropped
    // here, before planning, counting and drawing, so it adds no sub-page and
    // "Page x of y" counts only the pages that print. No rule = always prints.
    const pages = templatePages
      .filter((page) => directionRuleMet(page.directionRule, preparedDataContext))
      .map((page) => ({ ...page, elements: visibleElements(page.elements || [], preparedDataContext) }));
    if (pages.length === 0) {
      throw new Error('No page of this PDF template applies to this record.');
    }

    const firstPageSize = pages[0]?.pageSize || template.pageSize;   // ← now the first page that prints
    const firstOrientation = pages[0]?.orientation ?? template.orientation ?? 'portrait';
```
The two loops below already iterate `pages` and `page.elements`, so they now see only what prints.
With no rule, `pages` holds the same pages with the same element objects in the same order, so the
output is the same as before (test 5 and the whole existing suite).

`validateTemplate` (in full, after):
```ts
  validateTemplate(template: PdfTemplate, job: Job, equipmentIndex?: number): MissingDataReport[] {
    const missing: MissingDataReport[] = [];
    const discovery = getDataSourceDiscovery();

    // Phase 50D1: data on a page or element that does not print (its direction
    // rule is not met) is not reported. No rule = checked as before.
    const elements = visibleElements(
      template.pages && template.pages.length > 0
        ? template.pages
            .filter(page => directionRuleMet(page.directionRule, job))
            .flatMap(page => page.elements || [])
        : template.elements,
      job,
    );

    for (const element of elements) {
      … (unchanged)
    }

    return missing;
  }
```

## 5. Diff stat and new files

`git diff --stat` on the four tracked files. This is measured against HEAD, so it **includes earlier phases' uncommitted
work**: all four files were already modified before this session. The changes from this phase alone are listed in §4,
diffed against the session backups.
```
 .../components/ElementPropertiesPanel.tsx          | 122 +++++++++-
 src/modules/pdf-template-builder/types.ts          |  33 +++
 src/services/pdfDataResolver.ts                    |  15 +-
 src/services/pdfTemplateRenderer.ts                | 256 ++++++++-------------
 4 files changed, 259 insertions(+), 167 deletions(-)
```
Against the session backups, this phase's own changes are: types.ts +17, pdfDataResolver.ts +11/−3, pdfTemplateRenderer.ts +13/−1,
ElementPropertiesPanel.tsx +93 (4 inserted blocks, no lines removed).

### `src/services/pdf-renderers/directionRule.ts`
```ts
/**
 * Phase 50D1 — the one place a page's or element's direction rule is read,
 * used by renderTemplateWithContext and pdfDataResolver.validateTemplate.
 *
 * "Performed" = the record's `directions` holds the id: commit and the 50C2
 * draft preview store no entry for an unticked direction. No record (a Job or
 * Documents context) means not performed. No rule = always prints.
 */

import type { PdfDirectionRule, PdfElement } from '../../modules/pdf-template-builder/types';

interface DirectionContext {
  record?: { directions?: Record<string, unknown> } | null;
}

export function directionRuleMet(rule: PdfDirectionRule | undefined, context: unknown): boolean {
  if (!rule) return true;
  const directions = (context as DirectionContext | null | undefined)?.record?.directions ?? {};
  const performed = Object.hasOwn(directions, rule.directionId);
  return rule.when === 'notPerformed' ? !performed : performed;
}

export function visibleElements<T extends PdfElement>(elements: T[], context: unknown): T[] {
  return elements.filter((el) => directionRuleMet(el.directionRule, context));
}
```

### `src/services/pdf-renderers/__tests__/phase50d1DirectionPages.test.ts`
```ts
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
```

### `src/modules/pdf-template-builder/components/__tests__/phase50d1DirectionRuleControls.test.tsx`
```tsx
/** @vitest-environment jsdom */
/**
 * Phase 50D1 Task 3 — "Print this page" (Page Settings) and "Print this
 * element" (every element) in ElementPropertiesPanel.
 *
 * The choices are the directions of every recorder template a record table in
 * the PDF template points at, by label. With none, nothing new is shown. Same
 * setup as phase50bDirectionPicker.test.tsx: the recorder template list is
 * mocked, the panel is rendered on its own.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import type { RecorderTemplate } from '../../../../types';
import type { PdfElement, PdfPage, PdfTemplate } from '../../types';

const hoisted = vi.hoisted(() => ({
  getAllTemplates: vi.fn(),
}));

afterEach(() => {
  cleanup();
  hoisted.getAllTemplates.mockReset();
});

vi.mock('../../../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: { uid: 'u1', role: 'admin' } }),
}));

vi.mock('../../../../services/recorderTemplateService', () => ({
  recorderTemplateService: { getAllTemplates: hoisted.getAllTemplates },
}));

vi.mock('../../../../services/spreadsheetTemplateService', () => ({
  getAvailableTemplates: vi.fn().mockResolvedValue([]),
}));

vi.mock('../../../../services/dataSourceDiscoveryService', () => ({
  getDataSourceDiscovery: () => ({
    getAllDataSources: () => [],
    getDataSource: () => undefined,
  }),
}));

import { ElementPropertiesPanel } from '../ElementPropertiesPanel';

function recorderTemplate(id: string, name: string, directions?: RecorderTemplate['directions']): RecorderTemplate {
  return {
    id,
    name,
    sections: [{ id: 'CAL', label: 'Calibration', order: 0, columns: [{ id: 'R1', label: 'Round 1', order: 0, type: 'number' }] }],
    summaryFields: [],
    ...(directions ? { directions } : {}),
  } as unknown as RecorderTemplate;
}

const FORCE = recorderTemplate('force', 'Force ISO 7500-1', [
  { id: 'T', label: 'Tension', enabledBy: 'TENS' },
  { id: 'C', label: 'Compression', enabledBy: 'COMP' },
]);
// Shares T with FORCE (union by id: listed once) and adds X.
const OTHER = recorderTemplate('other', 'Other', [
  { id: 'T', label: 'Tension (other)', enabledBy: 'TENS' },
  { id: 'X', label: 'Extra', enabledBy: 'EXT' },
]);
const UTM = recorderTemplate('utm', 'UTM');

const table = (id: string, recorderTemplateId: string): PdfElement =>
  ({ id, type: 'record-table', x: 0, y: 0, width: 400, recorderTemplateId } as PdfElement);
const textEl = (extra: Partial<PdfElement> = {}): PdfElement =>
  ({ id: 'txt', type: 'text', x: 0, y: 0, staticText: '- End of Certificate -', ...extra } as PdfElement);

function pdfTemplate(pages: PdfPage[], elements: PdfElement[] = []): PdfTemplate {
  return { name: 'Cert', pageSize: 'A4', elements, pages } as PdfTemplate;
}
const page = (id: string, elements: PdfElement[], extra: Partial<PdfPage> = {}): PdfPage =>
  ({ id, pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements, ...extra } as PdfPage);

/** Front page, then a Force table on page 2. */
const WITH_FORCE = pdfTemplate([page('p1', []), page('p2', [table('rt1', 'force')])]);
const WITH_UTM_ONLY = pdfTemplate([page('p1', [table('rt1', 'utm')])]);

async function renderPanel(props: { element: PdfElement | null; template: PdfTemplate; page?: PdfPage }) {
  hoisted.getAllTemplates.mockResolvedValue([FORCE, OTHER, UTM]);
  const onUpdate = vi.fn();
  const onPageUpdate = vi.fn();
  render(
    <ElementPropertiesPanel
      element={props.element}
      template={props.template}
      page={props.page ?? props.template.pages![0]}
      onUpdate={onUpdate}
      onPageUpdate={onPageUpdate}
    />,
  );
  await waitFor(() => expect(hoisted.getAllTemplates).toHaveBeenCalled());
  // The list is loaded asynchronously; wait for the state update to land.
  await waitFor(() => expect(hoisted.getAllTemplates.mock.results[0]?.type).toBe('return'));
  await new Promise((r) => setTimeout(r, 0));
  return { onUpdate, onPageUpdate };
}

function selectByLabel(label: string): HTMLSelectElement {
  return screen.getByText(label).parentElement!.querySelector('select') as HTMLSelectElement;
}
const options = (select: HTMLSelectElement) => Array.from(select.options).map((o) => ({ value: o.value, text: o.text }));

describe('Print this page (Page Settings, no element selected)', () => {
  it('is shown with "Always" and one "performed" choice per direction label', async () => {
    await renderPanel({ element: null, template: WITH_FORCE });
    await waitFor(() => expect(screen.getByText('Print this page')).toBeTruthy());
    expect(options(selectByLabel('Print this page'))).toEqual([
      { value: '', text: 'Always' },
      { value: 'T', text: 'Only when Tension was performed' },
      { value: 'C', text: 'Only when Compression was performed' },
    ]);
    expect(selectByLabel('Print this page').value).toBe('');
  });

  it('choosing a direction writes { directionRule: { directionId, when: "performed" } }', async () => {
    const { onPageUpdate } = await renderPanel({ element: null, template: WITH_FORCE });
    await waitFor(() => expect(screen.getByText('Print this page')).toBeTruthy());
    fireEvent.change(selectByLabel('Print this page'), { target: { value: 'C' } });
    expect(onPageUpdate).toHaveBeenCalledWith({ directionRule: { directionId: 'C', when: 'performed' } });
  });

  it('"Always" clears the rule (the key present, set to undefined)', async () => {
    const template = pdfTemplate([page('p1', [table('rt1', 'force')], { directionRule: { directionId: 'T', when: 'performed' } })]);
    const { onPageUpdate } = await renderPanel({ element: null, template });
    await waitFor(() => expect(selectByLabel('Print this page').value).toBe('T'));
    fireEvent.change(selectByLabel('Print this page'), { target: { value: '' } });
    expect(onPageUpdate).toHaveBeenCalledTimes(1);
    expect(Object.keys(onPageUpdate.mock.calls[0][0])).toEqual(['directionRule']);
    expect(onPageUpdate.mock.calls[0][0].directionRule).toBeUndefined();
  });

  it('a stored id not in the list shows as "<id> (not in this template)", selected', async () => {
    const template = pdfTemplate([page('p1', [table('rt1', 'force')], { directionRule: { directionId: 'GONE', when: 'performed' } })]);
    await renderPanel({ element: null, template });
    await waitFor(() => expect(screen.getByText('Print this page')).toBeTruthy());
    expect(selectByLabel('Print this page').value).toBe('GONE');
    expect(options(selectByLabel('Print this page')).map((o) => o.text)).toContain('GONE (not in this template)');
  });

  it('is not shown when no record table names a template with directions', async () => {
    await renderPanel({ element: null, template: WITH_UTM_ONLY });
    await waitFor(() => expect(screen.getByText('Page Settings')).toBeTruthy());
    expect(screen.queryByText('Print this page')).toBeNull();
  });
});

describe('Print this element (every element)', () => {
  it('is shown on a text element, with Always, then performed / NOT performed per direction', async () => {
    await renderPanel({ element: textEl(), template: WITH_FORCE });
    await waitFor(() => expect(screen.getByText('Print this element')).toBeTruthy());
    expect(options(selectByLabel('Print this element'))).toEqual([
      { value: '', text: 'Always' },
      { value: 'performed:T', text: 'Only when Tension was performed' },
      { value: 'notPerformed:T', text: 'Only when Tension was NOT performed' },
      { value: 'performed:C', text: 'Only when Compression was performed' },
      { value: 'notPerformed:C', text: 'Only when Compression was NOT performed' },
    ]);
    expect(screen.getAllByText('Print this element')).toHaveLength(1);
  });

  it('is shown on a record-table element too (one place for every type)', async () => {
    await renderPanel({ element: WITH_FORCE.pages![1].elements[0], template: WITH_FORCE });
    await waitFor(() => expect(screen.getByText('Print this element')).toBeTruthy());
    expect(screen.getAllByText('Print this element')).toHaveLength(1);
  });

  it.each([
    ['performed:T', { directionId: 'T', when: 'performed' }],
    ['notPerformed:T', { directionId: 'T', when: 'notPerformed' }],
    ['performed:C', { directionId: 'C', when: 'performed' }],
    ['notPerformed:C', { directionId: 'C', when: 'notPerformed' }],
  ])('choosing %s writes exactly that rule', async (value, rule) => {
    const { onUpdate } = await renderPanel({ element: textEl(), template: WITH_FORCE });
    await waitFor(() => expect(screen.getByText('Print this element')).toBeTruthy());
    fireEvent.change(selectByLabel('Print this element'), { target: { value } });
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate).toHaveBeenCalledWith({ directionRule: rule });
  });

  it('"Always" clears the rule (the key present, set to undefined)', async () => {
    const { onUpdate } = await renderPanel({
      element: textEl({ directionRule: { directionId: 'C', when: 'notPerformed' } }),
      template: WITH_FORCE,
    });
    await waitFor(() => expect(selectByLabel('Print this element').value).toBe('notPerformed:C'));
    fireEvent.change(selectByLabel('Print this element'), { target: { value: '' } });
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(Object.keys(onUpdate.mock.calls[0][0])).toEqual(['directionRule']);
    expect(onUpdate.mock.calls[0][0].directionRule).toBeUndefined();
  });

  it('a stored id not in the list shows as "<id> (not in this template)", selected', async () => {
    await renderPanel({ element: textEl({ directionRule: { directionId: 'GONE', when: 'notPerformed' } }), template: WITH_FORCE });
    await waitFor(() => expect(screen.getByText('Print this element')).toBeTruthy());
    expect(selectByLabel('Print this element').value).toBe('notPerformed:GONE');
    expect(options(selectByLabel('Print this element')).map((o) => o.text)).toContain('GONE (not in this template)');
  });

  it('is not shown when no record table names a template with directions', async () => {
    await renderPanel({ element: textEl(), template: WITH_UTM_ONLY });
    await waitFor(() => expect(hoisted.getAllTemplates).toHaveBeenCalled());
    expect(screen.queryByText('Print this element')).toBeNull();
  });

  it('is not shown when the PDF template has no record table at all', async () => {
    await renderPanel({ element: textEl(), template: pdfTemplate([page('p1', [textEl()])]) });
    expect(screen.queryByText('Print this element')).toBeNull();
  });
});

describe('the direction list', () => {
  it('is the union by id over every record table (pages and template.elements), labels from the first template naming the id', async () => {
    const template = pdfTemplate([page('p1', [table('rt1', 'force')])], [table('rt2', 'other')]);
    await renderPanel({ element: null, template });
    await waitFor(() => expect(screen.getByText('Print this page')).toBeTruthy());
    expect(options(selectByLabel('Print this page')).map((o) => o.text)).toEqual([
      'Always',
      'Only when Tension was performed',
      'Only when Compression was performed',
      'Only when Extra was performed',
    ]);
  });
});
```

## 6. Totals after

`npm test` → **175 files, 3171 tests passed, 0 failures** (173 + 2 files; 3143 + 12 + 16 tests). No existing test was edited.
`npx tsc --noEmit` → **0 errors**. (I also ran the suite after Task 2, before the panel work: 174 files, 3155 passed, tsc 0.)

## 7. What the owner sees in the builder

The new controls appear only when the PDF template has a Record Table whose recorder template has directions
(e.g. Force ISO 7500-1). Otherwise the panel looks exactly as before.

1. Open a PDF template and add a Record Table. Under "Record Template (for column selection)", pick Force ISO 7500-1.
2. **Print this page:** click an empty spot on a page (no element selected). Page Settings shows Page Size and
   Orientation, then **Print this page** with:
   - Always (default)
   - Only when Tension was performed
   - Only when Compression was performed
3. **Print this element:** select any element (text, line, rectangle, image, table, checkbox, chart…). Below that
   element's normal properties, after a divider line, is **Print this element** with:
   - Always (default)
   - Only when Tension was performed / Only when Tension was NOT performed
   - Only when Compression was performed / Only when Compression was NOT performed
4. If a saved rule names a direction that no record table's template has any more, it shows as
   "<id> (not in this template)", the same way the 50B Direction dropdown does.

## 8. What in the prompt proved wrong

- **"the part of the panel common to all element types":** there was no such part. After the shared helpers
  (`handleUpdate`, `renderDeleteButton`, `renderPaginationControls`, :534-607 before the edit), each of the 10 element
  types returned its own complete panel (:610-2702), then `return null`. I stopped and asked. The owner chose
  "Wrap once": the per-type branches became one local function, `renderTypePanel` (2 lines added before them, a
  closing `};` after them; the branches themselves are not edited or re-indented). "Print this element" is rendered
  once, below whatever that function returns (:2759-2797). When the direction list is empty, the panel returns the
  type panel unchanged.
- **Small differences, no effect on the work:** `pagePattern` exists in `types.ts` (`PdfTemplate`) and in the Page
  Settings panel, but the renderer never reads it (confirmed). The page number is printed through the `page.counter` /
  `footer.*` data sources (§3). Absent data is reported as `'empty'`, not `'missing'` (§2). Every other anchor in the
  "Verified by the planner" list matched.
- **Note, not a defect:** `validateTemplate` is shared with Job printing. A page with a rule would be skipped there
  too, because a Job context has no `record`, so the rule counts as "not performed". `renderTemplate` (the Job path)
  does not hide pages. Rules can only be set when the PDF template has a direction record table (D6), so a Job
  template never gets one in practice.

## 9. `git status`: changes compared with the start

Compared with the saved start status, the only new entries are three untracked files:
```
?? src/modules/pdf-template-builder/components/__tests__/phase50d1DirectionRuleControls.test.tsx
?? src/services/pdf-renderers/__tests__/phase50d1DirectionPages.test.ts
?? src/services/pdf-renderers/directionRule.ts
```
plus this file, `docs/PHASE_50D1_RESULT.md`. The four edited tracked files were already ` M` at the start, so their
status line did not change. No other file was touched.

Task 4 (housekeeping): the docs/ root holds only `FORMULA_REFERENCE.md`, `PHASE_50_STATUS.md` and
`PHASE_50D1_PROMPT_DIRECTION_PAGES.md`. Nothing to move.

## Owner checks (not done by Claude)

These are the steps in the prompt's "Done when": build the 3-page test template, set the page and element rules, preview the
Tension-only Force draft (expect 2 pages, FRONT then Tension with End of Certificate, and no Compression
missing-data warning), then delete the test template. Do not commit a complete record.
