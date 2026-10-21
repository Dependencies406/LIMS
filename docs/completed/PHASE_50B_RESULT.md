# Phase 50B — Result: the record table prints one direction

Date: 2026-10-12. Branch `feature/trace-ui`, HEAD `53d04b2` plus the uncommitted tree.
Nothing committed, stashed or switched. No dev server started, no login, no Firestore, no admin script.
Evidence marks: `file:line` = read in this session. **UNVERIFIED** = not proven, with how to verify.

---

## 1. Pre-work output and baseline

| Check | Output |
|---|---|
| Working folder | `C:\Users\seela\Desktop\LIMS-New` |
| `git branch` | `* feature/trace-ui` (also `master`, `feature/analysis-module`, `feature/calculation-trace`, `feature/ci-test-gate`, `feature/data-recorder`, `recovery-before-20251128-113145`, `recovery/20251128-115142`) |
| `git worktree list` | one worktree: `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]` |
| `git status` | 213 lines (modified + untracked, all pre-existing). Left alone. |
| Dev server | `npm run dev` PID 33652 → `node "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` PID 14720 — runs from the main project folder. |
| Other node processes | Only `@modelcontextprotocol/server-pdf` helpers under `C:\Users\seela\AppData\Local\npm-cache\_npx\…`. |
| `LIMS-New-Backup` | No process runs from it. |

**Baseline `npm test`:** Test Files **169 passed (169)**; Tests **3086 passed (3086)**; duration 58.34 s. No `FAIL`.
**Baseline `npx tsc --noEmit`:** output 0 bytes = **0 errors**.
Note: `tsconfig.json` excludes `src/**/__tests__/**` and `*.test.ts(x)`, so `tsc` does not type-check any test file, old or new. The tests are checked only by running them.

---

## 2. Task 1 gate — the test failed first, then passed

New file `src/services/pdf-renderers/__tests__/phase50bDirectionRecordTable.test.ts` (full content in section 3). Written before any source edit.

**Before the change** (`npx vitest run` on that file): **15 failed | 5 passed (20)**.

```
 ❯ src/services/pdf-renderers/__tests__/phase50bDirectionRecordTable.test.ts (20 tests | 15 failed)
   × direction T (Tension) … > draws, row by row in order, the formatted stored values of its own rows
   × direction T (Tension) … > draws exactly as many rows as the direction holds
   × direction T (Tension) … > the Cal. point column is the Excel fixture's points, first row first
   × direction T (Tension) … > draws nothing that exists only in the other direction
   × direction C (Compression) … (the same four)
   × a direction that is absent or not chosen prints nothing > a record whose `directions` holds only T: …
   × a direction that is absent or not chosen prints nothing > a template with directions and an element with NO direction chosen draws nothing
   ✓ a direction that is absent or not chosen prints nothing > a direction id the template does not have draws nothing
   × measureRecordTableHeights and the plan read the chosen direction > returns one row height per row of the chosen direction
   ✓ measureRecordTableHeights … > returns zero rows for an absent direction, and for no direction chosen
   × measureRecordTableHeights … > a full render paginates the chosen direction's rows, every one drawn once and in order
   ✓ a template WITHOUT directions renders exactly as before > draws record.rows, with or without a direction id on the element
   ✓ a template WITHOUT directions renders exactly as before > measures record.rows, with or without a direction id on the element
   × Thai text … > a column label containing Thai is the text handed to the font helper, so the Thai font is selected
   × Thai text … > a cell containing Thai is measured and drawn in the Thai font, and the Latin cell after it is back in Helvetica
   ✓ Thai text … > a Latin-only table never selects the Thai font: every font call is Helvetica with a Latin sample
   × Thai text … > the measure pass > hands the real label and the real cell text to the font manager, not an empty sample

AssertionError: expected [] to deeply equal [ 'Cal. point', …(7) ]      ← the table drew nothing
AssertionError: expected +0 to be 10 // Object.is equality              ← 0 rows drawn, 10 expected
AssertionError: expected [] to deeply equal [ '0', '2', '5', '10', '15', …(5) ]
AssertionError: expected [] to include '19.9961'                         ← a Tension-only value, not drawn
AssertionError: expected [] to include '19.9959'                         ← a Compression-only value, not drawn
AssertionError: expected [] to have a length of 10 but got +0            ← measure returned 0 row heights
AssertionError: expected -Infinity to be greater than 0                  ← the full render drew no text at all
AssertionError: expected false to be true                                ← Thai never reached the font helper (×3)
 Test Files  1 failed (1)
      Tests  15 failed | 5 passed (20)
```

These are the right reasons: the record has `rows: []`, so the table is empty (the 50A finding), and Thai never reaches the font helper (empty sample).
The 5 that pass before the change are the guards that must keep passing: a template without directions renders as before (2), an unknown direction draws nothing, zero rows for an absent direction, and the Latin-only table never uses the Thai font. Every "draws nothing" case has a positive control in the same test (the same record does print when a direction is chosen), so none passes only because everything is empty.

**After Tasks 2–3:** **20 passed (20)**.

```
 ✓ src/services/pdf-renderers/__tests__/phase50bDirectionRecordTable.test.ts (20 tests) 81ms
 Test Files  1 passed (1)
      Tests  20 passed (20)
```

---

## 3. Files changed

