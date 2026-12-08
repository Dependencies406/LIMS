# Phase 91 series status — opened 2026-12-07

Series: remove the hard-coded SCS Firebase fallback so a customer build takes its Firebase settings from `.env` only
and refuses to start / build when a required one is missing (LIMS to be sold to other labs, each on its own Firebase
project).
**Planner: read `docs/reference/PROJECT_INSTRUCTION.md` first and follow it exactly.**

Handoff note (2026-12-07): the owner is moving LIMS planner work to another claude.ai account. The Sila-LIMS Project
there already holds the same `docs/reference/PROJECT_INSTRUCTION.md` as this repo (compared 2026-12-07, identical).
The chat that wrote the Phase 91 prompt is on the OLD account and cannot be read from the new one. This file is the
handoff.

| Phase | Work | State |
|---|---|---|
| 91 | Remove `||` fallbacks in src/config/firebase.ts; add API key line to .env; startup/build check in vite.config.ts | **CLOSED 2026-12-07** — planner VERIFY + planner Chrome check passed; prompt + RESULT in docs/completed/. Test split 2 -> 7 failed of 6199 accepted by owner (flaky 89A/89B/80I). Not deployed (hosting batched). |

UNKNOWN (no record in docs/, old-account chat not readable): whether the owner agreed the INTERROGATE five
(GOAL / ACCEPTANCE / SCOPE / BLAST RADIUS / NOT DOING) before the prompt was written, and any owner rulings for 91.
First step in the new chat: confirm with the owner (clickable choice) before he runs the prompt.

## Planner re-check of the prompt's "Verified facts" — 2026-12-07 ~14:05 (+07), read-only on the owner's PC
- `src/config/firebase.ts:13` `export const firebaseConfig = {`; lines 14-21 each `import.meta.env.VITE_FIREBASE_* || '<scs-lims value>'`,
  API key fallback at :14. MATCH.
- `.env` has exactly 8 keys: VITE_APP_URL, VITE_FIREBASE_APP_ID, _AUTH_DOMAIN, _DATABASE_URL, _MEASUREMENT_ID,
  _MESSAGING_SENDER_ID, _PROJECT_ID, _STORAGE_BUCKET. `VITE_FIREBASE_API_KEY` absent. MATCH (names only read).
- `.gitignore:31` `.env`. MATCH. `.env.example:5` `VITE_FIREBASE_API_KEY=`. MATCH.
- `firebaseConfig` used only at `src/services/firebase.ts:43,48` and `src/services/userService.ts:20,286` (non-test). MATCH.
- No `getAnalytics` / `getDatabase` / `firebase/analytics` / `firebase/database` in src/ (non-test). MATCH.
- `vite.config.ts:1` `defineConfig` from `vitest/config`; `:5` object form; `:15` `test:` block. MATCH.
- `firebase.json:4-8` hosting predeploy = `npm test`, `npx tsx scripts/writePlatformValidationReport.ts`, `npm run build`. MATCH.
- `package.json` scripts: dev `vite` (:6), build `vite build` (:7), test `vitest run ... --outputFile.json=./test-results/vitest-report.json` (:9);
  `/test-results/` is git-ignored (`.gitignore:66`).

## Observations for the new planner (prompt NOT changed — decide with the owner)
1. The prompt departs from the PROJECT_INSTRUCTION template: pre-work has no `git rev-parse --short HEAD`; there is no
   BASELINE section (it runs `npm test` before AND after, i.e. the full suite twice); no final `npx tsc --noEmit`.
   Previous RESULT for a carried baseline: `docs/completed/PHASE_89B_RESULT.md` — final 337 files / 6199 tests,
   0 failed, tsc 0, build 0, HEAD f78d7d6.
2. Done-when 2 hands a screen check (dev server log-in, open a Job) to the owner; agreement 9 makes screen checks a
   "planner Chrome check".
3. `.github/workflows/firebase-hosting-merge.yml:27-37` and `firebase-hosting-pull-request.yml:29-39` run `npm run build`
   with all VITE_* values from GitHub secrets. After Task 3 a missing secret would fail those builds. Unverified whether
   those workflows still run or the secrets exist (owner works locally, not on GitHub). The prompt forbids touching .github/.
4. Task 3 "must NOT run under Vitest": vite.config.ts is shared with Vitest. Unverified how Vitest calls a function-form
   config (command / mode values) — Claude Code must confirm, not assume.

