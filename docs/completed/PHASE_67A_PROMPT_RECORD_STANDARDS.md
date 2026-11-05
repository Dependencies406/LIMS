# Phase 67A — Per-record standards (stopwatch): template setting, record-page picker, commit snapshot

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to files with existing callers and tests (record page, commit path). The hard part is the commit: it is shared by
every Force and Displacement record, and a mistake there is silent (a wrong or missing snapshot in a committed record).
STOP the session, do not work around, if: Firestore security rules would need a change; template save/publish/import
strips unknown fields and fixing it means changing how Force/Displacement templates are stored; or any existing test
must change.

## Context for a fresh session
- Spec: `docs/CROSSHEAD_E2658_SPEC.md` §1 (stopwatch picked per record from ELC, as the thermometer from TMP), §2
  (stopwatch K1–K3 held on the equipment, frozen at commit).
- Audit: `docs/completed/PHASE_67_RESULT.md` §1 item A (map of the thermometer mechanism), §3 row 67A, §5 baseline
  (255 files / 4508 tests). Status: `docs/PHASE_67_STATUS.md` (rulings R1–R3).
- Facts below are from the Phase 67 audit (same day, no code changed since). They were read by Claude Code, not by the
  planner — confirm each before relying on it:
  - Thermometer = ONE per record, field `environmentInstrumentId` (`src/types/index.ts:1419-1421`).
  - Its picker list = Equipment Control category `'TMP'` hard-coded (`RecordEntryPage.tsx:339-353`, filter :343);
    shown only when `roundCount > 0` (:1166); warning under it (:1206-1216); committed records load no options (:328-333).
  - Warning helper `checkEquipmentWarnings` (`referenceStandardOptions.ts:262-278`; due-date text
    `referenceStandardVariables.ts:520-531`).
  - Frozen at commit by `toEnvironmentInstrumentSnapshot` (`certificateStandards.ts:51-70`); pre-read
    `calibrationRecordService.ts:669-679`; checks / fail-closed "changed while committing" :826-841.
  - The snapshot type has NO constants (`src/types/index.ts:864-875`). Row standards' constants reach formulas as
    `STD_K*` (`evaluator.ts:59-75, 500-520`) — read the constants from the same equipment field that path uses.
- Owner rulings for this phase (2026-10-27): (1) the setting is written by the template script/fixture only — NO
  Template Builder UI; (2) commit is REFUSED when a declared per-record standard has not been picked; (3) category ELC
  holds only stopwatches; overdue stays warn-only (no block at commit). Label on the record page: "Stopwatch".

**Problem:** Crosshead Speed needs a stopwatch chosen per record, with its constants frozen at commit. Today LIMS has
exactly one per-record standard (the TMP thermometer) and no way for a template to declare another, filter it by
category, require it, or freeze its constants.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_67A_PROMPT_RECORD_STANDARDS.md — this file
  - docs/completed/PHASE_67_RESULT.md §1 item A only — the map; do NOT re-survey beyond it
  - src/types/index.ts — RecorderTemplate type, record type near :1419, snapshot type :864-875
  - src/pages/.../RecordEntryPage.tsx :320-360, :1160-1220 — thermometer picker (find the real path, do not search wider)
  - calibrationRecordService.ts :640-700, :800-860 — draft save + commit pre-read/checks
  - certificateStandards.ts :40-80 — toEnvironmentInstrumentSnapshot
  - recorderTemplateValidation.ts — where template-level fields are validated
  - firestore.rules — calibration record and recorder template write rules (read only)

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui, folder C:\Users\seela\Desktop\LIMS-New.
Work ONLY in this local folder. Never pull, push, commit, or work on a GitHub/cloud copy.
The tree is dirty on purpose (Phases 61A–67 uncommitted) — do not ask for a commit.

## Task 1 — Gate (nothing else starts until this is reported)
  a. Baseline: npx vitest run --reporter=default --testTimeout=30000  → record file/test counts.
  b. Confirm every anchor in "Context" above; list any that is wrong.
  c. Answer with file:line evidence:
     - Do firestore.rules restrict which fields a calibration record or recorder template may hold?
       If adding the new optional fields below would be rejected by the rules → STOP and report.
     - Does template save / publish / archive-and-new-revision / scripts/importRecorderTemplate.ts keep an unknown
       optional template field, or rebuild the document from known fields? Same question for the Template Builder's
       save: if the owner edits a template in the Builder, would `recordStandards` survive?
     - Does record draft save keep an unknown optional field, or whitelist fields?
     - Which equipment field holds the constants that STD_K* reads, and its shape.
     - Which identifier `environmentInstrumentId` stores (doc id or asset code).
  If any answer means changing how existing Force/Displacement templates or records are stored → STOP and report.

