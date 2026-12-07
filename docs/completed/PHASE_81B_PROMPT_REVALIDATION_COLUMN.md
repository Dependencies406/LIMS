# Phase 81B — Re-verification column on the Template Verification list

## Model and effort
**Claude Opus 5.5 · Effort: High**
An edit to an existing page that has two existing test files, plus wiring the 81A engine into the app for the first
time. The hard part is feeding the engine the right inputs: the LATEST stored version's snapshot and ALL records of
the template (not only those of the latest version). A wrong input gives a wrong "Covered" silently, so the gate
(Task 1) checks the data path before any edit. Stop, do not work around, if the verification record's snapshot is
not taken from the version's `.snapshot`, or if an existing test would have to change.

## Context for a fresh session
Governing: ADR-018 D8 / D10 (impact class), owner rulings V153-V164 in `docs/PHASE_81A_STATUS.md` (section
"Owner rulings for 81"). Previous phase: `docs/completed/PHASE_81A_RESULT.md` (§5 exported API) and
`docs/completed/PHASE_81A_CORRECTION_RESULT.md` (final 314 files / 5788 tests, **1 failed** =
`src/pages/__tests__/phase80i3cCorrection.test.tsx` "a: with approve", fails alone too; tsc 0; build not run).

Verified facts (planner, read on the owner PC, HEAD f78d7d6):
- Engine: `src/services/templateVerification/templateImpact.ts` (675 lines). `VerificationRecordSummary` :72-77
  (`version`, `correctionNo`, `status`, `snapshotJson`); `RevalidationState` :79-87; `TemplateChange` :55-65
  (`path`, `before`, `after`, `impact`, `rule`); `revalidationState(latestVersion, latestSnapshot, records)`
  :637-675: no approved record -> `neverVerified`; an approved record of `latestVersion` -> `verified`; otherwise the
  newest approved record (highest version, then correctionNo) is JSON-parsed and diffed: computational -> `required`,
  structural -> `recommended`, cosmetic or none -> `covered` (with `diff`). A snapshotJson that is not valid JSON
  THROWS (:661-670). `id`, `status`, `version`, `createdAt`, `updatedAt`, `createdBy`, `updatedBy` are ignored by the
  diff (:372-378). No app file imports `templateImpact.ts` yet.
- The page: `src/pages/TemplateVerificationListPage.tsx` (185 lines). Header comment :1-24 (:20 says it reads only
  version, correctionNo and status). `LIST_TEXT` :36-41. `verificationStatusText` :50-54 (correction shown when
  `correctionNo >= 2`). `Row` :56-62. `rowOf` :67-83: reads `getAllVersions` (:70-72, keeps only the highest
  version NUMBER), then `listForTemplate` filtered to that version (:77-78). Table header :147-153 (Template,
  Template status, Latest version, Verification, empty for Open); row :157-173 with `data-testid="verification-row"`.
  Archived filter :112-113.
- `recorderTemplateService.getAllVersions` `src/services/recorderTemplateService.ts:882-896` returns
  `RecorderTemplateVersion[]` sorted by version, each with `snapshot` (`documentToVersion` :265-274).
- `templateVerificationService.listForTemplate` `src/services/templateVerificationService.ts:414-419` returns whole
  records (all versions, all statuses), including `snapshotJson`.
- `TemplateVerification.snapshotJson` `src/types/templateVerification.ts:61-62`: comment says
  `JSON.stringify(RecorderTemplateVersion.snapshot)`. `buildDraftContent`
  `src/services/templateVerification/verificationRecord.ts:194-196` stringifies the template it is given; where
  `createDraft` (`templateVerificationService.ts:765`) gets that template: UNVERIFIED (Task 1 confirms).
- Existing tests of the page: `src/pages/__tests__/phase80i2bListAndMenu.test.tsx` (244 lines; mocks :47-50,
  `renderList` :133-142; row cells checked with `.slice(0, 4)` :184-201; `verification-row` count 6 :205) and
  `src/pages/__tests__/phase80i2cHideArchived.test.tsx` (180 lines; `shown()` `.slice(0, 2)` :68-76; service call
  counts :125, :143). Their mocks return versions without `snapshot` and records without `snapshotJson`.
- Fixture and helpers for the new test: `src/services/__tests__/fixtures/forceIso7500Rev3Template.ts`
  (`FORCE_REV3_TEMPLATE`); the 81A test shows the change patterns: top-level cases :119-124 (`name` cosmetic,
  `equipmentTypeId` structural), column label :135, formula column `F1` in section `M` :114, `record` / `v2` helpers
  :551-567.

The problem: the list page shows only the status of the latest version's own verification. When a template gets a
new version, nobody sees whether the earlier approved verification still covers it (V153-V156).

