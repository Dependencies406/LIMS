# Phase 81B — Re-verification column: RESULT

Prompt: `docs/PHASE_81B_PROMPT_REVALIDATION_COLUMN.md`. Run on 2026-11-26.

## 1. Pre-work

```
git branch                 -> * feature/trace-ui   (also: + claude/phase-75-email-code-login-5aad3b, feature/analysis-module,
                              feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
                              recovery-before-20251128-113145, recovery/20251128-115142)
git rev-parse --short HEAD -> f78d7d6
git worktree list          -> C:/Users/seela/Desktop/LIMS-New                                                     f78d7d6 [feature/trace-ui]
                              C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]
git status --short | Measure-Object -Line -> 88
node processes:
  PID 9304  "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev
  PID 34512 "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
netstat :5173 -> LISTENING on [::1]:5173, PID 34512 (the vite process above)
```

Nothing runs from LIMS-New-Backup: the only vite process runs from `C:\Users\seela\Desktop\LIMS-New\node_modules`.
The phase-75 worktree was left alone. All as expected (branch, HEAD, two worktrees, 88 lines).

## 2. Baseline

```
npx vitest run --reporter=dot -> Test Files 314 passed (314); Tests 5788 passed (5788); exit 0  (Duration 380.58s)
npx tsc --noEmit              -> no output; exit 0
```

Different from the prompt's expectation: **0 failed**. The known V164 test (phase80i3cCorrection "a: with approve")
passed in this run. Nothing else failed, so no stop.

## 3. Task 1 — Gate

### 1a. Each version from getAllVersions carries `snapshot: RecorderTemplate` — CONFIRMED

- `src/services/recorderTemplateService.ts:265-274` `documentToVersion` returns
  `{ id, templateId, version, snapshot: documentToTemplate(docData.snapshot, docData.templateId), publishedAt, publishedBy }`
  (`:270` is the snapshot line).
- `src/services/recorderTemplateService.ts:882-896` `getAllVersions` queries `VERSIONS_COLLECTION` by `templateId` and
  returns `snapshot.docs.map((d) => documentToVersion(d.data(), d.id)).sort((a, b) => a.version - b.version)` (`:889-891`).

### 1b. The template given to buildDraftContent is the stored version's `.snapshot` — CONFIRMED

The chain, all in `src/services/templateVerificationService.ts`:
- `:772` (createDraft) `const published = await publishedVersion(templateId, version, recordName(id), action);`
- `:616` (publishedVersion) `const published = await recorderTemplateService.getVersion(templateId, version);`
  — `getVersion` (`recorderTemplateService.ts:878-880`) reads the stored version document
  `${templateId}_v${version}` through `getVersionById` -> `documentToVersion`, the same mapping getAllVersions uses.
  `:618-630` refuse when the document's templateId / version or its snapshot's id / version do not match.
- `:783` createDraft passes `published` to `draftDocument({ id, published, ranges, ... })`.
- **`:666` (draftDocument) `content = buildDraftContent(published.snapshot, ranges);`**
- `src/services/templateVerification/verificationRecord.ts:195` `const snapshotJson = JSON.stringify(template);`
  and `templateVerificationService.ts:707` stores `snapshotJson: content.snapshotJson`.

createCorrection takes the same path (`:817` publishedVersion, `:831` draftDocument). So the record's snapshotJson is
`JSON.stringify` of the stored version's `.snapshot`, and the page compares it with the `.snapshot` of the latest
stored version read by the same `documentToVersion`. Not the live template document, not an edited copy.

Note for the comparison (not a stop): `documentToTemplate` (`recorderTemplateService.ts:163-164`) turns the snapshot's
top-level `createdAt` / `updatedAt` into `Date` objects, which JSON.stringify turns into strings in the record. Both
keys are ignored by the diff (`templateImpact.ts:375-376`), so this gives no false change.

### 1c. The two existing page test files alone

```
npx vitest run src/pages/__tests__/phase80i2bListAndMenu.test.tsx src/pages/__tests__/phase80i2cHideArchived.test.tsx
 ✓ phase80i2cHideArchived.test.tsx (5 tests)
 ✓ phase80i2bListAndMenu.test.tsx (11 tests)
 Test Files 2 passed (2); Tests 16 passed (16); exit 0
```

Gate passed (1a, 1b confirmed; 1c green), before any edit to the page.

What these existing mocks mean for the new code (read, not changed): their versions have no `snapshot` and their
records no `snapshotJson`. Where an older version is approved and the latest is not (80I2B `t-draft`: approved v1,
latest v2), `revalidationState` runs `JSON.parse(undefined)`, which throws; the page's own try/catch turns that into
the red reason in the new 5th cell. Those tests read only cells 0-3 (80I2B) and 0-1 (80I2C), so nothing they assert
changes.

## 4. Files changed / created

