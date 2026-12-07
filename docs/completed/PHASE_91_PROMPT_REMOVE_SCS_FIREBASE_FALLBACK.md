# Phase 91 — Remove the hard-coded SCS Firebase fallback

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
Small, fully specified edit to one config file plus a startup check. The risk is not the code but production: SCS's live build currently depends on the fallback for its API key, so removing it in the wrong order locks the lab out. Task 1 is the gate.
STOP (do not work around) if: `.env` is missing any key other than `VITE_FIREBASE_API_KEY`, or the test count changes, or the build reads its config from anywhere other than `.env`.

## Context for a fresh session
Goal: LIMS will be sold to other labs, each on its own Firebase project. Today the app silently falls back to SCS's project when a value is missing from `.env`, so a customer build with an incomplete `.env` would connect to SCS's database. After this phase the app must take its Firebase settings from `.env` only, and refuse to start or build when a required one is missing.

Verified facts (2026-12-07):
- `src/config/firebase.ts:13-22` — `firebaseConfig` reads each `import.meta.env.VITE_FIREBASE_*` value and falls back (`||`) to a hard-coded `scs-lims` value, including the API key at line 14.
- `.env` (git-ignored, `.gitignore:31`) has 8 `VITE_*` keys with values: APP_URL, APP_ID, AUTH_DOMAIN, DATABASE_URL, MEASUREMENT_ID, MESSAGING_SENDER_ID, PROJECT_ID, STORAGE_BUCKET. **`VITE_FIREBASE_API_KEY` is absent** — production currently uses the fallback at `src/config/firebase.ts:14`.
- `firebaseConfig` is consumed only at `src/services/firebase.ts:43,48` and `src/services/userService.ts:20,286` (both `initializeApp(firebaseConfig ...)`).
- No code calls `getAnalytics` or the Realtime Database, so `measurementId` and `databaseURL` are not needed by the app (unverified beyond a grep of `src/` — confirm before relying on it).
- `vite.config.ts` is shared by Vite and Vitest (`defineConfig` from `vitest/config`, line 1). `npm test` runs inside the hosting predeploy (`firebase.json`).
- `.env.example` already lists every key, including `VITE_FIREBASE_API_KEY` (line 5).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_91_PROMPT_REMOVE_SCS_FIREBASE_FALLBACK.md — this file
  - src/config/firebase.ts — the file being changed
  - vite.config.ts — where the startup/build check goes
Do not survey the rest of the codebase; the map above is complete for this phase.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Branch seen on 2026-12-07: feature/trace-ui — if different, report it
and continue on whatever branch is checked out; do not switch branches.
Work only in the local folder C:\Users\seela\Desktop\LIMS-New. Never use GitHub or any
cloud copy. Do not commit, do not deploy.

## Task 1 — GATE: make .env complete (nothing else starts until this passes)
1. Run `npm test` and record the pass/fail/skip counts (BEFORE).
2. Add one line to `.env`: `VITE_FIREBASE_API_KEY=` followed by the value currently
   hard-coded at src/config/firebase.ts:14. Change nothing else in `.env`.
3. Confirm `.env` now has non-empty values for: VITE_FIREBASE_API_KEY,
   VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_PROJECT_ID, VITE_FIREBASE_STORAGE_BUCKET,
   VITE_FIREBASE_MESSAGING_SENDER_ID, VITE_FIREBASE_APP_ID.
   Report key NAMES only. NEVER print, log or copy any value into the RESULT file.
4. Confirm each of those six `.env` values equals the fallback in src/config/firebase.ts
   (report "match" / "differ" per key name only). If any differs, STOP and report —
   production is then running on mixed settings and the owner must decide.

## Task 2 — Remove the fallback
In src/config/firebase.ts:
  - Remove every `|| '...'` fallback. Each field reads only from import.meta.env.
  - measurementId and databaseURL become optional: include them only when the env
    value is non-empty.
  - Update the file's comment block: settings come from .env only; no fallback.
After this, `git grep -n "scs-lims" -- src` and a grep of src/ for the old API key
value must return nothing. Report both commands and their (empty) output.

## Task 3 — Fail loudly when a required value is missing
In vite.config.ts add a check that, for `vite` (dev) and `vite build`, loads env with
Vite's loadEnv and throws a clear error listing every missing required key from
Task 1 step 3, e.g. "Missing in .env: VITE_FIREBASE_API_KEY". It must NOT run under
Vitest (npm test). Keep the existing test settings untouched. Keep the code short and
readable — the owner edits HTML/JS himself.

## Task 4 — Prove it
1. `npm test` — record counts (AFTER). Must equal BEFORE.
2. `npm run build` — must succeed.
3. Show the check firing WITHOUT editing .env: in PowerShell set
   `$env:VITE_FIREBASE_API_KEY=''`, run `npm run build`, capture the error, then
   `Remove-Item Env:VITE_FIREBASE_API_KEY`. If Vite does not treat the empty override as
   missing, STOP and report what happened — do not edit .env to test.
4. Run `npm run build` once more after removing the override; it must succeed.

## Task 5 — Report
Write docs/PHASE_91_RESULT.md containing: pre-work output; test counts BEFORE and
AFTER; Task 1 key-name list and match/differ table (no values); the diff of
src/config/firebase.ts and vite.config.ts; the grep commands and output from Task 2;
the build outputs and the captured error from Task 4; anything in this prompt found
to be wrong.

## Constraints
  - Touch ONLY: .env (one added line), src/config/firebase.ts, vite.config.ts,
    docs/PHASE_91_RESULT.md. Anything else, stop and ask.
  - Do NOT change .env.example, functions/, scripts/, .github/, firebase.json.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Never print secret values in chat output or in any file other than .env.
  - Do not commit, do not deploy, do not push.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_91_RESULT.md` shows the same test counts before and after, a successful build, and the "Missing in .env" error when the API key is blanked.
2. The owner runs `npm run dev`, logs in to LIMS as usual, and opens a Job — everything works as before.
