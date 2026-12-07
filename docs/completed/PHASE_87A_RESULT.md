# Phase 87A — RESULT: Calculator photos in the Verification Report (HTML)

Date: 2026-11-27 · Model: Claude Opus 5.5 · Nothing committed, nothing deployed.

## Pre-work (CLAUDE.md RULE 3/4/8)
- Folder: `C:\Users\seela\Desktop\LIMS-New`
- Branch: `feature/trace-ui` · HEAD `f78d7d6`
- Worktrees:
  - `C:/Users/seela/Desktop/LIMS-New` f78d7d6 [feature/trace-ui]
  - `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b` 0a77e73 [claude/phase-75-email-code-login-5aad3b] (left alone)
- `git status --short`: 127 lines
- Dev server: PID 788 listens on `[::1]:5173`, command line
  `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` (parent PID 38528 `npm run dev`).
- No process has `LIMS-New-Backup` in its command line (the folder exists inside the project).

## Baseline (before any edit)
Files changed after `docs/completed/PHASE_86B_RESULT.md` (LastWriteTime 2026-11-27 14:11:19), docs excluded —
exactly the six the prompt expected:
- src/pages/TemplateVerificationReview.tsx
- src/pages/__tests__/phase80i3bReviewApprove.test.tsx
- src/services/__tests__/phase80hVerificationService.test.ts
- src/services/__tests__/phase80i3bReviewModel.test.ts
- src/services/templateVerification/reviewModel.ts
- src/services/templateVerificationService.ts

| Run | Files | Tests | Failed | Exit |
|---|---|---|---|---|
| `npx vitest run --reporter=dot` | 323 | 5863 | 0 | 0 |
| `npx tsc --noEmit` | — | — | — | 0 |

## Files

| File | Lines before → after | EOL | md5 before | md5 after | numstat (+/−) |
|---|---|---|---|---|---|
| src/services/templateVerification/verificationReportContent.ts | 1204 → 1209 | LF | 3A5A4FC88FFEEED9484D27463D10CB32 | 6F94D0FE5BA1D7AEB54A45F50180115B | 5 / 0 |
| src/services/templateVerification/verificationReportHtml.ts | 295 → 296 | LF | 24747FA34C62189CF9CDD2D25200AA12 | 081FA0BCF740EF77D39488066DA91874 | 2 / 1 |
| src/services/verificationReportDownload.ts | 102 → 177 | LF | 6CCB8DCF7D766615BF9293951E63DFD0 | 6301E4D77CE6D19EB4C98D77F78C2078 | 76 / 1 |
| src/services/__tests__/phase87aReportPhotos.test.ts (new) | — → 551 | LF | — | AD8733F7A0FC5FFACBDA73305E8F3F2F | new |

The three source files had no uncommitted changes before this phase (clean in `git status`).

### What changed
- **Content** — `VerificationReportInput.photoDataUrls?` (optional); `StepResultView.photo: string | null`;
  `photo = evidence === null ? null : safeDrawing(input.photoDataUrls?.[result.latest.id])`. The evidence text is unchanged.
- **HTML** — one STYLE rule `.calc{display:block;max-width:80mm;max-height:60mm;width:auto;height:auto;margin:4px 0 0}`;
  the evidence row adds `<img class="calc" src="…" alt="">` after the evidence text in the same `<td>`, only when
  `photo !== null`.
- **Download** — exported `bytesToBase64` (32 KiB chunks) and `loadReportPhotos(entries, readBytes)`:
  latest entry per step (`latestEntries`), evidence neither null nor undefined, ascending stepNo, all fetched in
  parallel, every failure collected, one Error
  `Calculator photos failed the check, so no report was made: …` joined by `; `. In
  `loadVerificationReportInput`, Firebase (`firebase/storage` getBytes, `./firebase` storage + storageRef) is imported
  dynamically only when there is a photo to fetch; otherwise `photoDataUrls: {}`. Errors are not caught. Header comment
  has one 87A paragraph.