Owner rulings for this phase: V161 new column "Re-verification" after "Verification"; V162 button
"Show changes (n)" opens a table under the row (where, what, class, before -> after); V163 wording (below, exact);
V164 the flaky test is not touched. Planner choices agreed by the owner: archived rows follow the existing filter;
a draft of the latest version does not change the state; before / after shown in full.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_81B_PROMPT_REVALIDATION_COLUMN.md — this file
  - src/pages/TemplateVerificationListPage.tsx — the page you edit (whole file, 185 lines)
  - src/services/templateVerification/templateImpact.ts :53-87 and :637-675 — the API you call (do not read the rule table)
  - src/services/templateVerificationService.ts :765-800 — Task 1b only
  - src/pages/__tests__/phase80i2bListAndMenu.test.tsx :1-60 and :117-142 — mock and render pattern to copy
  - src/services/__tests__/phase81aTemplateImpact.test.ts :1-52, :110-124, :545-567 — fixture and change helpers
Do NOT read docs/PHASE_81A_STATUS.md (2000+ lines; everything needed is in this prompt).

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected: branch
feature/trace-ui at f78d7d6; two worktrees (the main folder and .claude/worktrees/phase-75-email-code-login-5aad3b,
leave it alone); `git status --short` 88 lines (87 + this prompt file).

## BASELINE — REQUIRED (the previous phase ended with 1 failed test)

    npx vitest run --reporter=dot
    npx tsc --noEmit

Record files / tests / failed and exit codes. Expected about 314 / 5788 with 1 failed = phase80i3cCorrection
"a: with approve" (V164, known). If anything ELSE fails, list it, run it alone once, report, and STOP.

## Task 1 — Gate (nothing else starts until this passes)
1a. Confirm from recorderTemplateService.ts :265-274 and :882-896 that each version returned by getAllVersions
    carries `snapshot: RecorderTemplate`.
1b. Find in templateVerificationService.ts (createDraft :765 and what it calls) the line that obtains the template
    passed to buildDraftContent. Quote it with file:line. It must be the `.snapshot` of the stored version
    (getVersion / getAllVersions or the same Firestore document). If it is anything else (the live template
    document, a copy edited in memory), STOP and report: the comparison would be against the wrong thing.
1c. Run the two existing page test files alone and record their counts:
        npx vitest run src/pages/__tests__/phase80i2bListAndMenu.test.tsx src/pages/__tests__/phase80i2cHideArchived.test.tsx
Write the 1a-1c findings in the RESULT before Task 2.

## Task 2 — The page (src/pages/TemplateVerificationListPage.tsx only; targeted edits, no rewrite)
2a. Import `revalidationState` and the types `RevalidationState`, `TemplateChange` from
    '../services/templateVerification/templateImpact'.
2b. In rowOf keep the highest stored version OBJECT (not only its number). Keep the existing Verification status
    exactly as now (records filtered to that version, newest correctionNo). Add to Row:
        revalidation: { ok: true; state: RevalidationState } | { ok: false; reason: string } | null
    null when the versions or the records could not be read (the cell then shows "—"). Otherwise call
        revalidationState(latest.version, latest.snapshot,
          ALL records of the template mapped to { version, correctionNo, status, snapshotJson })
    in its OWN try/catch; on a throw: { ok: false, reason: `Its re-verification state could not be worked out: ${message}` }.
    A failure here must never change the Verification cell or other rows. No new service call of any kind.
2c. Export a pure function `revalidationText(state: RevalidationState): { text: string; tone: 'grey' | 'green' | 'amber' | 'red' }`.
    `<v>` = `v${verifiedVersion}`, plus ` (correction ${verifiedCorrectionNo})` when verifiedCorrectionNo >= 2.
    Texts, character for character (owner ruling V163; "–" is U+2013 EN DASH with one space each side):
        neverVerified                      -> "Never verified"                                            grey
        verified                           -> "Up to date"                                                green
        covered, diff.impact === 'none'    -> "Covered by <v> – no change"                                green
        covered, diff.impact === 'cosmetic'-> "Covered by <v> – cosmetic changes only"                    green
        recommended                        -> "New verification recommended – structural changes since <v>" amber
        required                           -> "New verification required – calculation changes since <v>"  red
    Tone classes: grey text-gray-500, green text-green-700, amber text-amber-700, red text-red-600.
2d. Table: add <th> "Re-verification" right after "Verification" (before the empty Open header) and the matching
    <td> after the Verification cell. Cell content: the text with its tone class; the reason in text-red-600 when
    ok is false; "—" when null.
2e. When the state has a diff with changes.length > 0, the same cell holds a button (SECONDARY style)
    "Show changes (n)", aria-expanded; when open its label is "Hide changes (n)". Open state per template id, in
    component state only, closed on load. When open, render ONE extra <tr data-testid="revalidation-changes"> right
    after the row, with a single <td colSpan={6}> holding a table aria-label="Changes since <v>" with columns
    "Where" (path, font-mono), "Change" (rule), "Class" (Cosmetic / Structural / Computational), "Before", "After".
    One row per change, in the order the diff gives. Value shown: undefined -> "—"; a string as is; anything else
    JSON.stringify(value). Values in font-mono text-xs, whitespace-pre-wrap, break-all; never truncated. The extra
    <tr> must NOT carry data-testid="verification-row". It is rendered inside the shownRows map, so an archived
    hidden row hides its changes too. Opening or closing calls no service.
