# Phase 50D2 Result — certificate sentences: filled per direction, frozen at commit, Approve blocked by a marker

Dates: 2026-10-13 (Tasks 1–3, stopped — see `PHASE_50D2_RESULT_STOPPED.md`, kept as it is) and
2026-10-14 (correction `PHASE_50D2_CORRECTION_TEXTS_FIELD.md`: Option B, then Task 4).
Everything is uncommitted. Nothing was committed, stashed, deployed or written to Firestore; the dev
server was not started.

**Outcome:** full suite **178 files / 3266 tests pass, 0 failures**; `tsc --noEmit` **0**. The 49G
byte-identical guard (`phase49gSummaryInRowFormulas.test.ts`) passes **unedited** (MD5
`09c86bd742daa2955932c5e020ba5d99`, the same as before 50D2 started). No existing test was edited.

## 1. Pre-work (2026-10-14) and baseline
- `git branch`: `feature/trace-ui` (also feature/analysis-module, feature/calculation-trace,
  feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145,
  recovery/20251128-115142)
- `git worktree list`: one worktree, `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]`
- `git status`: 243 entries — the STOPPED state plus `docs/PHASE_50D2_CORRECTION_TEXTS_FIELD.md`.
- node processes (full paths): only the PDF viewer helper —
  24272 / 24756 `"C:\Program Files\nodejs\\node.exe" "C:\Program Files\nodejs\\node_modules\npm\bin\npx-cli.js" -y @modelcontextprotocol/server-pdf --stdio`,
  21276 / 2820 `node "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\.bin\..\@modelcontextprotocol\server-pdf\dist\index.js" --stdio`.
  **No dev server is running** today (yesterday's Vite ran from
  `C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js`). Nothing runs from
  `C:\Users\seela\Desktop\LIMS-New\LIMS-New-Backup`.
- Every file edited this session was copied to the session temp folder first.
- **Baseline:** 1 file / 4 tests failing, all four in `phase49gSummaryInRowFormulas.test.ts`
  (3251 passed of 3255, 177 files); `tsc` 0. Exactly the expected STOPPED state.

## 2. Part 1 — Option B (the code change in full)
`src/services/recorderTemplateMockup.ts`:
```ts
  /**
   * Phase 50D2 — every report TEXT block, filled, keyed by block id: its text
   * with each `{…}` replaced by a value or an `[unresolved: …]` marker, and
   * the expressions that became markers. Absent for a template with no text
   * block, so its result is exactly what it was before 50D2 (D7; the 49G
   * byte-identical guard checks this).
   */
  texts?: Record<string, InterpolationResult>;
…
  const textBlocks = (template.reportBlocks ?? []).filter((block) => block.kind === 'text');
  const textResults: Record<string, InterpolationResult> = {};
  for (const block of textBlocks) {
    textResults[block.id] = interpolateBlockText(block.text ?? '', (expression) => …);   // unchanged
  }

  return {
    rows: rowResults,
    summary: summaryResults,
    blocks: blockResults,
    ...(textBlocks.length > 0 ? { texts: textResults } : {}),
  };
```
`src/services/calibrationRecordService.ts:430` — the one reader, used by commit AND the draft preview
(both go through `evaluateForCommit`):
```ts
  return Object.fromEntries(Object.entries(texts ?? {}).map(([blockId, filled]) => [blockId, filled.text]));
```
`src/services/__tests__/phase50d2CertificateText.test.ts:369-372` (my own new file):
```ts
  it('a template with no text block has no texts at all (D7: the result is as before 50D2)', () => {
    …
    expect(result.texts).toBeUndefined();
    expect('texts' in result).toBe(false);
  });
```
**Suite after Part 1:** 177 files / 3255 tests passed, 0 failed; `tsc` 0 — the same as the Option B
trial.

## 3. Part 2 — Task 4 (screens)

| File | Lines now | Why |
|---|---|---|
| `src/pages/RecordEntryPage.tsx` | 29, 31, 131–172, 877–898, 1534–1552, 1617–1618, 1625–1628 | import `unresolvedTextReason` and the marker helpers; `CertificateTextLine` + `orderedReportText`; reason and boxes; the box; the Approve gate |
| `src/pages/RecorderTemplateBuilderPage.tsx` | 1892, 1904–1905 | label and hint (inside :1885-1910 only) |
| `src/modules/recorder/components/TestDataRecordPreview.tsx` | 17–19, 44, 68–69, 116–146, 362–432, 555–556, 726–728 | header line; imports; `CertificateTextLine`; the button, handler and list; placed below the panels / below the grid |
| `src/pages/__tests__/phase50d2CertificateTextScreens.test.tsx` (new) | 1–470 | the screen tests |

**Where things are**
- **"Certificate text" box** — `RecordEntryPage.tsx:1540` (`data-testid="certificate-text"`), right
  above the row of lifecycle buttons (Commit / Review / Approve / Create Revision / Print), so the
  approver reads the sentences just before Approve. Shown for a committed, reviewed, approved or
  superseded record that has any `reportText`. One bordered box per committed direction in template
  order, heading = direction label (`certificate-text-T`, …); without directions one box
  (`certificate-text-record`) with no heading. One sentence per line in the template's text-block
  order; the block id in small grey (`font-mono text-[10px] text-gray-400`) before it; a marker is
  `text-red-700 font-semibold`, never grey. Read-only: no input anywhere.
- **Approve reason** — `RecordEntryPage.tsx:1617-1628`. `certificateTextReason =
  unresolvedTextReason(record, directionLabels)` (labels from the pinned template) is computed at
  :877-881. The button is disabled when either `approveGateReason` or it is set; its title is both,
  permission first. Under the button: the permission reason (grey, unchanged), then the refusal in red
  (`text-xs text-red-700 whitespace-pre-line`, `data-testid="approve-text-reason"`). It is the exact
  text `approveRecord` throws.
- **"Show certificate text" button** — `TestDataRecordPreview.tsx:420` (section built at :362-432),
  rendered below the direction panels (:556) or, without directions, below the grid and its Add/Delete
  row (:728). Only when the template has a text block. On click it fills each TICKED direction from the
  same rows (`latestDirections()` → each panel's `getLatestRows()`), env (`environmentToEnvMap` with the
  direction's id and input boxes), UUC values (`effectiveDirectionUuc`) and standards that the panel's
  View calculation uses, with DIR_NAME = label, DIR_UNIT = the direction's reporting unit, UUC_UNIT =
  the effective unit; without directions the page grid's rows and the same env as its View calculation,
  DIR_UNIT = the reporting unit, UUC_UNIT = the "Job item (for testing)" Unit box. Nothing is saved
  (test: no Firestore write function is called).

**Builder text as it now reads** (`RecorderTemplateBuilderPage.tsx`):
- :1892 — `Default text — filled in from the record at commit; it cannot be edited on a record`
- :1903-1905 — `Placeholders go in braces and use the same formula language, e.g. {SUMMARY_MAXDEV} or {FIXED(SUMMARY_FN, 0)} {DIR_UNIT}.`

The marker-splitting component is copied in the two screens (as TestDataRecordPreview already copies
the record page's grid); it finds markers only with `findUnresolvedMarkers` / `unresolvedMarker`, so it
recognises exactly what the Approve gate does.

**Screen tests (11, all pass)** — record page: a committed record shows the stored text per
direction (heading, grey block id); the marker is bold red; without directions one box, no heading; a
draft shows no box; Approve disabled with the refusal in red; without permission the permission reason
comes first; with no marker Approve is enabled. Test Data: no button without a text block; the owner
check's step 3 gives `Tension: 50 kN, r = 0.01 N` and writes nothing; step 4's line ends in a bold red
`[unresolved: FIXED(1 / 0, 2)]`; without directions the list sits below the grid.

## 4. Part 3 — Housekeeping
The docs root holds only `FORMULA_REFERENCE.md`, `PHASE_50_STATUS.md` and the PHASE_50D2 files.
Nothing was moved.

## 5. Tests and tsc after
| When | Files | Tests | tsc |
|---|---|---|---|
| Before 50D2 (2026-10-13) | 176 | 3192 passed | 0 |
| STOPPED state (baseline today) | 176 passed, 1 failed | 3251 passed, 4 failed (49G) | 0 |
| After Part 1 | 177 passed | 3255 passed | 0 |
| **After Part 2 (final)** | **178 passed** | **3266 passed, 0 failed** | **0** |

No existing test was edited: the only test files written in Phase 50D2 are the two new ones (git
shows them as new, `??`). The isolation guards pass unedited: `blockContextIsolation.test.ts` (40),
`standardNamespaceIsolation.test.ts` (20), `recordColumnUnit.test.ts`, `columnConversionIsolation.test.ts`,
`security.test.ts`, and the screen files `phase49jTestDataRecordPreview.test.tsx` (10) and
`phase49f2RecordEntryDirections.test.tsx` (10).

Engine results from Tasks 1–3 still hold (gate 63/63): the Force Tension sentence
`Tension: r = 0.01 N; FN = 50 kN; f0 = 0.0600 %; residual = 0.02 N; v measured`, residual by hand
(0.02 + 0.02 + 0.03) / 3 = 0.0233… → FIXED to DECIMALS(0.01) = 2 decimals → **0.02**; a marker commits
but blocks Approve; a template with no text block commits a byte-identical document (SHA-256 recorded
on the pre-50D2 code). Details of the engine, the flag and where it is read: `PHASE_50D2_RESULT_STOPPED.md`.

## 6. What the owner sees (the owner check, corrected)
Admin; **do not commit a complete record**; **do not press Save or Publish** during this check.
1. Recorder Templates → open Force ISO 7500-1 → **Report Blocks** tab → **"+ Add text block"** (the
   button is not called "+ text"). The new block has an empty id: type ID `TXT`. In "Default text"
   (label now: "filled in from the record at commit; it cannot be edited on a record") type:
   `{DIR_NAME}: {NUMTEXT(SUMMARY_FN)} {DIR_UNIT}, r = {NUMTEXT(UUC_RES)} {UUC_UNIT}`
2. Press Verify: no issue about TXT.
3. **Test Data** tab → "Test with sample data" → Show. Fill as in the 49I check: Job item Resolution
   `0.01`, Unit `N`; tick "Customer requested reverse run 3′" and "Tension performed"; the 8 Tension
   temperatures; in the Tension panel reporting unit `kN`, Zero after Run 1–3 = 0.02, 0.02, 0.03; the
   2 kN and 50 kN rows. Below the Tension panel press **"Show certificate text"**. You should see a box
   headed "Tension" with the line `TXT  Tension: 50 kN, r = 0.01 N` (TXT small and grey).
4. Go back to Report Blocks and add ` {FIXED(1 / 0, 2)}` at the end of the text. Open Test Data again,
   type the inputs again (the tab forgets them when you leave it), and press "Show certificate text":
   the line ends with a bold red `[unresolved: FIXED(1 / 0, 2)]`.
5. Leave the page without saving. If it saved by itself, delete the TXT block and save once, so the
   template is back as it was.

On a real record (later, once a template with a text block is published): after Commit, the record
page shows "Certificate text" above the buttons; when reviewed, a sentence with a red marker keeps
Approve greyed out with the red reason under it.

## 7. What in the correction file proved wrong
1. Owner check step 1: the button reads **"+ Add text block"** (`RecorderTemplateBuilderPage.tsx:1820`),
   not "+ text", and the new block starts with an empty id. Corrected in §6.
2. "Where commit and the draft preview read it: `texts ?? {}`" — there is one reader, `frozenReportText`
   (:430), shared by both through `evaluateForCommit`, so one `?? {}` covers both.
3. "Expected 177 files / 3255 tests" is right for Part 1; after Part 2's new file the final totals are
   178 / 3266.
4. Not verifiable from here: whether the Force ISO 7500-1 template in Firestore matches the fixture
   (the check's FN 50 and r = 0.01 N assume the 49I guide's template and inputs).

## 8. git status compared with the start of Phase 50D2 (2026-10-13)
New entries (all untracked):
- `?? src/modules/recorder/formula/textFunctions.ts`
- `?? src/services/__tests__/phase50d2CertificateText.test.ts`
- `?? src/pages/__tests__/phase50d2CertificateTextScreens.test.tsx` (this session)
- `?? docs/PHASE_50D2_RESULT_STOPPED.md`, `?? docs/PHASE_50D2_RESULT.md` (this file)
- `?? docs/PHASE_50D2_CORRECTION_TEXTS_FIELD.md` (the planner's file, already present)

Tracked files changed by 50D2 (each already ` M` before 50D2, so `git status` shows no new entry for
them): `src/modules/recorder/formula/evaluator.ts`, `validator.ts`, `src/services/recorderTemplateMockup.ts`,
`recorderTemplateValidation.ts`, `calibrationRecordService.ts`, `src/types/index.ts`,
`docs/FORMULA_REFERENCE.md` (appended), `src/pages/RecordEntryPage.tsx`,
`src/pages/RecorderTemplateBuilderPage.tsx`. Untracked file changed: `TestDataRecordPreview.tsx`.
Every other entry is exactly as it was. Line endings kept per file (`recorderTemplateMockup.ts` CRLF
throughout, the others LF).

## 9. Full content of the new test files and textFunctions.ts

### `src/pages/__tests__/phase50d2CertificateTextScreens.test.tsx`

````tsx
/** @vitest-environment jsdom */
/**
 * phase50d2CertificateTextScreens.test.tsx
 *
 * Phase 50D2 Task 4, on the REAL screens with the real services over the fake
 * Firestore. A new file on purpose: the existing screen test files are not
 * edited (correction PHASE_50D2_CORRECTION_TEXTS_FIELD.md). The stand-ins are
 * the ones phase49jTestDataRecordPreview.test.tsx uses: the fake Firestore
 * (writes spied), auth, permissions, the PDF button, RecordingGrid (TREB needs
 * a real browser) and the two Tensile standard options of the 49I guide.
 *
 * Record page:
 *   - a committed record shows its frozen sentences in a "Certificate text"
 *     box per direction (heading = label), block id in small grey; without
 *     directions one box, no heading; a draft shows none
 *   - a marker is bold red (text-red-700, font-semibold), never grey
 *   - Approve is disabled with the refusal in red under it, after the
 *     permission reason; without a marker it is enabled
 * Test Data:
 *   - "Show certificate text" shows only for a template with a text block
 *   - the owner check: Force, Tension, the 49I step-10 inputs give
 *     "Tension: 50 kN, r = 0.01 N", and the FIXED(1 / 0, 2) line ends in a
 *     bold red marker; nothing is written to Firestore
 */

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import type { RecordDirectionData, RecordRow, RecorderTemplate, ReportBlock } from '../../types';

vi.mock('../../services/firebase', async () => {
  const { createFakeFirestore } = await import('../../services/__tests__/fakeFirestore');
  const fake = createFakeFirestore();
  return {
    ...fake,
    // Every Firestore write, spied, so a test can prove none is called.
    setDoc: vi.fn(fake.setDoc),
    updateDoc: vi.fn(fake.updateDoc),
    addDoc: vi.fn(fake.addDoc),
    deleteDoc: vi.fn(fake.deleteDoc),
    runTransaction: vi.fn(fake.runTransaction),
    writeBatch: vi.fn(() => {
      throw new Error('writeBatch is not available in the fake Firestore');
    }),
    auth: {},
    deleteField: () => ({ __deleteField: true }),
  };
});

const CURRENT_USER = { uid: 'tech1', displayName: 'Tech One', email: 'tech@lab.test' };
vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: CURRENT_USER, isAdmin: false }),
}));