| File | State | Lines | Bytes | Line ends |
|---|---|---|---|---|
| `src/pages/TemplateVerificationListPage.tsx` | modified (was 185 lines / 8687 bytes at f78d7d6) | 350 | 16278 | LF (0 CR) |
| `src/pages/__tests__/phase81bRevalidationColumn.test.tsx` | new | 435 | 19821 | LF (0 CR) |
| `docs/PHASE_81B_RESULT.md` | new | this file | | LF |

`git diff --stat` of the page: 178 insertions, 13 deletions. The four texts with "–" hold the bytes E2 80 93 (U+2013),
checked with grep on the bytes; test a also checks the page's texts against `String.fromCharCode(0x2013)`.
No other file touched: no service, no templateImpact.ts, no existing test.

## 5. The page diff (line numbers in the new file)

- `:20-31` header comment: new "Phase 81B (V153-V164)" paragraph (what the column shows; it compares the latest stored
  version's snapshot with the newest approved record's snapshot; computed on page load, nothing stored), and the old
  `:20` sentence corrected: it now also reads the records' snapshotJson and the latest version's snapshot, for the
  comparison only.
- `:41-46` import `revalidationState`, `type RevalidationState`, `type TemplateChange` from
  `../services/templateVerification/templateImpact`; `RecorderTemplateVersion` added to the `../types` type import.
- `:72-114` new: `RevalidationTone` type (exported), `TONE_CLASS` (grey text-gray-500, green text-green-700, amber
  text-amber-700, red text-red-600), `IMPACT_LABEL` (Cosmetic / Structural / Computational), `verifiedLabel`
  (`v1` / `v1 (correction 2)`), the exported pure `revalidationText(state)` with the V163 texts, and `changeValueText`
  (undefined -> "—", string as is, else JSON.stringify).
- `:121-122` `Row.revalidation: { ok: true; state } | { ok: false; reason } | null`.
- `:127-140` new `revalidationOf(latest, records)`: maps ALL records of the template to
  `{ version, correctionNo, status, snapshotJson }` and calls `revalidationState(latest.version, latest.snapshot, ...)`
  in its own try/catch; a throw gives `Its re-verification state could not be worked out: <message>`. Never throws.
- `:142-171` `rowOf`: keeps the highest stored version OBJECT
  (`versions.reduce((top, v) => (v.version > top.version ? v : top), versions[0])`, same first-of-ties rule as
  before). The Verification status is computed exactly as before (records filtered to that version, newest
  correctionNo). `revalidation: revalidationOf(latest, all)` on success, `null` in both catch paths. Still one
  `getAllVersions` and one `listForTemplate` call: no new service call.
- `:173-224` new components `RevalidationCell` (the text with its tone class; the red reason; "—"; a SECONDARY button
  `Show changes (n)` / `Hide changes (n)` with aria-expanded when the diff has changes) and `ChangesTable`
  (aria-label `Changes since <v>`; columns Where (font-mono), Change (rule), Class, Before, After; values
  `font-mono text-xs whitespace-pre-wrap break-all`, never truncated; one line per change in diff order).
- `:230-232` component state `openChanges: Record<string, boolean>` (per template id, closed on load) and `toggleChanges`.
- `:241` the rejected-promise row also gets `revalidation: null`.
- `:295` `<th>Re-verification</th>` after Verification, before the empty Open header.
- `:300-339` the row map now returns a `React.Fragment` keyed by template id: the existing `verification-row` `<tr>`
  (cells unchanged, plus the new Re-verification `<td>` after Verification) and, when open, ONE
  `<tr data-testid="revalidation-changes">` with a single `<td colSpan={6}>` holding the changes table. It is inside
  the `shownRows` map, so hiding an archived row hides its changes row too. Toggling calls no service.

## 6. New tests (`src/pages/__tests__/phase81bRevalidationColumn.test.tsx`): 12 passed, no `.skip` / `.only`

| | Test | State |
|---|---|---|
| a | revalidationText: the six cases; correctionNo 1 no suffix, 2 -> "v1 (correction 2)" | pass |
| b | only a prepared (v1) and a draft (v2) record -> "Never verified", grey, no button | pass |
| c | approved v2 (latest) and approved v1 -> "Up to date", green, no button | pass |
| d | approved v1, latest v2 identical -> "Covered by v1 – no change", no button | pass |
| e | cosmetic (`name`) -> "Covered by v1 – cosmetic changes only"; "Show changes (1)"; click -> one changes row right after the row, table "Changes since v1", cells `name` / `name` / `Cosmetic` / `Force ISO 7500-1 Rev.3` / `Renamed`; "Hide changes (1)", aria-expanded true; click -> gone | pass |
| f | structural (`equipmentTypeId`) -> recommended text, text-amber-700; its change line reads `equipment type` / `Structural` / after `ET-2` | pass |
| g | computational (M.F1 expression) -> required text, text-red-600; Before / After are the two expressions as plain strings | pass |
| h | approved v1 c1 (with a calculation change) and v1 c2, latest v2 = the c2 snapshot -> "Covered by v1 (correction 2) – no change" | pass |
| i | approved snapshotJson "{" -> red reason "Its re-verification state could not be worked out: The approved Template Verification of version 1, correction 1 has a snapshot that is not valid JSON: ..."; Verification cell "Prepared"; the other row normal | pass |
| j | getAllVersions throws for one template, listForTemplate for another -> "—" in both Re-verification cells; the Verification cells keep the existing reasons | pass |
| k | getAllTemplates once; getAllVersions and listForTemplate once per listed template (not the unpublished one); open/close adds no call; verification-row count 3 with a changes row open | pass |
| l | archived template with its changes open; unticking "Show archived templates (1)" hides both rows | pass |

