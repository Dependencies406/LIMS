# Phase 50D3 — Free Remark per direction: RESULT

Built 2026-10-15 in `C:\Users\seela\Desktop\LIMS-New` on `feature/trace-ui`. Nothing committed, nothing
stashed, no dev server started, no Firestore, no admin script.

**Outcome:** every Task 1 test failed first for the right reasons and passes now. A typed remark is frozen
normalised and prints as `Remark:  …`. A blank remark prints nothing, with no marker. A template that does
not read REMARK commits the same document as without a remark (proved twice, once against 50D2's recorded
SHA-256). A committed record refuses the edit. A revision carries the remark. Full suite: **183 files,
3343 tests, 0 failures; tsc 0**. No existing test was edited.

Two owner rulings were taken mid-session, on two stale facts in the prompt (see §8):
- Task 5's files were already in `docs/completed/` → **Continue** (owner, 2026-10-15).
- Test Data needed its import line 69 changed, which is outside `:391-395` → **Yes, add the import** (owner, 2026-10-15).

---

## 1. Pre-work

```
git branch
  feature/analysis-module
  feature/calculation-trace
  feature/ci-test-gate
  feature/data-recorder
* feature/trace-ui
  master
  recovery-before-20251128-113145
  recovery/20251128-115142

git worktree list
C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]

git status --porcelain   → 254 entries (saved at session start; compared in §9)
```

Node processes (`Get-CimInstance Win32_Process -Filter "Name='node.exe'"`):

| PID | Command line |
|---|---|
| 27188 | `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev` |
| 27288 | `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` — listening on `[::1]:5173` |
| 14960, 24532, 7348, 27164 | `npx-cli.js -y @modelcontextprotocol/server-pdf --stdio` (the PDF viewer plugin) |
| 15628, 9968, 8436, 26056 | `C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\...\server-pdf\dist\index.js --stdio` |

The dev server runs from `C:\Users\seela\Desktop\LIMS-New`, and nothing runs from `LIMS-New-Backup`.
It was already running and was not touched.

**Baseline** (before any edit): `181 passed (181)` files, `3302 passed (3302)` tests; `npx tsc --noEmit` exit 0.

**Search: TEXT_PLACEHOLDER_NAMES / isTextPlaceholderName / TextPlaceholderValues in src/**

| Hit | Use |
|---|---|
| `formula/textFunctions.ts:16, :41, :43, :54, :71-72, :84` | the definitions |
| `formula/evaluator.ts:39-41` (import), `:129` (`textPlaceholder?: TextPlaceholderValues`), `:418-419` | resolves a name only while a text placeholder is filled |
| `formula/validator.ts:36` (import), `:421` | Verify's text-placeholder branch |

No test file imports them, and no list shown to users (autocomplete, help, the variable list) reads
`TEXT_PLACEHOLDER_NAMES`. So adding REMARK changes no autocomplete or help entry. (Help and autocomplete
were out of scope and were not changed.)

**Search: a custom function, section, column, input or summary field with id REMARK in any template fixture
under src/** — none. `grep -rn "REMARK" src/` found nothing before this phase. Case-insensitive hits are all
unrelated: the Job item `remark` field (JobModal, PDF equipment table), `generalRemarks` and the like.
Nothing to stop on.

## 2. Task 1 — failing first, then passing

`src/services/__tests__/phase50d3FreeRemark.test.ts`, run before any source edit:

```
 Test Files  1 failed (1)
      Tests  31 failed | 3 passed (34)
```

Why they failed (grouped):
- `TypeError: normaliseRemark is not a function` / `textBlocksUseRemark is not a function` — B and C (the exports did not exist).
- A: `'REMARK' is a measurement column, w…` instead of `'REMARK' is only available in a template with directions.`; `[[unresolved: REMARK]]` instead of `[]`. REMARK was not a text name yet.
- D: Verify gave 2 issues instead of none, and other messages.
- E, G, H, I: `TemplateNotPublishableError: Template has 2 unresolved issue(s)` — the REM block could not be published while REMARK was unknown.
- F (first test) and J: `expected undefined to be 'x'` — the draft did not keep `remark` (`directionToDocument` dropped it).

The 3 that passed are controls that must pass both before and after: "REMARK not supplied → both
placeholders give a marker", "REMARK in a table block's block context is unknown", and F "no text block, T
remark 'x' → the document 50D2 recorded".

One fix to the test itself before this run, not to any code: the F hash test first seeded its own Job id
and title, which reach `contextSnapshot`, so the hash could not match. It now seeds 50D2's `job50d2` /
`Certificate text 50D2` exactly (a comment in the file says why).

After Task 2: A–D pass (`24 passed | 10 skipped`); full suite `9 failed | 3327 passed` — only the new E–J.
After Task 3: `Tests  34 passed (34)`; full suite `182 passed`, `3336 passed`; tsc 0.

## 3. Source files changed

Line numbers are in the file as it is now. Counts are this phase's own lines, compared with the copies
taken at session start (the scratchpad backup).

| File | Lines (now) | +/− | Why |
|---|---|---|---|
| `src/modules/recorder/formula/textFunctions.ts` | 7, 16, 40-41, 51-57, 88-102 | +23 −7 | REMARK added to the names; `REMARK_WITHOUT_DIRECTIONS`; blank is "" |
| `src/modules/recorder/formula/validator.ts` | 37, 421-422, 428-429 | +5 −1 | REMARK in a text block of a template without directions → the message |
| `src/services/reportBlockText.ts` | 30, 168-190 | +25 −0 | `normaliseRemark`, `textBlocksUseRemark` (add only) |
| `src/services/calibrationRecordService.ts` | 71, 282-283, 302, 319, 347, 479-480, 531-533, 543-545, 585-587 | +17 −3 | read/write `remark`; revision copies it; commit passes REMARK and freezes it |
| `src/types/index.ts` | 1016-1020, 1290-1297 | +13 −4 | `RecordDirectionData.remark`; `ReportBlock.text` comment corrected |
| `src/modules/recorder/components/DirectionPanel.tsx` | 48, 377-404 | +29 −0 | the Remark box |
| `src/modules/recorder/components/TestDataRecordPreview.tsx` | 69, 395 | +2 −1 | REMARK in "Show certificate text" (line 69: owner ruling) |
| `src/pages/RecorderTemplateBuilderPage.tsx` | 1905-1906 | +2 −1 | the hint's REMARK example |
| `docs/FORMULA_REFERENCE.md` | 790 | +1 | REMARK, English and Thai (appended) |
| `docs/adr/ADR-017-report-blocks.md` | 80-85 | +6 | D5 "Amended by Phase 50D3" paragraph |

`evaluator.ts` was **not** edited: REMARK resolves through `readTextPlaceholderName` as it stands (the
evaluator calls it for every name in `TEXT_PLACEHOLDER_NAMES`, ahead of every other lookup).
Line endings are kept: validator.ts, types/index.ts and DirectionPanel.tsx are still all-CRLF (CR count =
LF count: 938, 1762, 536); the other files are still LF only.

### readTextPlaceholderName (textFunctions.ts:88-108)

```ts
/** Phase 50D3: REMARK is a direction's remark, so a template without directions has none. */
export const REMARK_WITHOUT_DIRECTIONS = "'REMARK' is only available in a template with directions.";