/** Every permission granted unless a test takes them away. */
const permissions = vi.hoisted(() => ({ granted: true }));
vi.mock('../../hooks/usePermission', () => ({
  usePermission: () => ({ hasPermission: permissions.granted, loading: false }),
}));

vi.mock('../../components/TemplateBasedRecordPdfGenerator', () => ({
  TemplateBasedRecordPdfGenerator: () => null,
}));

// The grid stand-in of phase49jTestDataRecordPreview.test.tsx: rows go in
// through a textarea; computed summary values come out as JSON.
vi.mock('../../modules/recorder/components/RecordingGrid', async () => {
  const ReactModule = await import('react');
  const RecordingGrid = ReactModule.forwardRef(function RecordingGridStandIn(props: any, ref) {
    const [summary, setSummary] = ReactModule.useState<Record<string, { value: unknown }>>({});
    ReactModule.useImperativeHandle(ref, () => ({
      updateComputedValues: () => {},
      updateSummaryValues: (next: Record<string, { value: unknown }>) => setSummary(next),
      addRow: () => {},
      deleteSelectedRow: () => {},
      scrollToSection: () => {},
      updateHeaders: () => {},
    }));
    return ReactModule.createElement(
      'div',
      { 'data-testid': 'recording-grid', 'data-rows': JSON.stringify(props.rows) },
      ReactModule.createElement('textarea', {
        'aria-label': 'grid input',
        onChange: (e: any) => props.onRowsChange?.(JSON.parse(e.target.value)),
      }),
      ReactModule.createElement(
        'output',
        { 'data-testid': 'grid-summary' },
        JSON.stringify(Object.fromEntries(Object.entries(summary).map(([k, c]) => [k, c?.value]))),
      ),
    );
  });
  return { RecordingGrid };
});

// The two Tensile equations of the 49I guide, as live options (as phase49jTestDataRecordPreview.test.tsx).
vi.mock('../../services/referenceStandardOptions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/referenceStandardOptions')>();
  const { EXCEL } = await import('../../services/__tests__/fixtures/forceIso7500Excel');
  const { makeStandardKey } = await import('../../services/referenceStandardVariables');
  const options = (['CAL-FRC-003 - Tensile 2-20 kN', 'CAL-FRC-004 - Tensile 10-100 kN'] as const).map((name) => {
    const s = EXCEL.standards[name];
    const equationId = s.equation.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const descending = [s.C3, s.C2, s.C1, s.C0];
    return {
      key: makeStandardKey(s.equipmentId, equationId),
      label: `${s.equipmentId} — ${s.equation}`,
      equipment: {
        id: s.equipmentId,
        name: `Load cell ${s.equipmentId}`,
        category: 'FRC',
        status: 'active',
        isReferenceStandard: true,
        nextCalibrationDate: '2099-01-01',
      },
      equation: {
        id: equationId,
        name: s.equation,
        inputUnit: s.inputUnit,
        outputUnit: s.outputUnit,
        degree: 3,
        coefficients: descending.map((value) => ({ value, inputMode: 'decimal', raw: String(value) })),
      },
      constants: { k1: s.K1, k2: s.K2, k3: s.K3, k4: s.K4 },
    };
  });
  return { ...actual, loadStandardOptions: vi.fn(async () => options) };
});

import * as firebaseMock from '../../services/firebase';
import RecordEntryPage from '../RecordEntryPage';
import { TestDataRecordPreview } from '../../modules/recorder/components/TestDataRecordPreview';
import { recorderTemplateService } from '../../services/recorderTemplateService';
import { calibrationRecordService } from '../../services/calibrationRecordService';
import { makeStandardKey } from '../../services/referenceStandardVariables';
import { EXCEL } from '../../services/__tests__/fixtures/forceIso7500Excel';
import { FORCE_TEMPLATE } from '../../services/__tests__/fixtures/forceIso7500Template';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;
const WRITE_FUNCTIONS = ['setDoc', 'updateDoc', 'addDoc', 'deleteDoc', 'writeBatch', 'runTransaction'] as const;

beforeEach(() => {
  store().clear();
  window.localStorage.clear();
  vi.clearAllMocks();
  permissions.granted = true;
});
afterEach(cleanup);

const textBlock = (text: string): ReportBlock => ({
  id: 'TXT',
  label: 'Certificate sentence',
  order: 0,
  kind: 'text',
  columns: [],
  defaultRowCount: 0,
  text,
});

const isGrey = (element: HTMLElement) => element.className.includes('text-gray-400');
const isLoudRed = (element: HTMLElement) =>
  element.className.includes('text-red-700') && element.className.includes('font-semibold') && !element.className.includes('gray');

// ── The record page ─────────────────────────────────────────────────────────

const JOB_ID = 'job1';
const ITEM_ID = 'item1';
const EQTYPE_ID = 'eqtype1';
const TMP_ID = 'CAL-TMP-001';

function seedJob() {
  store().set(`jobs/${JOB_ID}`, {
    data: {
      jobId: JOB_ID,
      title: 'CTM Job',
      customerName: 'Acme Labs',
      equipment: [
        {
          id: ITEM_ID,
          name: 'Compression Testing Machine',
          serialNumber: 'SN-1',
          resolution: '0.01',
          unit: 'kN',
          certificateNumber: 'CERT-TEST-001',
          calibrationDate: '2026-10-01',
          equipmentTypeId: EQTYPE_ID,
        },
      ],
    },
    version: 0,
  });
  store().set(`equipmentControl/${TMP_ID}`, {
    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active' },
    version: 0,
  });
}

