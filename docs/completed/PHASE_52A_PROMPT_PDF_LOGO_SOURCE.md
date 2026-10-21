# Phase 52A — PDFs print the logo shown in Company settings

## Model and effort
**Claude Opus 5 · Effort: High**
Edits to four print paths that already have callers and tests. The hard part is the plumbing: the logo must now be
downloaded before the PDF is drawn, so every one of the four places must be able to wait for it. If any of them cannot
wait without changing the code that calls it, STOP and report. Do not reshape the call chain.

## Context for a fresh session
- Previous phase: `docs/completed/PHASE_51_RESULT.md` (closed). Series status: `docs/PHASE_52_STATUS.md`.
- Logo binding on the Force certificate: `docs/completed/PHASE_50H2_RESULT.md` §2d (an element bound to `company.logo`;
  an empty value is listed as missing and opens the missing-data dialog; Continue draws a grey "-").

Owner report 2026-10-19: Company settings shows the NEW logo (a mark + "SCS · INSTRUMENTS" + the Thai company name).
Template PDFs print the OLD mark-only logo.

Facts the planner verified in code on 2026-10-19. The line numbers may have moved, so find each one by its content
and report the lines you actually see:
- Company settings uploads the logo to Storage. It saves and shows `logoUrl` only
  (`src/services/companyInfoService.ts:161-183`, `CompanyInfoSettingsModal.tsx:68`). Nothing in `src/` writes `logoBase64`.
- The template PDFs read the old stored field `logoBase64`:
  1. certificates: `recordTemplatePrintService.ts:106`
  2. Job PDFs: `pdfTemplateRenderer.ts:3498`
  3. Staff: `staffPdfService.ts:106`
  4. Document index: `documentsTemplatePrintService.ts:49`
- The Equipment exports already read `logoUrl` through `loadLogoBase64` (`equipmentExportService.ts:219, 450, 562`).
  That is why they show the new logo.

Owner decisions (2026-10-19):
- ALL four template-PDF paths switch to the Company settings logo (`logoUrl`).
- If there is no `logoUrl`, use `logoBase64` (today's behaviour).
- If `logoUrl` is set but cannot be downloaded at print time, do NOT fall back to the old logo. The logo value is empty,
  so the existing missing-data dialog opens and Continue prints "-".
- Reprints of approved certificates showing the new logo is accepted.
- Logo box sizes in the templates are Phase 52B, not this phase.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_52A_PROMPT_PDF_LOGO_SOURCE.md — this file
  - src/services/companyInfoService.ts — the stored company fields (logoUrl, logoBase64)
  - src/services/equipmentExportService.ts — loadLogoBase64 and its three callers (READ ONLY)
  - the four print paths listed in "Context": recordTemplatePrintService.ts, pdfTemplateRenderer.ts,
    staffPdfService.ts, documentsTemplatePrintService.ts — only the function around each logo line
  - src/services/pdfDataResolver.ts and useTemplatePdfWorkflow.ts — only the missing company.logo check and the
    dialog trigger (50H2 RESULT §2d gives the lines)

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui
Work ONLY in C:\Users\seela\Desktop\LIMS-New on this PC. Never use GitHub or any
cloud copy. Do not commit. Do not ask the owner to commit. A dirty tree is normal.

Then run and record the baseline: npm test (files / tests passed) and npx tsc --noEmit.

## Task 1 — Gate: confirm the map (nothing else starts until this is reported)
Report with file:line for each:
  a. Each of the four logo lines: the content you find, and whether the code
     around it can wait for a download (is it already inside an async function
     whose callers already wait for it?).
  b. loadLogoBase64: is it exported? What does it return on success (a data URL?
     which image types?) and on failure (throw, null, '')? Does it fall back to
     logoBase64 by itself?
  c. For each of the four PDF kinds, does an empty company.logo on a logo element
     open the missing-data dialog, as it does for certificates? (Answer from code,
     with the lines.)
  d. Any existing test that builds a company context or mocks company info for
     these four paths (file:line). Will it now trigger a real download?
STOP and report, without editing, if any of these is true:
  - a path cannot wait for a download without changing its callers
  - the dialog does not open for an empty logo in one of the four kinds
  - an existing test would have to change

## Task 2 — One shared logo reader
Create src/services/companyLogo.ts with one function, e.g.
resolveCompanyLogo(company) -> Promise<string>:
  - logoUrl set and downloaded  -> the downloaded image as a data URL
  - logoUrl set, download fails -> '' (log a console.warn; do NOT return logoBase64)
  - no logoUrl                  -> logoBase64, or '' if that is empty too
If loadLogoBase64 is exported and its success value fits, import it. If not,
copy its download logic into the new file. Do NOT edit equipmentExportService.ts.

## Task 3 — Use it in the four print paths
Replace only the logo value at each of the four lines with the result of
resolveCompanyLogo. Touch nothing else in those files.

## Task 4 — Tests
New file src/services/__tests__/phase52aCompanyLogo.test.ts (mock the download):
  1. logoUrl downloads -> that data URL (logoBase64 ignored)
  2. logoUrl fails -> '' (never logoBase64)
  3. no logoUrl -> logoBase64
  4. neither -> ''
  5. for each of the four print paths: the context handed to the renderer
     carries the logoUrl image (proves all four are wired)
  6. a certificate render with a failed download lists company.logo as missing
Run npm test and npx tsc --noEmit.

## Task 5 — Report
Write docs/PHASE_52A_RESULT.md containing:
  - the pre-work output (branch, worktrees, status, node processes, full paths)
  - the Task 1 answers a-d, with file:line
  - files changed (should be exactly: companyLogo.ts, the four print files, the
    new test file, this RESULT)
  - test counts before and after (files / tests), tsc result before and after
  - anything in this prompt that turned out wrong
  - the owner's screen check steps (see "Done when")
Check that docs/ holds no files of closed phases. If any are there, move them to docs/completed/
(Phase 51 is already moved).

## Constraints
  - Touch ONLY the files named above. Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Do NOT edit equipmentExportService.ts, companyInfoService.ts or
    CompanyInfoSettingsModal.tsx. Do not write logoBase64 anywhere.
  - Do NOT change Firestore data, PDF templates, element sizes or positions
    (logo box sizes are Phase 52B).
  - Do NOT cache the logo across prints in this phase.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `PHASE_52A_RESULT.md` shows the Task 1 answers, the six tests passing, test counts not lower than before, and tsc 0.
2. The owner's screen check, on the dev server:
   - print any Job PDF, and open the DRAFT preview of a Force certificate;
   - both show the NEW logo (the mark + "SCS · INSTRUMENTS" + the Thai name), kept to its shape;
   - the logo may look small in its box. That is expected and is Phase 52B.
