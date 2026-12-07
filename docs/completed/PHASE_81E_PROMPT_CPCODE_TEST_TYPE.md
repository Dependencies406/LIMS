# Phase 81E — cpCode missing in six test-file draftRecord helpers (V177)

## Model and effort
**Claude Sonnet 5.5 · Effort: Medium**
Six one-line insertions into test files, every line given below with its anchor and the
expected MD5 after the edit (checked by the planner on copies outside the repo). The only
judgement is in the gate: the scratch type check must show exactly the six errors listed
before anything is edited. If it shows anything else, STOP; do not work around it.

## Context for a fresh session
- Previous RESULT: `docs/completed/PHASE_85A_RESULT.md` — HEAD f78d7d6, final 317 files /
  5815 tests, 0 failed (:124-125); `npx tsc --noEmit` exit 0 (:121).
- Owner rulings for this phase (2026-11-27, choices): V186 fix all six files; V187 a type
  check of test files is a separate later phase, not this one; V188 the phase name is 81E.
- `src/types/templateVerification.ts:83` — `cpCode: string | null;` is a REQUIRED field of
  `TemplateVerification` (added in 80J2).
- `tsconfig.json` excludes `src/**/__tests__/**/*`, `*.test.ts`, `*.test.tsx` (its
  "exclude" list), so `npx tsc --noEmit` never type-checks test files. That is why the
  error below was never caught.
- Each of the six files has `function draftRecord(over: Partial<TemplateVerification> = {}): TemplateVerification`
  that lists every field except `cpCode`, then `...over`. TypeScript therefore types
  `cpCode` as `string | null | undefined` and reports TS2322 at the `return {` line.
- The app reads a missing cpCode and `null` the same way:
  `src/pages/TemplateVerificationCpConfirmation.tsx:241` (`?? null`),
  `src/services/templateVerification/reviewModel.ts:258` (`?? ''`),
  `src/services/verificationReportDownload.ts:66` (`?? null`).
- `src/pages/__tests__/phase80j2ReportButtonCpCode.test.tsx:652-654` deletes `cpCode` to
  imitate a record stored before 80J2; with the fix it still ends with no cpCode field.
- `src/types/vitest.d.ts:1-7` declares `module 'vitest'` with `any` exports. It must NOT be
  in the scratch tsconfig: when the planner included it, vitest's real types were hidden
  and 53 unrelated errors appeared. (Recorded for the later test-type-check phase, V187.)
- Planner scratch check (Linux shell on the owner PC, the repo's node_modules, the scratch
  tsconfig of Task 1): before the edit exactly the six errors of Task 1, exit 2; after
  the edit (copies outside the repo) no error, exit 0. UNVERIFIED on Windows: Task 1
  confirms it.

The problem: the six helpers build `TemplateVerification` objects without the required
`cpCode` field. Fix: one line `    cpCode: null,` in each helper. Nothing else.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_81E_PROMPT_CPCODE_TEST_TYPE.md — this file
  Nothing else. Do not read the STATUS file, the six test files beyond the anchor lines,
  or any other file. Do not survey the codebase.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the
project). Expected: branch feature/trace-ui at f78d7d6; worktrees = the main folder
C:\Users\seela\Desktop\LIMS-New plus claude/phase-75-email-code-login-5aad3b;
`git status --short` 107 lines (106 + this prompt). If any differs, STOP and report.