/** phase49f2RecordEntryDirections.test.tsx's small template, with a summary field and one text block. */
function templateInput(withDirections: boolean, text: string) {
  return {
    name: 'test',
    equipmentTypeId: EQTYPE_ID,
    roundCount: 1,
    defaultRowCount: 2,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['CTM'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [
      {
        id: 'M', label: 'Measurements', order: 0,
        columns: [
          { id: 'NOM', label: 'Nominal', order: 0, type: 'number' },
          { id: 'R', label: 'Reading', order: 1, type: 'number' },
          { id: 'E', label: 'Error', order: 2, type: 'formula', expression: 'M_R - M_NOM' },
        ],
      },
    ],
    summaryFields: [{ id: 'N', label: 'Points', type: 'number', expression: 'col_count(M_NOM)' }],
    customFunctions: [],
    recordInputs: withDirections
      ? [
          { id: 'TENS', label: 'Tension performed', type: 'checkbox' },
          { id: 'COMP', label: 'Compression performed', type: 'checkbox' },
        ]
      : [],
    directions: withDirections
      ? [
          { id: 'T', label: 'Tension', enabledBy: 'TENS' },
          { id: 'C', label: 'Compression', enabledBy: 'COMP' },
        ]
      : [],
    reportBlocks: [textBlock(text)],
    createdBy: 'admin1',
    updatedBy: 'admin1',
  } as unknown as Omit<RecorderTemplate, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'version'>;
}

/** Tension: "Tension: 1 points in kN; r = 0.01 kN; 1.00". Compression: the last placeholder divides by 0 (DIR_IS_T is 0). */
const DIRECTION_TEXT = '{DIR_NAME}: {FIXED(SUMMARY_N, 0)} points in {DIR_UNIT}; r = {NUMTEXT(UUC_RES)} {UUC_UNIT}; {FIXED(1 / DIR_IS_T, 2)}';
const MARKER = '[unresolved: FIXED(1 / DIR_IS_T, 2)]';
const REFUSAL = `This record cannot be approved: certificate text could not be filled — Compression: ${MARKER}`;

/** Commits a record through the real services; `reviewed` also reviews it as another user. */
async function committedRecord(options: { withDirections: boolean; text: string; reviewed?: boolean }): Promise<string> {
  seedJob();
  const templateId = await recorderTemplateService.createTemplate(templateInput(options.withDirections, options.text));
  await recorderTemplateService.publishTemplate(templateId, 'admin1');
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  const environment = [{ roundIndex: 1, temperatureC: 21 }];
  if (options.withDirections) {
    const directions: Record<string, RecordDirectionData> = {
      T: { rows: [{ M_NOM: 10, M_R: 10.1 }], reportUnit: 'kN' },
      C: { rows: [{ M_NOM: 5, M_R: 5 }], reportUnit: 'N' },
    };
    await calibrationRecordService.updateDraftRecord(recordId, {
      directions,
      environment,
      recordInputs: { TENS: true, COMP: true },
      environmentInstrumentId: TMP_ID,
    });
  } else {
    await calibrationRecordService.updateDraftRecord(recordId, {
      rows: [{ M_NOM: 10, M_R: 10.1 }],
      environment,
      environmentInstrumentId: TMP_ID,
      reportUnit: 'kN',
    });
  }
  await calibrationRecordService.commitRecord(recordId, 'tech1');
  if (options.reviewed) {
    await calibrationRecordService.reviewRecord(recordId, { signatureData: 's', signerName: 'Reviewer', signedDate: new Date() }, 'reviewer1');
  }
  return recordId;
}

function renderPage() {
  render(
    <MemoryRouter initialEntries={[`/jobs/${JOB_ID}/items/${ITEM_ID}/record`]}>
      <Routes>
        <Route path="/jobs/:jobId/items/:itemId/record" element={<RecordEntryPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('record page: the "Certificate text" box', () => {
  it('a committed record with directions: one box per direction, heading = label, the stored sentence, block id in grey', async () => {
    await committedRecord({ withDirections: true, text: DIRECTION_TEXT });
    renderPage();
    const box = await screen.findByTestId('certificate-text');
    expect(within(box).getByText('Certificate text')).toBeTruthy();

    const tension = within(box).getByTestId('certificate-text-T');
    expect(within(tension).getByText('Tension')).toBeTruthy();
    const [line] = within(tension).getAllByTestId('certificate-text-line');
    expect(line.textContent).toBe('TXTTension: 1 points in kN; r = 0.01 kN; 1.00');
    expect(isGrey(within(line).getByText('TXT'))).toBe(true);
    expect(within(tension).queryAllByTestId('certificate-text-marker')).toHaveLength(0);

    const compression = within(box).getByTestId('certificate-text-C');
    expect(within(compression).getByText('Compression')).toBeTruthy();
    expect(within(compression).getByTestId('certificate-text-line').textContent).toBe(
      `TXTCompression: 1 points in N; r = 0.01 kN; ${MARKER}`,
    );
  });

  it('a marker is bold red, never grey', async () => {
    await committedRecord({ withDirections: true, text: DIRECTION_TEXT });
    renderPage();
    const compression = await screen.findByTestId('certificate-text-C');
    const marker = within(compression).getByTestId('certificate-text-marker');
    expect(marker.textContent).toBe(MARKER);
    expect(isLoudRed(marker)).toBe(true);
  });

  it('without directions: one box, no heading', async () => {
    await committedRecord({ withDirections: false, text: '{FIXED(SUMMARY_N, 0)} points in {DIR_UNIT}; r = {NUMTEXT(UUC_RES)} {UUC_UNIT}' });
    renderPage();
    const box = await screen.findByTestId('certificate-text-record');
    expect(box.querySelectorAll('p.font-semibold')).toHaveLength(0);
    expect(within(box).getByTestId('certificate-text-line').textContent).toBe('TXT1 points in kN; r = 0.01 kN');
  });

  it('a draft shows no box', async () => {
    seedJob();
    const templateId = await recorderTemplateService.createTemplate(templateInput(true, DIRECTION_TEXT));
    await recorderTemplateService.publishTemplate(templateId, 'admin1');
    renderPage();
    await screen.findByTestId('record-inputs-block');
    expect(screen.queryByTestId('certificate-text')).toBeNull();
  });
});

describe('record page: Approve with a marker', () => {
  it('Approve is disabled, and the refusal shows under it in red', async () => {
    await committedRecord({ withDirections: true, text: DIRECTION_TEXT, reviewed: true });
    renderPage();
    const approve = (await screen.findByText('Approve')) as HTMLButtonElement;
    expect(approve.disabled).toBe(true);
    expect(approve.getAttribute('title')).toBe(REFUSAL);
    const reason = screen.getByTestId('approve-text-reason');
    expect(reason.textContent).toBe(REFUSAL);
    expect(reason.className).toContain('text-red-700');
    expect(reason.className).not.toContain('gray');
  });

  it('without permission too: the permission reason first, then the refusal', async () => {
    permissions.granted = false;
    await committedRecord({ withDirections: true, text: DIRECTION_TEXT, reviewed: true });
    renderPage();
    const approve = (await screen.findByText('Approve')) as HTMLButtonElement;
    expect(approve.getAttribute('title')).toBe(`You don't have permission to approve records.\n${REFUSAL}`);
    const lines = [...(approve.parentElement as HTMLElement).querySelectorAll('p')].map((p) => p.textContent);
    expect(lines).toEqual(["You don't have permission to approve records.", REFUSAL]);
  });

  it('no marker: Approve is enabled and no refusal shows', async () => {
    await committedRecord({ withDirections: true, text: '{DIR_NAME}: {FIXED(SUMMARY_N, 0)} points', reviewed: true });
    renderPage();
    const approve = (await screen.findByText('Approve')) as HTMLButtonElement;
    expect(approve.disabled).toBe(false);
    expect(screen.queryByTestId('approve-text-reason')).toBeNull();
    expect(within(screen.getByTestId('certificate-text-T')).getByTestId('certificate-text-line').textContent).toBe('TXTTension: 1 points');
  });
});

// ── Test Data ───────────────────────────────────────────────────────────────

/** The owner check's sentence (PHASE_50D2_CORRECTION_TEXTS_FIELD.md, step 1). */
const OWNER_TEXT = '{DIR_NAME}: {NUMTEXT(SUMMARY_FN)} {DIR_UNIT}, r = {NUMTEXT(UUC_RES)} {UUC_UNIT}';

const tension = EXCEL.directions.Tension;
const GUIDE_ROWS = [1, 9] as const; // the 2 kN and 50 kN Tension rows
const TYPED_KEYS = ['PT', 'U1', 'S1', 'U2', 'S2', 'U3', 'S3', 'U3R', 'S3R'] as const;

function guideRow(index: number): RecordRow {
  const { input } = tension.rows[index];
  const standard = EXCEL.standards[input.STD as keyof typeof EXCEL.standards];
  const row: RecordRow = {
    M_STD: makeStandardKey(standard.equipmentId, standard.equation.toLowerCase().replace(/[^a-z0-9]+/g, '-')),
  };
  for (const key of TYPED_KEYS) row[`M_${key}`] = input[key];
  return row;
}

const tick = (label: string) => fireEvent.click(screen.getByLabelText(new RegExp(`^${label}`)));

/** phase49jTestDataRecordPreview.test.tsx's step 10 (the 49I guide), on `template`. */
async function typeGuideStep10(template: RecorderTemplate) {
  render(<TestDataRecordPreview template={template} />);
  await screen.findByTestId('record-inputs-block');
  fireEvent.change(screen.getByLabelText('Job item resolution'), { target: { value: '0.01' } });
  fireEvent.change(screen.getByLabelText('Job item unit'), { target: { value: 'N' } });
  tick('Customer requested reverse run 3′');
  tick('Tension performed');
  const tensionPanel = await screen.findByTestId('direction-panel-T');
  const { start, end } = tension.temperatures_run1_run2_run3_run3prime;
  ['Run 1', 'Run 2', 'Run 3', 'Run 3′'].forEach((run, i) => {
    fireEvent.change(screen.getByLabelText(`Tension ${run} start temperature`), { target: { value: String(start[i]) } });
    fireEvent.change(screen.getByLabelText(`Tension ${run} end temperature`), { target: { value: String(end[i]) } });
  });
  fireEvent.change(within(tensionPanel).getByLabelText('Tension reporting unit'), { target: { value: 'kN' } });
  tension.residualZero.forEach((zero, i) => {
    fireEvent.change(within(tensionPanel).getByLabelText(`Tension Zero after Run ${i + 1}`), { target: { value: String(zero) } });
  });
  fireEvent.change(within(tensionPanel).getByLabelText('grid input'), { target: { value: JSON.stringify(GUIDE_ROWS.map(guideRow)) } });
  await waitFor(() =>
    expect(JSON.parse(within(tensionPanel).getByTestId('grid-summary').textContent || '{}').FN).toBe(50),
  );
}

describe('Test Data: "Show certificate text"', () => {
  it('is not shown for a template with no text block', async () => {
    render(<TestDataRecordPreview template={FORCE_TEMPLATE} />);
    await screen.findByTestId('record-inputs-block');
    tick('Tension performed');
    await screen.findByTestId('direction-panel-T');
    expect(screen.queryByText('Show certificate text')).toBeNull();
  });

  it('owner check step 3: Tension shows "Tension: 50 kN, r = 0.01 N"; nothing is written', async () => {
    await typeGuideStep10({ ...FORCE_TEMPLATE, reportBlocks: [textBlock(OWNER_TEXT)] });
    // Nothing shows until the button is pressed.
    expect(screen.queryByTestId('certificate-text-T')).toBeNull();
    fireEvent.click(screen.getByText('Show certificate text'));
    const box = screen.getByTestId('certificate-text-T');
    expect(within(box).getByText('Tension')).toBeTruthy();
    const line = within(box).getByTestId('certificate-text-line');
    expect(line.textContent).toBe('TXTTension: 50 kN, r = 0.01 N');
    expect(isGrey(within(line).getByText('TXT'))).toBe(true);
    for (const name of WRITE_FUNCTIONS) {
      expect((firebaseMock as any)[name], name).toHaveBeenCalledTimes(0);
    }
  });

  it('owner check step 4: with " {FIXED(1 / 0, 2)}" the line ends in a bold red marker', async () => {
    await typeGuideStep10({ ...FORCE_TEMPLATE, reportBlocks: [textBlock(`${OWNER_TEXT} {FIXED(1 / 0, 2)}`)] });
    fireEvent.click(screen.getByText('Show certificate text'));
    const line = within(screen.getByTestId('certificate-text-T')).getByTestId('certificate-text-line');
    expect(line.textContent).toBe('TXTTension: 50 kN, r = 0.01 N [unresolved: FIXED(1 / 0, 2)]');
    const marker = within(line).getByTestId('certificate-text-marker');
    expect(marker.textContent).toBe('[unresolved: FIXED(1 / 0, 2)]');
    expect(isLoudRed(marker)).toBe(true);
  });

  it('without directions: one list below the grid, filled from the grid and the Job item boxes', async () => {
    const plain = {
      ...(templateInput(false, '{FIXED(SUMMARY_N, 0)} points in {DIR_UNIT}; r = {NUMTEXT(UUC_RES)} {UUC_UNIT}') as object),
      id: 'tplPlain',
      status: 'draft',
      version: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as RecorderTemplate;
    render(<TestDataRecordPreview template={plain} />);
    await screen.findByTestId('test-data-record-preview');
    fireEvent.change(screen.getByLabelText('Job item resolution'), { target: { value: '0.5' } });
    fireEvent.change(screen.getByLabelText('Job item unit'), { target: { value: 'N' } });
    fireEvent.change(screen.getByLabelText('Reporting unit'), { target: { value: 'kN' } });
    fireEvent.change(screen.getByLabelText('grid input'), {
      target: { value: JSON.stringify([{ M_NOM: 10, M_R: 10.1 }, { M_NOM: 20, M_R: 20.2 }]) },
    });
    await waitFor(() => expect(JSON.parse(screen.getByTestId('grid-summary').textContent || '{}').N).toBe(2));
    fireEvent.click(screen.getByText('Show certificate text'));
    const box = screen.getByTestId('certificate-text-record');
    expect(box.querySelectorAll('p.font-semibold')).toHaveLength(0);
    expect(within(box).getByTestId('certificate-text-line').textContent).toBe('TXT2 points in kN; r = 0.5 N');
  });
});
````

### `src/services/__tests__/phase50d2CertificateText.test.ts`

````ts
/**
 * phase50d2CertificateText.test.ts
 *
 * Phase 50D2 Task 1 — the gate, written before the code. Certificate
 * sentences are report TEXT blocks: filled once per performed direction (D1),
 * frozen on the record at commit (D2); a placeholder that cannot be filled
 * prints `[unresolved: <expression>]`, which never blocks commit or review but
 * blocks Approve (D3); numbers are written as Excel rounds them (D5) or as
 * recorded (D6); a template with no text block commits exactly as before (D7).
 *
 *   A. FIXED / NUMTEXT / DECIMALS, called through a text placeholder
 *   B. Verify: the six names inside a text placeholder, and refused elsewhere
 *   C. the Force template on the 49I golden inputs, Tension and Compression
 *   D. a placeholder that fails at run time: a marker, the rest unchanged
 *   E. commit stores reportText; with no text block the committed document is
 *      the one the code before this phase wrote (SHA-256 recorded on it)
 *   F. buildDraftPreview carries the reportText commit writes, and writes nothing
 *   G. approveRecord refuses a marker, read inside its transaction
 *   H. unresolvedTextReason(record, directionLabels)
 *   I. a revision does not copy reportText
 *
 * The fake Firestore and the Force commit set-up are
 * phase49kBlankRowsInSummaries.test.ts's; the template without directions is
 * phase50c2DraftPreview.test.ts's.
 */

import { createHash } from 'node:crypto';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { CalibrationRecord, RecordRow, RecorderTemplate, ReportBlock, RoundEnvironment } from '../../types';

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return createFakeFirestore();
});

import * as firebaseMock from '../firebase';
import { evaluate, parseExpression, type CellValue } from '../../modules/recorder/formula';
import { interpolateBlockText } from '../reportBlockText';
import { evaluateMockup, type StandardsById } from '../recorderTemplateMockup';
import { environmentToEnvMap } from '../recordEnvironment';
import { makeStandardKey } from '../referenceStandardVariables';
import { directionIds, directionInputIds, recordCheckboxIds, verifyTemplate } from '../recorderTemplateValidation';
import { calibrationRecordService, unresolvedTextReason } from '../calibrationRecordService';
import { recorderTemplateService } from '../recorderTemplateService';
import { unitConversionRuleService } from '../unitConversionRuleService';
import { EXCEL } from './fixtures/forceIso7500Excel';
import { FORCE_TEMPLATE } from './fixtures/forceIso7500Template';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

beforeEach(() => {
  store().clear();
});

// ── Shared helpers ──────────────────────────────────────────────────────────

/**
 * A text block's sentence filled exactly as a record's is: each `{…}`
 * evaluated on its own in block context, marked as a text placeholder.
 */
function fill(
  text: string,
  options: {
    summary?: Record<string, CellValue>;
    names?: { DIR_NAME?: string | null; DIR_UNIT?: string | null; UUC_UNIT?: string | null };
  } = {},
) {
  return interpolateBlockText(text, (expression) =>
    evaluate(parseExpression(expression), {
      kind: 'block',
      block: {},
      rows: [],
      env: {},
      summary: options.summary ?? {},
      customFunctions: {},
      textPlaceholder: options.names ?? {},
    }),
  );
}

const textBlock = (text: string, id = 'TXT'): ReportBlock => ({
  id,
  label: 'Certificate sentence',
  order: 0,
  kind: 'text',
  columns: [],
  defaultRowCount: 0,
  text,
});

/** Every key at any depth of a stored document. */
function keysAnywhere(value: unknown, found: string[] = []): string[] {
  if (Array.isArray(value)) {
    value.forEach((item) => keysAnywhere(item, found));
  } else if (value !== null && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      found.push(key);
      keysAnywhere(item, found);
    }
  }
  return found;
}

// ── A. Formatting ───────────────────────────────────────────────────────────

describe('A. FIXED / NUMTEXT / DECIMALS, called through a text placeholder', () => {
  it.each([
    ['FIXED(2.675, 2)', '2.68'],
    ['FIXED(1.005, 2)', '1.01'],
    ['FIXED(-2.5, 0)', '-3'],
    ['FIXED(5000, 0)', '5,000'],
    ['FIXED(0.06, 4)', '0.0600'],
    ['FIXED(1234567.891, 2)', '1,234,567.89'],
    ['FIXED(0.5, 0)', '1'],
    ['NUMTEXT(5000)', '5,000'],
    ['NUMTEXT(0.5)', '0.5'],
    ['NUMTEXT(0.1 + 0.2)', '0.3'],
    ['NUMTEXT(0.0000001)', '0.0000001'],
    ['NUMTEXT(-1234.5)', '-1,234.5'],
    ['DECIMALS(0.01)', '2'],
    ['DECIMALS(1)', '0'],
    ['DECIMALS(0.5)', '1'],
    ['DECIMALS(0.001)', '3'],
  ])('{%s} gives "%s"', (expression, expected) => {
    const result = fill(`{${expression}}`);
    expect(result.unresolved).toEqual([]);
    expect(result.text).toBe(expected);
  });

  it.each(['FIXED(1, 11)', 'FIXED(1, 1.5)', 'FIXED("a", 2)'])('{%s} gives a marker', (expression) => {
    const result = fill(`before {${expression}} after`);
    expect(result.text).toBe(`before [unresolved: ${expression}] after`);
    expect(result.unresolved).toEqual([expression]);
  });

  it('DECIMALS gives a number, so it can set the decimals of FIXED', () => {
    expect(fill('{FIXED(0.023333, DECIMALS(0.01))}').text).toBe('0.02');
    expect(fill('{DECIMALS(0.01) + 1}').text).toBe('3');
  });

  it('never exponent notation; NUMTEXT keeps at most 15 significant digits', () => {
    expect(fill('{NUMTEXT(1e21)}').text).toBe('1,000,000,000,000,000,000,000');
    expect(fill('{FIXED(1e21, 2)}').text).toBe('1,000,000,000,000,000,000,000.00');
    expect(fill('{NUMTEXT(123456789.123456789)}').text).toBe('123,456,789.123457');
    expect(fill('{NUMTEXT(0.000000000000000123)}').text).toBe('0.000000000000000123');
  });

  it('a value that rounds to zero is written without a minus sign', () => {
    expect(fill('{FIXED(-0.001, 2)}').text).toBe('0.00');
    expect(fill('{NUMTEXT(-0)}').text).toBe('0');
  });

  it('a wrong number of arguments, or text where a number is needed, is a marker', () => {
    expect(fill('{FIXED(1)}').unresolved).toEqual(['FIXED(1)']);
    expect(fill('{NUMTEXT(1, 2)}').unresolved).toEqual(['NUMTEXT(1, 2)']);
    expect(fill('{DECIMALS("0.01")}').unresolved).toEqual(['DECIMALS("0.01")']);
    expect(fill('{FIXED(1, "2")}').unresolved).toEqual(['FIXED(1, "2")']);
  });
});

// ── B. Verify ───────────────────────────────────────────────────────────────

function baseTemplate(overrides: Partial<RecorderTemplate> = {}): RecorderTemplate {
  return {
    id: 't',
    name: 'T',
    equipmentTypeId: 'e',
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['T'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [{ id: 'CAL', label: 'C', order: 0, columns: [{ id: 'IND', label: 'I', order: 0, type: 'number' }] }],
    summaryFields: [{ id: 'MAXDEV', label: 'M', type: 'number', expression: 'col_max(CAL_IND)' }],
    customFunctions: [],
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u',
    updatedBy: 'u',
    ...overrides,
  } as RecorderTemplate;
}

const WITH_DIRECTIONS: Partial<RecorderTemplate> = {
  recordInputs: [{ id: 'TENS', label: 'Tension performed', type: 'checkbox' }],
  directions: [{ id: 'T', label: 'Tension', enabledBy: 'TENS' }],
};

const messagesOf = (template: RecorderTemplate) => verifyTemplate(template).map((issue) => issue.message);

const SIX: Array<[string, string]> = [
  ['FIXED', 'FIXED(1, 2)'],
  ['NUMTEXT', 'NUMTEXT(1)'],
  ['DECIMALS', 'DECIMALS(1)'],
  ['DIR_NAME', 'DIR_NAME'],
  ['DIR_UNIT', 'DIR_UNIT'],
  ['UUC_UNIT', 'UUC_UNIT'],
];

describe('B. Verify', () => {
  it('all six inside a text placeholder: no issue', () => {
    const template = baseTemplate({
      ...WITH_DIRECTIONS,
      reportBlocks: [
        textBlock('{DIR_NAME}: {FIXED(SUMMARY_MAXDEV, 2)} {DIR_UNIT}; r = {NUMTEXT(UUC_RES)} {UUC_UNIT}; {DECIMALS(UUC_RES)} decimals'),
      ],
    });
    expect(messagesOf(template)).toEqual([]);
  });

  it.each(SIX)('%s in a column formula and in a summary field: an issue each', (name, expression) => {
    const template = baseTemplate({
      ...WITH_DIRECTIONS,
      sections: [
        {
          id: 'CAL',
          label: 'C',
          order: 0,
          columns: [
            { id: 'IND', label: 'I', order: 0, type: 'number' },
            { id: 'X', label: 'X', order: 1, type: 'formula', expression },
          ],
        },
      ],
      summaryFields: [{ id: 'S', label: 'S', type: 'number', expression }],
    });
    expect(messagesOf(template)).toEqual([
      `CAL_X: '${name}' can only be used inside report text.`,
      `SUMMARY_S: '${name}' can only be used inside report text.`,
    ]);
  });

  it.each(SIX)('%s in a TABLE block formula: an issue too (only a text block is report text)', (name, expression) => {
    const template = baseTemplate({
      ...WITH_DIRECTIONS,
      reportBlocks: [
        {
          id: 'BUD',
          label: 'Budget',
          order: 0,
          kind: 'table',
          defaultRowCount: 1,
          columns: [{ id: 'X', label: 'X', order: 0, type: 'formula', expression }],
        },
      ],
    });
    expect(messagesOf(template)).toEqual([`BUD_X: '${name}' can only be used inside report text.`]);
  });

  it('DIR_NAME in a text block of a template WITHOUT directions: an issue (DIR_UNIT and UUC_UNIT are fine)', () => {
    const template = baseTemplate({ reportBlocks: [textBlock('{DIR_NAME}: {DIR_UNIT}, {UUC_UNIT}')] });
    expect(messagesOf(template)).toEqual([
      "Report block 'TXT', placeholder {DIR_NAME}: 'DIR_NAME' is only available in a template with directions.",
    ]);
  });

  it('a text function with the wrong number of arguments is an issue at Verify', () => {
    const template = baseTemplate({ reportBlocks: [textBlock('{FIXED(SUMMARY_MAXDEV)} {NUMTEXT(1, 2)}')] });
    expect(messagesOf(template)).toEqual([
      "Report block 'TXT', placeholder {FIXED(SUMMARY_MAXDEV)}: FIXED expects 2 argument(s), got 1.",
      "Report block 'TXT', placeholder {NUMTEXT(1, 2)}: NUMTEXT expects 1 argument(s), got 2.",
    ]);
  });
});

// ── C. The Force template on the 49I golden inputs ──────────────────────────

type DirectionName = keyof typeof EXCEL.directions;
const DIRECTION_ID: Record<DirectionName, string> = { Tension: 'T', Compression: 'C' };
const TYPED_KEYS = ['PT', 'U1', 'S1', 'U2', 'S2', 'U3', 'S3', 'U3R', 'S3R'] as const;

function equationIdOf(equation: string): string {
  return equation.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

function standardKey(name: string): string {
  const standard = EXCEL.standards[name as keyof typeof EXCEL.standards];
  return makeStandardKey(standard.equipmentId, equationIdOf(standard.equation));
}

const STANDARDS: StandardsById = Object.fromEntries(
  Object.entries(EXCEL.standards).map(([name, s]) => [
    standardKey(name),
    { coefficients: [s.C0, s.C1, s.C2, s.C3], outputUnit: s.outputUnit, constants: { k1: s.K1, k2: s.K2, k3: s.K3, k4: s.K4 } },
  ]),
);

function rowsOf(direction: DirectionName): RecordRow[] {
  return EXCEL.directions[direction].rows.map(({ input }) => {
    const row: RecordRow = { M_STD: standardKey(input.STD) };
    for (const key of TYPED_KEYS) row[`M_${key}`] = input[key];
    return row;
  });
}

/** R1..R8 = Tension, R9..R16 = Compression; each: Run 1 start, Run 1 end, …, Run 3′ end. */
function environment(): RoundEnvironment[] {
  const rounds: RoundEnvironment[] = [];
  (Object.keys(EXCEL.directions) as DirectionName[]).forEach((name, d) => {
    const { start, end } = EXCEL.directions[name].temperatures_run1_run2_run3_run3prime;
    for (let run = 0; run < 4; run++) {
      const roundIndex = d * 8 + run * 2 + 1;
      rounds.push({ roundIndex, temperatureC: start[run] });
      rounds.push({ roundIndex: roundIndex + 1, temperatureC: end[run] });
    }
  });
  return rounds;
}

/** Every checkbox ticked, REV included: the 49I golden inputs. */
const ALL_TICKED: Record<string, boolean> = Object.fromEntries(recordCheckboxIds(FORCE_TEMPLATE).map((id) => [id, true]));

function zerosOf(direction: DirectionName): Record<string, string> {
  const zeros = EXCEL.directions[direction].residualZero;
  return { Z1: String(zeros[0]), Z2: String(zeros[1]), Z3: String(zeros[2]) };
}

function forceEnv(direction: DirectionName) {
  return environmentToEnvMap(
    environment(),
    EXCEL.job.reportUnit,
    { uucResolution: EXCEL.job.uucResolution, uucUnit: EXCEL.job.uucUnit },
    { checkboxIds: recordCheckboxIds(FORCE_TEMPLATE), values: ALL_TICKED },
    {
      directionIds: directionIds(FORCE_TEMPLATE),
      current: DIRECTION_ID[direction],
      inputs: { ids: directionInputIds(FORCE_TEMPLATE), values: zerosOf(direction) },
    },
  );
}

/** The prompt's text block TXT, as one line. */
const TXT =
  '{DIR_NAME}: r = {NUMTEXT(UUC_RES)} {UUC_UNIT}; FN = {FIXED(SUMMARY_FN, 0)} {DIR_UNIT}; ' +
  'f0 = {FIXED(SUMMARY_F0, 4)} %; residual = {FIXED((DIR_IN_Z1 + DIR_IN_Z2 + DIR_IN_Z3) / 3, DECIMALS(UUC_RES))} {UUC_UNIT}; ' +
  '{"v measured" if REC_REV else "v not measured"}';

/**
 * residual: Z1..Z3 are 0.02, 0.02, 0.03 in both directions, so
 * (0.02 + 0.02 + 0.03) / 3 = 0.07 / 3 = 0.02333…; DECIMALS(UUC_RES) =
 * DECIMALS(0.01) = 2, and the third decimal is 3 (< 5), so FIXED gives "0.02".
 */
const SENTENCE: Record<DirectionName, string> = {
  Tension: 'Tension: r = 0.01 N; FN = 50 kN; f0 = 0.0600 %; residual = 0.02 N; v measured',
  Compression: 'Compression: r = 0.01 N; FN = 50 kN; f0 = 0.0600 %; residual = 0.02 N; v measured',
};

const FORCE_WITH_TXT: RecorderTemplate = { ...FORCE_TEMPLATE, reportBlocks: [textBlock(TXT)] };

describe('C. the Force template on the 49I golden inputs, with one text block TXT', () => {
  it('Verify accepts it', () => {
    expect(verifyTemplate(FORCE_WITH_TXT)).toEqual([]);
  });

  it.each(['Tension', 'Compression'] as DirectionName[])('%s: the exact sentence', (direction) => {
    const result = evaluateMockup(FORCE_WITH_TXT, rowsOf(direction), forceEnv(direction), STANDARDS, {}, {
      DIR_NAME: direction,
      DIR_UNIT: EXCEL.job.reportUnit,
      UUC_UNIT: EXCEL.job.uucUnit,
    });
    // The prompt's premise, checked exactly: FN is 50 and F0 is 0.06.
    expect(result.summary.FN).toEqual({ value: 50 });
    expect(result.summary.F0).toEqual({ value: 0.06 });
    expect(result.texts).toEqual({ TXT: { text: SENTENCE[direction], unresolved: [] } });
  });

  it('a template with no text block has no texts at all (D7: the result is as before 50D2)', () => {
    const result = evaluateMockup(FORCE_TEMPLATE, rowsOf('Tension'), forceEnv('Tension'), STANDARDS);
    expect(result.texts).toBeUndefined();
    expect('texts' in result).toBe(false);
  });
});

// ── D. A placeholder that fails at run time ─────────────────────────────────

describe('D. a placeholder that fails at run time', () => {
  it('prints its marker, and no other part of the sentence changes', () => {
    const result = fill('FN = {FIXED(SUMMARY_FN, 0)} kN; ratio = {FIXED(1 / (SUMMARY_FN - SUMMARY_FN), 2)}; class {SUMMARY_CLS}.', {
      summary: { SUMMARY_FN: 50, SUMMARY_CLS: 2 },
    });
    expect(result.text).toBe('FN = 50 kN; ratio = [unresolved: FIXED(1 / (SUMMARY_FN - SUMMARY_FN), 2)]; class 2.');
    expect(result.unresolved).toEqual(['FIXED(1 / (SUMMARY_FN - SUMMARY_FN), 2)']);
  });

  it('a blank DIR_UNIT or UUC_UNIT is a marker, never ""', () => {
    const result = fill('[{DIR_UNIT}] [{UUC_UNIT}] [{DIR_NAME}]', { names: { DIR_NAME: 'Tension', DIR_UNIT: null, UUC_UNIT: '' } });
    expect(result.text).toBe('[[unresolved: DIR_UNIT]] [[unresolved: UUC_UNIT]] [Tension]');
  });
});

// ── Commit set-up ───────────────────────────────────────────────────────────

const JOB_ID = 'job50d2';
const ITEM_ID = 'item1';
const TMP_ID = 'CAL-TMP-001';
/** FORCE_TEMPLATE leaves equipmentTypeId blank (the owner picks it in the builder). */
const FORCE_EQTYPE_ID = 'eqtypeForce';
const PLAIN_EQTYPE_ID = 'eqtype1';

function seedJob(item: Record<string, string>) {
  store().set(`jobs/${JOB_ID}`, {
    data: {
      jobId: JOB_ID,
      title: 'Certificate text 50D2',
      customerName: 'Acme Labs',
      equipment: [{ id: ITEM_ID, name: 'Universal Testing Machine', serialNumber: 'SN-1', ...item }],
    },
    version: 0,
  });
  store().set(`equipmentControl/${TMP_ID}`, {
    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active', nextCalibrationDate: '2099-01-01' },
    version: 0,
  });
}

/** phase49kBlankRowsInSummaries.test.ts's Force set-up: the job, the thermometer, the Excel standards and their k1..k4. */
function seedForceJob(): void {
  seedJob({
    resolution: EXCEL.job.uucResolution,
    unit: EXCEL.job.uucUnit,
    certificateNumber: 'CERT-TEST-001',
    calibrationDate: '2026-10-01',
    equipmentTypeId: FORCE_EQTYPE_ID,
  });
  const seenEquipment = new Set<string>();
  for (const s of Object.values(EXCEL.standards)) {
    if (!seenEquipment.has(s.equipmentId)) {
      seenEquipment.add(s.equipmentId);
      store().set(`equipmentControl/${s.equipmentId}`, {
        data: {
          name: `Load cell ${s.equipmentId}`,
          category: 'FRC',
          serialNumber: `SN-${s.equipmentId}`,
          isReferenceStandard: true,
          status: 'active',
          nextCalibrationDate: '2099-01-01',
        },
        version: 0,
      });
      (['k1', 'k2', 'k3', 'k4'] as const).forEach((key, i) => {
        const value = [s.K1, s.K2, s.K3, s.K4][i];
        store().set(`equipmentControl/${s.equipmentId}/constants/${key}`, {
          data: { key, value, createdAt: new Date(2026, 0, 1, 0, 0, i) },
          version: 0,
        });
      });
    }
    store().set(`equipmentControl/${s.equipmentId}/conversionEquations/${equationIdOf(s.equation)}`, {
      data: {
        name: s.equation,
        inputUnit: s.inputUnit,
        outputUnit: s.outputUnit,
        degree: 3,
        coefficients: [s.C3, s.C2, s.C1, s.C0].map((value) => ({ value, inputMode: 'decimal', raw: String(value) })),
        divisor: 1,
        createdAt: new Date(2026, 0, 1),
      },
      version: 0,
    });
  }
}

async function publish(template: RecorderTemplate, equipmentTypeId: string): Promise<string> {
  const { id: _id, status: _s, version: _v, createdAt: _c, updatedAt: _u, ...input } = template;
  const templateId = await recorderTemplateService.createTemplate({ ...input, equipmentTypeId } as any);
  await recorderTemplateService.publishTemplate(templateId, 'admin1');
  return templateId;
}

/** A complete two-direction Force draft on the 49I golden inputs. `reportBlocks` absent: the fixture as it is. */
async function forceDraft(reportBlocks?: ReportBlock[]): Promise<string> {
  seedForceJob();
  await publish(reportBlocks ? { ...FORCE_TEMPLATE, reportBlocks } : FORCE_TEMPLATE, FORCE_EQTYPE_ID);
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  const direction = (name: DirectionName) => ({ rows: rowsOf(name), reportUnit: 'kN' as const, inputs: zerosOf(name) });
  await calibrationRecordService.updateDraftRecord(recordId, {
    directions: { T: direction('Tension'), C: direction('Compression') },
    environment: environment(),
    environmentInstrumentId: TMP_ID,
    recordInputs: ALL_TICKED,
  });
  return recordId;
}

// The template without directions: phase50c2DraftPreview.test.ts's plainTemplate.

/** F = 10·R newtons. */
const STD_A = 'CAL-A::eq-a';

function seedPlainStandard() {
  store().set('equipmentControl/CAL-A', {
    data: {
      name: 'Transducer CAL-A',
      category: 'FRC',
      serialNumber: 'SN-CAL-A',
      isReferenceStandard: true,
      status: 'active',
      lastCalibrationDate: '2026-01-15',
      nextCalibrationDate: '2027-01-15',
    },
    version: 0,
  });
  store().set('equipmentControl/CAL-A/conversionEquations/eq-a', {
    data: {
      name: 'range',
      inputUnit: 'mV/V',
      outputUnit: 'N',
      degree: 1,
      coefficients: [10, 0].map((value) => ({ value, inputMode: 'decimal', raw: String(value) })),
      divisor: 1,
      uCal: 0.05,
      createdAt: new Date('2026-01-15'),
    },
    version: 0,
  });
}

function plainTemplate(reportBlocks?: ReportBlock[]): RecorderTemplate {
  return {
    id: 'tplPlain',
    name: 'Preview test',
    equipmentTypeId: PLAIN_EQTYPE_ID,
    roundCount: 1,
    defaultRowCount: 3,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['PRV'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [
      {
        id: 'M',
        label: 'Measurement',
        order: 0,
        columns: [
          { id: 'STDSEL', label: 'Standard', order: 0, type: 'standard' },
          { id: 'NOM', label: 'Nominal', order: 1, type: 'number' },
          { id: 'R', label: 'Reading', order: 2, type: 'number' },
          { id: 'F', label: 'Force', order: 3, type: 'formula', expression: 'STD_C1 * M_R * STD_TO_N' },
          {
            id: 'ERR', label: 'Error', order: 4, type: 'formula', expression: 'M_F - M_NOM',
            unitMode: 'fixed', unit: '%', conversionEnabled: true, conversionSourceUnit: 'mV/V',
          },
          { id: 'RES', label: 'Resolution', order: 5, type: 'formula', expression: 'UUC_RES * UUC_TO_N' },
        ],
      },
    ],
    summaryFields: [
      { id: 'NPTS', label: 'Points', type: 'number', expression: 'col_count(M_NOM)' },
      { id: 'FMAX', label: 'Max force', type: 'number', expression: 'col_max(M_F)' },
    ],
    customFunctions: [],
    ...(reportBlocks ? { reportBlocks } : {}),
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u1',
    updatedBy: 'u1',
  };
}

/** A complete draft of the template without directions; reporting unit kN, the Job item's unit N. */
async function plainDraft(reportBlocks?: ReportBlock[]): Promise<string> {
  seedJob({
    resolution: '0.01',
    unit: 'N',
    certificateNumber: 'CERT-TEST-001',
    calibrationDate: '2026-10-01',
    calibrationMethods: 'M1',
    equipmentTypeId: PLAIN_EQTYPE_ID,
  });
  seedPlainStandard();
  await unitConversionRuleService.add({
    name: 'mV/V to %', fromUnit: 'mV/V', toUnit: '%', expression: 'VALUE * 100', active: true, createdBy: 'admin1',
  });
  await publish(plainTemplate(reportBlocks), PLAIN_EQTYPE_ID);
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  await calibrationRecordService.updateDraftRecord(recordId, {
    rows: [{ M_STDSEL: STD_A, M_NOM: 24.9, M_R: 2.5 }, { M_STDSEL: STD_A, M_NOM: 50.2, M_R: 5 }, {}],
    environment: [{ roundIndex: 1, temperatureC: 21.5 }],
    environmentInstrumentId: TMP_ID,
    reportUnit: 'kN',
  });
  return recordId;
}

/** NPTS = 2; FMAX = 10 × 5 = 50 N; reporting unit kN; the Job item's resolution 0.01 and unit N. */
const PLAIN_TEXT = 'Reporting unit {DIR_UNIT}; resolution {NUMTEXT(UUC_RES)} {UUC_UNIT}; {FIXED(SUMMARY_NPTS, 0)} points; highest {FIXED(SUMMARY_FMAX, 1)}';
const PLAIN_SENTENCE = 'Reporting unit kN; resolution 0.01 N; 2 points; highest 50.0';

async function readDraft(recordId: string): Promise<CalibrationRecord> {
  const draft = await calibrationRecordService.getRecordById(recordId);
  expect(draft!.status).toBe('draft');
  return draft!;
}

async function commit(recordId: string): Promise<CalibrationRecord> {
  await calibrationRecordService.commitRecord(recordId, 'tech1');
  const record = await calibrationRecordService.getRecordById(recordId);
  expect(record!.status).toBe('committed');
  return record!;
}

const storedDoc = (recordId: string) => store().get(`records/${recordId}`)!.data;

/**
 * A stored document with what legitimately differs between two runs replaced
 * by a fixed word — a Timestamp (its moment), a fake auto id (its counter) —
 * and every object's keys in sorted order, so equal JSON is a deep-equal
 * document.
 */
function normalisedDocument(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(normalisedDocument);
  if (value instanceof Date) return '<Date>';
  if (value !== null && typeof value === 'object') {
    if (typeof (value as { toDate?: unknown }).toDate === 'function') return '<Timestamp>';
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, normalisedDocument((value as Record<string, unknown>)[key])]),
    );
  }
  if (typeof value === 'string' && /^auto_\d+$/.test(value)) return '<auto id>';
  return value;
}

async function committedDocumentJson(recordId: string, dumpName: string): Promise<string> {
  await commit(recordId);
  const json = JSON.stringify(normalisedDocument(storedDoc(recordId)));
  if (process.env.PHASE_50D2_DUMP) {
    const { writeFileSync } = await import('node:fs');
    writeFileSync(`${process.env.PHASE_50D2_DUMP}-${dumpName}.json`, json);
  }
  return json;
}

const sha256 = (text: string) => createHash('sha256').update(text).digest('hex');

/**
 * D7's positive control: the SHA-256 of normalisedDocument(the committed
 * record document) for a template with no text block, recorded by running
 * this file on the code BEFORE this phase (2026-10-13, before any source file
 * was edited). A template without a text block must still commit exactly this.
 */
const FORCE_COMMIT_SHA256_BEFORE_50D2 = 'ce97dffe8e1c9e0265c3e6d9548ef25c7cc0ed934c563ed697524e471bda16f6';
const PLAIN_COMMIT_SHA256_BEFORE_50D2 = 'af5a7b14fe9fe01792b6dc15207b217ea0aaf3baf4cdbcfdadc7e5c6f7ef934d';

/** A deep copy of a stored value, Timestamps kept as they are (phase50c2DraftPreview.test.ts). */
function copyStored(value: unknown): unknown {
  if (value instanceof Date) return new Date(value.getTime());
  if (Array.isArray(value)) return value.map(copyStored);
  if (value !== null && typeof value === 'object' && typeof (value as { toDate?: unknown }).toDate !== 'function') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, copyStored(item)]));
  }
  return value;
}

