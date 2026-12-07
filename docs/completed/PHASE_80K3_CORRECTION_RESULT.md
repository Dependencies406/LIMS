# Phase 80K3 correction — RESULT

Date: 2026-11-25. Prompt: `docs/PHASE_80K3_CORRECTION_DOCS.md` (md5 05a78490945fe4d8a8795f437887870f, 249 lines).
Run by Claude Opus 5.5. The prompt file names "Claude Sonnet 5.5 · Effort: High".

**Outcome: all 12 edits applied. All four files equal the planned md5 and line counts. Only `docs/` changed.**

## Pre-work (CLAUDE.md RULE 3/4/8)

| Check | Output |
|---|---|
| Working folder | `C:\Users\seela\Desktop\LIMS-New` |
| `git branch` | `* feature/trace-ui` (also listed: `claude/phase-75-email-code-login-5aad3b` (+, checked out in a worktree), feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git rev-parse --short HEAD` | `f78d7d6` |
| `git worktree list` | `C:/Users/seela/Desktop/LIMS-New  f78d7d6 [feature/trace-ui]`<br>`C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]` (not touched) |
| `git status --short` lines | 77 (as expected) |
| node processes | PID 16044 `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`<br>PID 26404 `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` |

Nothing runs from LIMS-New-Backup. The vite process runs from `C:\Users\seela\Desktop\LIMS-New`. All matches the
prompt's expectations.

## Why no tests or build

Docs only. PROJECT_INSTRUCTION "Checks" says docs-only phases run no vitest, tsc or build. None was run.

## Task 1 — Gate

Measured with `Get-FileHash -Algorithm MD5` (and also with `md5sum`); line counts and CR counts read from the bytes.

| File | md5 expected | md5 found | lines | CR | Match |
|---|---|---|---|---|---|
| `docs/adr/ADR-018-recorder-template-validation.md` | 1b166f2a2f8f203519cf6a2e04ad6eeb | 1b166f2a2f8f203519cf6a2e04ad6eeb | 372 | 0 | yes |
| `docs/adr/ADR-022-template-verification.md` | 80efa530abf0aad35dbd945d41cd4615 | 80efa530abf0aad35dbd945d41cd4615 | 270 | 0 | yes |
| `docs/reference/DATA_MGMT_MODULE_GLOSSARY.md` | 7556d1edd5826a790fbe67d7fab633e7 | 7556d1edd5826a790fbe67d7fab633e7 | 343 | 0 | yes |
| `docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md` | 5679e9929cb668cd2bf048ee8083c460 | 5679e9929cb668cd2bf048ee8083c460 | 260 | 0 | yes |

## Task 2 — Edits

How they were applied: a script read each OLD/NEW from the prompt file (the lines between its `~~~` lines, joined
with LF). It counted the OLD in the file and replaced it only if found exactly once. It wrote to scratch copies
first, checked the md5 there, and then copied the four files into the repo. No text was typed by hand.

| Edit | File | OLD found once | Applied |
|---|---|---|---|
| E1 | ADR-018 | yes | yes |
| E2 | ADR-018 | yes | yes |
| E3 | ADR-018 | yes | yes |
| E4 | ADR-018 | yes | yes |
| E5 | ADR-018 | yes | yes |
| E6 | ADR-022 | yes | yes |
| E7 | ADR-022 | yes | yes |
| E8 | ADR-022 | yes | yes |
| E9 | ADR-022 | yes | yes |
| E10 | DATA_MGMT_MODULE_GLOSSARY | yes | yes |
| E11 | QMS_PROCEDURE_LIMS_VALIDATION | yes | yes |
| E12 | QMS_PROCEDURE_LIMS_VALIDATION | yes | yes |

## Task 3 — Final checks

| File | md5 expected | md5 found | lines exp. | lines found | CR | BOM | Match |
|---|---|---|---|---|---|---|---|
| ADR-018 | f6a7d474b33a24135977750b8be89b73 | f6a7d474b33a24135977750b8be89b73 | 391 | 391 | 0 | no | yes |
| ADR-022 | 1b52605020b7ff5a85d7c9d1ad620a04 | 1b52605020b7ff5a85d7c9d1ad620a04 | 275 | 275 | 0 | no | yes |
| DATA_MGMT_MODULE_GLOSSARY | b72dc609fb73c6acb8f7fb11ef58ca13 | b72dc609fb73c6acb8f7fb11ef58ca13 | 343 | 343 | 0 | no | yes |
| QMS_PROCEDURE_LIMS_VALIDATION | 1b1058bd56ad2477caf9d4925c6b082f | 1b1058bd56ad2477caf9d4925c6b082f | 260 | 260 | 0 | no | yes |

| Status check | Expected | Found |
|---|---|---|
| `git status --short` lines | 78 (77 + this RESULT) | 78 |
| Only new status line since pre-work | `?? docs/PHASE_80K3_CORRECTION_RESULT.md` | the same, nothing else |
| `git status --short -- . ":(exclude)docs"` | same as pre-work | 51 lines, byte-identical to the output saved at pre-work |

The four target files were already listed in `git status` before this phase: three `M`, and ADR-022 `??` (new in
80K3). Their status letters did not change.

## Cross-checks of the new text (read only)

- E1 says "D1, D2, D4-D8, D10-D13, the Consequences and open question 1 carry a note dated 2026-11-25". After the
  edits, ADR-018 has 13 such notes: D1 (l.73), D2 (105), D4 (135), D5 (156), D6 (179), D7 (196), D8 (213),
  D10 (242), D11 (292), D12 (313), D13 (329), Consequences (358), open question 1 (369). D3 and D9 have none.
  This matches E1.
- E4/E7/E8 point to ADR-022 D12. The new "Force:" paragraph (E8, l.219) is inside D12 (l.207-226).
- E2 points to ADR-022 D7, D11 and Open question 2. All three exist. Open question 2 says the printed text (D11) and
  the PDF-template decimals (D7) are not checked until the ADR-018 D4 transfer check is built. That agrees with E2.
- V148 asked for the ambiguous decimals wording to be fixed in 3 places: E9, E10, E11 cover them.

## Anything in the prompt found wrong

I found no wrong stated fact: HEAD, worktrees, status count, all gate md5s, all found-once counts, and all final md5s
and line counts are as stated. Points to note:

1. **What "between its ~~~ lines" means.** The edits only work if each OLD/NEW is read *without* a newline after
   its last line. Read *with* that newline, E8, E9 and E11 are not found (they end in the middle of a line), and E1-E7,
   E10 and E12 still are. The md5 table confirms the first reading. The prompt could say this outright.
2. **ADR-018 D13 heading still says "grandfathered".** It is the only "grandfather" left in the four files (l.318,
   `### D13 — Existing force / ISO 7500-1 template is grandfathered`). Its note (E4) now says "Superseded in part".
   The heading is not part of E1-E12, so it was not changed. If the heading should say this, it needs an owner/planner
   decision.
3. **Pre-work differs from CLAUDE.md RULE 3.** The prompt lists node processes instead of `netstat ... :5173`. The
   vite process command line shows `C:\Users\seela\Desktop\LIMS-New`. This makes no difference to a docs-only change.
4. **Model.** The prompt file names Sonnet 5.5. This run was on Opus 5.5.

No git add, commit, stash or deploy. Nothing deleted.