/** DIR_NAME, DIR_UNIT, UUC_UNIT or REMARK from the values the caller supplied. */
export function readTextPlaceholderName(values: TextPlaceholderValues, name: TextPlaceholderName): string {
  if (name === 'DIR_NAME' && !Object.prototype.hasOwnProperty.call(values, name)) {
    throw invalidComputation(DIR_NAME_WITHOUT_DIRECTIONS);
  }
  if (name === 'REMARK') {
    if (!Object.prototype.hasOwnProperty.call(values, name)) {
      throw invalidComputation(REMARK_WITHOUT_DIRECTIONS);
    }
    // Phase 50D3: no remark is "", so the sentence simply leaves it out.
    const remark = values.REMARK;
    return typeof remark === 'string' && remark.trim() !== '' ? remark : '';
  }
  const value = values[name];
  if (typeof value !== 'string' || value.trim() === '') {
    throw awaitingInput(`${name} has no value yet.`);
  }
  return value;
}
```

The list (`:41`) is now `['DIR_NAME', 'DIR_UNIT', 'UUC_UNIT', 'REMARK']`. DIR_NAME, DIR_UNIT and UUC_UNIT
behave exactly as before.

### Validator (validator.ts:419-433)

```ts
    if (isTextPlaceholderName(name)) {
      if (!textPlaceholder) {
        issues.push({ message: textOnlyMessage(name), ...position });
      } else if (name === 'DIR_NAME' && (template.directionIds ?? []).length === 0) {
        issues.push({ message: DIR_NAME_WITHOUT_DIRECTIONS, ...position });
      } else if (name === 'REMARK' && (template.directionIds ?? []).length === 0) {
        issues.push({ message: REMARK_WITHOUT_DIRECTIONS, ...position });
      }
      return;
    }
```

### normaliseRemark and textBlocksUseRemark (reportBlockText.ts:169-190)

```ts
export function normaliseRemark(text: string): string {
  return text.replace(/\r\n|\n|\r/g, ' ').trim();
}

export function textBlocksUseRemark(blocks: readonly ReportBlock[] | undefined): boolean {
  return (blocks ?? []).some(
    (block) =>
      block.kind === 'text' &&
      extractPlaceholders(block.text ?? '').some((placeholder) => /\bREMARK\b/.test(placeholder.expression)),
  );
}
```

### The commit change (calibrationRecordService.ts, evaluateDirectionsForCommit)

```ts
  const textBlocks = hasTextBlock(snapshot);
  // Phase 50D3: a remark is frozen only when the pinned template prints it.
  const usesRemark = textBlocksUseRemark(snapshot.reportBlocks);
  …
    // Phase 50D3 (R3): the remark as frozen and printed — line breaks made
    // spaces, ends trimmed; "" when there is none.
    const remark = normaliseRemark(data?.remark ?? '');
    const evaluation = evaluateMockup(
      …,
      { DIR_NAME: direction.label, DIR_UNIT: data?.reportUnit ?? null, UUC_UNIT: uuc.uucUnit, REMARK: remark },
    );
  …
    committed[direction.id] = {
      …
      ...(textBlocks ? { reportText: frozenReportText(evaluation.texts) } : {}),
      // Phase 50D3 (R2): the remark, frozen — only when the template prints
      // REMARK and there is one, so every other direction is unchanged.
      ...(usesRemark && remark !== '' ? { remark } : {}),
    };
```

Also in this file: `directionFromDocument` reads `remark` when it is not null; `directionToDocument` writes
it when it is defined (absent stays absent); `directionsForRevision` copies it when defined. The
record-level path (no directions, `:874`) gets no REMARK, as instructed. `buildDraftPreview` needed no
change, because it goes through the same `evaluateForCommit`. The draft guard in `updateDraftRecord` is
unchanged.

### The panel box (DirectionPanel.tsx:377-404)

```tsx
      {/* Phase 50D3: the free remark, only when a text block prints REMARK.
          Typing is local; blur saves, as the direction input boxes. */}
      {textBlocksUseRemark(template.reportBlocks) && (
        <div className="flex flex-col gap-1 text-sm" data-testid={`direction-remark-${direction.id}`}>
          <div className="flex items-center gap-2">
            <label className="font-medium text-gray-700" htmlFor={`remark-${direction.id}`}>
              Remark (prints on the certificate)
            </label>
            <span className="font-mono text-[10px] text-gray-400">REMARK</span>
          </div>
          {isReadOnly ? (
            <span className="text-gray-600" data-testid={`frozen-remark-${direction.id}`}>
              {data.remark ? data.remark : '—'}
            </span>
          ) : (
            <textarea
              id={`remark-${direction.id}`}
              aria-label={`${label} remark`}
              rows={2}
              value={data.remark ?? ''}
              onChange={(e) => onPatch(direction.id, { remark: e.target.value === '' ? undefined : e.target.value }, false)}
              onBlur={() => onPatch(direction.id, {}, true)}
              className="w-full max-w-xl border border-gray-300 rounded px-2 py-1 text-sm bg-yellow-50"
            />
          )}
        </div>
      )}
```

The box sits below the direction-input boxes and above the reporting-unit warning. The only other change
to the panel is the import on line 48.

### Test Data (TestDataRecordPreview.tsx)

Line 69 gains `normaliseRemark` in the existing `reportBlockText` import. Line 395 adds
`REMARK: normaliseRemark(data.remark ?? ''),` to the direction's names. The record-level branch (`:407-410`)
is untouched.

## 4. Row and summary contexts are unchanged

These pass, unedited, in the final run:
```
 ✓ src/services/__tests__/blockContextIsolation.test.ts (40 tests)
 ✓ src/services/__tests__/standardNamespaceIsolation.test.ts (20 tests)
 ✓ src/services/__tests__/phase50d2CertificateText.test.ts (63 tests)
 ✓ src/pages/__tests__/phase50d2CertificateTextScreens.test.tsx (11 tests)