function storeContents() {
  return new Map(
    [...store().entries()].map(([path, entry]) => [path, { entry, version: entry.version, data: copyStored(entry.data) }]),
  );
}

/** Nothing was written since `before`: the same entries, versions and data. */
function expectNoWrites(before: ReturnType<typeof storeContents>) {
  const after = storeContents();
  expect([...after.keys()]).toEqual([...before.keys()]);
  for (const [path, read] of before) {
    expect(after.get(path)!.entry, path).toBe(read.entry);
    expect(after.get(path)!.version, path).toBe(read.version);
    expect(after.get(path)!.data, path).toEqual(read.data);
  }
}

// ── E. Commit ───────────────────────────────────────────────────────────────

describe('E. commit freezes the sentences', () => {
  it('a two-direction Force record commits; each committed direction holds reportText: { TXT: <the sentence> }', async () => {
    const recordId = await forceDraft([textBlock(TXT)]);
    const record = await commit(recordId);
    expect(record.directions!.T.reportText).toEqual({ TXT: SENTENCE.Tension });
    expect(record.directions!.C.reportText).toEqual({ TXT: SENTENCE.Compression });
    // As stored, not only as read back.
    const stored = storedDoc(recordId);
    expect(stored.directions.T.reportText).toEqual({ TXT: SENTENCE.Tension });
    expect(stored.directions.C.reportText).toEqual({ TXT: SENTENCE.Compression });
    // With directions every sentence belongs to a direction: nothing on the record itself.
    expect('reportText' in stored).toBe(false);
    expect(record.reportText).toBeUndefined();
  });

  it('a record with a marker in its text still commits, and keeps the marker', async () => {
    const recordId = await forceDraft([textBlock('FN = {FIXED(SUMMARY_FN, 0)} {DIR_UNIT}; ratio = {FIXED(1 / (SUMMARY_FN - SUMMARY_FN), 2)}')]);
    const record = await commit(recordId);
    expect(record.recordNumber).toBe('FRC-001');
    for (const id of ['T', 'C']) {
      expect(record.directions![id].reportText).toEqual({
        TXT: 'FN = 50 kN; ratio = [unresolved: FIXED(1 / (SUMMARY_FN - SUMMARY_FN), 2)]',
      });
    }
  });

  it('a template without directions with one text block stores reportText on the record', async () => {
    const recordId = await plainDraft([textBlock(PLAIN_TEXT)]);
    const record = await commit(recordId);
    expect(record.reportText).toEqual({ TXT: PLAIN_SENTENCE });
    expect(storedDoc(recordId).reportText).toEqual({ TXT: PLAIN_SENTENCE });
  });

  it('a template with NO text block (Force, two directions): no reportText key anywhere; the document is the one written before this phase', async () => {
    const recordId = await forceDraft();
    const json = await committedDocumentJson(recordId, 'force');
    expect(keysAnywhere(storedDoc(recordId))).not.toContain('reportText');
    expect(sha256(json)).toBe(FORCE_COMMIT_SHA256_BEFORE_50D2);
  });

  it('a template with NO text block (without directions): no reportText key anywhere; the document is the one written before this phase', async () => {
    const recordId = await plainDraft();
    const json = await committedDocumentJson(recordId, 'plain');
    expect(keysAnywhere(storedDoc(recordId))).not.toContain('reportText');
    expect(sha256(json)).toBe(PLAIN_COMMIT_SHA256_BEFORE_50D2);
  });
});

