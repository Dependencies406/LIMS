# Phase 50D2 Result — STOPPED in Task 3 (one existing test fails on the new `texts` field)

Date: 2026-10-13. Tasks 1–3 are built and left in place, uncommitted. Task 4 (screens) is not
started. Nothing was committed, stashed, deployed or written to Firestore.

## Owner ruling needed

**What fails.** After Task 3, 4 tests in one EXISTING file fail:
`src/services/__tests__/phase49gSummaryInRowFormulas.test.ts`, "a template where no row reads
SUMMARY_ is byte-identical to before 49G" (calibration template / summary loop / non-row-visible
SUMMARY_ in a row / report block).

**Why.** That test compares the whole mockup result as text against a frozen pre-49G copy:

```ts
// phase49gSummaryInRowFormulas.test.ts:552-554
const now = evaluateMockup(t, rows, env, {}, blockRows);
const before = before49GWith49K(t, rows, env, blockRows);   // builds { rows, summary, blocks } (:551)
expect(JSON.stringify(now)).toBe(JSON.stringify(before));
```

The prompt (Task 3a) requires a new field `texts` on the result, "`{}` when the template has no
text block". So every result now ends `…,"blocks":{},"texts":{}}` instead of `…,"blocks":{}}`.
That is the only difference — the vitest diff shows identical text up to that key, and none of
the four templates has a text block (the "report block" one is a table block). The prompt says
"every old test passes unchanged" and "do not edit an existing test", so the two instructions
cannot both hold. Per the prompt: stopped.

**Option B (recommended) — no existing test is edited.** `texts` is present only when the
template has at least one text block; for a template without one, the mockup result is exactly
what it was before 50D2 (the D7 rule, applied to the mockup too). Code change: `texts?:` on
`MockupResult`, `...(hasText ? { texts } : {})` in the return, `texts ?? {}` where commit reads
it, and my new test's one expectation `{}` → `undefined`. **Proven, then reverted:** full suite
177 files / 3255 tests pass, `tsc` 0. It keeps the 49G guard as strict as it is now.