Line numbers are of the files as they are now. `ElementPropertiesPanel.tsx` and `renderRecordTable.ts` had no uncommitted changes before this phase (their `git diff` is all this phase's); `types.ts` and `pdfTemplateRenderer.ts` already carried uncommitted changes from earlier phases, so their `git diff --stat` below mixes both and the line ranges here are the ones to trust.

| File | Lines | What and why |
|---|---|---|
| `src/modules/pdf-template-builder/types.ts` | 355–364 | `RecordTableElement.directionId?: string` with its doc comment. Task 2a. |
| `src/services/pdf-renderers/renderRecordTable.ts` | 105–139 | New exported `recordTableSource(element, record, template)` → `{ rows, conversionSnapshots }` (interface `RecordTableSource` at 106, function at 125). No directions in the pinned template → `record.rows` / `record.conversionSnapshots` unchanged. Directions → `record.directions[element.directionId]`; missing, or no id → empty rows. (`Object.hasOwn`, so an id like `constructor` cannot reach the object's prototype.) Task 2b. |
| same | 375–378, 385, 395 | `shrinkFontToFit` takes a callback that selects the font for each text just before it is measured. Task 3. |
| same | 540–558 | New exported `applyRecordTableFont(pdf, helpers, text, bold, size)`: one place that calls the font helper with the real text, family `'Helvetica'`. Task 3. |
| same | 611–670 | `computeRecordTableLayout`: header, cell and section natural widths and the three shrink passes pick the font per text (were 5 empty-sample calls). Task 3. |
| same | 702–715, 753–754 | `renderRecordTable` reads rows, slice and snapshots through `recordTableSource`; the layout is built over the source's full rows. Task 2b. |
| same | 782, 796, 817 (measure pass); 844, 884, 927 (draw pass) | Section band, column header and data cells: `applyRecordTableFont` with the text right before each is resolved/drawn (were 6 empty-sample calls; the three band-wide calls before the loops are gone). Task 3. |
| `src/services/pdfTemplateRenderer.ts` | 31 | Import line gains `recordTableSource, applyRecordTableFont` (see section 6, item 1). |
| same | 1296–1315 | `measureRecordTableHeights`: rows and snapshots come from the same `recordTableSource` (1302); the layout is built over them. Task 2c. |
| same | 1322–1367 | `measureRecordTableHeights`: font applied from the real text before section (1329), header (1342) and cell (1362) lines are resolved (were 3 empty-sample calls); rows measured are `source.rows` (1350). Tasks 2c, 3. |
| `src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx` | 1467–1470 | `templateDirections`, `directionIsListed` from the selected recorder template. Task 4. |
| same | 1623 | Changing the recorder template also sends `directionId: undefined`. Task 4. |
| same | 1631–1653 | "Direction" dropdown (`— choose a direction —`, one option per direction label, an extra "`<id>` (not in this template)" option when the stored id is no longer listed) and the amber note. Shown only when the selected template has directions. Task 4. |
| `src/services/pdf-renderers/__tests__/phase50bDirectionRecordTable.test.ts` | new, 20 tests | Task 1 gate. Full content below. |
| `src/modules/pdf-template-builder/components/__tests__/phase50bDirectionPicker.test.tsx` | new, 9 tests | Task 4 panel test. Full content below. |
| `docs/PHASE_50B_RESULT.md` | new | This file. |

`git diff --stat` for the four tracked files (mixed with earlier phases' changes in `types.ts` and `pdfTemplateRenderer.ts`):

```
 .../components/ElementPropertiesPanel.tsx          |  29 ++-
 src/modules/pdf-template-builder/types.ts          |  16 ++
 src/services/pdf-renderers/renderRecordTable.ts    | 128 +++++++++--
 src/services/pdfTemplateRenderer.ts                | 242 +++++++--------------
 4 files changed, 228 insertions(+), 187 deletions(-)
```

Checks on the edits: `grep "applyContentFont(pdf, ''"` finds nothing left in `renderRecordTable.ts` or `pdfTemplateRenderer.ts`. `renderRecordTable.ts` is CRLF in HEAD and still all-CRLF (940/940); the other three files are all-LF, as before.

No existing test was modified, skipped or weakened. No fixture was touched.

### New file 1 — `phase50bDirectionRecordTable.test.ts`

```ts
/**
 * phase50bDirectionRecordTable.test.ts
 *
 * Phase 50B Task 1 (gate): a record table prints ONE direction of a committed
 * record, and its text goes through the Thai font helper.
 *
 * The record is built the way commit stores it (calibrationRecordService.ts
 * evaluateDirectionsForCommit, :494-504): `rows: []`, and under
 * `directions[id]` the evaluated rows (every cell of evaluateMockup's result,
 * input and formula columns alike), `reportUnit`, the frozen UUC values, the
 * direction inputs, the summary and `conversionSnapshots`. The numbers come
 * from the 49I Force fixtures run through the real calculator, so the
 * expected text is the app's own stored value, and the first Tension point is
 * checked against the Excel fixture.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const hoisted = vi.hoisted(() => {
  const state = {
    page: 0,
    texts: [] as Array<{ s: string; page: number }>,
  };
  /**
   * A font-size-AWARE fake jsPDF that also remembers which font was active
   * whenever a width was measured, so a test can tell whether a text was
   * measured in the font that will draw it.
   */
  function makePdf() {
    let fontSize = 10;
    let font = 'helvetica';
    const widthLog: Array<{ s: string; font: string }> = [];
    return {
      __widthLog: widthLog,
      setFontSize: vi.fn((s: number) => { fontSize = s; }),
      getFontSize: () => fontSize,
      setFont: vi.fn((family: string) => { font = String(family).toLowerCase(); }),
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
      getTextWidth: (s: string) => {
        const str = String(s ?? '');
        widthLog.push({ s: str, font });
        return str.length * fontSize * 0.5;
      },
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
import {
  getRecordTableColumns,
  formatRecordValueForPdf,
  renderRecordTable,
} from '../renderRecordTable';
import { pdfTemplateRenderer } from '../../pdfTemplateRenderer';
import { pdfFontManager } from '../../pdfFontManager';
import { layoutTextToLines } from '../../pdfTextLayoutService';
import { recalculateRecord } from '../../recordRecalculation';
import { makeStandardKey } from '../../referenceStandardVariables';
import type { StandardsById } from '../../recorderTemplateMockup';
import { directionIds, directionInputIds, recordCheckboxIds } from '../../recorderTemplateValidation';
import { EXCEL } from '../../__tests__/fixtures/forceIso7500Excel';
import { FORCE_TEMPLATE } from '../../__tests__/fixtures/forceIso7500Template';
import type { PdfTemplate, RecordTableElement } from '../../../modules/pdf-template-builder/types';
import type {
  CalibrationRecord,
  RecordDirectionData,
  RecorderTemplate,
  RecordRow,
  RoundEnvironment,
} from '../../../types';
import type { RendererHelpers } from '../rendererHelpers';

const THAI = /[฀-๿]/;

// A full render registers the Thai font on the pdf first. Stub the download,
// as pdfTemplateRenderer.phase48b.test.ts does, so no test touches the network.
beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })) as any);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

// ── Helpers for renderRecordTable called directly ───────────────────────────

interface FontSampleCall { text: string; family: string | undefined }

/**
 * Mirrors what pdfFontManager.applyFont does for the pdf: Thai text selects
 * Sarabun, anything else the requested family. Every call is recorded, so a
 * test can read which text reached the font helper.
 */
function makeHelpers(calls: FontSampleCall[] = []): RendererHelpers {
  return {
    applyContentFont: (pdf, text, family, _style, size) => {
      calls.push({ text, family });
      pdf.setFont(THAI.test(text) ? 'Sarabun' : (family ?? 'helvetica'));
      pdf.setFontSize(size);
    },
    normalizePdfText: (t: string) => t,
    formatDate: (v: unknown) => String(v ?? ''),
    wrapTextForCell: (text, maxWidth, fontSize, pdf) => {
      const out: string[] = [];
      const paragraphs = String(text ?? '').split(/\r?\n/);
      paragraphs.forEach((p, i) => {
        out.push(...layoutTextToLines({ text: p, maxWidth, pdf, fontSize }));
        if (i < paragraphs.length - 1) out.push('');
      });
      return out.length > 0 ? out : [''];
    },
  };
}

function drawn(pdf: any): string[] {
  return (pdf.text as any).mock.calls.map((c: unknown[]) => String(c[0]));
}

// ── The committed Force record, from the 49I fixtures ───────────────────────

type DirectionName = keyof typeof EXCEL.directions;
const DIRECTION_NAMES = Object.keys(EXCEL.directions) as DirectionName[];
const DIRECTION_ID: Record<DirectionName, string> = { Tension: 'T', Compression: 'C' };
const TYPED_KEYS = ['PT', 'U1', 'S1', 'U2', 'S2', 'U3', 'S3', 'U3R', 'S3R'] as const;

function standardKey(name: string): string {
  const standard = EXCEL.standards[name as keyof typeof EXCEL.standards];
  return makeStandardKey(standard.equipmentId, standard.equation.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
}

const STANDARDS: StandardsById = Object.fromEntries(
  Object.entries(EXCEL.standards).map(([name, s]) => [
    standardKey(name),
    { coefficients: [s.C0, s.C1, s.C2, s.C3], outputUnit: s.outputUnit, constants: { k1: s.K1, k2: s.K2, k3: s.K3, k4: s.K4 } },
  ]),
);

function environment(): RoundEnvironment[] {
  const rounds: RoundEnvironment[] = [];
  DIRECTION_NAMES.forEach((name, d) => {
    const { start, end } = EXCEL.directions[name].temperatures_run1_run2_run3_run3prime;
    for (let run = 0; run < 4; run++) {
      const roundIndex = d * 8 + run * 2 + 1;
      rounds.push({ roundIndex, temperatureC: start[run] });
      rounds.push({ roundIndex: roundIndex + 1, temperatureC: end[run] });
    }
  });
  return rounds;
}

function ticks(): Record<string, boolean> {
  const values: Record<string, boolean> = {};
  for (const id of recordCheckboxIds(FORCE_TEMPLATE)) values[id] = true;
  return values;
}

/** One direction as commit freezes it (evaluateDirectionsForCommit :494-504, conversionSnapshots :1293-1301). */
function committedDirection(name: DirectionName): RecordDirectionData {
  const zeros = EXCEL.directions[name].residualZero;
  const rawRows: RecordRow[] = EXCEL.directions[name].rows.map(({ input }) => {
    const row: RecordRow = { M_STD: standardKey(input.STD) };
    for (const key of TYPED_KEYS) row[`M_${key}`] = input[key];
    return row;
  });
  const result = recalculateRecord(
    FORCE_TEMPLATE,
    rawRows,
    environment(),
    STANDARDS,
    EXCEL.job.reportUnit,
    { uucResolution: EXCEL.job.uucResolution, uucUnit: EXCEL.job.uucUnit },
    { checkboxIds: recordCheckboxIds(FORCE_TEMPLATE), values: ticks() },
    {
      directionIds: directionIds(FORCE_TEMPLATE),
      current: DIRECTION_ID[name],
      inputs: { ids: directionInputIds(FORCE_TEMPLATE), values: { Z1: String(zeros[0]), Z2: String(zeros[1]), Z3: String(zeros[2]) } },
    },
  );
  const rows = result.rowResults.map((cells) => {
    const row: RecordRow = {};
    for (const [key, cell] of Object.entries(cells)) {
      if (cell.error) throw new Error(`fixture ${name} ${key}: ${cell.error.message}`);
      row[key] = cell.value as string | number | null;
    }
    return row;
  });
  const summary: Record<string, string | number | null> = {};
  for (const [id, cell] of Object.entries(result.summary)) {
    if (cell.error) throw new Error(`fixture ${name} SUMMARY_${id}: ${cell.error.message}`);
    summary[id] = cell.value as string | number | null;
  }
  return {
    rows,
    reportUnit: 'kN',
    uucResolution: EXCEL.job.uucResolution,
    uucUnit: EXCEL.job.uucUnit,
    inputs: { Z1: String(zeros[0]), Z2: String(zeros[1]), Z3: String(zeros[2]) },
    summary,
    conversionSnapshots: {},
  } as RecordDirectionData;
}

const TENSION = committedDirection('Tension');
const COMPRESSION = committedDirection('Compression');

function committedRecord(directions: Record<string, RecordDirectionData>): CalibrationRecord {
  return {
    id: 'rec-50b',
    recordNumber: 'FRC-001',
    status: 'approved',
    rows: [],
    summary: {},
    directions,
    conversionSnapshots: {},
    columnUnits: {},
  } as unknown as CalibrationRecord;
}

const BOTH = committedRecord({ T: TENSION, C: COMPRESSION });
const TENSION_ONLY = committedRecord({ T: TENSION });

/** Wide enough that no cell is ever truncated, so the drawn text is the stored text. */
const TABLE_COLUMNS = ['M_PT', 'M_F1', 'M_F2', 'M_F3', 'M_QM', 'M_K', 'M_REPU', 'M_CLS'];

function forceElement(directionId: string | undefined, overrides: Partial<RecordTableElement> = {}): RecordTableElement {
  return {
    id: `rt-${directionId ?? 'none'}`,
    type: 'record-table',
    x: 20,
    y: 20,
    width: 900,
    recorderTemplateId: FORCE_TEMPLATE.id,
    sections: ['M'],
    columns: TABLE_COLUMNS,
    showSectionHeaders: false,
    ...(directionId !== undefined ? { directionId } : {}),
    ...overrides,
  } as RecordTableElement;
}

function forceJobData(record: CalibrationRecord) {
  return { record, recordTemplate: FORCE_TEMPLATE, conversionRules: [] };
}

/** Header cells first, then the body row by row — the order renderRecordTable draws them in. */
function drawForce(record: CalibrationRecord, element: RecordTableElement) {
  const pdf = hoisted.makePdf();
  renderRecordTable(pdf, element, forceJobData(record), undefined, makeHelpers());
  const texts = drawn(pdf);
  const columnCount = element.columns!.length;
  return { pdf, header: texts.slice(0, columnCount), body: texts.slice(columnCount) };
}

/** The text the renderer must draw for a stored cell: formatRecordValueForPdf of that cell. */
function expectedBody(direction: RecordDirectionData, element: RecordTableElement): string[] {
  const plans = getRecordTableColumns(element, FORCE_TEMPLATE, {});
  return direction.rows.flatMap((row) =>
    plans.map((plan) => formatRecordValueForPdf(row[plan.key], plan.column, { targetUnit: plan.unit, rules: [], snapshot: undefined })),
  );
}

function column(texts: string[], index: number, columnCount: number): string[] {
  return texts.filter((_, i) => i % columnCount === index);
}

// ── 1 and 2. One table per direction ────────────────────────────────────────

describe.each([
  ['T', 'Tension', TENSION, COMPRESSION],
  ['C', 'Compression', COMPRESSION, TENSION],
] as const)('direction %s (%s) — the table prints that direction\'s committed rows', (id, name, own, other) => {
  const element = forceElement(id);
  const ncols = TABLE_COLUMNS.length;

  it('draws, row by row in order, the formatted stored values of its own rows', () => {
    const { header, body } = drawForce(BOTH, element);
    expect(header).toEqual(getRecordTableColumns(element, FORCE_TEMPLATE, {}).map((c) => c.label));
    expect(body.length).toBe(own.rows.length * ncols);
    expect(body).toEqual(expectedBody(own, element));
  });

  it('draws exactly as many rows as the direction holds', () => {
    const { body } = drawForce(BOTH, element);
    expect(body.length / ncols).toBe(EXCEL.directions[name].rows.length);
  });

  it('the Cal. point column is the Excel fixture\'s points, first row first', () => {
    const { body } = drawForce(BOTH, element);
    const points = column(body, 0, ncols);
    expect(points).toEqual(EXCEL.directions[name].rows.map((r) => String(r.input.PT)));
    expect(points[0]).toBe(String(EXCEL.directions[name].rows[0].input.PT));
    expect(points[1]).toBe(String(EXCEL.directions[name].rows[1].input.PT));
  });

  it('draws nothing that exists only in the other direction', () => {
    const plans = getRecordTableColumns(element, FORCE_TEMPLATE, {});
    const f1 = plans.findIndex((p) => p.key === 'M_F1');
    const ownF1 = column(expectedBody(own, element), f1, ncols);
    const otherF1 = column(expectedBody(other, element), f1, ncols);
    // A reference force that appears in this direction and not in the other:
    // both directions share the same 10 cal points but use different standards.
    const onlyOwn = ownF1.filter((t) => !otherF1.includes(t));
    const onlyOther = otherF1.filter((t) => !ownF1.includes(t));
    expect(onlyOwn.length).toBeGreaterThan(0);
    expect(onlyOther.length).toBeGreaterThan(0);

    const { body } = drawForce(BOTH, element);
    for (const text of onlyOwn) expect(body).toContain(text);
    for (const text of onlyOther) expect(body).not.toContain(text);
  });
});

// ── 3 and 4. Absent or unchosen: nothing printed ────────────────────────────

describe('a direction that is absent or not chosen prints nothing', () => {
  it('a record whose `directions` holds only T: the T element draws, the C element draws nothing (no header, no grid)', () => {
    const t = drawForce(TENSION_ONLY, forceElement('T'));
    expect(t.body.length).toBeGreaterThan(0); // control: the same record does print T

    const pdf = hoisted.makePdf();
    renderRecordTable(pdf, forceElement('C'), forceJobData(TENSION_ONLY), undefined, makeHelpers());
    expect(pdf.text).not.toHaveBeenCalled();
    expect(pdf.rect).not.toHaveBeenCalled();
  });

  it('a template with directions and an element with NO direction chosen draws nothing', () => {
    const control = drawForce(BOTH, forceElement('T'));
    expect(control.body.length).toBeGreaterThan(0); // control: choosing one prints

    const pdf = hoisted.makePdf();
    renderRecordTable(pdf, forceElement(undefined), forceJobData(BOTH), undefined, makeHelpers());
    expect(pdf.text).not.toHaveBeenCalled();
    expect(pdf.rect).not.toHaveBeenCalled();
  });

  it('a direction id the template does not have draws nothing', () => {
    const pdf = hoisted.makePdf();
    renderRecordTable(pdf, forceElement('X'), forceJobData(BOTH), undefined, makeHelpers());
    expect(pdf.text).not.toHaveBeenCalled();
  });
});

// ── 5. Measure reads the same rows as draw ──────────────────────────────────

describe('measureRecordTableHeights and the plan read the chosen direction', () => {
  const measure = (element: RecordTableElement, record: CalibrationRecord) =>
    (pdfTemplateRenderer as any).measureRecordTableHeights(new (jsPDF as any)(), element, forceJobData(record));

  it('returns one row height per row of the chosen direction', () => {
    const t = measure(forceElement('T'), BOTH);
    const c = measure(forceElement('C'), BOTH);
    expect(t.rowHeights).toHaveLength(TENSION.rows.length);
    expect(c.rowHeights).toHaveLength(COMPRESSION.rows.length);
    expect(t.rowHeights.every((h: number) => h >= 18)).toBe(true);
  });

  it('returns zero rows for an absent direction, and for no direction chosen', () => {
    expect(measure(forceElement('C'), TENSION_ONLY).rowHeights).toHaveLength(0);
    expect(measure(forceElement(undefined), BOTH).rowHeights).toHaveLength(0);
  });

  it('a full render paginates the chosen direction\'s rows, every one drawn once and in order', async () => {
    hoisted.state.page = 0;
    hoisted.state.texts = [];
    const element = forceElement('T', { id: 'rt-pages', columns: ['M_PT'], height: 100, paginationMode: 'dynamic' } as any);
    const pdfTemplate = {
      name: 'Phase 50B',
      description: '',
      pageSize: 'A4',
      pages: [{ id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements: [element] }],
      elements: [],
    } as unknown as PdfTemplate;

    await pdfTemplateRenderer.renderTemplateWithContext(pdfTemplate, forceJobData(BOTH) as any);

    const pointTexts = hoisted.state.texts.filter((t) => t.s !== 'Cal. point');
    expect(Math.max(...hoisted.state.texts.map((t) => t.page))).toBeGreaterThan(0); // it did split
    expect(pointTexts.map((t) => t.s)).toEqual(EXCEL.directions.Tension.rows.map((r) => String(r.input.PT)));
  });
});

// ── 6. A template WITHOUT directions renders as before ──────────────────────

function plainTemplate(overrides: Partial<{ calLabel: string }> = {}): RecorderTemplate {
  return {
    id: 'tpl1',
    name: 'UTM',
    equipmentTypeId: 'eqtype1',
    roundCount: 3,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['UTM'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [
      {
        id: 'CAL', label: 'Calibration', order: 0,
        columns: [
          { id: 'R1', label: overrides.calLabel ?? 'Round 1', order: 0, type: 'number' },
          { id: 'R2', label: 'Round 2', order: 1, type: 'number' },
        ],
      },
      { id: 'NOTE', label: 'Notes', order: 1, columns: [{ id: 'REM', label: 'Remark', order: 0, type: 'text' }] },
    ],
    summaryFields: [],
    customFunctions: [],
    status: 'active',
    version: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u1',
    updatedBy: 'u1',
  } as RecorderTemplate;
}

describe('a template WITHOUT directions renders exactly as before', () => {
  const record = {
    id: 'rec1',
    rows: [
      { CAL_R1: 1, CAL_R2: 2, NOTE_REM: 'first' },
      { CAL_R1: 3, CAL_R2: 4, NOTE_REM: 'second' },
    ],
    conversionSnapshots: {},
    columnUnits: {},
  } as unknown as CalibrationRecord;
  const base = { id: 'rt', type: 'record-table', x: 0, y: 0, width: 500 };

  function run(element: RecordTableElement) {
    const pdf = hoisted.makePdf();
    renderRecordTable(pdf, element, { record, recordTemplate: plainTemplate(), conversionRules: [] }, undefined, makeHelpers());
    return { texts: drawn(pdf), rects: (pdf.rect as any).mock.calls };
  }

  it('draws record.rows, with or without a direction id on the element', () => {
    const without = run(base as RecordTableElement);
    const withId = run({ ...base, directionId: 'T' } as RecordTableElement);
    expect(without.texts).toEqual(['Calibration', 'Notes', 'Round 1', 'Round 2', 'Remark', '1', '2', 'first', '3', '4', 'second']);
    expect(withId.texts).toEqual(without.texts);
    expect(withId.rects).toEqual(without.rects);
  });

  it('measures record.rows, with or without a direction id on the element', () => {
    const measure = (element: RecordTableElement) =>
      (pdfTemplateRenderer as any).measureRecordTableHeights(new (jsPDF as any)(), element, { record, recordTemplate: plainTemplate(), conversionRules: [] });
    const without = measure(base as RecordTableElement);
    expect(without.rowHeights).toHaveLength(2);
    expect(measure({ ...base, directionId: 'T' } as RecordTableElement)).toEqual(without);
  });
});

// ── 7. Thai through the font helper ─────────────────────────────────────────

describe('Thai text in the record table reaches the font helper', () => {
  const THAI_LABEL = 'จุดสอบเทียบ';
  const THAI_CELL = 'ทดสอบผ่าน';
  const base = { id: 'rt', type: 'record-table', x: 0, y: 0, width: 600 } as RecordTableElement;

  function thaiRecord(): CalibrationRecord {
    return {
      id: 'rec-thai',
      rows: [{ CAL_R1: 1, CAL_R2: 2, NOTE_REM: THAI_CELL }, { CAL_R1: 3, CAL_R2: 4, NOTE_REM: 'plain' }],
      conversionSnapshots: {},
      columnUnits: {},
    } as unknown as CalibrationRecord;
  }

  it('a column label containing Thai is the text handed to the font helper, so the Thai font is selected', () => {
    const calls: FontSampleCall[] = [];
    const pdf = hoisted.makePdf();
    renderRecordTable(pdf, base, { record: thaiRecord(), recordTemplate: plainTemplate({ calLabel: THAI_LABEL }), conversionRules: [] }, undefined, makeHelpers(calls));

    expect(calls.some((c) => c.text.includes(THAI_LABEL))).toBe(true);
    // And the pdf really was in the Thai font when that label was measured.
    const widths = (pdf.__widthLog as Array<{ s: string; font: string }>).filter((w) => THAI.test(w.s));
    expect(widths.length).toBeGreaterThan(0);
    expect(widths.every((w) => w.font === 'sarabun')).toBe(true);
  });

  it('a cell containing Thai is measured and drawn in the Thai font, and the Latin cell after it is back in Helvetica', () => {
    const pdf = hoisted.makePdf();
    renderRecordTable(pdf, base, { record: thaiRecord(), recordTemplate: plainTemplate(), conversionRules: [] }, undefined, makeHelpers());

    const log = pdf.__widthLog as Array<{ s: string; font: string }>;
    const thai = log.filter((w) => THAI.test(w.s));
    expect(thai.length).toBeGreaterThan(0);
    expect(thai.every((w) => w.font === 'sarabun')).toBe(true);
    const latin = log.filter((w) => w.s.length > 0 && !THAI.test(w.s));
    expect(latin.length).toBeGreaterThan(0);
    expect(latin.every((w) => w.font === 'helvetica')).toBe(true);
  });

  it('a Latin-only table never selects the Thai font: every font call is Helvetica with a Latin sample', () => {
    const calls: FontSampleCall[] = [];
    const pdf = hoisted.makePdf();
    const latinRecord = { id: 'r', rows: [{ CAL_R1: 1, CAL_R2: 2, NOTE_REM: 'plain' }], conversionSnapshots: {}, columnUnits: {} } as unknown as CalibrationRecord;
    renderRecordTable(pdf, base, { record: latinRecord, recordTemplate: plainTemplate(), conversionRules: [] }, undefined, makeHelpers(calls));

    expect(calls.length).toBeGreaterThan(0);
    expect(calls.every((c) => c.family === 'Helvetica' && !THAI.test(c.text))).toBe(true);
    expect((pdf.__widthLog as Array<{ s: string; font: string }>).every((w) => w.font === 'helvetica')).toBe(true);
  });

  describe('the measure pass', () => {
    let applyFont: ReturnType<typeof vi.spyOn>;
    const samples: string[] = [];
    beforeEach(() => {
      samples.length = 0;
      applyFont = vi.spyOn(pdfFontManager, 'applyFont').mockImplementation((pdf: any, params: any) => {
        samples.push(params.textSample);
        pdf.setFont(THAI.test(params.textSample) ? 'Sarabun' : 'helvetica');
        return { family: 'x', style: 'normal', usedThaiFont: false, containsThai: false, registeredForCurrentPdf: true } as any;
      });
    });
    afterEach(() => applyFont.mockRestore());

    it('hands the real label and the real cell text to the font manager, not an empty sample', () => {
      const pdf = new (jsPDF as any)();
      (pdfTemplateRenderer as any).measureRecordTableHeights(
        pdf, base, { record: thaiRecord(), recordTemplate: plainTemplate({ calLabel: THAI_LABEL }), conversionRules: [] },
      );
      expect(samples.some((s) => s.includes(THAI_LABEL))).toBe(true);
      expect(samples.some((s) => s.includes(THAI_CELL))).toBe(true);
      const widths = (pdf.__widthLog as Array<{ s: string; font: string }>).filter((w) => THAI.test(w.s));
      expect(widths.length).toBeGreaterThan(0);
      expect(widths.every((w) => w.font === 'sarabun')).toBe(true);
    });
  });
});
```

### New file 2 — `phase50bDirectionPicker.test.tsx`

```tsx
/** @vitest-environment jsdom */
/**
 * Phase 50B Task 4 — the record-table panel's Direction dropdown.
 *
 * A recorder template with directions (Tension / Compression…) keeps each
 * direction's points apart, so a record-table element has to say which one it
 * prints (`directionId`). Same setup as ElementPropertiesPanel.test.tsx: the
 * recorder template list is mocked, the panel is rendered on its own.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import type { RecorderTemplate } from '../../../../types';
import type { RecordTableElement } from '../../types';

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

const NOTE = 'Pick a direction — this table prints nothing until one is chosen.';

function template(id: string, name: string, overrides: Partial<RecorderTemplate> = {}): RecorderTemplate {
  return {
    id,
    name,
    equipmentTypeId: 'eqtype1',
    roundCount: 2,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['UTM'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [
      {
        id: 'CAL', label: 'Calibration', order: 0,
        columns: [{ id: 'R1', label: 'Round 1', order: 0, type: 'number' }],
      },
    ],
    summaryFields: [],
    customFunctions: [],
    status: 'active',
    version: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u1',
    updatedBy: 'u1',
    ...overrides,
  } as RecorderTemplate;
}

const WITH_DIRECTIONS = template('force', 'Force ISO 7500-1', {
  directions: [
    { id: 'T', label: 'Tension', enabledBy: 'TENS' },
    { id: 'C', label: 'Compression', enabledBy: 'COMP' },
  ],
});
const WITHOUT_DIRECTIONS = template('utm', 'UTM');

function element(overrides: Partial<RecordTableElement> = {}): RecordTableElement {
  return {
    id: 'rt1',
    type: 'record-table',
    x: 0,
    y: 0,
    width: 400,
    recorderTemplateId: 'force',
    ...overrides,
  } as RecordTableElement;
}

async function renderPanel(el: RecordTableElement) {
  hoisted.getAllTemplates.mockResolvedValue([WITH_DIRECTIONS, WITHOUT_DIRECTIONS]);
  const onUpdate = vi.fn();
  render(<ElementPropertiesPanel element={el} onUpdate={onUpdate} />);
  // The panel shows "Refreshing…" while the recorder template list loads.
  await waitFor(() => expect(screen.getByText('Refresh list')).toBeTruthy());
  return onUpdate;
}

/** The Direction dropdown, found through its label. */
function directionSelect(): HTMLSelectElement {
  return screen.getByText('Direction').parentElement!.querySelector('select') as HTMLSelectElement;
}

function templateSelect(): HTMLSelectElement {
  return screen.getByText('— Select a recorder template —').closest('select') as HTMLSelectElement;
}

describe('ElementPropertiesPanel — record-table Direction dropdown (Phase 50B)', () => {
  it('a template with directions shows a Direction dropdown: "— choose a direction —", then one option per direction label', async () => {
    await renderPanel(element());
    const options = Array.from(directionSelect().options).map((o) => ({ value: o.value, text: o.text }));
    expect(options).toEqual([
      { value: '', text: '— choose a direction —' },
      { value: 'T', text: 'Tension' },
      { value: 'C', text: 'Compression' },
    ]);
  });

  it('with none chosen, shows the amber note', async () => {
    await renderPanel(element());
    const note = screen.getByText(NOTE);
    expect(note.className).toContain('amber');
    expect(directionSelect().value).toBe('');
  });

  it('choosing a direction writes its id to the element', async () => {
    const onUpdate = await renderPanel(element());
    fireEvent.change(directionSelect(), { target: { value: 'C' } });
    expect(onUpdate).toHaveBeenCalledWith({ directionId: 'C' });
  });

  it('with a direction chosen, shows it selected and no amber note', async () => {
    await renderPanel(element({ directionId: 'T' }));
    expect(directionSelect().value).toBe('T');
    expect(screen.queryByText(NOTE)).toBeNull();
  });

  it('going back to "— choose a direction —" clears the id', async () => {
    const onUpdate = await renderPanel(element({ directionId: 'T' }));
    fireEvent.change(directionSelect(), { target: { value: '' } });
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(Object.keys(onUpdate.mock.calls[0][0])).toEqual(['directionId']);
    expect(onUpdate.mock.calls[0][0].directionId).toBeUndefined();
  });

  it('changing the recorder template also clears directionId', async () => {
    const onUpdate = await renderPanel(element({ directionId: 'T' }));
    fireEvent.change(templateSelect(), { target: { value: 'utm' } });
    expect(onUpdate).toHaveBeenCalledTimes(1);
    const update = onUpdate.mock.calls[0][0];
    // The key must be PRESENT (set to undefined), or the old id would survive the merge.
    expect(Object.keys(update).sort()).toEqual(['columns', 'directionId', 'recorderTemplateId', 'sections']);
    expect(update.recorderTemplateId).toBe('utm');
    expect(update.directionId).toBeUndefined();
  });

  it('a template WITHOUT directions shows no Direction dropdown and no note', async () => {
    await renderPanel(element({ recorderTemplateId: 'utm' }));
    expect(screen.queryByText('Direction')).toBeNull();
    expect(screen.queryByText(NOTE)).toBeNull();
  });

  it('no recorder template chosen shows no Direction dropdown', async () => {
    await renderPanel(element({ recorderTemplateId: undefined }));
    expect(screen.queryByText('Direction')).toBeNull();
    expect(screen.queryByText(NOTE)).toBeNull();
  });

  it('a stored id the template no longer lists stays visible and selected, instead of the panel silently showing "choose"', async () => {
    await renderPanel(element({ directionId: 'GONE' }));
    expect(directionSelect().value).toBe('GONE');
    expect(Array.from(directionSelect().options).map((o) => o.text)).toContain('GONE (not in this template)');
    expect(screen.queryByText(NOTE)).toBeNull();
  });
});
```

---

## 4. After the change

**`npm test`:** Test Files **171 passed (171)**; Tests **3115 passed (3115)**; duration 50.70 s. No `FAIL`.
= baseline 169 files / 3086 tests **+ 2 files / + 29 tests** (20 + 9), 0 failures. Every old test passes unchanged, including the byte-for-byte checks in `renderRecordTable.test.ts` and the record-table tests in `pdfTemplateRenderer.test.ts`.

**`npx tsc --noEmit`:** 0 errors (baseline 0).

One run in between failed: my own full-render test timed out at 5 s in the full suite (4 s alone). Cause: it did not stub `fetch`, so the renderer tried to download the Thai font over the network. Fixed by stubbing `fetch` exactly as `pdfTemplateRenderer.phase48b.test.ts` does; the file now runs in 81 ms and the full suite is green. No source change was involved.

---

## 5. How the owner checks Task 4 on screen

Needs a recorder template with directions in the app (the Force template typed from the 49I guide). Labels below were read from the code; I did not open the screen.

1. Sign in, open **Settings** → the **PDF Templates** card (under "Documents & Certificates").
2. In the manager, click **+ New Template** (or open an existing template).
3. In the builder, open the **Add** tab → group **Calibration Record** → **Record Table**. Click the table on the page so the right-hand panel says **Record Table Properties**.
4. Scroll to **Record Template (for column selection)**. In **Preview columns from**, choose the Force template.
5. Expect: a **Direction** dropdown appears under it with `— choose a direction —`, `Tension`, `Compression`, and an amber note: *Pick a direction — this table prints nothing until one is chosen.*
6. Choose **Tension**: the amber note disappears.
7. Change **Preview columns from** to a template without directions (or to "— Select a recorder template —"): the Direction dropdown disappears. Change back to the Force template: the dropdown is back showing `— choose a direction —` (the old choice was cleared).

Not covered by this check, and needing a committed record: that the table then prints the Tension rows. That is covered by the tests only (mock jsPDF). **UNVERIFIED on a real PDF**; verify by printing a committed Force record through a template that has one Record Table set to Tension and one set to Compression. Real records exist only as an admin test record, and a commit takes a real certificate number, so I did not do this.

---

## 6. Things in the prompt that proved wrong, imprecise, or worth knowing

1. **"Touch ONLY … `pdfTemplateRenderer.ts` (only `measureRecordTableHeights` and nothing else)."** Task 2c needs the same helper inside `measureRecordTableHeights`, and importing it means editing the file's import line (line 31). That one line is the only edit outside the function. Needed; flagging it.
2. **Task 1 "pick a value that exists in only one direction".** Both directions use the same ten cal points (0, 2, 5, 10, 15, 20, 25, 30, 40, 50), so no Cal. point is unique to one direction, and "the first Tension point" is **0** (a zero row). The unique values are the reference forces: `M_F1` is `19.9961` in Tension and `19.9959` in Compression (different standards). The test uses `M_F1` for the exclusivity check and checks the whole Cal. point column against the Excel fixture's points (first two rows asserted by name).
3. **Prompt line references were all correct** (`:620`, `:630-631`, `:638-639`, `:676-678`, the eleven font calls in `renderRecordTable.ts`, `:1304/1305/1343`, the three in the measure function, panel `:1464-1466` and `:1618-1619`, fixtures `:73-74`).
4. **Thai scope.** "Thai typed in Jobs must print correctly" is met inside the record table only for what the table draws: column labels, section labels and text cells. A Force results table is numbers, so it has no Thai unless an author types Thai into a column label. Customer name/address are not record-table content; they print through text elements, which already worked (50A f).
5. **Behaviour change to know.** Thai in a record-table label or cell now goes through the Thai font, and if the Thai font cannot be loaded the render **throws** "Thai font could not be loaded…" (the same rule text elements already follow) instead of silently drawing garbage as before.
6. **Header units were not touched** (prompt constraint). The table's unit in a header still comes from `record.columnUnits`, not from `directions[id].reportUnit`; the Force fixture's columns carry no unit, so the headers print without one. Per-column decimals (the Force table prints "at most 4 decimals, no trailing zeros", e.g. `5` where Excel prints `5.00`) are also unchanged. Both are for a later phase.
7. **What the tests cannot show.** They use a fake jsPDF whose width is `characters × size × 0.5`. They prove that each text is measured and drawn after the font was selected from that same text, and that measure, plan and draw read the same rows. They do not prove how a real Sarabun glyph looks, nor that Latin widths are bit-identical on a real jsPDF. For Latin text the change repeats the same `setFont(helvetica, style)` / `setFontSize` per text instead of once per band; I expect that to be idempotent on a real jsPDF but did not run one. Verify by printing any existing certificate with a record table before/after and comparing the pages.
8. **Not done, by instruction:** hiding a whole page when a direction is absent (50D); watermark and status rules; the 20-point cap per direction (no code limit exists; the Excel has room for 20); unit/decimals/conversion changes.
9. **Nothing was in the prompt that blocked the work**; no stop condition was hit.

---

## 7. `git status`

213 lines at the start (`git status --short`), 218 now. The difference is exactly this phase:

```
 M src/services/pdf-renderers/renderRecordTable.ts                                   (was clean; now modified)
 M src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx            (was clean; now modified)
 M src/modules/pdf-template-builder/types.ts                                         (already modified; more changes)
 M src/services/pdfTemplateRenderer.ts                                               (already modified; more changes)
?? src/services/pdf-renderers/__tests__/phase50bDirectionRecordTable.test.ts         (new)
?? src/modules/pdf-template-builder/components/__tests__/phase50bDirectionPicker.test.tsx  (new)
?? docs/PHASE_50B_RESULT.md                                                          (new)
```

"Was clean" for the two files is inferred from their `git diff --numstat` being only this phase's edits (28/1 and 104/24), because I did not save a per-file status snapshot at the start. The initial status shown to me was truncated. **UNVERIFIED** by snapshot; the 213 → 217 (+4 before this file) count is consistent with it.
Everything else is untouched. No commit, stash, branch switch or cloud copy. The gitignored `test-results/vitest-report.json` is rewritten by `npm test`, as always.