// ── F. Draft preview ────────────────────────────────────────────────────────

describe('F. buildDraftPreview carries the same reportText, and writes nothing', () => {
  it('Force, two directions', async () => {
    const recordId = await forceDraft([textBlock(TXT)]);
    const draft = await readDraft(recordId);
    const before = storeContents();
    const preview = await calibrationRecordService.buildDraftPreview(draft);
    expectNoWrites(before);
    expect(preview.issues).toEqual([]);
    expect(preview.record.directions!.T.reportText).toEqual({ TXT: SENTENCE.Tension });
    expect(preview.record.directions!.C.reportText).toEqual({ TXT: SENTENCE.Compression });
    expect(preview.record.reportText).toBeUndefined();

    const committed = await commit(recordId);
    expect(preview.record.directions!.T.reportText).toEqual(committed.directions!.T.reportText);
    expect(preview.record.directions!.C.reportText).toEqual(committed.directions!.C.reportText);
  });

  it('without directions', async () => {
    const recordId = await plainDraft([textBlock(PLAIN_TEXT)]);
    const draft = await readDraft(recordId);
    const before = storeContents();
    const preview = await calibrationRecordService.buildDraftPreview(draft);
    expectNoWrites(before);
    expect(preview.issues).toEqual([]);
    expect(preview.record.reportText).toEqual({ TXT: PLAIN_SENTENCE });

    const committed = await commit(recordId);
    expect(preview.record.reportText).toEqual(committed.reportText);
  });
});