## Repository state seen 2026-12-07 ~14:00 (+07), read-only
- Folder `C:\Users\seela\Desktop\LIMS-New`, branch `feature/trace-ui`, HEAD `f78d7d6` (commit 2026-11-25 10:56 +07).
- Worktrees: main folder + `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b`
  (detached 0a77e73, prunable) — seen since 2026-11-10; NOT to be removed without CLAUDE.md RULE 2/6.
- `git status --short`: 216 lines (uncommitted work since 2026-11-25: phases 81-90A). Owner commits on his own timing.
- Not deployed: hosting for the Phase 89 series (batched; no rules change). Phase 90A was a data write, already live.
- CLAUDE.md "Expected healthy state" still names `OneDrive\Desktop\LIMS-New` and `master`; actual work is in
  `Desktop\LIMS-New` on `feature/trace-ui`. Noted, not changed.
- Closed-series STATUS files still in docs/: PHASE_84_STATUS.md, PHASE_87A_STATUS.md, PHASE_89B_STATUS.md. Noted, not moved.

(Superseded 2026-12-07 15:40 — see the closure line at the end.) Earlier next step: owner opens a new chat in the Sila-LIMS Project (new account) and types "เริ่ม 91". Planner confirms the
INTERROGATE five + observations 1-4 with the owner, then the owner runs the prompt in Claude Code and brings
docs/PHASE_91_RESULT.md back for VERIFY.

2026-12-07 15:15-15:30 (91 VERIFY, planner chat, new account): RESULT read. Pre-work OK (feature/trace-ui f78d7d6;
dev server PID 43080 from the main folder, nothing from LIMS-New-Backup; phase-75 worktree untouched). Mid-phase owner
rulings: "Skip .env, continue" (key already present); "Accept, finish 91" (test split 2 -> 7 failed of 6199, flaky).
PLANNER ERROR: the 14:05 re-check above said VITE_FIREBASE_API_KEY was absent from .env — WRONG. .env starts with a
UTF-8 BOM (bytes ef bb bf), so `grep '^VITE_'` missed line 1. Re-read BOM-tolerant: 9 keys, API key on line 1
(.env mtime 2026-05-18). The old-account prompt carried the same wrong fact; Claude Code caught it (RESULT error 1).
Planner re-checked on disk: firebase.ts has no `||` fallback, measurementId / databaseURL optional; vite.config.ts check
as RESULT diff (REQUIRED_ENV six keys, skipped when process.env.VITEST, blank = missing); `git grep scs-lims -- src`
empty, no "AIza" in src/; git status 217 -> 220 = firebase.ts, vite.config.ts, PHASE_91_RESULT.md only; git diff -w
--stat 43+/12-; no file under src/ (incl. tests), scripts/, .github/ newer than the prompt except firebase.ts.
Not re-run by the planner: test suite, builds. Not in the prompt: npx tsc --noEmit.
NOT CLOSED: planner Chrome check (Done-when 2: dev server, log in, open a Job) — 15:2x localhost:5173 and [::1]:5173
returned an error page (dev server not running); owner to start `npm run dev`.
2026-12-07 15:30-15:35 planner Chrome check (owner restarted `npm run dev`; read-only, nothing saved, tab closed):
localhost:5173/jobs loaded signed in (seela.him, Admin), job list read from Firestore: All jobs (50), first
SCS-CAL-26054. Opened SCS-CAL-26054 (Edit Job): Request No. SCS-CAL-26054, Title "Cal Extenso", status In Progress;
Items tab shows the equipment-type list from settings and attachment SCS-EXT-26002.xlsm (532.63 KB). Console: no errors.
Done-when 2 PASSED. Planner VERIFY passed; awaiting the owner's close.

91 CLOSED 2026-12-07 15:40 by owner ("ปิด 91 เลย"). Prompt + RESULT moved to docs/completed/ by `mv` (rename in place).
md5 note: the planner's before-md5 file could not be written (/tmp not writable), so no before-md5 was recorded.
Checked instead: completed/PHASE_91_RESULT.md md5 2cdc9572b1ad05a16472cb47f7a30c5e = the copy the owner uploaded to
the planner chat (15896 bytes); completed/PHASE_91_PROMPT_... 6563 bytes, mtime 2026-12-07 06:51:06 (same as listed
at 14:00), md5 08568c072f4959b627f710adec8306a9.
Next step: Phase 91 series COMPLETE. Nothing in flight. Pending, owner's timing: one batched hosting deploy (89 series +
91; no rules change) and a local commit (220 status lines). Follow-up candidate, only if the owner raises it: fix the
flaky 89A/89B/80I tests (they can fail the hosting predeploy `npm test`). Owner brings the next work in a new chat.
