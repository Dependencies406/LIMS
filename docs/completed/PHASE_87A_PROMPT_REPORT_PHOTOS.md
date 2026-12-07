# Phase 87A — Calculator photos in the Verification Report (HTML)

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to three existing source files that have callers and tests (80J1, 80J2). The hard part is silent: a photo
printed in the wrong step block, or a report saved although a photo failed its SHA-256 check, looks fine on screen.
STOP (do not work around) if: an existing test must change to pass; `latestEntries` / `stepResults` do not pick the
entry this prompt says they pick; the existing 80J2 download tests start loading Firebase.

## Context for a fresh session
Governing: `docs/adr/ADR-022-template-verification.md` (the Verification Report, V105), owner rulings V204-V207 in
`docs/PHASE_86B_STATUS.md` section "Owner rulings for 87A". Previous RESULT: `docs/completed/PHASE_86B_RESULT.md`
(final 323 files / 5863 tests, 0 failed; tsc 0; build 0; HEAD f78d7d6).

Owner decisions (2026-11-27):
- D1 Embed the calculator photo of each step's LATEST hand value in the HTML Verification Report (V204: photos of
  earlier, corrected entries are NOT printed and NOT downloaded).
- D2 Placement: inside the step's block, in the "Evidence" row, under the existing text `fileName · SHA-256 ...`.
- D3 Printed size: at most 80 mm wide and 60 mm high, aspect ratio kept, never enlarged beyond natural size (V205).
- D4 Failure rule: if any printed photo cannot be downloaded, or the SHA-256 of its bytes is not its stored
  `evidence.sha256`, NO report file is saved and the user is told which step(s) / file(s) failed. Same rule for
  draft, prepared and approved records.
- D5 No new sentence in the report saying the photos were checked (V206).
- D6 Hosting / CORS from the deployed origin is checked at the batched hosting deploy, not in this phase (V207).

Verified facts (planner read on the owner PC, 2026-11-27; `feature/trace-ui` f78d7d6, `git status --short` 127):
- `src/services/templateVerification/verificationReportHtml.ts`:1-16 — one self-contained file, inline style, no
  script, no external URL, images only as png / jpeg data URLs. :76-88 `STYLE`; :82 `.step{...page-break-inside:avoid;
  break-inside:avoid}`; :87 print rules. :150-189 `stepBlock`; :184 the evidence row
  `<tr><td class="k">${text(labels.evidence)}</td><td>${text(result.evidence)}</td></tr>`. :254 signature `<img class="sig" ...>`.
- `src/services/templateVerification/verificationReportContent.ts`:53-66 `VerificationReportInput` (no photo field).
  :176-189 `StepResultView` (`evidence: string` :186). :631 `SAFE_DRAWING = /^data:image\/(png|jpeg);base64,/`,
  :634-636 `safeDrawing`. :859-860 `results = stepResults(plan, entries)`, `resultOf` by stepNo. :1007-1036
  `stepResultView`; :1010 `const evidence = result.latest.evidence;`; :1027-1032 the evidence text.
- `src/services/templateVerification/handEntryModel.ts`:215-231 `stepResults` sets `latest` from `latestEntries(entries)`.
- `src/services/templateVerification/verificationRecord.ts`:434-445 `latestEntries`: the entry with the highest `n`
  per stepNo; throws on two entries with the same step and n.
- `src/services/verificationReportDownload.ts`:35-73 `loadVerificationReportInput` (record read fresh, then
  entries, confirmations, company); :75-90 `saveHtmlFile`; :92-102 `downloadVerificationReport` = load -> build
  content -> build HTML -> save. Its static imports are `templateVerificationService`, `companyInfoService`,
  `companyLogo` and the two builders; it does not import `./firebase`.
- `src/types/templateVerification.ts`:107-117 `VerificationEvidence { path, fileName, contentType: 'image/png' |
  'image/jpeg', bytes, sha256 }` (sha256 = 64 uppercase hex); :119-135 `HandEntry.evidence: VerificationEvidence | null`.
- `src/services/templateVerification/verificationEvidence.ts`:32-39 `sha256HexOf(bytes)` -> 64 uppercase hex
  (crypto.subtle).
- `src/services/firebase.ts`:56 exports `storage`; it re-exports `storageRef` but NOT `getBytes`.
  `src/services/backupExportService.ts`:322-323 (85B) reads a photo with `getBytes(ref(getStorage(), path))` then
  `sha256HexOf`; the owner's 85B dev-server check passed with it on localhost.
- `src/pages/TemplateVerificationPage.tsx`:486-503 `downloadReport`: on a thrown error it shows
  `The report could not be made: ${message}` (page line and a 10 s toast) and saves nothing. The page is NOT changed.