// ── G. Approve ──────────────────────────────────────────────────────────────

const signature = (signerName: string) => ({ signatureData: 'sig', signerName, signedDate: new Date() });
const FORCE_LABELS = { T: 'Tension', C: 'Compression' };

async function review(recordId: string) {
  await calibrationRecordService.reviewRecord(recordId, signature('Reviewer'), 'reviewer1');
  expect((await calibrationRecordService.getRecordById(recordId))!.status).toBe('reviewed');
}

async function approveError(recordId: string): Promise<Error> {
  const before = storeContents();
  const error = await calibrationRecordService.approveRecord(recordId, signature('Approver'), 'approver1').catch((e) => e);
  expect(error).toBeInstanceOf(Error);
  expectNoWrites(before);
  expect((await calibrationRecordService.getRecordById(recordId))!.status).toBe('reviewed');
  return error as Error;
}

describe('G. approveRecord refuses a marker; the status stays "reviewed"', () => {
  it('a marker in one direction: refused, that direction named', async () => {
    const recordId = await forceDraft([textBlock('q = {FIXED(1 / DIR_IS_T, 2)}')]);
    const committed = await commit(recordId);
    expect(committed.directions!.T.reportText).toEqual({ TXT: 'q = 1.00' });
    expect(committed.directions!.C.reportText).toEqual({ TXT: 'q = [unresolved: FIXED(1 / DIR_IS_T, 2)]' });
    await review(recordId);

    const error = await approveError(recordId);
    expect(error.message).toBe(
      'This record cannot be approved: certificate text could not be filled — Compression: [unresolved: FIXED(1 / DIR_IS_T, 2)]',
    );
    expect(error.message).toBe(unresolvedTextReason(committed, FORCE_LABELS));
  });

  it('a marker in both directions: one line per marker, in template order', async () => {
    const recordId = await forceDraft([textBlock('ratio = {FIXED(1 / (SUMMARY_FN - SUMMARY_FN), 2)}')]);
    await commit(recordId);
    await review(recordId);
    const error = await approveError(recordId);
    expect(error.message).toBe(
      'This record cannot be approved: certificate text could not be filled — ' +
        'Tension: [unresolved: FIXED(1 / (SUMMARY_FN - SUMMARY_FN), 2)]\n' +
        'Compression: [unresolved: FIXED(1 / (SUMMARY_FN - SUMMARY_FN), 2)]',
    );
  });

  it('without directions: no direction label', async () => {
    const recordId = await plainDraft([textBlock('ratio = {FIXED(1 / 0, 2)}')]);
    await commit(recordId);
    await review(recordId);
    const error = await approveError(recordId);
    expect(error.message).toBe('This record cannot be approved: certificate text could not be filled — [unresolved: FIXED(1 / 0, 2)]');
  });

  it('no marker: allowed', async () => {
    const recordId = await forceDraft([textBlock(TXT)]);
    await commit(recordId);
    await review(recordId);
    await calibrationRecordService.approveRecord(recordId, signature('Approver'), 'approver1');
    expect((await calibrationRecordService.getRecordById(recordId))!.status).toBe('approved');
  });

  it('a record with no reportText approves exactly as before: only the four approve keys change', async () => {
    const recordId = await forceDraft();
    await commit(recordId);
    await review(recordId);
    const before = copyStored(storedDoc(recordId)) as Record<string, unknown>;
    await calibrationRecordService.approveRecord(recordId, signature('Approver'), 'approver1');
    const after = storedDoc(recordId) as Record<string, unknown>;
    expect(Object.keys(before).filter((key) => !(key in after))).toEqual([]);
    const changed = Object.keys(after)
      .filter((key) => JSON.stringify(normalisedDocument(after[key])) !== JSON.stringify(normalisedDocument(before[key])))
      .sort();
    expect(changed).toEqual(['approvedAt', 'approvedBy', 'approverSignature', 'status']);
    expect(after.status).toBe('approved');
  });

  it('a record committed before this phase (no reportText) of a template that now has a text block approves', async () => {
    // Approve reads only the text frozen on the record (D2): it never fills
    // the template's text again, so a record without reportText has no marker.
    const recordId = await forceDraft([textBlock('ratio = {FIXED(1 / (SUMMARY_FN - SUMMARY_FN), 2)}')]);
    await commit(recordId);
    const entry = store().get(`records/${recordId}`)!;
    const { T, C } = entry.data.directions;
    const { reportText: _t, ...plainT } = T;
    const { reportText: _c, ...plainC } = C;
    store().set(`records/${recordId}`, { data: { ...entry.data, directions: { T: plainT, C: plainC } }, version: entry.version + 1 });
    expect(keysAnywhere(storedDoc(recordId))).not.toContain('reportText');
    await review(recordId);
    await calibrationRecordService.approveRecord(recordId, signature('Approver'), 'approver1');
    expect((await calibrationRecordService.getRecordById(recordId))!.status).toBe('approved');
  });
});

