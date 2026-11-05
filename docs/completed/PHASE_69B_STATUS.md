# Certificate & Record series status — last closed: Phase 69B (2026-11-04) — series complete, nothing outstanding

Started 2026-11-04. Takes over Open requests 4–5 from `docs/PHASE_68B_STATUS.md`, plus the minus-key request.

| Phase | Work | State |
|---|---|---|
| 69 | Record grid: number cells open the full keyboard so '-' can be typed on iOS/Android | **CLOSED 2026-11-04** — RESULT verified by planner: pre-work reported (one worktree, dev server from LIMS-New, nothing from LIMS-New-Backup); 58A tests a and c failed first (2 failed / 6 passed), then 8/8; suite 268 files / 4819 tests before and after, exit 0, no failing test; tsc and build exit 0; git status diff = RecordingGrid.tsx + phase58aTabletKeyboard.test.tsx only (owner-approved R2). No prompt fact wrong. Known, harmless: `EditorInputMode` still lists 'decimal' (unused); the 58A test file header comment (:5-8) still says 'decimal'. Owner checked on device 2026-11-04: '-' can be typed. Files in docs/completed/. |
| 69A | Force: Serial, ID and Accessory do not reach the Certificate / Data Record PDF | **CLOSED 2026-11-04** — RESULT verified by planner: pre-work reported (one worktree, dev server from LIMS-New, nothing from LIMS-New-Backup); Task 1 read-only on SCS-CAL-26048 (job doc job-1793686447355): record 1AhPH4DUTd2zI6Jtac9n snapshot '' while Job held the values → cause confirmed; record Tk6bAkMugGmQRMn0tOuM already held them. New test 4 failed / 1 passed first, then 5/5; suite 268/4819 → 269 files / 4824 tests, no failing test, exit 1 from the known RPC timeout only; tsc and build exit 0. calibrationRecordService.ts edits checked by planner (:638-640, :765-768, :1809-1812, :1895-1897). Planner errors: key path is D:\key\scs-lims-firebase-adminsdk-fbsvc-9b6e71e247.json (not C:\Users\seela\keys\...); phase50cFreezeJobItem.test.ts had one assertion encoding the old behaviour — Claude Code stopped, owner approved updating that one test (serial now SN-EDITED, name still frozen). Owner checked Force Certificate Preview 2026-11-04: Serial and others print. Known: on SCS-CAL-26048 the Job's 'Asset tag / ID tag' is literally '-', so ID prints '-' by data, not by fault. Data Record preview not checkable until 69B. Files in docs/completed/. |
| 69B | **Crosshead Displacement** (not Force — planner error, corrected by owner 2026-11-04): printing the Data Record offers no PDF template | **CLOSED 2026-11-04** — no code, no prompt. Cause: the template "Crosshead Displacement ASTM E2309 Data Record" had been archived (Delete icon = archive, Phase 50G1). Owner pressed Restore on the original (the archived "…Copy" left archived); card back in PDF Templates and Preview Data Record (Draft) on a Rev.2 record offers it again — owner confirmed 2026-11-04. |

## Owner rulings (2026-11-04)
- **R1 (69)** The problem is the yellow cells of the Record grid. Fix: full keyboard on number cells (option ก). No ± button.
- **R2 (69)** The 58A test expectations may change from 'decimal' to 'text'.
- **R3 (69A)** Force only — **amended 2026-11-04:** Crosshead gets the same fix (shared Preview/Commit code).
- **R4 (69A)** Values come from the Job's equipment list as typed (same principle as 68 R8).
- **R5 (69A)** Today the PDF prints "-" in those places.
- **R6 (69B)** Pressing print offers no template. **Corrected 2026-11-04 by owner: the missing one is Crosshead Displacement, not Force.**
  Planner note: the template "Crosshead Displacement ASTM E2309 Data Record" comes from 65B
  (`scripts/createCrossheadDataRecordPdfTemplate.ts` per 65B; owner ran it and checked the Draft preview 2026-10-26).
  Why print does not offer it now is not yet known.
- **69B facts from owner (2026-11-04):** record made on "Crosshead Displacement ASTM E2309 Rev.2"; Data Record picker opens and
  lists other templates but not the Displacement one; Settings → PDF Templates, "Calibration data record (Record)" no longer
  shows the card. Next check: 'Show archived templates' (50G1 — Delete archives, Restore brings it back).
  'Show archived templates' shows ONLY "Crosshead Displacement ASTM E2309 Data Record Copy" (archived). The original is
  neither listed nor archived — where it went is not yet known.
  **Update 11:37:** owner then found the original "Crosshead Displacement ASTM E2309 Data Record" among the archived
  templates too → cause = it was archived (Delete icon, 50G1). Fix = Restore (no code). Owner checked: works.

- **R7 (69A)** Serial, ID and Accessory = the Job's current values at every draft Preview; Commit freezes them.
- **R8 (69A)** Records already committed are not touched; the owner fixes one by pressing Revision.
- Resolved: "ID" = Job form field "Asset tag / ID tag" (`assetTag`). Reported example: SCS-CAL-26048.