## New tests (phase87aReportPhotos.test.ts, 18 tests, E2658 record)
- P1 content: a step with evidence and a png data URL -> that URL; a text step -> null
- P1 no photoDataUrls -> every photo null and every evidence text equal to the text without 87A
- P1 a corrected step (n=1 and n=2, different evidence) -> the n=2 photo, never n=1's
- P1 a data:text/html value (or a non-image URL) -> null
- P2 each `<img class="calc">` sits in its own step block, after the evidence text; one per step with a photo
- P2 STYLE limits the photo to 80 mm x 60 mm; no external URL, no script
- P2 the JSON round trip of the content gives the same HTML string
- P2 with no photos the HTML equals the HTML built without the field
- P3 saves one Blob holding data:image/jpeg;base64 of every latest photo, none of the corrected one
- P4 rejects with the exact message and saves no file
- P5 rejects with ONE error naming both, in step order; no file saved
- P5 a photo stored with a content type other than png / jpeg is named too
- P6 downloads the n=2 photo only, never the n=1 photo
- P7 evidence null on every entry -> getBytes never called, the report is saved
- P7 evidence undefined -> nothing is downloaded and photoDataUrls is empty
- P8 [0,1,2,253,254,255] -> AAEC/f7/
- P8 200 000 random bytes round-trip through atob
- P8 10 MiB does not overflow the stack

## Final checks (Task 5)

| Run | Files | Tests | Failed | Exit |
|---|---|---|---|---|
| `npx vitest run src/services/__tests__/phase87aReportPhotos.test.ts` | 1 | 18 | 0 | 0 |
| `npx vitest run --reporter=dot` (whole suite) | 324 | 5881 | 0 | 0 |
| `npx tsc --noEmit` | — | — | — | 0 |
| `npm run build` (ran) | — | — | — | 0 |

5881 = 5863 + 18 new. The build printed the usual "chunks larger than 500 kB" notice; I read only the last 12 lines
of the build output.

No existing test was changed. `src/pages/TemplateVerificationPage.tsx` and
`src/pages/__tests__/phase80j2ReportButtonCpCode.test.tsx` show as modified in `git status`, but both were already
modified before 86B (they are not in the baseline list, and I did not touch them).

## git status --short
- Before writing this RESULT: **131** (127 + 3 modified + 1 new test) — as expected.
- After: expected 132 (this file).

## What in the prompt turned out wrong or incomplete
1. **P7 "entries whose evidence is undefined -> report saved" cannot hold end to end.** The content builder
   (verificationReportContent.ts, evidence text, unchanged as the prompt requires) tests `evidence !== null` and then
   reads `evidence.fileName`, so an entry with `evidence: undefined` throws a TypeError while building the content.
   In real data this cannot happen: `templateVerificationService.ts:343` (`documentToEvidence`) refuses an entry whose
   `evidence` is missing. So P7 tests undefined evidence at the `loadReportPhotos` and `loadVerificationReportInput`
   level (nothing downloaded, `photoDataUrls` = `{}`, Firebase not called); the "report saved" case is tested with
   `evidence: null`.
2. **"Steps without a photo print byte for byte as today"** holds for the step blocks. The whole file is NOT byte
   for byte the same: every report now has the one extra `.calc{…}` line in its `<style>`.
3. **Note (not a stated fact):** `loadReportPhotos` takes `latestEntries(entries)` over ALL entries as the prompt says,
   while the report prints only plan steps (`stepResults`). An entry whose stepNo is not in the plan would be fetched
   and checked but not printed. I don't expect this in real data; I left it as specified.
4. When a photo both fails SHA-256 and has a bad content type, only the SHA-256 failure is named (the SHA is checked
   first). There is one failure line per step.

Every other fact in the prompt that I checked matched: line ranges in the content / HTML / download files,
`latestEntries`, `stepResults` -> `latest`, `sha256HexOf`, `firebase.ts` exporting `storage` and `storageRef`, the
80J2 mock pattern (and its tests still do not load Firebase: they pass unchanged, and their entries carry no evidence).

## Owner check still to do (dev server http://localhost:5173)
a. Recorder Templates -> Force ISO 7500-1 Rev.3 -> Verification -> open record v2 -> Download report: the file saves
   (takes longer; about 4 MB more).
b. Open the file in Chrome: every number step has its calculator photo under "Evidence"; the digits are readable; a
   text step has no photo.
c. Ctrl+P (A4): photos at most about 8 cm wide; a step block is not cut across two pages unless it is taller than a page.