// ── H. unresolvedTextReason ─────────────────────────────────────────────────

describe('H. unresolvedTextReason(record, directionLabels)', () => {
  const PREFIX = 'This record cannot be approved: certificate text could not be filled — ';

  it('null without any reportText, and when no stored text holds a marker', () => {
    expect(unresolvedTextReason({}, {})).toBeNull();
    expect(unresolvedTextReason({ reportText: { TXT: 'All fine.' } }, {})).toBeNull();
    expect(
      unresolvedTextReason({ directions: { T: { rows: [], reportText: { TXT: 'Fine.' } }, C: { rows: [] } } }, FORCE_LABELS),
    ).toBeNull();
  });

  it("a record's own text: the marker, with no direction label", () => {
    expect(unresolvedTextReason({ reportText: { TXT: 'r = [unresolved: UUC_RES] N' } }, {})).toBe(`${PREFIX}[unresolved: UUC_RES]`);
  });

  it('directions: one line per marker, labelled, in the order of directionLabels', () => {
    const record = {
      directions: {
        C: { rows: [], reportText: { A: 'x [unresolved: X] y [unresolved: Y]' } },
        T: { rows: [], reportText: { A: '[unresolved: Z]', B: 'no marker' } },
      },
    };
    expect(unresolvedTextReason(record, FORCE_LABELS)).toBe(
      `${PREFIX}Tension: [unresolved: Z]\nCompression: [unresolved: X]\nCompression: [unresolved: Y]`,
    );
  });

  it('a direction without a label is named by its id', () => {
    expect(unresolvedTextReason({ directions: { Q: { rows: [], reportText: { A: '[unresolved: Q1]' } } } }, FORCE_LABELS)).toBe(
      `${PREFIX}Q: [unresolved: Q1]`,
    );
  });
});

