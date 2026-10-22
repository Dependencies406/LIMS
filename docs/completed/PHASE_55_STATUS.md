# Phase 55 — status

**Phase 55 closed 2026-10-22**: built, verified by planner, owner screen check passed. This file is in `docs/completed/`.

Item Search: on each job item, find a previous certificate of the same customer and fill the item from it.

| Phase | What | Status |
|---|---|---|
| 55 | Item Search popup in the Job form. Prompt: `docs/PHASE_55_PROMPT_ITEM_SEARCH.md` | **Built 2026-10-22**, no STOP. New `src/utils/previousCertificates.ts`, `src/components/ItemSearchPopup.tsx` + 2 test files; `JobModal.tsx` +114/-0. 229 files / 3961 tests (+42), all green; tsc 0; no existing test edited; only the six allowed files touched (planner checked git status/diff). Uncommitted, undeployed (hosting only, no rules change). **Verified by planner 2026-10-22. Owner screen check passed 2026-10-22. Closed.** Files in `docs/completed/`. Prompt error found by the run: header said JobModal has six test files, it has five (no effect). Open note (RESULT §6.3): every Job form with a customer code reads all jobs once; if that becomes slow/costly, load on button press instead. |

## Owner decisions (2026-10-22)
- Source: certificates already in LIMS only (items of this customer's jobs with a certificate number).
- List every certificate, newest first; filter by certificate number as you type; scroll box for long lists.
- Copy every item detail except certificate number, Calibration Date and attachments (the row keeps its own).
- Fill the row whose button was pressed; confirm before overwriting a row that has details.
- Accepted planner choices: rows with a certificate number cannot be searched; match by customer code only;
  Void/Superseded/deleted and the open job not listed; data loads once a customer is picked.
- Out of scope: pre-LIMS certificates, the public service-request form, Pending Jobs, the Duplicate button's
  missing equipment type (seen 2026-10-22, owner did not take it up).