## Task 2 — Template setting (data only, no UI)
  - Add optional `recordStandards?: { id: string; label: string; categories: string[] }[]` to the recorder template
    type. Absent = exactly today's behaviour.
  - Validation (recorderTemplateValidation.ts): id matches /^[A-Z][A-Z0-9]*$/, ids unique, label non-empty,
    categories non-empty. Error messages in the existing style.
  - Make it survive every path found in Task 1c (save, publish, new revision, import, Builder save) — the Builder
    shows nothing for it and must not drop it.

## Task 3 — Record page picker + draft save
  - For each entry, one picker labelled with `label`, beside the thermometer, listing Equipment Control items whose
    category is in `categories`. Shown whenever the template declares the entry (NOT tied to roundCount).
  - Same `checkEquipmentWarnings` as the thermometer, shown under the picker (draft only), overdue still pickable.
  - Record stores `recordStandardIds?: { [id]: <same identifier kind as environmentInstrumentId> }`; draft save keeps it.
  - Committed (read-only) record shows the frozen device name from the snapshot, as the thermometer does.
  - Do NOT touch the thermometer's own picker code beyond what is needed to place the new picker beside it.

## Task 4 — Commit: required + snapshot + fail-closed
  - If the template declares an entry and the record has no pick for it → refuse commit with
    "Select the <label> before committing." (same mechanism/style as other commit refusals).
  - Pre-read each picked device like the thermometer (:669-679) and freeze
    `recordStandardSnapshots?: { [id]: <snapshot> }` where snapshot = everything toEnvironmentInstrumentSnapshot
    stores (incl. manufacturer) PLUS `constants` copied as stored on the equipment (empty if none — do not block).
    Build it with a NEW helper next to toEnvironmentInstrumentSnapshot; do not change that function or its type
    (define the new type as the existing type plus constants).
  - Apply the same "changed while committing" fail-closed rule (:826-841) to each picked device.
  - Templates without `recordStandards`: commit writes no new field at all (not even empty objects).

## Task 5 — Tests (new files only)
  - Validation: valid entry; bad id; duplicate id; empty label/categories.
  - Picker list filtered by category; overdue device listed with the warning.
  - Draft save keeps the pick; commit refused without pick; commit freezes snapshot with constants + manufacturer;
    device changed during commit → refused.
  - Persistence: field survives each path from Task 1c that applies.
  - Force and Displacement fixtures (fixtures/ Force template, fixtures/crossheadE2309Template.ts): template output
    and the committed record payload have NO new keys — byte-identical to before.
  - Full suite: npx vitest run --reporter=default --testTimeout=30000. npx tsc --noEmit.

## Task 6 — Report
Write docs/PHASE_67A_RESULT.md containing: pre-work output; Task 1 answers with file:line; every file changed with a
one-line reason; new tests listed; test counts before and after (files/tests); tsc result; any prompt fact found
wrong; `git status --short` lines added by this phase.

## Constraints
  - Touch ONLY: src/types/index.ts, RecordEntryPage.tsx, calibrationRecordService.ts, certificateStandards.ts,
    recorderTemplateValidation.ts, and the template save/import file(s) ONLY if Task 1c proves they drop the field;
    plus new test files and the RESULT file. Anything else → stop and ask.
  - No formula names (RSTD_* is Phase 67B), no certificate/data-record standards table change (67C), no Builder UI,
    no speed template.
  - Do NOT change the thermometer's behaviour, its snapshot type, or toEnvironmentInstrumentSnapshot.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT touch Firestore data, firestore.rules, or deploy anything.
  - Do NOT commit, push, or ask the owner to commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
- `docs/PHASE_67A_RESULT.md` shows pre-work, the Task 1 answers, test count = baseline + new tests, all passing, no
  existing test edited, tsc clean.
- New tests prove: ELC-only list, pick saved in draft, commit refused without a stopwatch, committed record holds the
  stopwatch snapshot with K1–K3 and manufacturer, Force/Displacement unchanged.
- Owner check in the browser: open an existing Force draft and the Displacement test record — no "Stopwatch" box
  appears and both behave as before. (The stopwatch itself becomes visible only when the speed template exists, 67E.)