- Existing tests that must pass unchanged: `src/services/__tests__/phase80j1VerificationReport.test.ts` (its entries
  carry `evidence` :117-125; H4 :596-605 expects the content to survive a JSON round trip with an equal HTML string,
  and no `http://`, `https://`, `<script`); `src/services/__tests__/phase80j2ReportDownload.test.ts` (mocks only
  templateVerificationService, companyInfoService, companyLogo :17-30; the word `evidence` does not occur in it, so
  its entries carry no photo; D5 :259 compares the saved HTML with the builders' HTML);
  `src/pages/__tests__/phase80j2ReportButtonCpCode.test.tsx` (mocks downloadVerificationReport).
- Owner's Chrome, previous chat (not re-checked): record `QEib8ZCJMfvIcreCVYNJ_v2` (Force ISO 7500-1 Rev.3 v2) has
  105 entries, 78 with a photo, all image/jpeg, 31-75 KB, 3.01 MB in total.

The problem: today the report prints only the photo's file name and SHA-256, so an assessor reading the report
cannot see the calculator evidence; it must be in the one file.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_87A_PROMPT_REPORT_PHOTOS.md — this file
  - src/services/templateVerification/verificationReportContent.ts lines 53-66, 176-189, 625-640, 1000-1040 only
  - src/services/templateVerification/verificationReportHtml.ts lines 76-88, 150-189 only
  - src/services/verificationReportDownload.ts (102 lines, all)
  - src/services/templateVerification/verificationRecord.ts lines 430-445 (latestEntries)
  - src/services/__tests__/phase80j2ReportDownload.test.ts lines 1-130 (how it mocks; copy that pattern)
Do NOT read other files to re-survey; this prompt is the map.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected: branch
feature/trace-ui at f78d7d6; worktrees = the main folder + claude/phase-75-email-code-login-5aad3b (leave it alone);
`git status --short` 127 lines; vite on :5173 runs from C:\Users\seela\Desktop\LIMS-New. If the dev server runs from
anywhere else, STOP and tell the owner.

## BASELINE — REQUIRED this time
The previous chat changed code after the 86B RESULT and wrote no RESULT (owner's targeted run 74 / 74 only).
Show the change list, then run the whole suite once:

    $since = (Get-Item docs\completed\PHASE_86B_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }
    npx vitest run --reporter=dot
    npx tsc --noEmit

Expected list (planner, find -newer): TemplateVerificationReview.tsx, phase80i3bReviewApprove.test.tsx,
reviewModel.ts, templateVerificationService.ts, phase80hVerificationService.test.ts, phase80i3bReviewModel.test.ts.
Record files / tests / failed and both exit codes. If anything fails, list the failing files, run each alone once,
report both, and STOP before Task 1 — ask the owner whether to continue.

## Task 1 — Content: the latest entry's photo per step (verificationReportContent.ts)
1a. Add to `VerificationReportInput` an OPTIONAL field
      /** 87A: data URL of the calculator photo, by HandEntry id; only the latest entry of a step is read. */
      photoDataUrls?: Readonly<Record<string, string>>;
    Optional so every existing caller and test compiles and behaves as today.
1b. Add to `StepResultView` the field `photo: string | null` (a plain string so the content still survives JSON).
1c. In `stepResultView` (:1007-1036): `photo = evidence === null ? null : safeDrawing(input.photoDataUrls?.[result.latest.id])`.
    Key = `result.latest.id` (the latest entry; never an earlier entry of the chain). `safeDrawing` drops anything
    that is not a png / jpeg base64 data URL. The `evidence` text stays exactly as it is today.
Nothing else in this file changes.

## Task 2 — HTML: the photo under the evidence text (verificationReportHtml.ts)
2a. In `STYLE` add ONE rule:
      .calc{display:block;max-width:80mm;max-height:60mm;width:auto;height:auto;margin:4px 0 0}
2b. In `stepBlock`, the evidence row (:184) becomes: the escaped evidence text, then, only when
    `result.photo !== null`, `<img class="calc" src="${escapeHtml(result.photo)}" alt="">` inside the SAME <td>.
No other line of the HTML changes; steps without a photo print byte for byte as today.

## Task 3 — Download: fetch, check, refuse (verificationReportDownload.ts)
3a. Export a pure helper `bytesToBase64(bytes: Uint8Array): string` (chunked String.fromCharCode + btoa; no
    stack overflow on 10 MiB).
3b. Export `async function loadReportPhotos(entries: readonly HandEntry[], readBytes: (path: string) => Promise<Uint8Array>): Promise<Record<string, string>>`:
    - take `latestEntries(entries)` (import from './templateVerification/verificationRecord'); keep only those whose
      `evidence` is neither null nor undefined; in ascending stepNo;
    - for each: download `evidence.path` with `readBytes` (all in parallel is fine), compute `sha256HexOf`, compare
      with `evidence.sha256`; contentType must be 'image/png' or 'image/jpeg';
    - collect EVERY failure (do not stop at the first). If there is at least one, throw ONE Error with exactly:
        `Calculator photos failed the check, so no report was made: ` + failures joined by `; `
      where a failure is one of
        `step <stepNo> (<fileName>): could not be downloaded (<error message>)`
        `step <stepNo> (<fileName>): SHA-256 does not match (stored <first 12 hex>…, file <first 12 hex>…)`
        `step <stepNo> (<fileName>): content type <contentType> is not png or jpeg`
      in ascending stepNo;
    - otherwise return `{ [entry.id]: 'data:' + evidence.contentType + ';base64,' + bytesToBase64(bytes) }`.
3c. In `loadVerificationReportInput`, after the entries are read: if `loadReportPhotos` has nothing to fetch
    (no latest entry with evidence) do NOT import Firebase at all and pass `photoDataUrls: {}`. Otherwise build
    `readBytes` from DYNAMIC imports only:
        const { getBytes } = await import('firebase/storage');
        const { storage, storageRef } = await import('./firebase');
        readBytes = async (path) => new Uint8Array(await getBytes(storageRef(storage, path)));
    and put the result in `input.photoDataUrls`. A thrown error goes up unchanged, so `downloadVerificationReport`
    saves no file (it already saves only after building). Do not catch it anywhere.
3d. Update the file's header comment with one 87A paragraph. Nothing else changes (the logo handling stays).

## Task 4 — New test file src/services/__tests__/phase87aReportPhotos.test.ts
Use the mock pattern of phase80j2ReportDownload.test.ts:17-30, plus vi.mock('../firebase') (storage, storageRef)
and vi.mock('firebase/storage') (getBytes). Build records / entries as phase80j1VerificationReport.test.ts does
(you may copy its helpers into the new file; do not import from or edit that test). Tests:
  P1 content: a step with evidence and a png data URL in photoDataUrls -> its `photo` is that URL; a text step ->
     null; no photoDataUrls -> every `photo` null and every `evidence` text equal to today's; a step with a
     correction (n=1 and n=2, different evidence) -> the n=2 photo, never n=1's; a `data:text/html,...` value -> null.
  P2 HTML: each `<img class="calc"` sits inside the block of its own step (between that step's header and the next
     `<div class="step">`), after the evidence text; the number of `<img class="calc"` equals the number of steps
     with a photo; STYLE holds `max-width:80mm;max-height:60mm`; no `http://`, `https://`, `<script`; the JSON round
     trip of the content gives the same HTML string; with no photos the HTML equals the HTML built without the field.
  P3 download, all good: getBytes returns bytes whose SHA-256 is the stored one -> one Blob saved, its text holds
     `data:image/jpeg;base64,<bytesToBase64(bytes)>` for every latest entry with a photo.
  P4 one SHA-256 mismatch -> rejects with the exact message (step, file name, first 12 hex of both), no Blob saved
     (URL.createObjectURL not called), no <a> left in the document.
  P5 one getBytes rejection + one mismatch -> ONE error naming BOTH, in step order; no Blob saved.
  P6 a corrected step: getBytes is called with the n=2 path only, never the n=1 path.
  P7 entries without any evidence (and entries whose evidence is undefined) -> getBytes never called, report saved.
  P8 bytesToBase64: [0,1,2,253,254,255] -> 'AAEC/f7/'; 200 000 random bytes round-trip through atob.

## Task 5 — Final checks
    npx vitest run src/services/__tests__/phase87aReportPhotos.test.ts
    npx vitest run --reporter=dot     (whole suite — always)
    npx tsc --noEmit                  (always)
    npm run build                     (REQUIRED — existing source files edited)
Read only the summaries: files / tests / failed and the exit code. If anything fails, list the failing files, run
each alone once, and report both results. Do not change them.

## Task 6 — Report
Write docs/PHASE_87A_RESULT.md with: pre-work output (branch, HEAD, worktrees, status count, dev-server command
line); the baseline change list and counts; per file: lines, LF / CRLF, md5 before and after (git diff --numstat
for the three edited files); the new test names; final counts of every run in Task 5 and whether build ran;
`git status --short` count before writing the RESULT (expected 131 = 127 + 3 modified + 1 new test) and after (132);
anything in this prompt that turned out wrong.

## Constraints
  - Touch ONLY: verificationReportContent.ts, verificationReportHtml.ts, verificationReportDownload.ts, the new test
    file, and docs/PHASE_87A_RESULT.md. Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT touch the page, storage.rules, firestore.rules, the backup code, or the
    uncommitted Review / approve work of the previous chat.
  - Do NOT deploy. Do NOT commit.
  - Do NOT print or download photos of earlier (corrected) entries. Do NOT add any sentence to the report.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it. Assume this prompt contains an error
    and find it.
```

## Done when
1. Claude Code's RESULT shows: baseline recorded; final whole suite 0 failed; tsc 0; build 0; only the named files
   changed; no existing test changed.
2. Owner check on the dev server (http://localhost:5173), steps given in the chat:
   a. Recorder Templates -> Force ISO 7500-1 Rev.3 -> Verification -> open record v2 -> Download report: the file
      saves (it takes longer than before; about 4 MB more).
   b. Open the file in Chrome: every number step has its calculator photo under "Evidence"; the digits are readable;
      a text step has no photo.
   c. Ctrl+P (Print preview, A4): the photos are no wider than about 8 cm; a step block is not cut across two pages
      unless the block alone is taller than a page.
