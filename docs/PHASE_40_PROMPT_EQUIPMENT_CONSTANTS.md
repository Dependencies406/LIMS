# Phase 40 — Equipment constants reachable from formulas as STD_K*

## Model and effort

**Claude Opus 5 · Effort: Max** (the reasoning-effort setting — not ultracode)

The failure mode is a silently wrong number on a calibration certificate. This
phase changes which stored value a formula reads, and every wrong mapping still
produces a plausible number — no crash, no red text, just a different
uncertainty on an issued document. Effort is Max because "it computed something"
is not evidence here; "it computed the same thing as before, digit for digit" is.

**Stop and report rather than working around, if:**

- Making `STD_K*` work appears to need a change to any published
  `RecorderTemplateVersion` snapshot, or to any `CalibrationRecord`. It must not.
- The owner's stated mapping (`STD_UA`→`STD_K1`, `STD_UB`→`STD_K2`,
  `STD_UC`→`STD_K3`, identical on every equipment) turns out to disagree with
  what is actually stored — for example an equipment whose `k1` is plainly not
  its `uA`. Report it; do NOT migrate that template.
- Equipment constants cannot be loaded without an extra Firestore read per
  equipment on a path that runs per row. Say so before designing around it.

## Context for a fresh session

Governing documents: `docs/adr/ADR-013-reference-standards-and-signal-conversion.md`
(the `STD_*` namespace, D4), `docs/adr/ADR-014-equipment-register-is-the-reference-standard.md`
(D3 the composite key, D6 the snapshot freeze), `docs/adr/ADR-005-record-lifecycle.md`
(version pinning), `docs/adr/ADR-020-template-id-rename.md` (the token-safe
rewriter this phase reuses). Previous phase: `docs/PHASE_39A_RESULT.md`.

### The gap, stated plainly

Equipment constants already exist and are already filled in. Formulas cannot
reach them. That is the whole of this phase.

### Verified facts

Anchored by SYMBOL, with the line where it stood when this was written. If a
line has moved, trust the symbol and report the drift.

**Equipment constants exist, per equipment, and are NOT wired to formulas.**

- `EquipmentConstant` in `src/types/index.ts` (~`:1487`): Firestore path
  `equipmentControl/{equipmentId}/constants/{id}`; fields `key` ("k1", "k2",
  "k3", … sequential), `value`, `rawValue`, `unit?`, `description?`, `notes?`.
- `equipmentConstantService.nextKey()` (~`:115-125`) returns `k{max+1}`.
  **Deleting k2 leaves a gap; k3 stays k3.** Names are therefore stable, and a
  gap is a genuine "this constant does not exist".
- `normalizeKey()` (~`:38`) maps a legacy `c1`/`C1` to `k1`. Existing data may
  hold either form.
- Edited in the Equipment Constants tab, `EquipmentDetailPage.tsx` (~`:2256`,
  heading at ~`:2346`).
- **`buildStandardVariables()` in `src/services/referenceStandardVariables.ts`
  (~`:161`) never reads constants.** Verify this: grep the file for
  `constant` — there were no matches when this prompt was written.

**What `STD_*` resolves from today.**

- `STANDARD_VARIABLE_NAMES` (`referenceStandardVariables.ts:67-76`):
  `STD_C0..STD_C5`, `STD_TO_N`, `STD_UCAL`, `STD_UA`, `STD_UB`, `STD_UC`,
  `STD_RESOLUTION`.
- `buildStandardVariables` sets `STD_UA/UB/UC` from `standard.uA/uB/uC`
  (~`:181-183`), which `equationToStandardSource()` (~`:141`) reads off the
  **ConversionEquation**, not the equipment.
- On the equation form those three are labelled `A (%)`, `B (%)`, `C (%)` under
  the heading "ค่าความไม่แน่นอน (%) — Stage D"
  (`EquipmentDetailPage.tsx:1944-1990`).
- **The validator keeps its own duplicate copy of the list**
  (`src/modules/recorder/formula/validator.ts:98-101`), deliberately, for module
  isolation. `src/services/__tests__/standardNamespaceIsolation.test.ts` exists
  to keep the two in step — read it before changing either.
- A committed record replays from `ReferenceStandardSnapshot`
  (`types/index.ts:783`), which stores `uCal/uA/uB/uC` but **no constants**.
- Drafting resolves from live equations via `optionsToStandardsById()`
  (`referenceStandardOptions.ts:~117`); `loadStandardOptions()` (~`:94`) builds
  the options from equipment × equations.

### The owner's decisions, 2026-09-10 — treat as settled

1. Constants belong to the **equipment**, not to a conversion equation. (This
   matches where they already live.)
2. `STD_K*` replaces `STD_UA/UB/UC` only. `STD_UCAL`, `STD_RESOLUTION`,
   `STD_C0..C5`, `STD_TO_N` are unchanged.