2f. Header comment: add a "Phase 81B (V153-V164)" paragraph saying what the column shows and that it compares the
    latest stored version's snapshot with the snapshot of the newest approved record, computed on page load,
    nothing stored. Correct :20 to say it now also reads the records' snapshotJson and the latest version's snapshot
    (for the comparison only). No other comment, text, sort or filter changes.

## Task 3 — New test file src/pages/__tests__/phase81bRevalidationColumn.test.tsx
jsdom; mocks as phase80i2bListAndMenu.test.tsx :22-50 (firebase fake, the two services; Layout, Auth and Permission
mocks only if the page needs them). Build snapshots from FORCE_REV3_TEMPLATE with a deep clone (as the 81A test):
cosmetic = change `name`; structural = change `equipmentTypeId`; computational = change section M column F1
`expression`. Records carry `snapshotJson: JSON.stringify(snapshot)`. Versions carry `{ version, snapshot }`.
Tests (each its own it(); assert texts with the exact strings of 2c):
  a. revalidationText for all six cases and for verifiedCorrectionNo 1 (no suffix) and 2 ("v1 (correction 2)").
  b. Only a draft and a prepared record -> "Never verified", grey; no button.
  c. Approved record of the latest version (and an older approved one) -> "Up to date", green; no button.
  d. Approved v1, latest v2 identical -> "Covered by v1 – no change"; no button.
  e. Approved v1, latest v2 with a cosmetic change -> "Covered by v1 – cosmetic changes only"; button
     "Show changes (1)"; click -> one revalidation-changes row whose cells are the path, "name", "Cosmetic", the
     before and the after value; button reads "Hide changes (1)", aria-expanded true; click again -> row gone.
  f. Structural -> recommended text, amber class.
  g. Computational -> required text, red class; open: Before / After show the two expressions as plain strings.
  h. Approved v1 c1 and v1 c2 with DIFFERENT snapshots, latest v2 = the c2 snapshot -> "Covered by v1 (correction 2)
     – no change" (proves c2 is the one compared).
  i. The approved record's snapshotJson is "{" -> the Re-verification cell shows the reason in red; the Verification
     cell and the other rows are as normal.
  j. getAllVersions throws for one template and listForTemplate throws for another -> "—" in their Re-verification
     cells; the Verification cells keep the existing reason texts.
  k. Service calls: getAllTemplates once, getAllVersions and listForTemplate once per listed template; opening and
     closing changes adds no call. verification-row count does not include revalidation-changes rows.
  l. An archived template with an open changes row: unticking "Show archived templates" hides both rows.
Do not edit any existing test file.

## Task 4 — Final checks
    npx vitest run --reporter=dot    (whole suite — always)
    npx tsc --noEmit                 (always)
    npm run build                    (REQUIRED — an existing source file now imports templateImpact.ts)
Read only each run's summary: test files / tests / failed, and the exit code. Allowed failure: only
phase80i3cCorrection "a: with approve" (V164). Any other failing file: list it, run it alone once, report both
results. Do not change it.

## Task 5 — Report
Write docs/PHASE_81B_RESULT.md containing:
  1. Pre-work output with HEAD, worktrees, git status count, the node command lines.
  2. Baseline counts and exit codes.
  3. Task 1 findings 1a-1c, with the quoted line for 1b.
  4. Files changed / created with line counts and byte sizes, LF or CRLF.
  5. The page diff in summary: what was added where (line ranges).
  6. The new tests listed a-l with pass state; no .skip / .only.
  7. Final vitest / tsc / build counts and exit codes; any failing file run alone.
  8. `git status --short` count at the end (expected 91: 88 + the page, now ` M` (it is committed and unmodified at
     f78d7d6) + the new test file + the RESULT). Say what you see.
  9. Choices this prompt did not decide, and anything in this prompt you found wrong.

## Constraints
  - Touch ONLY src/pages/TemplateVerificationListPage.tsx, the new test file and the RESULT. Anything else: stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT edit templateImpact.ts or any service. No new service call, no Firestore write, no rules, no deploy,
    no commit, no git command that writes (stash, checkout, reset, add).
  - Do NOT add dependencies.
  - No Date.now, Math.random or new timers in the page change.
  - Do NOT show the column anywhere else (V156): not on TemplateVerificationPage, not on RecorderTemplatesListPage.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it. Assume this prompt contains an
    error and find it.
```

## Done when
1. Planner VERIFY of `docs/PHASE_81B_RESULT.md` passes: gate 1b shows the snapshot comes from the stored version;
   tests a-l pass; the full suite has no failure other than the known V164 one; tsc 0; build 0; only the two
   named source files and the RESULT are new or changed.
2. Owner check on the dev server (no deploy needed, V143): open the app → side menu "Template Verification" → the
   table has a new column "Re-verification" between "Verification" and the Open button. For each template, note what
   it says. If a row shows "Show changes (n)", click it and check that the listed changes match what was really
   changed in that template; send a screenshot to the planner.