## BASELINE — carried if nothing changed
Previous RESULT: docs/completed/PHASE_85A_RESULT.md — final 317 files / 5815 tests,
0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_85A_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD is f78d7d6 AND that list is empty (the planner's find -newer was empty): do NOT
run the suite now; the baseline is 317 / 5815 / 0 failed; say so in the RESULT and show
the empty list. Otherwise report the list, run `npx vitest run` and `npx tsc --noEmit`
once, and record those counts as the baseline.

## Task 1 — GATE: the scratch type check shows exactly the six errors (nothing else starts until this passes)

1a. Record the six files BEFORE any edit (MD5 lower case, line count, CR count):

    $files = @(
      'src\pages\__tests__\phase80i1TemplateVerificationPage.test.tsx',
      'src\pages\__tests__\phase80i2bPreparerSection.test.tsx',
      'src\pages\__tests__\phase80i3CpConfirmationSection.test.tsx',
      'src\pages\__tests__\phase80i3bReviewApprove.test.tsx',
      'src\pages\__tests__\phase80i3cCorrection.test.tsx',
      'src\pages\__tests__\phase80j2ReportButtonCpCode.test.tsx')
    foreach ($f in $files) {
      $h = (Get-FileHash -Algorithm MD5 $f).Hash.ToLower()
      $n = (Get-Content $f).Count
      $cr = [regex]::Matches([IO.File]::ReadAllText((Resolve-Path $f)), "`r").Count
      "$f  $h  $n  CR=$cr" }

Expected (all CR=0):
  phase80i1TemplateVerificationPage   adf961a6d69dc2191093601d072d1955  651
  phase80i2bPreparerSection           6a49b64f39ebcbda37b358582d3068c8  595
  phase80i3CpConfirmationSection      e31f65f5fd543dbe613748ff6eb90653  667
  phase80i3bReviewApprove             b5f2e6283a1d191d42d396bbee7aa686  656
  phase80i3cCorrection                fe77746fa633c1b734758a1a1793c877  721
  phase80j2ReportButtonCpCode         d2e1e68f792f82538c2414d6e8cf6577  690
Any difference: STOP and report.

1b. Write a scratch tsconfig OUTSIDE the repo (never inside it):
    $env:TEMP\lims81e\tsconfig.json   with exactly this content:

    {
      "extends": "C:/Users/seela/Desktop/LIMS-New/tsconfig.json",
      "compilerOptions": { "types": [] },
      "include": [
        "C:/Users/seela/Desktop/LIMS-New/src/types/linebreak.d.ts",
        "C:/Users/seela/Desktop/LIMS-New/src/types/jspdf-autotable.d.ts",
        "C:/Users/seela/Desktop/LIMS-New/node_modules/vite/client.d.ts",
        "C:/Users/seela/Desktop/LIMS-New/src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx",
        "C:/Users/seela/Desktop/LIMS-New/src/pages/__tests__/phase80i2bPreparerSection.test.tsx",
        "C:/Users/seela/Desktop/LIMS-New/src/pages/__tests__/phase80i3CpConfirmationSection.test.tsx",
        "C:/Users/seela/Desktop/LIMS-New/src/pages/__tests__/phase80i3bReviewApprove.test.tsx",
        "C:/Users/seela/Desktop/LIMS-New/src/pages/__tests__/phase80i3cCorrection.test.tsx",
        "C:/Users/seela/Desktop/LIMS-New/src/pages/__tests__/phase80j2ReportButtonCpCode.test.tsx"
      ],
      "exclude": []
    }

    Do NOT add src/types/vitest.d.ts (see Context).

1c. From the project root run:   npx tsc -p "$env:TEMP\lims81e\tsconfig.json"
    Expected: exit code 2 and EXACTLY six errors, each TS2322 with
    "Types of property 'cpCode' are incompatible", at:
      phase80i1TemplateVerificationPage.test.tsx(178,3)
      phase80i2bPreparerSection.test.tsx(178,3)
      phase80i3CpConfirmationSection.test.tsx(152,3)
      phase80i3bReviewApprove.test.tsx(190,3)
      phase80i3cCorrection.test.tsx(199,3)
      phase80j2ReportButtonCpCode.test.tsx(201,3)
    Paste the full output into the RESULT. If the output differs in ANY way (other
    errors, other lines, other files), STOP and report; do not edit anything.

## Task 2 — the six insertions

In each file, inside `function draftRecord`, insert ONE new line with 4 spaces of
indentation, `    cpCode: null,`, directly AFTER the anchor line
`    platformValidationReport: null,` and BEFORE `    preparedSignature: null,`.
Check that the anchor and the next line read exactly so before editing; if not, STOP.

  file                                  draftRecord  anchor line  new line number
  phase80i1TemplateVerificationPage     :177         :200         :201
  phase80i2bPreparerSection             :177         :200         :201
  phase80i3CpConfirmationSection        :151         :174         :175
  phase80i3bReviewApprove               :189         :212         :213
  phase80i3cCorrection                  :198         :221         :222
  phase80j2ReportButtonCpCode           :200         :223         :224

Keep LF line endings. Change nothing else in any file.

Then re-run the 1a loop. Expected (all CR=0):
  phase80i1TemplateVerificationPage   693043e4bdb2d7d7a6b9aa82a929f821  652
  phase80i2bPreparerSection           27b9a8e5427057b24a0de461e0c9bb19  596
  phase80i3CpConfirmationSection      49d179a5fb9acc2d983a02e3560cdf2f  668
  phase80i3bReviewApprove             a21ae4b76b5a7440cdec1f0c9d9ce8cf  657
  phase80i3cCorrection                ea08eecd98f0542e1f4481a52ea79b5a  722
  phase80j2ReportButtonCpCode         47efe013b11b2d2f898971e4e2e76e5e  691
Any mismatch: report it with `git diff --stat` and the file's diff; do not "fix" further.

Re-run   npx tsc -p "$env:TEMP\lims81e\tsconfig.json"   Expected: no output, exit 0.
Leave the scratch tsconfig in $env:TEMP (outside the repo); it changes nothing.

## Task 3 — Final checks
    npx vitest run      (whole suite — always)
    npx tsc --noEmit    (always)
    npm run build       NOT required — only test files change; nothing in the app
                        imports them.
Read only each run's summary: test files / tests / failed, and the exit code.
Expected: 317 files / 5815 tests, 0 failed (no test added or removed); tsc exit 0.
If anything fails, list the failing files, run each alone once
(npx vitest run <file>), and report both results. Do not change them.
Known noise: the vitest "[vitest-worker]: Timeout calling onTaskUpdate" Unhandled Error
under load (no test named); if it appears, report it and rerun the suite once.

## Task 4 — Report
Write docs/PHASE_81E_RESULT.md containing:
  1. Pre-work output with HEAD, worktrees, node process command lines, git status count.
  2. Baseline: carried (with the empty change list shown) or run (with its counts).
  3. Task 1a table, the scratch tsconfig content as written, and the full Task 1c output.
  4. Task 2: the six anchors as found, the after table (MD5, lines, CR), and
     `git diff --stat` for the six files (expected 1 insertion each; two of them,
     phase80i1 and phase80i3c, already carried earlier uncommitted edits, so report
     `git diff --numstat` too and explain the numbers).
  5. The Task 2 tsc re-run output and exit code.
  6. Final counts: vitest files / tests / failed and exit code; tsc exit code;
     build not run (reason).
  7. `git status --short | Measure-Object -Line` at the end (expected 112: 107 + the
     four files that were clean before + this RESULT).
  8. Anything in this prompt that turned out to be wrong.

## Constraints
  - Touch ONLY the six test files named above, plus docs/PHASE_81E_RESULT.md, plus the
    scratch tsconfig in $env:TEMP. Anything else: stop and ask.
  - Each test file gets exactly the one line given. Do NOT modify, weaken or skip any
    test, and do not touch any other line (owner leave V186 covers only this line).
  - Do NOT edit tsconfig.json, src/types/vitest.d.ts or any other config (V187).
  - Do NOT fix any other type error you notice; list it in the RESULT instead.
  - Do NOT add dependencies. Do NOT commit, deploy or build.
  - Run git read commands with GIT_OPTIONAL_LOCKS=0 where possible
    ($env:GIT_OPTIONAL_LOCKS='0').
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. The planner VERIFY of `docs/PHASE_81E_RESULT.md` passes: Task 1c showed exactly the six
   cpCode errors; after the edit the scratch check printed nothing (exit 0); the six MD5
   values match the table; vitest 317 / 5815, 0 failed; tsc exit 0.
2. No dev-server check: the app itself does not change (test files only).