First run: e and g failed because of a bug in the test helper (`'tbody tr'` also matched the inner table's header
row, which sits inside the outer tbody). Fixed in the test (`':scope table tbody tr'`); the page was not changed for
it. The existing page tests with the new code: 80I2B 11 passed, 80I2C 5 passed.

## 7. Final checks

```
npx vitest run --reporter=dot -> Test Files 315 passed (315); Tests 5800 passed (5800); exit 0  (Duration 335.71s)
npx tsc --noEmit              -> no output; exit 0
npm run build (vite build)    -> "✓ built in 24.88s"; exit 0
                                 dist/assets/TemplateVerificationListPage-CaLEBK6B.js 15.89 kB (gzip 5.31 kB)
```

315 / 5800 = the baseline 314 / 5788 + the new file / 12 tests. No file failed, so nothing was run alone. The V164
test passed in both full runs. The build printed the usual `(!)` warnings (modules both dynamically and statically
imported, chunks over 500 kB); none names the page or templateImpact.ts. I did not run a build before the change, so
I have not compared the warnings line by line.

## 8. git status at the end

`git status --short | Measure-Object -Line` -> **91**, as expected: 88 + ` M src/pages/TemplateVerificationListPage.tsx`
+ `?? src/pages/__tests__/phase81bRevalidationColumn.test.tsx` + `?? docs/PHASE_81B_RESULT.md`. Nothing committed;
no git command that writes was run.

## 9. Choices the prompt did not decide, and what I found in the prompt

Errors in the prompt: I checked every line number and fact it cites (page lines, service lines, engine lines, the two
test files' lines and sizes, the 81A test patterns, the git status count) and found them all correct. The one
difference is the baseline: **0 failures**, not the expected 1 (V164 passed). That is not a stop.

Choices:
1. The revalidation is computed inside the existing records try block through `revalidationOf`, which cannot throw.
   So if the existing filter / reduce ever threw, the row would get the existing "records could not be read" reason
   and `revalidation: null` ("—"), the same as a refused read. The rejected-promise path of `load` also gets `null`.
2. `covered` shows "no change" only when `diff.impact === 'none'`, and "cosmetic changes only" otherwise. The engine
   returns `covered` only for none or cosmetic.
3. `RevalidationTone` is exported as a type (the return type of `revalidationText`). `TONE_CLASS`, `verifiedLabel`
   and the two components are not exported.
4. The button sits under the text in the same cell (a block div). The changes table's header is text-xs grey like the
   main table's; Where is also text-xs and `break-all`, so long paths wrap.
5. Change lines are keyed by index + path (the diff gives an order, not keys that are sure to be unique).
6. The test file leaves out the Layout / Auth / Permission mocks: the page does not need them (as in the 80I2C test).
7. The existing 80I2B mock `t-draft` (approved v1, latest v2, records without snapshotJson) now shows a red
   "could not be worked out" reason in the new 5th cell. Its tests read only cells 0-3, so they pass unchanged.

The owner's screen check is still open. I did not do it: the browser pane on localhost:5173 opened the login page
(email code), so I did not sign in or look at real data. One thing to watch on real data: the comparison is the
approved record's stored snapshot JSON against the latest version's snapshot as read through today's
`documentToTemplate` (`recorderTemplateService.ts:123-168`). That mapping fills defaults on read: `name`,
`equipmentTypeId(s)`, `roundCount`, `defaultRowCount`, `allowRowAdd`, `recordNumberFormat`, and normalises nine
arrays to `[]` (sections, summaryFields, customFunctions, reportBlocks, recordInputs, environmentRounds, directions,
directionInputs, standardCategories; each added by a phase: ADR-017, 49D, 49E, 49F, 49G2, 61A). Because the record's
snapshot was also made through `documentToTemplate` (gate 1b), both sides carry the same defaults as long as the
mapping has not changed between the record's creation and today. If a later phase adds another field normalised on
read, a record created before it lacks the field while the latest version has it, and the column would list it as a
change. That could make an old approved record show a change nobody made. Only the top-level `createdAt` /
`updatedAt` (`:163-164`, Dates vs ISO strings) are ignored by the diff.