```
50D2's `FORCE_COMMIT_SHA256_BEFORE_50D2` and `PLAIN_COMMIT_SHA256_BEFORE_50D2` still match, so a template
without a text block still commits the document from before 50D2. The new test also checks that hash with
a remark typed into the draft (F, second test).

REMARK in a column formula or a summary field gives `'REMARK' can only be used inside report text.` (D);
in block context without the text-placeholder flag it stays unknown (A, last test).

## 5. git diff --stat, and the new test files

`git diff --stat` compares against HEAD, so it also counts all the uncommitted work from earlier phases on
this branch. This phase's own lines are in the §3 table.

```
 docs/FORMULA_REFERENCE.md                          |  112 +-
 docs/adr/ADR-017-report-blocks.md                  |   12 +
 src/modules/recorder/components/TestDataRecordPreview.tsx  (untracked — not in the stat)
 src/modules/recorder/formula/textFunctions.ts              (untracked — not in the stat)
 src/modules/recorder/formula/validator.ts          |  241 ++++-
 src/pages/RecorderTemplateBuilderPage.tsx          |  414 +++++++-
 src/services/calibrationRecordService.ts           | 1096 +++++++++++++++++---
 src/services/reportBlockText.ts                    |   25 +
 src/types/index.ts                                 |  225 +++-
 … (77 files in total) …
 77 files changed, 7472 insertions(+), 1591 deletions(-)
```

Of these, only `reportBlockText.ts` (+25) holds nothing but this phase. `DirectionPanel.tsx`,
`textFunctions.ts` and `TestDataRecordPreview.tsx` are untracked files from earlier phases.

New test files (full content at the end of this file):
- `src/services/__tests__/phase50d3FreeRemark.test.ts` — 34 tests (A–J)
- `src/modules/recorder/components/__tests__/phase50d3RemarkBox.test.tsx` — 7 tests (Task 4)

## 6. Totals after

```
npm test
 Test Files  183 passed (183)
      Tests  3343 passed (3343)        (3302 + 34 + 7)