**Option A — keep the prompt's design, edit one line of the 49G test.** Compare what the test's
own title says it compares, plus pin the new field:
`expect(JSON.stringify({ rows: now.rows, summary: now.summary, blocks: now.blocks })).toBe(JSON.stringify(before)); expect(now.texts).toEqual({});`
**Proven on a throwaway copy** (deleted; the real file's checksum is unchanged): 25/25 tests in
that file pass. Downside: it narrows an existing byte-for-byte guard, which the prompt forbids
without your OK.

Either way, Task 4 (screens), the owner check and the final RESULT follow. Also needed for Task 4
(see "Prompt conflicts" 2): your OK to put the screen tests in the NEW file
`src/pages/__tests__/phase50d2CertificateTextScreens.test.tsx`.

## Pre-work (CLAUDE.md RULE 3/4/8)
- `git branch`: `feature/trace-ui` (also: feature/analysis-module, feature/calculation-trace,
  feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145,
  recovery/20251128-115142)
- `git worktree list`: one worktree, `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]`
- `git status`: 74 modified tracked files and 165 untracked entries, all from earlier phases
  (snapshot saved before any edit and compared at the end, below).
- node processes (full paths):
  - 18824 `node "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js"` — the dev
    server, running from the project folder, not from LIMS-New-Backup
  - 1344 `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`
  - 23132, 4532 `npx … @modelcontextprotocol/server-pdf --stdio`; 21284
    `node "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\.bin\..\@modelcontextprotocol\server-pdf\dist\index.js" --stdio`
  - `C:\Users\seela\Desktop\LIMS-New\LIMS-New-Backup` exists (nested); nothing runs from it.
- Every file to be edited was copied to the session temp folder first (with MD5s).
- **Baseline:** `npm test` 176 files / 3192 tests passed; `npx tsc --noEmit` 0 errors. Matches the prompt.

### Pre-work searches
- Callers of `interpolateBlockText`, `blocksApproval`, `effectiveBlockText` in `src/`: only
  `src/services/reportBlockText.ts` itself and `src/services/__tests__/reportBlockText.test.ts`.
  Nothing in the record path (confirmed).
- A custom function or column named FIXED, NUMTEXT, DECIMALS, DIR_NAME, DIR_UNIT or UUC_UNIT in any
  template fixture under `src/`: **none**. Exact-case hits: one comment,
  `referenceStandardVariables.ts:67` ("a FIXED spelling"). Case-insensitive hits are only CSS
  `position: 'fixed'`, `notation: 'fixed'`, `unitMode: 'fixed'` and a "Decimals" label. The only
  sections named `DIR` / `UUC` are in `phase49fDirections.test.ts:442` and
  `phase49bRecordUucVariables.test.ts:205`, tests proving those ids are reserved (they make
  `DIR_T` and `UUC_RES`, not the six names).

## Task 1 — the gate test, written first
`src/services/__tests__/phase50d2CertificateText.test.ts` (915 lines, 63 tests, parts A–I).

**Failing run (code untouched):** 56 failed, 7 passed. Every failure for the right reason:
A — `FIXED(…)` etc. are unknown, so each became a marker; B — Verify still said
"Unknown function 'FIXED'.", "'DIR_NAME' is not a valid direction value…", "'UUC_UNIT' is not a
valid unit-under-calibration value."; C — Verify refused TXT and `texts` was `undefined`;
D — unknown FIXED; E/F/G/I — publishing the template was refused (Verify rejects the new names);
H — `unresolvedTextReason is not a function`. The 7 that passed before the code: the three
bad-argument markers and the wrong-argument-count case (any call to an unknown FIXED is a marker
too, so they cannot fail yet), and three positive controls designed to pass before and after (two
no-text-block commits, and approving a record without reportText).

**Passing run (after Task 3):** 63/63.

**D7 positive control.** E's "NO text block" tests hash the whole committed record document
(Timestamps, fake auto ids normalised, keys sorted) with SHA-256. The hashes were recorded on the
UNMODIFIED code, twice, identical both times: Force two directions `ce97dffe…bda16f6`, without
directions `af5a7b14…7ef934d`. After Task 3 the dumps are **byte-identical** to the pre-change
dumps (compared with `cmp`).

**FN and F0 premise:** checked exactly — `summary.FN` is `{ value: 50 }` and `summary.F0` is
`{ value: 0.06 }` for both directions. Correct as stated.

**The residual `<R>` by hand.** DIR_IN_Z1..Z3 are 0.02, 0.02, 0.03 (both directions,
`forceIso7500Excel.ts` residualZero). (0.02 + 0.02 + 0.03) / 3 = 0.07 / 3 = 0.02333…
DECIMALS(UUC_RES) = DECIMALS(0.01) = 2. The third decimal is 3 (< 5), so FIXED rounds down:
**"0.02"**. Sentences: `Tension: r = 0.01 N; FN = 50 kN; f0 = 0.0600 %; residual = 0.02 N; v measured`
and the same starting `Compression:`.

## What was built (Tasks 2 and 3)

| File | Lines now | Why |
|---|---|---|
| `src/modules/recorder/formula/textFunctions.ts` (new) | 1–190 | FIXED, NUMTEXT, DECIMALS and the three names; formatting through roundHalfAwayFromZero only |
| `src/modules/recorder/formula/evaluator.ts` | 15–16, 36–42, 122–129, 412–421, 645–654 | the flag on the block context; names resolved and functions called only when it is set |
| `src/modules/recorder/formula/validator.ts` | 33–39, 273–278, 290, 361–379, 417–429, 679–681, 685, 694–698 | Verify: the six accepted only in a text placeholder; refused by name elsewhere; DIR_NAME needs directions |
| `src/services/recorderTemplateValidation.ts` | 680–686 | text placeholders are checked with the flag |
| `src/services/recorderTemplateMockup.ts` | 20–23, 37, 45, 107–113, 119–125, 335–336, 575–600 | `texts`, the optional `textNames` parameter, the text step after table blocks |
| `src/services/calibrationRecordService.ts` | 71, 201–240, 280–281, 299, 316–318, 420–433, 473, 529–534, 570–573, 715–720, 863–864, 870–874, 921–924, 930, 1009–1011, 1061, 1528–1531, 1624–1626, 1692–1713 | names passed per direction / per record, reportText frozen, read/written, preview, `unresolvedTextReason`, Approve gate |
| `src/types/index.ts` | 1281–1288, 1388–1395 | `reportText?` on RecordDirectionData and CalibrationRecord (doc comments name 50D2) |
| `docs/FORMULA_REFERENCE.md` | 775–789 (appended) | "Report text only / ใช้เฉพาะในประโยครายงาน", six lines EN/TH, one example each |

`reportBlockText.ts` was not changed. `directionsForRevision` needed no code change (it copies
named fields only); its comment now says report text is dropped.

**The ONE flag, and where it is read.**
- Evaluator: `BlockEvaluationContext.textPlaceholder?: TextPlaceholderValues`
  (`evaluator.ts:129`). Its presence is the flag; it also carries DIR_NAME, DIR_UNIT and UUC_UNIT.
  Read at `evaluator.ts:418` (names, ahead of the `UUC_` branch) and `:652` (functions; not inside
  a custom function body). Set in one place: the mockup's text step (`recorderTemplateMockup.ts:595`).
- Verify: `validateExpression(…, { textPlaceholder?: boolean })` → `ResolutionOptions.textPlaceholder`
  (`validator.ts:278`), read at `:367` (functions) and `:422` (names). Set in one place:
  `recorderTemplateValidation.ts:685`.
- Without the flag the evaluator answers exactly as before (checked: `FIXED(1, 2)` →
  "Unknown function 'FIXED'.", `UUC_UNIT` → "'UUC_UNIT' is not a known unit-under-calibration
  value.", `DIR_NAME` → the block measurement-column message). The names are never in
  `environmentToEnvMap`.

### The evaluateMockup text step (`recorderTemplateMockup.ts:575-600`)
```ts
  const textResults: Record<string, InterpolationResult> = {};
  for (const block of template.reportBlocks ?? []) {
    if (block.kind !== 'text') continue;
    textResults[block.id] = interpolateBlockText(block.text ?? '', (expression) =>
      evaluate(parseExpression(expression), {
        kind: 'block',
        block: {},
        rows: filledRowData,
        env,
        summary: summaryValues,
        customFunctions,
        textPlaceholder: textNames,
      }),
    );
  }

  return { rows: rowResults, summary: summaryResults, blocks: blockResults, texts: textResults };
```

### The commit write of reportText (`calibrationRecordService.ts`)
```ts
// per direction (:529-534 and :570-573)
      { DIR_NAME: direction.label, DIR_UNIT: data?.reportUnit ?? null, UUC_UNIT: uuc.uucUnit },
…
      ...(textBlocks ? { reportText: frozenReportText(evaluation.texts) } : {}),
// without directions (:874, :923)
        { DIR_UNIT: record.reportUnit ?? null, UUC_UNIT: currentItemUuc.uucUnit },
  const reportText = !committedDirections && hasTextBlock(snapshot) ? frozenReportText(evaluation.texts) : null;
// commitRecord's transaction.update (:1528-1531)
          ...(evaluation.reportText ? { reportText: evaluation.reportText } : {}),
```
A marker never becomes a commit issue. With directions the record itself gets no `reportText`;
each committed direction carries its own.

### The approveRecord change (`calibrationRecordService.ts:1692-1713`)
```ts
        if (unresolvedTextReason(data, {}) !== null) {
          let labels: Record<string, string> = {};
          if (data.directions) {
            try {
              const versionSnap = await transaction.get(
                doc(db, 'recorderTemplateVersions', `${data.templateId}_v${data.templateVersion}`),
              );
              const pinned: Array<{ id: string; label: string }> = versionSnap.exists()
                ? ((versionSnap.data() as any).snapshot?.directions ?? [])
                : [];
              labels = Object.fromEntries(pinned.map((direction) => [direction.id, direction.label]));
            } catch {
              // The labels only word the refusal; without them each direction is named by its id.
            }
          }
          throw new Error(unresolvedTextReason(data, labels)!);
        }
```
It runs on the record read inside the transaction, before the update. The pinned version is read
only when there is a marker, so a record without one approves with the same reads and the same
single write as before (test G: only `status`, `approvedAt`, `approvedBy`, `approverSignature`
change). `approveBlockedReason`, `reviewRecord` and the commit refusals are unchanged.

### `textFunctions.ts` in full
See the file (190 lines); the key rules: arity FIXED 2 / NUMTEXT 1 / DECIMALS 1; FIXED's second
argument must be a whole number 0–10; text or a non-finite number is an error (→ marker); digits
are written from `toExponential` text (never exponent notation); NUMTEXT uses 15 significant
digits; a rounded value's own shortest text is padded, never trimmed (a check throws rather than
trims — verified impossible on 4.4 million random cases against the real `roundHalfAwayFromZero`).

## Proof that row and summary contexts are unchanged
- `blockContextIsolation.test.ts` (40) and `standardNamespaceIsolation.test.ts` (20) pass, unedited.
- Also unedited and passing: `reportBlockText.test.ts` (30), `recordColumnUnit.test.ts` (6, the
  `.unit` grep over evaluator/validator/mockup), `columnConversionIsolation.test.ts` (1),
  `security.test.ts` (10, no eval in the formula module, including the new file),
  `formulaReferenceCoverage.test.ts` (3), `phase49iForceTemplate.test.ts` (38),
  `phase50c2DraftPreview.test.ts` (11).
- The six names in a column formula, a summary field and a table-block formula are rejected with
  "'<name>' can only be used inside report text." (gate B, 18 tests).

## Test counts
| When | Files | Tests | tsc |
|---|---|---|---|
| Baseline | 176 passed | 3192 passed | 0 |
| After Task 2 | 176 passed, new file failing | 3238 passed, 17 failed (all new, Task 3 parts) | 0 |
| After Task 3 (now) | 176 passed, 1 failed | 3251 passed, **4 failed (49G, above)** | 0 |
| Option B trial (reverted) | 177 passed | 3255 passed | 0 |

## Decisions I made (please confirm or overrule)
1. A value that rounds to zero prints without a minus sign: `FIXED(-0.001, 2)` → `0.00`,
   `NUMTEXT(-0)` → `0` (pinned in gate A).
2. DIR_UNIT / UUC_UNIT made only of spaces count as blank (marker). A value is printed as stored.
3. Several markers: the refusal starts once, then one line per marker:
   `This record cannot be approved: certificate text could not be filled — Tension: [unresolved: X]`
   `Compression: [unresolved: Y]`. Order: the record's own text, then directions in template order.
4. A custom function the template itself names FIXED / NUMTEXT / DECIMALS: in report text the text
   function wins; everywhere else the custom one keeps working exactly as before. No existing
   template has one (pre-work search).
5. The text functions are refused inside a custom function body (Verify checks bodies as column
   formulas).

## Prompt facts that proved wrong, or conflict
1. **The STOP above:** `texts` "`{}` when the template has no text block" breaks
   `phase49gSummaryInRowFormulas.test.ts:552-554`.
2. **Task 4 vs the constraints:** both screens already have test files —
   TestDataRecordPreview: `src/pages/__tests__/phase49jTestDataRecordPreview.test.tsx`;
   RecordEntryPage: `phase49f2RecordEntryDirections.test.tsx`, `phase49g2RecordDirectionInputs.test.tsx`,
   `phase49hTemperatureInstrument.test.tsx`, `phase49jTestDataRecordPreview.test.tsx`,
   `src/modules/recorder/hooks/__tests__/recordEntryEnvironmentWiring.test.tsx`. "Add tests there"
   would edit existing test files, which "Touch ONLY … the new test files" forbids. Proposed: the new
   file `src/pages/__tests__/phase50d2CertificateTextScreens.test.tsx`.
3. `validateRecorderTemplate` does not exist; Verify is `verifyTemplate`
   (`recorderTemplateValidation.ts:560`).
4. Owner check step 4 ("Show again"): the Test Data tab is unmounted when you leave it
   (`RecorderTemplateBuilderPage.tsx:2255`, `activeTab === 'testdata' &&`), so after changing the
   text on Report Blocks the Tension inputs must be typed again before "Show certificate text".
5. Small line offsets, nothing material: `evaluateMockup` starts at :308 (not :309); the
   `evaluateForCommit` return was :840-849 (not :835-848); record read :868-946, write :948-1006;
   Approve button :1528-1541.
6. Not changed, for the planner: `ReportBlock.text`'s doc comment (`types/index.ts` ~:1015-1020)
   and ADR-017 D5 still say a technician may override text per record; D4 of this phase says not.
   (The builder label at :1892 is Task 4.)

## Facts checked and correct
`reportBlockText.ts` exports and lines; `MockupResult` :91-101; text blocks skipped at :507;
`FormulaValue` :40; `BlockEvaluationContext` :104; builtins numeric only; `callBuiltin` :169;
`roundHalfAwayFromZero` (2.675 → 2.68, 1.005 → 1.01); `FormulaContextKind` :42; `verifyReportBlocks`
:624; `environmentToEnvMap` holds no text value; `approveBlockedReason` :193; direction converters
:232/:249; `directionsForRevision` :283; commit `transaction.update` :1433; `buildDraftPreview`
:1503; `approveRecord` :1585; the draft → committed rule has no key allow-list and the approve rule
allows only its four keys (`firestore.rules`); template versions are readable by any signed-in user.

Correction to my own pre-work note: a first line-ending check (grep for `$'\r'`) wrongly reported
every file as LF. Counting CR bytes shows `validator.ts`, `recorderTemplateMockup.ts`,
`recorderTemplateValidation.ts` and `types/index.ts` were CRLF on every line before this session
and still are (no mixed endings); the rest are LF before and after.

## git
`git diff --stat` for the tracked files touched (counts include earlier phases' uncommitted work in
the same files): FORMULA_REFERENCE.md 111, evaluator.ts 117, validator.ts 237,
calibrationRecordService.ts 1082, recorderTemplateMockup.ts 347, recorderTemplateValidation.ts 384,
types/index.ts 208 — 7 files, 2249 insertions, 237 deletions.

`git status` compared with the start: exactly two new entries —
`?? src/modules/recorder/formula/textFunctions.ts` and
`?? src/services/__tests__/phase50d2CertificateText.test.ts` — plus this file. Every other entry is
as it was. Task 5: the docs root holds only `FORMULA_REFERENCE.md`, `PHASE_50_STATUS.md` and this
phase's files, so nothing was moved.

## Not done (waiting for the ruling)
Task 4 (RecordEntryPage box and Approve reason, Test Data button, builder label and hint, screen
tests), the owner's browser check, and the final `PHASE_50D2_RESULT.md` with the full new test
file content.
