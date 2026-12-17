# Phase 98B1 correction — the project-check helper must stop where it says it stops

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
Two small, fully specified edits in files this phase created. High because the defect is silent: the output looks
right while code that must not run still runs. STOP if the fix would need any file other than the two named.

## Context for a fresh session
Prompt: `docs/PHASE_98B1_PROMPT_INSTALLER_PREFLIGHT_COPY.md` (Task 3: scs-lims "refused ... exit 1 BEFORE initializeApp
— no network"). RESULT: `docs/PHASE_98B1_RESULT.md` (final 362 files / 6602 tests / 0 failed, tsc 0, HEAD 53b74df).

Planner VERIFY 2026-12-14 found (read on disk):
- `scripts/installer/checkTargetProject.ts:33-37` `printAndExit` writes the JSON and calls `process.exit` only in the
  write callback, then RETURNS (`return undefined as never`). Every caller therefore carries on:
  - `:71-73` after `{"error":"refused: scs-lims"}` execution continues to `:82-84` `initializeApp` and `:88`
    `getAuth().listUsers(1)` — a network call to scs-lims races the exit. The RESULT's "before initializeApp" is not
    true of the code; the dead-proxy run hid it.
  - `:67-69` (no project_id) and `:76-79` (GOOGLE_CLOUD_PROJECT / GCLOUD_PROJECT mismatch) — same.
  - `:91-99` after the Authentication error (exit 3) it continues to `:105` `listCollections` and `:114` prints a
    second JSON line.
- `installer/lims_installer.py:193-197` ignores the helper's exit code and judges the LAST `{` line. Today this fails
  closed (`installer_core.py` verdict refuses a line without `authHasUsers`), but it relies on the race above.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1
  - docs/PHASE_98B1_CORRECTION_HELPER_EXIT.md — this file
  - scripts/installer/checkTargetProject.ts (whole file, 117 lines)
  - installer/lims_installer.py:186-200 and installer/installer_core.py:325-360 (verdict)
Nothing else. Do not re-survey.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup. Expected: feature/trace-ui at 53b74df (report the
real HEAD; the owner may have committed). Leave the phase-75 worktree alone. Local folder only; do not commit.

## BASELINE
Previous RESULT: docs/PHASE_98B1_RESULT.md — 362 files / 6602 tests, 0 failed, tsc 0.
    $since = (Get-Item docs\PHASE_98B1_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }
HEAD 53b74df and empty list: carry the counts, show the list. Otherwise run vitest + tsc once as the baseline.

## Task 1 — checkTargetProject.ts: nothing runs after an answer is printed
Restructure so that after each refusal/error is printed NO further statement of main() runs (e.g. main() returns
the payload + exit code and a single place prints it, then sets process.exitCode; or print then return at every
call site). Requirements:
  - Exactly ONE JSON line on stdout in every path; exit codes unchanged (0 ok, 1 refused/bad key, 2 usage, 3 error).
  - scs-lims / missing project_id / GOOGLE_CLOUD_PROJECT-GCLOUD_PROJECT mismatch: return before initializeApp.
  - Authentication error: return before listCollections.
  - No other behaviour change. Show the full diff in the RESULT.
Proofs (FAKE keys in your temp folder only; type/project_id/client_email/dummy private_key; never a real project):
  a. project_id "scs-lims" -> stdout exactly one line {"error":"refused: scs-lims"}, exit 1.
  b. env var unset -> usage, exit 2.
  c. project_id "lims-fake-000000" (does not exist; the dummy key cannot sign) -> stdout exactly one line with
     "error", exit 3 (or 1/0 — record what it is; it must be ONE line). Paste stdout, stderr first line, exit code.
  d. Re-run the standalone type check from the 98B1 RESULT (tsc --strict ... checkTargetProject.ts) -> exit 0.

## Task 2 — lims_installer.py: the helper must exit 0 to pass
In project_empty (:186-200): a non-zero exit code is a FAIL, reason = the helper's error text when present, else
"The project check failed (exit <n>)". Keep the rest. If a unit test can cover this without touching tkinter, add it
to installer/test_installer_core.py (new test only; do not change existing tests).

## Task 3 — Final checks
    python -B -m unittest discover -s installer -p "test_*.py"
    npx vitest run
    npx tsc --noEmit
    npm run build   (NOT required — no app source edited; nothing in the app imports these files)

## Task 4 — Report
Write docs/PHASE_98B1_CORRECTION_RESULT.md: pre-work with HEAD; baseline; both diffs; proofs a-d with output and exit
codes; unittest/vitest/tsc counts; git status count before/after.

## Constraints
  - Edit ONLY scripts/installer/checkTargetProject.ts, installer/lims_installer.py, and (new tests only)
    installer/test_installer_core.py; create docs/PHASE_98B1_CORRECTION_RESULT.md. Anything else, stop and ask.
  - Do NOT add dependencies. Do NOT run anything against a real Firebase project or read a real key.
  - Do NOT run firebase deploy/use/login/apps:create. Do not commit. Do not create LIMS-* folders.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. CORRECTION RESULT shows the diff and proofs a-d: one JSON line in every path, scs-lims returns before
   initializeApp, Authentication error returns before listCollections; unittest/vitest/tsc pass.
2. Then the 98B1 owner run (Done-when 2 of the 98B1 prompt) on the TEST project, and the planner's on-disk check
   (Done-when 3).