3. `k1..kn` are **already filled in** for the load cells, and the mapping is
   `STD_UA`→`STD_K1`, `STD_UB`→`STD_K2`, `STD_UC`→`STD_K3`, **the same on every
   equipment**.
4. The `u_cal / A / B / C` fields **stay on the equation form** — they still feed
   the Stage D uncertainty budget. Only the `STD_UA/UB/UC` formula names retire.
5. **Migrate only templates that are still editable.** Published version
   snapshots are NOT touched, and records already issued keep computing with the
   formulas they were issued under.
6. Out of scope entirely, deferred to Phase 41: `STD_TO_N`, unit conversion,
   condition triggers, and letting a row select equipment that has no conversion
   equation.

### The consequence that shapes the design

Because a published snapshot still says `STD_UA`, **the evaluator must keep
resolving `STD_UA/UB/UC`** or every certificate reprint from an older version
breaks. But no author may be offered those names again. So the three names
become *resolvable but not offerable*: gone from the variable list, the docs
panel, and autocomplete; still resolved by the evaluator; rejected by the
validator only in a template being edited, never when replaying a pinned version.
If that split cannot be made cleanly, STOP and report before writing code.

## Prompt

```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_40_PROMPT_EQUIPMENT_CONSTANTS.md — this file, with its verified
    facts and file:line anchors. Do not re-survey what it maps.
  - src/services/referenceStandardVariables.ts — the STD_* source of truth
  - src/services/referenceStandardOptions.ts — how a row's standard is loaded
  - src/services/equipmentConstantService.ts — the constants store
  - src/modules/recorder/formula/validator.ts lines 85-130 and 300-345 — the
    duplicated STD_* list and the row/block scope rules
  - src/services/__tests__/standardNamespaceIsolation.test.ts — the test that
    keeps the two lists in step
  - src/modules/recorder/formula/variableDocs.ts — STD_DOCS
  - src/services/formulaVariableList.ts — the author-facing "Variables you can use"
  - src/types/index.ts lines 783-815 (ReferenceStandardSnapshot) and the
    EquipmentConstant block (~1481-1510)
  - src/services/templateIdRename.ts — the token-safe rewriter from Phase 39.
    REUSE it for Task 4. Do not write a second rewriter, and do not use
    String.replace or a regex on formula text anywhere in this phase.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui

The working tree is expected to be dirty — firestore.rules plus the Phase 38/39
documents and sources, deliberately uncommitted. Report it, change none of it,
and do not git add, commit, stash or push at any point.

Baseline: npx vitest run. Expected 88 files / 1819 tests, all passing. If it
differs, STOP and report.

## Task 1 — make a constant reachable (THE GATE)

Nothing else starts until this passes.

Extend the standard-variable path so that the constants of the equipment behind
the row's selected standard resolve as STD_K1, STD_K2, … STD_Kn, where the digit
is the number in the constant's own key (k7 -> STD_K7). Normalise legacy c/C
keys through the existing normalizeKey. A gap in the numbering stays a gap: if
the equipment has k1, k2 and k7, then STD_K3 does not exist.

Requirements:
  - STD_K* must resolve for BOTH paths: drafting (live equipment) and replay of
    a committed record (its stored snapshot). That means ReferenceStandardSnapshot
    gains the constants at capture, in toStandardSnapshot.
  - An OLD snapshot that predates this phase has no constants. It must keep
    working exactly as it does today: its STD_UA/UB/UC still resolve from its
    stored uA/uB/uC, and any STD_K* in it — there will be none — is absent, not 0.
  - A constant that exists resolves to its number. A constant that does not
    exist resolves to ABSENT, never to 0 — a missing uncertainty component that
    silently reads zero is the exact defect class ADR-013 D4 exists to prevent.
    The STD_C* zero-fill rule is a deliberate exception for polynomial terms and
    does NOT extend here.
  - Do NOT change STD_UCAL, STD_RESOLUTION, STD_C0..C5 or STD_TO_N.

Tests, in src/services/__tests__/ (they must live under src/ — npm test does not
run tests outside it):
  - k1/k2/k3 resolve as STD_K1/K2/K3 with the equipment's stored values
  - a gap: equipment with k1, k2, k7 -> STD_K7 resolves, STD_K3 is absent (assert
    absent, and specifically NOT 0)
  - a legacy c1 key resolves as STD_K1
  - a snapshot captured by this phase replays the same numbers as the live path
  - an old snapshot with no constants still resolves STD_UA/UB/UC unchanged

Run these and paste the output. STOP if any fail.

## Task 2 — validation, at the right moment

Template-editing time cannot know which equipment a row will use, so it can only
check the SHAPE of the name. Record-entry time knows the equipment, so that is
where existence is checked.

  - Validator: accept STD_K<n> where n is a positive integer, by pattern. Reject
    a malformed name (STD_K0, STD_K, STD_KX) with a clear message. Keep STD_*
    row-scoped, and keep it a validation error in block context (ADR-017 D4) —
    do not weaken that.
  - Validator: STD_UA, STD_UB and STD_UC are no longer valid names in a template
    being edited. The message must say what to use instead and must NOT read as
    a syntax error — the author did nothing wrong, the name retired.
  - Record entry: when a row's formula consumes an STD_K<n> the selected
    equipment does not have, raise an error naming the equipment and the highest
    constant it actually has. The owner's example: the formula says STD_K9, the
    equipment has up to K7. Follow how row-level standard problems are already
    surfaced (checkForceInRange, checkStandardDueDate in referenceStandardVariables.ts)
    rather than inventing a new mechanism.
  - Keep validator.ts's duplicated list and STANDARD_VARIABLE_NAMES in step, and
    keep standardNamespaceIsolation.test.ts passing WITHOUT modifying it. If it
    cannot pass unmodified, stop and explain before touching it.

## Task 3 — what the author sees

  - The "Variables you can use" disclosure (formulaVariableList.ts) must list the
    REAL constants of the equipment the template can use, with each constant's
    own description and unit as its hover text — that is what the description
    and unit fields on EquipmentConstant are for. Where the template does not
    determine one equipment, list the names generically with a note; do not
    invent values.
  - STD_UA/UB/UC disappear from the variable list, from STD_DOCS and from
    autocomplete. They remain resolvable by the evaluator — see this prompt's
    "consequence that shapes the design".
  - variableDocs gains entries for STD_K*, and whatever test asserts parity
    between STD_DOCS and the name list must still pass.

## Task 4 — migrate the templates that can still be edited

Using src/services/templateIdRename.ts's rewriter (NOT a new one, NOT a regex),
rewrite STD_UA -> STD_K1, STD_UB -> STD_K2, STD_UC -> STD_K3 in every editable
recorder template: column formulas, summary formulas, report block column
formulas, and report block text placeholders. Phase 39's own result file records
that placeholders are an expression site — do not omit them.

  - Published RecorderTemplateVersion snapshots: NOT touched.
  - CalibrationRecords: NOT touched.
  - Deliver this as a script under scripts/, report-only by default with an
    explicit --apply flag, following the conventions of the existing scripts in
    that folder. Print, for each template: its name, each formula before and
    after, and a count. The owner runs it; you do not.
  - The script must refuse to rewrite a template it cannot re-verify cleanly
    afterwards, and say which one and why.

## Task 5 — Report

Write docs/PHASE_40_RESULT.md containing:
  - pre-work output, verbatim
  - the Task 1 gate output, verbatim, with the "absent, not 0" case called out
  - test counts before and after, per file and total, verified by running
  - npx tsc --noEmit output and npx vitest run output — fully green
  - the migration script's REPORT-ONLY output for the UTM template, showing every
    formula before and after
  - every file touched, with why
  - which of this prompt's stated facts turned out to be wrong
  - what a reader should NOT conclude from this evidence

Also write docs/adr/ADR-021-equipment-constants-in-formulas.md recording: that
constants belong to the equipment; that STD_K* is open-ended and validated by
shape at authoring time and by existence at entry time; that a missing constant
is absent rather than 0, and why; that STD_UA/UB/UC are resolvable-but-not-
offerable and why that split exists; and that published snapshots were
deliberately left alone. Follow the house format of the existing ADRs.

## Constraints
  - Touch ONLY: src/services/referenceStandardVariables.ts,
    src/services/referenceStandardOptions.ts,
    src/modules/recorder/formula/validator.ts,
    src/modules/recorder/formula/variableDocs.ts,
    src/services/formulaVariableList.ts,
    src/types/index.ts (ReferenceStandardSnapshot only),
    src/pages/RecordEntryPage.tsx (the row-level error surface only),
    new test files under src/services/__tests__/,
    one new script under scripts/,
    docs/PHASE_40_RESULT.md and docs/adr/ADR-021-equipment-constants-in-formulas.md.
    Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Do NOT touch src/services/calibrationRecordService.ts, recorderTemplateService.ts,
    firestore.rules, or src/services/templateIdRename.ts (reuse it, don't edit it).
  - Do NOT remove the u_cal/A/B/C fields from the equation form. They stay.
  - Do NOT make a missing constant resolve to 0.
  - Do NOT git add, commit, stash or push. The owner commits.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when

On a record whose row selects a load cell:

1. A formula written as `RSS(STD_K1, STD_K2, STD_K3)` produces the same number,
   digit for digit, as `RSS(STD_UA, STD_UB, STD_UC)` produced before — shown by
   the migration script's before/after and by a test.
2. A formula referencing `STD_K9` on an equipment that has up to `K7` shows an
   error naming that equipment and saying K7 is the highest it has.
3. `STD_UA` is no longer offered anywhere an author can see.
4. Opening a calibration record issued before this phase shows the same numbers
   it always did.

The owner can check 2, 3 and 4 on screen, and 1 from the script's own output.