npx tsc --noEmit  → exit 0
```

**Test files changed:** only the two new ones. Proof: listing every file under `src/`, `docs/`, `scripts/`,
`firestore.rules` and `package.json` modified after the session's first snapshot (10:13:45) gives exactly
the 10 files in §3 plus the 2 new test files. No other file, test or otherwise, was written.

## 7. What the owner sees in Test Data

1. Recorder Templates → Force ISO 7500-1 → Report Blocks → "+ text", ID `REM`, text
   `{"Remark:  " if REMARK != "" else ""}{REMARK}`. Under the box, the hint now ends with that example and
   "(only in a template with directions)".
2. Verify: no issue about REM. (Force has directions.)
3. Test Data → tick **Tension performed**. Under the Tension direction-input boxes (Zero after Run 1–3) is a
   box **Remark (prints on the certificate)**, with a small grey `REMARK` after the label. It is a two-line
   yellow box. Type `Grip replaced เปลี่ยนปากจับ`.
4. **Show certificate text** → the REM line reads `REM  Remark:  Grip replaced เปลี่ยนปากจับ` (block id in
   small grey, then the sentence).
5. Clear the box and press **Show certificate text** again → the REM line shows only the grey `REM`, with
   no red marker.

**The grid does not need to be filled** for the Remark line to appear. The REM placeholders read only
REMARK, and the test runs it with an empty grid (`phase50d3RemarkBox.test.tsx`, "the owner check: Tension
ticked, no grid filled"). A sentence that also uses a summary value would still need the grid, as in 50D2.
Nothing is written to Firestore by Test Data (checked: no write function called).

Two more things the owner may notice:
- A line break typed in the box prints as one space in "Show certificate text", the same as commit will
  freeze it.
- Tension and Compression each have their own box. Only the ticked directions' lines are shown.

## 8. What in the prompt proved wrong

1. **Task 5 / Context:** "`docs/PHASE_50D2B_RESULT.md` (moves to `docs/completed/` in Task 5)".
   Both 50D2B files were already in `docs/completed/` (untracked there, dated 2026-10-14), and neither was in
   the `docs/` root. Reported before building; the owner ruled **Continue**. Task 5 moved nothing.
2. **Constraints:** "TestDataRecordPreview.tsx (:391-395 only)". Passing the normalised remark needs
   `normaliseRemark` imported, which is line 69. Reported before editing; the owner ruled **Yes, add the
   import**. Nothing else outside :391-395 was changed. Its comment at `:362-365` still lists only DIR_NAME,
   DIR_UNIT and UUC_UNIT, because it was outside the allowed lines.
3. **Task 1 D:** "Verify (validateRecorderTemplate)". No function has that name. Verify is `verifyTemplate`
   in `recorderTemplateValidation.ts:560`, and the test uses it.
4. **docs/FORMULA_REFERENCE.md:** the section opens "These six work only inside…" (and the Thai
   "ทั้งหกชื่อนี้"). With REMARK there are seven, but the constraint was "append only", so "six" was left.
   `textFunctions.ts`' header also says "six" and now adds "Phase 50D3 adds a fourth value, REMARK".
5. Every line reference in "Verified by the planner" was checked against the files and was right (±1 line).
   The firestore.rules draft → draft branch (`:369`) has no field allow-list, as stated.

Behaviour to know (as designed, not errors):
- "Uses REMARK" is a word match on the placeholder's expression, so `{"REMARK"}` (REMARK inside a string)
  also counts. `REMARKS`, `SUMMARY_REMARK` and REMARK outside braces do not (tested in C).
- A remark typed while Draft is kept as typed, line breaks included. Only commit, Test Data and the draft
  preview normalise it.
- A ticked direction with no calibration point is still refused at commit (F5), so its remark is never
  frozen. That is unchanged.

## 9. git status compared with the start

Before: 254 entries. After (before this file): 256 entries. Diffing the two `git status --porcelain` lists:

```
>  M src/services/reportBlockText.ts                                          (was clean)
> ?? src/modules/recorder/components/__tests__/phase50d3RemarkBox.test.tsx    (new)
> ?? src/services/__tests__/phase50d3FreeRemark.test.ts                       (new)
```
plus this file, `?? docs/PHASE_50D3_RESULT.md`. Every other file this phase edited was already `M` or
`??` at the start, so its status line did not change.

**Files moved in Task 5:** none (see §8, item 1). The `docs/` root holds only `FORMULA_REFERENCE.md`,
`PHASE_50_STATUS.md`, `PHASE_50D3_PROMPT_FREE_REMARK.md` and this file.

---

## Appendix A — src/services/__tests__/phase50d3FreeRemark.test.ts

```ts
/**
 * phase50d3FreeRemark.test.ts
 *
 * Phase 50D3 Task 1 — the gate, written before the code. A free Remark per
 * direction: the technician types it while Draft (R2), commit freezes it with
 * its line breaks made single spaces and its ends trimmed (R3), and a report
 * text block reads it as REMARK — blank is "", never a marker. Only a template
 * that prints REMARK stores one, so every other template commits exactly as
 * before.
 *
 *   A. REMARK filled through a text placeholder (interpolateBlockText and
 *      evaluateMockup, in block context)
 *   B. normaliseRemark
 *   C. textBlocksUseRemark
 *   D. Verify
 *   E. commit freezes the normalised remark and its sentence; approve as before
 *   F. a template that does not use REMARK: no remark key, the same document
 *   G. buildDraftPreview: the same remark and sentence, and nothing written
 *   H. a committed record refuses the edit (the existing draft guard)
 *   I. a revision copies the remark, not the sentence
 *   J. the direction data round-trip keeps the remark; absent stays absent
 *
 * The fake Firestore, the Force commit set-up and the document helpers are
 * phase50d2CertificateText.test.ts's.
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
import { interpolateBlockText, normaliseRemark, textBlocksUseRemark } from '../reportBlockText';
import { evaluateMockup } from '../recorderTemplateMockup';
import { makeStandardKey } from '../referenceStandardVariables';
import { recordCheckboxIds, verifyTemplate } from '../recorderTemplateValidation';
import { calibrationRecordService } from '../calibrationRecordService';
import { recorderTemplateService } from '../recorderTemplateService';
import { EXCEL } from './fixtures/forceIso7500Excel';
import { FORCE_TEMPLATE } from './fixtures/forceIso7500Template';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

beforeEach(() => {
  store().clear();
});

// ── Shared helpers ──────────────────────────────────────────────────────────

type Names = Partial<Record<'DIR_NAME' | 'DIR_UNIT' | 'UUC_UNIT' | 'REMARK', string | null>>;

/** A text block's sentence filled exactly as a record's is (phase50d2CertificateText.test.ts's `fill`). */
function fill(text: string, options: { summary?: Record<string, CellValue>; names?: Names } = {}) {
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

/** The prompt's TXT: the prefix only when there is a remark, then the remark. */
const REM_TEXT = '{"Remark:  " if REMARK != "" else ""}{REMARK}';
const REM_BLOCK = textBlock(REM_TEXT, 'REM');
const PREFIX_EXPRESSION = '"Remark:  " if REMARK != "" else ""';

/** Names as commit passes them for one direction. */
const directionNames = (remark: string | null): Names => ({ DIR_NAME: 'Tension', DIR_UNIT: 'kN', UUC_UNIT: 'N', REMARK: remark });
/** Names as commit passes them for a template without directions: no DIR_NAME, no REMARK. */
const RECORD_NAMES: Names = { DIR_UNIT: 'kN', UUC_UNIT: 'N' };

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

// ── A. Filling ──────────────────────────────────────────────────────────────

describe('A. REMARK filled through a text placeholder', () => {
  it.each([
    ['Grip replaced.', 'Remark:  Grip replaced.'],
    ['', ''],
    ['เปลี่ยนปากจับ', 'Remark:  เปลี่ยนปากจับ'],
  ])('REMARK "%s" gives "%s", with no marker', (remark, expected) => {
    const result = fill(REM_TEXT, { names: directionNames(remark) });
    expect(result.unresolved).toEqual([]);
    expect(result.text).toBe(expected);
  });

  it('typed braces are printed as typed, never filled again', () => {
    const result = fill(REM_TEXT, { summary: { SUMMARY_FN: 50 }, names: directionNames('{SUMMARY_FN}') });
    expect(result.unresolved).toEqual([]);
    expect(result.text).toBe('Remark:  {SUMMARY_FN}');
  });

  it('a supplied null, undefined or blank remark reads as "", never awaiting input', () => {
    expect(fill('[{REMARK}]', { names: directionNames(null) }).text).toBe('[]');
    expect(fill('[{REMARK}]', { names: { ...directionNames(null), REMARK: undefined } }).text).toBe('[]');
    expect(fill('[{REMARK}]', { names: directionNames('   ') }).text).toBe('[]');
  });

  it('REMARK not supplied (a template without directions): both placeholders give a marker', () => {
    const result = fill(REM_TEXT, { names: RECORD_NAMES });
    expect(result.text).toBe(`[unresolved: ${PREFIX_EXPRESSION}][unresolved: REMARK]`);
    expect(result.unresolved).toEqual([PREFIX_EXPRESSION, 'REMARK']);
  });

  it("not supplied, REMARK throws \"'REMARK' is only available in a template with directions.\"", () => {
    expect(() =>
      evaluate(parseExpression('REMARK'), {
        kind: 'block',
        block: {},
        rows: [],
        env: {},
        summary: {},
        customFunctions: {},
        textPlaceholder: RECORD_NAMES,
      }),
    ).toThrow("'REMARK' is only available in a template with directions.");
  });

  it('through evaluateMockup: the sentence with and without a remark, and markers when not supplied', () => {
    const template = baseTemplate({ ...WITH_DIRECTIONS, reportBlocks: [REM_BLOCK] });
    const rows = [{ CAL_IND: 1 }];
    expect(evaluateMockup(template, rows, {}, {}, {}, directionNames('Grip replaced.')).texts).toEqual({
      REM: { text: 'Remark:  Grip replaced.', unresolved: [] },
    });
    expect(evaluateMockup(template, rows, {}, {}, {}, directionNames('')).texts).toEqual({ REM: { text: '', unresolved: [] } });
    expect(evaluateMockup(template, rows, {}, {}, {}, RECORD_NAMES).texts).toEqual({
      REM: { text: `[unresolved: ${PREFIX_EXPRESSION}][unresolved: REMARK]`, unresolved: [PREFIX_EXPRESSION, 'REMARK'] },
    });
  });

  it('REMARK in the block context of a TABLE block (no text placeholder) is still unknown', () => {
    expect(() =>
      evaluate(parseExpression('REMARK'), {
        kind: 'block',
        block: {},
        rows: [],
        env: {},
        summary: {},
        customFunctions: {},
      }),
    ).toThrow();
  });
});

// ── B. The normaliser ───────────────────────────────────────────────────────

describe('B. normaliseRemark', () => {
  it.each([
    ['  Grip\r\nreplaced.\n ', 'Grip replaced.'],
    ['\n \n', ''],
    ['', ''],
    ['Grip   replaced.', 'Grip   replaced.'],
    ['a\rb', 'a b'],
    ['a\r\n\r\nb', 'a  b'],
    ['เปลี่ยน\nปากจับ', 'เปลี่ยน ปากจับ'],
  ])('%j gives %j', (typed, expected) => {
    expect(normaliseRemark(typed)).toBe(expected);
  });
});

// ── C. Uses REMARK ──────────────────────────────────────────────────────────

describe('C. textBlocksUseRemark', () => {
  it('true for the REM block', () => {
    expect(textBlocksUseRemark([REM_BLOCK])).toBe(true);
    expect(textBlocksUseRemark([textBlock('{DIR_NAME}'), REM_BLOCK])).toBe(true);
  });

  it('false for a text block that does not read REMARK', () => {
    expect(textBlocksUseRemark([textBlock('{DIR_NAME}: {NUMTEXT(SUMMARY_FN)}')])).toBe(false);
  });

  it('false with no text block, or no blocks at all', () => {
    expect(textBlocksUseRemark([])).toBe(false);
    expect(textBlocksUseRemark(undefined)).toBe(false);
  });

  it('a word match inside a placeholder only: REMARKS, SUMMARY_REMARK and REMARK outside braces do not count', () => {
    expect(textBlocksUseRemark([textBlock('Remark: REMARK {REMARKS} {SUMMARY_REMARK}')])).toBe(false);
    expect(textBlocksUseRemark([textBlock('{ REMARK }')])).toBe(true);
  });

  it('a table block is never looked at', () => {
    const table: ReportBlock = {
      id: 'BUD',
      label: 'Budget',
      order: 0,
      kind: 'table',
      defaultRowCount: 1,
      columns: [{ id: 'X', label: 'X', order: 0, type: 'formula', expression: 'REMARK' }],
      text: '{REMARK}',
    };
    expect(textBlocksUseRemark([table])).toBe(false);
  });
});

// ── D. Verify ───────────────────────────────────────────────────────────────

describe('D. Verify', () => {
  it('REMARK in a text block of a template with directions: no issue', () => {
    expect(messagesOf(baseTemplate({ ...WITH_DIRECTIONS, reportBlocks: [REM_BLOCK] }))).toEqual([]);
  });

  it('REMARK in a column formula and in a summary field: an issue each', () => {
    const template = baseTemplate({
      ...WITH_DIRECTIONS,
      sections: [
        {
          id: 'CAL',
          label: 'C',
          order: 0,
          columns: [
            { id: 'IND', label: 'I', order: 0, type: 'number' },
            { id: 'X', label: 'X', order: 1, type: 'formula', expression: 'REMARK' },
          ],
        },
      ],
      summaryFields: [{ id: 'S', label: 'S', type: 'number', expression: 'REMARK' }],
    });
    expect(messagesOf(template)).toEqual([
      "CAL_X: 'REMARK' can only be used inside report text.",
      "SUMMARY_S: 'REMARK' can only be used inside report text.",
    ]);
  });

  it('REMARK in a text block of a template WITHOUT directions: an issue per placeholder', () => {
    expect(messagesOf(baseTemplate({ reportBlocks: [REM_BLOCK] }))).toEqual([
      `Report block 'REM', placeholder {${PREFIX_EXPRESSION}}: 'REMARK' is only available in a template with directions.`,
      "Report block 'REM', placeholder {REMARK}: 'REMARK' is only available in a template with directions.",
    ]);
  });
});

// ── Commit set-up (phase50d2CertificateText.test.ts's) ──────────────────────

type DirectionName = keyof typeof EXCEL.directions;
const TYPED_KEYS = ['PT', 'U1', 'S1', 'U2', 'S2', 'U3', 'S3', 'U3R', 'S3R'] as const;

function equationIdOf(equation: string): string {
  return equation.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

function standardKey(name: string): string {
  const standard = EXCEL.standards[name as keyof typeof EXCEL.standards];
  return makeStandardKey(standard.equipmentId, equationIdOf(standard.equation));
}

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

/** Every checkbox ticked, REV included: the 49I golden inputs (T and C ticked). */
const ALL_TICKED: Record<string, boolean> = Object.fromEntries(recordCheckboxIds(FORCE_TEMPLATE).map((id) => [id, true]));

function zerosOf(direction: DirectionName): Record<string, string> {
  const zeros = EXCEL.directions[direction].residualZero;
  return { Z1: String(zeros[0]), Z2: String(zeros[1]), Z3: String(zeros[2]) };
}

// The Job id and title are phase50d2CertificateText.test.ts's on purpose: both
// reach the committed document, so F can compare against the SHA-256 recorded there.
const JOB_ID = 'job50d2';
const ITEM_ID = 'item1';
const TMP_ID = 'CAL-TMP-001';
const FORCE_EQTYPE_ID = 'eqtypeForce';

function seedForceJob(): void {
  store().set(`jobs/${JOB_ID}`, {
    data: {
      jobId: JOB_ID,
      title: 'Certificate text 50D2',
      customerName: 'Acme Labs',
      equipment: [
        {
          id: ITEM_ID,
          name: 'Universal Testing Machine',
          serialNumber: 'SN-1',
          resolution: EXCEL.job.uucResolution,
          unit: EXCEL.job.uucUnit,
          certificateNumber: 'CERT-TEST-001',
          calibrationDate: '2026-10-01',
          equipmentTypeId: FORCE_EQTYPE_ID,
        },
      ],
    },
    version: 0,
  });
  store().set(`equipmentControl/${TMP_ID}`, {
    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active', nextCalibrationDate: '2099-01-01' },
    version: 0,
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

type Remarks = Partial<Record<'T' | 'C', string>>;

/**
 * A complete two-direction Force draft on the 49I golden inputs, T and C
 * ticked, with `remarks` typed into the directions. `reportBlocks` absent:
 * the fixture as it is.
 */
async function forceDraft(reportBlocks: ReportBlock[] | undefined, remarks: Remarks = {}): Promise<string> {
  seedForceJob();
  await publish(reportBlocks ? { ...FORCE_TEMPLATE, reportBlocks } : FORCE_TEMPLATE, FORCE_EQTYPE_ID);
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  const direction = (name: DirectionName, remark: string | undefined) => ({
    rows: rowsOf(name),
    reportUnit: 'kN' as const,
    inputs: zerosOf(name),
    ...(remark !== undefined ? { remark } : {}),
  });
  await calibrationRecordService.updateDraftRecord(recordId, {
    directions: { T: direction('Tension', remarks.T), C: direction('Compression', remarks.C) },
    environment: environment(),
    environmentInstrumentId: TMP_ID,
    recordInputs: ALL_TICKED,
  });
  return recordId;
}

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

/** Timestamps and fake auto ids replaced by a fixed word, keys sorted: equal JSON is a deep-equal document. */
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

/** Commits a fresh draft (the store cleared first) and returns its normalised document. */
async function committedDocument(reportBlocks: ReportBlock[] | undefined, remarks: Remarks = {}): Promise<any> {
  store().clear();
  const recordId = await forceDraft(reportBlocks, remarks);
  await commit(recordId);
  return normalisedDocument(storedDoc(recordId));
}

/**
 * phase50d2CertificateText.test.ts's FORCE_COMMIT_SHA256_BEFORE_50D2: the
 * committed Force document with no text block, recorded before 50D2 and still
 * asserted there.
 */
const FORCE_COMMIT_SHA256_BEFORE_50D2 = 'ce97dffe8e1c9e0265c3e6d9548ef25c7cc0ed934c563ed697524e471bda16f6';
const sha256 = (text: string) => createHash('sha256').update(text).digest('hex');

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

const signature = (signerName: string) => ({ signatureData: 'sig', signerName, signedDate: new Date() });

const TYPED_T = '  Grip\nreplaced.  ';

// ── E. Commit ───────────────────────────────────────────────────────────────

describe('E. commit freezes the remark, normalised, and its sentence', () => {
  it('T typed "  Grip\\nreplaced.  ", C none: T remark "Grip replaced.", C no remark key; the REM sentences', async () => {
    const recordId = await forceDraft([REM_BLOCK], { T: TYPED_T });
    expect((await readDraft(recordId)).directions!.T.remark).toBe(TYPED_T);

    const record = await commit(recordId);
    expect(record.directions!.T.remark).toBe('Grip replaced.');
    expect(record.directions!.T.reportText).toEqual({ REM: 'Remark:  Grip replaced.' });
    expect('remark' in record.directions!.C).toBe(false);
    expect(record.directions!.C.reportText).toEqual({ REM: '' });

    // As stored, not only as read back.
    const stored = storedDoc(recordId);
    expect(stored.directions.T.remark).toBe('Grip replaced.');
    expect(stored.directions.T.reportText).toEqual({ REM: 'Remark:  Grip replaced.' });
    expect('remark' in stored.directions.C).toBe(false);
    expect(stored.directions.C.reportText).toEqual({ REM: '' });
    expect('remark' in stored).toBe(false);
  });

  it('commits exactly as without a remark: only T.remark and T.reportText.REM differ', async () => {
    const withRemark = await committedDocument([REM_BLOCK], { T: TYPED_T });
    const without = await committedDocument([REM_BLOCK]);
    expect(withRemark.directions.T.remark).toBe('Grip replaced.');
    expect('remark' in without.directions.T).toBe(false);
    expect(without.directions.T.reportText).toEqual({ REM: '' });

    const { remark: _remark, ...plainT } = withRemark.directions.T;
    const comparable = { ...withRemark, directions: { ...withRemark.directions, T: { ...plainT, reportText: { REM: '' } } } };
    expect(JSON.stringify(comparable)).toBe(JSON.stringify(without));
  });

  it('a remark that is only spaces and line breaks commits as no remark', async () => {
    const recordId = await forceDraft([REM_BLOCK], { T: ' \n \r\n ' });
    const record = await commit(recordId);
    expect('remark' in storedDoc(recordId).directions.T).toBe(false);
    expect(record.directions!.T.reportText).toEqual({ REM: '' });
  });

  it('reviews and approves exactly as without a remark', async () => {
    const recordId = await forceDraft([REM_BLOCK], { T: TYPED_T });
    await commit(recordId);
    await calibrationRecordService.reviewRecord(recordId, signature('Reviewer'), 'reviewer1');
    expect((await calibrationRecordService.getRecordById(recordId))!.status).toBe('reviewed');
    const before = copyStored(storedDoc(recordId)) as Record<string, unknown>;
    await calibrationRecordService.approveRecord(recordId, signature('Approver'), 'approver1');
    const after = storedDoc(recordId) as Record<string, unknown>;
    expect(after.status).toBe('approved');
    const changed = Object.keys(after)
      .filter((key) => JSON.stringify(normalisedDocument(after[key])) !== JSON.stringify(normalisedDocument(before[key])))
      .sort();
    expect(changed).toEqual(['approvedAt', 'approvedBy', 'approverSignature', 'status']);
    expect((after.directions as any).T.remark).toBe('Grip replaced.');
  });
});

// ── F. A template that does not use REMARK ──────────────────────────────────

describe('F. a template that does not use REMARK commits as if there were no remark', () => {
  it('a text block without REMARK, T remark "x": no remark key; the document equals the commit with no remark', async () => {
    const otherText = [textBlock('{DIR_NAME}: {FIXED(SUMMARY_FN, 0)} {DIR_UNIT}')];
    store().clear();
    const recordId = await forceDraft(otherText, { T: 'x' });
    // The draft does hold it, so leaving it out is commit's doing.
    expect((await readDraft(recordId)).directions!.T.remark).toBe('x');
    await commit(recordId);
    expect(keysAnywhere(storedDoc(recordId))).not.toContain('remark');
    const withRemark = normalisedDocument(storedDoc(recordId));

    const without = await committedDocument(otherText);
    expect(JSON.stringify(withRemark)).toBe(JSON.stringify(without));
  });

  it('no text block at all, T remark "x": the document written before 50D2 (its recorded SHA-256)', async () => {
    const document = await committedDocument(undefined, { T: 'x' });
    expect(keysAnywhere(document)).not.toContain('remark');
    expect(sha256(JSON.stringify(document))).toBe(FORCE_COMMIT_SHA256_BEFORE_50D2);
  });
});

// ── G. Draft preview ────────────────────────────────────────────────────────

describe('G. buildDraftPreview returns the remark and sentence commit writes, and writes nothing', () => {
  it('Force, T with a remark, C without', async () => {
    const recordId = await forceDraft([REM_BLOCK], { T: TYPED_T });
    const draft = await readDraft(recordId);
    const before = storeContents();
    const preview = await calibrationRecordService.buildDraftPreview(draft);
    expectNoWrites(before);
    expect(preview.issues).toEqual([]);
    expect(preview.record.directions!.T.remark).toBe('Grip replaced.');
    expect(preview.record.directions!.T.reportText).toEqual({ REM: 'Remark:  Grip replaced.' });
    expect('remark' in preview.record.directions!.C).toBe(false);
    expect(preview.record.directions!.C.reportText).toEqual({ REM: '' });

    const committed = await commit(recordId);
    expect(preview.record.directions!.T.remark).toBe(committed.directions!.T.remark);
    expect(preview.record.directions!.T.reportText).toEqual(committed.directions!.T.reportText);
    expect(preview.record.directions!.C.reportText).toEqual(committed.directions!.C.reportText);
  });
});

// ── H. Only while Draft ─────────────────────────────────────────────────────

describe('H. a committed record refuses a remark edit', () => {
  it('updateDraftRecord with a changed remark on a committed record: refused, the document unchanged', async () => {
    const recordId = await forceDraft([REM_BLOCK], { T: TYPED_T });
    const committed = await commit(recordId);
    const before = storeContents();
    const error = await calibrationRecordService
      .updateDraftRecord(recordId, {
        directions: { ...committed.directions!, T: { ...committed.directions!.T, remark: 'Changed after commit.' } },
      })
      .catch((e) => e);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe('Cannot edit a record in status "committed" — it is no longer a draft.');
    expectNoWrites(before);
    expect(storedDoc(recordId).directions.T.remark).toBe('Grip replaced.');
  });
});

// ── I. Revision ─────────────────────────────────────────────────────────────

describe('I. a revision copies the remark, not the sentence', () => {
  it("the revision draft's T holds remark \"Grip replaced.\"; no reportText; C has no remark", async () => {
    const recordId = await forceDraft([REM_BLOCK], { T: TYPED_T });
    await commit(recordId);

    const revisionId = await calibrationRecordService.createRevision(recordId, 'Wrong serial number', 'tech1');
    const revision = await readDraft(revisionId);
    expect(revision.directions!.T.remark).toBe('Grip replaced.');
    expect(revision.directions!.T.reportText).toBeUndefined();
    expect('remark' in revision.directions!.C).toBe(false);
    const stored = storedDoc(revisionId);
    expect(stored.directions.T.remark).toBe('Grip replaced.');
    expect('remark' in stored.directions.C).toBe(false);
    expect(keysAnywhere(stored)).not.toContain('reportText');
  });
});

// ── J. Round-trip ───────────────────────────────────────────────────────────

describe('J. the direction data round-trip keeps the remark', () => {
  it('saved as typed, read back as typed; a direction without one has no remark key and nothing undefined', async () => {
    const recordId = await forceDraft(undefined, { T: 'Line one\nline two ' });
    const draft = await readDraft(recordId);
    expect(draft.directions!.T.remark).toBe('Line one\nline two ');
    expect('remark' in draft.directions!.C).toBe(false);
    const stored = storedDoc(recordId);
    expect(stored.directions.T.remark).toBe('Line one\nline two ');
    expect('remark' in stored.directions.C).toBe(false);
    expect(Object.values(stored.directions.C)).not.toContain(undefined);

    // Written straight back, as a screen saving its directions map does.
    await calibrationRecordService.updateDraftRecord(recordId, { directions: draft.directions });
    const again = await readDraft(recordId);
    expect(again.directions!.T.remark).toBe('Line one\nline two ');
    expect('remark' in again.directions!.C).toBe(false);
  });
});
```

## Appendix B — src/modules/recorder/components/__tests__/phase50d3RemarkBox.test.tsx

```tsx
/** @vitest-environment jsdom */
/**
 * phase50d3RemarkBox.test.tsx
 *
 * Phase 50D3 Task 4 — the free Remark box under a direction's input boxes.
 * The stand-ins are phase50d2CertificateTextScreens.test.tsx's: the fake
 * Firestore (writes spied), auth, permissions, the PDF button and
 * RecordingGrid (TREB needs a real browser).
 *
 *   - the box shows only when a text block reads REMARK
 *   - typing patches without saving; blur saves (DirectionPanel's onPatch, and
 *     the record page's draft in Firestore)
 *   - read-only shows the frozen remark, or "—"
 *   - Test Data "Show certificate text" shows "Remark:  <typed>" for the
 *     ticked direction, with no grid filled; cleared, the line is empty with
 *     no marker; nothing is written
 */

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import type { RecordDirectionData, RecorderTemplate, ReportBlock } from '../../../../types';

vi.mock('../../../../services/firebase', async () => {
  const { createFakeFirestore } = await import('../../../../services/__tests__/fakeFirestore');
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
vi.mock('../../../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: CURRENT_USER, isAdmin: false }),
}));

vi.mock('../../../../hooks/usePermission', () => ({
  usePermission: () => ({ hasPermission: true, loading: false }),
}));

vi.mock('../../../../components/TemplateBasedRecordPdfGenerator', () => ({
  TemplateBasedRecordPdfGenerator: () => null,
}));

// phase50d2CertificateTextScreens.test.tsx's grid stand-in.
vi.mock('../RecordingGrid', async () => {
  const ReactModule = await import('react');
  const RecordingGrid = ReactModule.forwardRef(function RecordingGridStandIn(props: any, ref) {
    ReactModule.useImperativeHandle(ref, () => ({
      updateComputedValues: () => {},
      updateSummaryValues: () => {},
      addRow: () => {},
      deleteSelectedRow: () => {},
      scrollToSection: () => {},
      updateHeaders: () => {},
    }));
    return ReactModule.createElement(
      'div',
      { 'data-testid': 'recording-grid' },
      ReactModule.createElement('textarea', {
        'aria-label': 'grid input',
        onChange: (e: any) => props.onRowsChange?.(JSON.parse(e.target.value)),
      }),
    );
  });
  return { RecordingGrid };
});

import * as firebaseMock from '../../../../services/firebase';
import RecordEntryPage from '../../../../pages/RecordEntryPage';
import { DirectionPanel } from '../DirectionPanel';
import { TestDataRecordPreview } from '../TestDataRecordPreview';
import { recorderTemplateService } from '../../../../services/recorderTemplateService';
import { calibrationRecordService } from '../../../../services/calibrationRecordService';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;
const WRITE_FUNCTIONS = ['setDoc', 'updateDoc', 'addDoc', 'deleteDoc', 'writeBatch', 'runTransaction'] as const;

beforeEach(() => {
  store().clear();
  window.localStorage.clear();
  vi.clearAllMocks();
});
afterEach(cleanup);

const textBlock = (text: string, id = 'REM'): ReportBlock => ({
  id,
  label: 'Remark sentence',
  order: 0,
  kind: 'text',
  columns: [],
  defaultRowCount: 0,
  text,
});

const REM_TEXT = '{"Remark:  " if REMARK != "" else ""}{REMARK}';
const LABEL = 'Remark (prints on the certificate)';

const JOB_ID = 'job1';
const ITEM_ID = 'item1';
const EQTYPE_ID = 'eqtype1';

/** phase50d2CertificateTextScreens.test.tsx's small template with two directions. */
function templateInput(reportBlocks: ReportBlock[]) {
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
    recordInputs: [
      { id: 'TENS', label: 'Tension performed', type: 'checkbox' },
      { id: 'COMP', label: 'Compression performed', type: 'checkbox' },
    ],
    directions: [
      { id: 'T', label: 'Tension', enabledBy: 'TENS' },
      { id: 'C', label: 'Compression', enabledBy: 'COMP' },
    ],
    reportBlocks,
    createdBy: 'admin1',
    updatedBy: 'admin1',
  } as unknown as Omit<RecorderTemplate, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'version'>;
}

function template(reportBlocks: ReportBlock[]): RecorderTemplate {
  return {
    ...(templateInput(reportBlocks) as object),
    id: 'tpl',
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as RecorderTemplate;
}

// ── DirectionPanel on its own ───────────────────────────────────────────────

function renderPanel(options: { reportBlocks: ReportBlock[]; data?: RecordDirectionData; isReadOnly?: boolean }) {
  const onPatch = vi.fn();
  const tpl = template(options.reportBlocks);
  render(
    <DirectionPanel
      direction={tpl.directions![0]}
      template={tpl}
      data={options.data ?? { rows: [] }}
      recordId="r1"
      recordStatus={options.isReadOnly ? 'committed' : 'draft'}
      isReadOnly={options.isReadOnly ?? false}
      environment={[]}
      jobResolution="0.01"
      jobUnit="kN"
      directionIdsKey="T,C"
      tickedRecordInputs="TENS"
      recordCheckboxIdList={['TENS', 'COMP']}
      recordInputs={{ TENS: true }}
      standardsById={{}}
      standardOptions={[]}
      standardSnapshotLabels={{}}
      standardIdentityById={{}}
      traceNames={{}}
      conversionEnabledColumns={new Set()}
      columnUnits={undefined}
      conversionRules={[]}
      resetKey={0}
      onPatch={onPatch}
    />,
  );
  return onPatch;
}

describe('DirectionPanel: the Remark box', () => {
  it('shows only when a text block reads REMARK', () => {
    renderPanel({ reportBlocks: [textBlock(REM_TEXT)] });
    const box = screen.getByTestId('direction-remark-T');
    expect(within(box).getByText(LABEL)).toBeTruthy();
    const grey = within(box).getByText('REMARK');
    expect(grey.className).toContain('text-gray-400');
    expect(grey.className).toContain('font-mono');
    const textarea = within(box).getByLabelText('Tension remark') as HTMLTextAreaElement;
    expect(textarea.tagName).toBe('TEXTAREA');
    expect(textarea.rows).toBe(2);
    cleanup();

    renderPanel({ reportBlocks: [textBlock('{DIR_NAME}: {FIXED(SUMMARY_N, 0)}')] });
    expect(screen.queryByTestId('direction-remark-T')).toBeNull();
    cleanup();

    renderPanel({ reportBlocks: [] });
    expect(screen.queryByTestId('direction-remark-T')).toBeNull();
    expect(screen.queryByText(LABEL)).toBeNull();
  });

  it('typing patches without saving; clearing removes the key; blur saves', () => {
    const onPatch = renderPanel({ reportBlocks: [textBlock(REM_TEXT)], data: { rows: [], remark: 'Grip' } });
    const textarea = screen.getByLabelText('Tension remark') as HTMLTextAreaElement;
    expect(textarea.value).toBe('Grip');

    fireEvent.change(textarea, { target: { value: 'Grip replaced.\nเปลี่ยนปากจับ' } });
    expect(onPatch).toHaveBeenLastCalledWith('T', { remark: 'Grip replaced.\nเปลี่ยนปากจับ' }, false);

    fireEvent.change(textarea, { target: { value: '' } });
    expect(onPatch).toHaveBeenLastCalledWith('T', { remark: undefined }, false);
    expect(onPatch.mock.calls.every(([, , persist]) => persist === false)).toBe(true);

    fireEvent.blur(textarea);
    expect(onPatch).toHaveBeenLastCalledWith('T', {}, true);
  });

  it('read-only shows the frozen remark, or "—"', () => {
    renderPanel({ reportBlocks: [textBlock(REM_TEXT)], data: { rows: [], remark: 'Grip replaced.' }, isReadOnly: true });
    expect(screen.getByTestId('frozen-remark-T').textContent).toBe('Grip replaced.');
    expect(screen.queryByLabelText('Tension remark')).toBeNull();
    cleanup();

    renderPanel({ reportBlocks: [textBlock(REM_TEXT)], isReadOnly: true });
    expect(screen.getByTestId('frozen-remark-T').textContent).toBe('—');
  });
});

// ── The record page: blur saves the draft ───────────────────────────────────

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
}

describe('record page: the remark is saved on blur', () => {
  it('typed into the Tension box, it reaches the draft only after blur, as typed', async () => {
    seedJob();
    const templateId = await recorderTemplateService.createTemplate(templateInput([textBlock(REM_TEXT)]));
    await recorderTemplateService.publishTemplate(templateId, 'admin1');
    const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
    await calibrationRecordService.updateDraftRecord(recordId, { recordInputs: { TENS: true } });

    render(
      <MemoryRouter initialEntries={[`/jobs/${JOB_ID}/items/${ITEM_ID}/record`]}>
        <Routes>
          <Route path="/jobs/:jobId/items/:itemId/record" element={<RecordEntryPage />} />
        </Routes>
      </MemoryRouter>,
    );
    const textarea = (await screen.findByLabelText('Tension remark')) as HTMLTextAreaElement;
    const stored = () => store().get(`records/${recordId}`)!.data;

    fireEvent.change(textarea, { target: { value: ' Grip\nreplaced. ' } });
    expect(textarea.value).toBe(' Grip\nreplaced. ');
    expect(stored().directions?.T?.remark).toBeUndefined();

    fireEvent.blur(textarea);
    await waitFor(() => expect(stored().directions.T.remark).toBe(' Grip\nreplaced. '));
  });
});

// ── Test Data ───────────────────────────────────────────────────────────────

const tick = (label: string) => fireEvent.click(screen.getByLabelText(new RegExp(`^${label}`)));

describe('Test Data: the remark in "Show certificate text"', () => {
  it('the owner check: Tension ticked, no grid filled; "Remark:  <typed>", then cleared: empty, no marker; nothing written', async () => {
    render(<TestDataRecordPreview template={template([textBlock(REM_TEXT)])} />);
    await screen.findByTestId('record-inputs-block');
    tick('Tension performed');
    const panel = await screen.findByTestId('direction-panel-T');
    const textarea = within(panel).getByLabelText('Tension remark') as HTMLTextAreaElement;

    fireEvent.change(textarea, { target: { value: 'Grip replaced เปลี่ยนปากจับ' } });
    fireEvent.blur(textarea);
    expect(textarea.value).toBe('Grip replaced เปลี่ยนปากจับ');
    fireEvent.click(screen.getByText('Show certificate text'));
    let line = within(screen.getByTestId('certificate-text-T')).getByTestId('certificate-text-line');
    expect(line.textContent).toBe('REMRemark:  Grip replaced เปลี่ยนปากจับ');
    expect(within(line).queryAllByTestId('certificate-text-marker')).toHaveLength(0);

    fireEvent.change(textarea, { target: { value: '' } });
    fireEvent.click(screen.getByText('Show certificate text'));
    line = within(screen.getByTestId('certificate-text-T')).getByTestId('certificate-text-line');
    expect(line.textContent).toBe('REM');
    expect(within(line).queryAllByTestId('certificate-text-marker')).toHaveLength(0);

    for (const name of WRITE_FUNCTIONS) {
      expect((firebaseMock as any)[name], name).toHaveBeenCalledTimes(0);
    }
  });

  it('a line break typed in the box prints as one space (the commit normaliser)', async () => {
    render(<TestDataRecordPreview template={template([textBlock(REM_TEXT)])} />);
    await screen.findByTestId('record-inputs-block');
    tick('Tension performed');
    const panel = await screen.findByTestId('direction-panel-T');
    fireEvent.change(within(panel).getByLabelText('Tension remark'), { target: { value: '  Grip\nreplaced.  ' } });
    fireEvent.click(screen.getByText('Show certificate text'));
    const line = within(screen.getByTestId('certificate-text-T')).getByTestId('certificate-text-line');
    expect(line.textContent).toBe('REMRemark:  Grip replaced.');
  });

  it('a template whose text block does not read REMARK has no Remark box', async () => {
    render(<TestDataRecordPreview template={template([textBlock('{DIR_NAME}', 'TXT')])} />);
    await screen.findByTestId('record-inputs-block');
    tick('Tension performed');
    const panel = await screen.findByTestId('direction-panel-T');
    expect(within(panel).queryByTestId('direction-remark-T')).toBeNull();
    expect(within(panel).queryByText(LABEL)).toBeNull();
  });
});
```