// ── I. Revision ─────────────────────────────────────────────────────────────

describe('I. a revision does not copy reportText (like summary)', () => {
  it('two directions: each direction of the revision draft starts without reportText', async () => {
    const recordId = await forceDraft([textBlock(TXT)]);
    const committed = await commit(recordId);
    expect(committed.directions!.T.reportText).toEqual({ TXT: SENTENCE.Tension });

    const revisionId = await calibrationRecordService.createRevision(recordId, 'Wrong serial number', 'tech1');
    const revision = await readDraft(revisionId);
    for (const id of ['T', 'C']) {
      expect(revision.directions![id].rows).toHaveLength(10);
      expect(revision.directions![id].summary).toBeUndefined();
      expect(revision.directions![id].reportText).toBeUndefined();
    }
    expect(keysAnywhere(storedDoc(revisionId))).not.toContain('reportText');
  });

  it("without directions: the revision draft has no record reportText", async () => {
    const recordId = await plainDraft([textBlock(PLAIN_TEXT)]);
    const committed = await commit(recordId);
    expect(committed.reportText).toEqual({ TXT: PLAIN_SENTENCE });

    const revisionId = await calibrationRecordService.createRevision(recordId, 'Wrong serial number', 'tech1');
    const revision = await readDraft(revisionId);
    expect(revision.reportText).toBeUndefined();
    expect(keysAnywhere(storedDoc(revisionId))).not.toContain('reportText');
  });
});
````

### `src/modules/recorder/formula/textFunctions.ts`

````ts
/**
 * textFunctions.ts
 *
 * Phase 50D2 — the six names that exist ONLY inside the `{…}` of a report
 * TEXT block (ADR-017 D6): three functions that write a number the way a
 * certificate prints it, and three values the caller supplies for the
 * sentence being filled.
 *
 *   FIXED(x, n)   x rounded to n decimals (Excel ROUND: half away from zero),
 *                 padded with zeros to exactly n, a comma every three digits
 *                 of the whole part (owner decision D5)
 *   NUMTEXT(x)    x as recorded, not rounded: at most 15 significant digits,
 *                 no trailing zeros, commas in the whole part (D6)
 *   DECIMALS(x)   how many decimals NUMTEXT(x) writes — a NUMBER, so
 *                 FIXED(v, DECIMALS(UUC_RES)) prints v at the resolution
 *   DIR_NAME, DIR_UNIT, UUC_UNIT — see TextPlaceholderValues
 *
 * They are deliberately NOT in BUILTIN_FUNCTIONS: that map is numeric
 * (numbers in, a number out) and shared with every column formula and summary
 * field, where a value of "5,000" would break every formula reading it. They
 * resolve only when the block context carries `textPlaceholder`
 * (evaluator.ts), and Verify accepts them only when told it is checking a text
 * placeholder (validator.ts).
 *
 * Rounding goes through roundHalfAwayFromZero and nothing else. Digits are
 * written out from `toExponential` text — the decimal-exponent route
 * numeric.ts takes too — never `toFixed`/`toPrecision`, which switch to
 * exponent notation for very large or very small numbers.
 *
 * Pure functions only.
 */

import { awaitingInput, invalidComputation } from './errors';
import type { FormulaValue } from './evaluator';
import { roundHalfAwayFromZero } from './numeric';

/** The text functions, with the number of arguments each takes. */
const TEXT_FUNCTION_ARITY: Record<string, number> = { FIXED: 2, NUMTEXT: 1, DECIMALS: 1 };

/** The three values only report text may read. Never in the env map. */
export const TEXT_PLACEHOLDER_NAMES = ['DIR_NAME', 'DIR_UNIT', 'UUC_UNIT'] as const;

export type TextPlaceholderName = (typeof TEXT_PLACEHOLDER_NAMES)[number];

/**
 * What the caller of a text placeholder supplies:
 *   DIR_NAME  the direction's label in the pinned template; left out for a
 *             template without directions, where it is not available
 *   DIR_UNIT  the reporting unit of that direction (or of the record), as stored
 *   UUC_UNIT  the UUC unit the direction (or record) was evaluated with
 * A value that is null, undefined or blank reads as awaiting input, so the
 * sentence shows a marker — never an empty string.
 */
export type TextPlaceholderValues = Partial<Record<TextPlaceholderName, string | null>>;

/** The most decimals FIXED writes (a whole number from 0 to 10). */
const MAX_FIXED_DECIMALS = 10;

/** NUMTEXT writes at most this many significant digits. */
const NUMTEXT_SIGNIFICANT_DIGITS = 15;

export function isTextFunction(name: string): boolean {
  return Object.prototype.hasOwnProperty.call(TEXT_FUNCTION_ARITY, name);
}

/** How many arguments a text function takes. */
export function textFunctionArity(name: string): number {
  return TEXT_FUNCTION_ARITY[name];
}

export function isTextPlaceholderName(name: string): name is TextPlaceholderName {
  return (TEXT_PLACEHOLDER_NAMES as readonly string[]).includes(name);
}

/** Verify's refusal for any of the six names outside a text placeholder. */
export function textOnlyMessage(name: string): string {
  return `'${name}' can only be used inside report text.`;
}

/** DIR_NAME names a direction, so a template without directions has none. */
export const DIR_NAME_WITHOUT_DIRECTIONS = "'DIR_NAME' is only available in a template with directions.";

/** DIR_NAME, DIR_UNIT or UUC_UNIT from the values the caller supplied. */
export function readTextPlaceholderName(values: TextPlaceholderValues, name: TextPlaceholderName): string {
  if (name === 'DIR_NAME' && !Object.prototype.hasOwnProperty.call(values, name)) {
    throw invalidComputation(DIR_NAME_WITHOUT_DIRECTIONS);
  }
  const value = values[name];
  if (typeof value !== 'string' || value.trim() === '') {
    throw awaitingInput(`${name} has no value yet.`);
  }
  return value;
}

/** Calls FIXED, NUMTEXT or DECIMALS on already-evaluated arguments. */
export function callTextFunction(name: string, args: FormulaValue[]): FormulaValue {
  const arity = TEXT_FUNCTION_ARITY[name];
  if (args.length !== arity) {
    throw invalidComputation(`${name} expects ${arity} argument(s), got ${args.length}.`);
  }
  const x = requireFiniteNumber(args[0], `Argument 1 of ${name}()`);
  if (name === 'NUMTEXT') return writeDecimal(asRecorded(x));
  if (name === 'DECIMALS') return asRecorded(x).fraction.length;

  const decimals = args[1];
  if (typeof decimals !== 'number' || !Number.isInteger(decimals) || decimals < 0 || decimals > MAX_FIXED_DECIMALS) {
    throw invalidComputation(
      `Argument 2 of FIXED() must be a whole number of decimals from 0 to ${MAX_FIXED_DECIMALS}, but received ${describe(decimals)}.`,
    );
  }
  return fixed(x, decimals);
}

function requireFiniteNumber(value: FormulaValue, description: string): number {
  if (typeof value !== 'number') {
    throw invalidComputation(`${description} expects a number but received ${describe(value)}.`);
  }
  if (!Number.isFinite(value)) {
    throw invalidComputation(`${description} is not a finite number.`);
  }
  return value;
}

function describe(value: FormulaValue): string {
  if (typeof value === 'string') return 'text';
  if (typeof value === 'boolean') return 'a true/false value';
  return String(value);
}

/** A number written out in full: its sign, the digits before the point, and after it. */
interface DecimalDigits {
  negative: boolean;
  /** At least "0"; never a leading zero otherwise. */
  whole: string;
  /** Trailing zeros removed; "" when there are none. */
  fraction: string;
}

/**
 * `toExponential` text ("-1.2345e+3", "5e-7", "1.00000000000000e-1") written
 * out in full. -0 has no sign in that text, so a value that rounds to zero is
 * written without a minus sign.
 */
function expandExponential(text: string): DecimalDigits {
  const negative = text.startsWith('-');
  const [mantissa, exponent] = (negative ? text.slice(1) : text).split('e');
  const digits = mantissa.replace('.', '');
  // How many of `digits` stand before the decimal point.
  const point = Number(exponent) + 1;
  let whole: string;
  let fraction: string;
  if (point <= 0) {
    whole = '0';
    fraction = '0'.repeat(-point) + digits;
  } else if (point >= digits.length) {
    whole = digits + '0'.repeat(point - digits.length);
    fraction = '';
  } else {
    whole = digits.slice(0, point);
    fraction = digits.slice(point);
  }
  return { negative, whole, fraction: fraction.replace(/0+$/, '') };
}

/** "1234567" → "1,234,567". */
function withThousands(whole: string): string {
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function writeDecimal({ negative, whole, fraction }: DecimalDigits): string {
  return `${negative ? '-' : ''}${withThousands(whole)}${fraction ? `.${fraction}` : ''}`;
}

/** NUMTEXT's digits: x to at most 15 significant digits, unrounded otherwise. */
function asRecorded(x: number): DecimalDigits {
  return expandExponential(x.toExponential(NUMTEXT_SIGNIFICANT_DIGITS - 1));
}

function fixed(x: number, decimals: number): string {
  const rounded = roundHalfAwayFromZero(x, decimals);
  // The shortest text of a number rounded to n decimals has at most n of
  // them, so padding is all that is needed. Kept loud rather than trimmed if
  // that ever failed, so a wrong digit can never print silently.
  const { negative, whole, fraction } = expandExponential(rounded.toExponential());
  if (fraction.length > decimals) {
    throw invalidComputation(`FIXED could not write ${x} with ${decimals} decimals.`);
  }
  const padded = fraction.padEnd(decimals, '0');
  return `${negative ? '-' : ''}${withThousands(whole)}${decimals > 0 ? `.${padded}` : ''}`;
}
````
