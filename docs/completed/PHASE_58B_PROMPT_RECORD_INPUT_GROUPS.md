# Phase 58B — Record inputs: group the checkboxes

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
This is a fully specified change to one small component, and it only affects display. The silent failure
to guard against: the commit gate and the Normal/Abnormal rule must not change. Regrouping is
display-only. STOP if any file other than RecordInputsBlock.tsx would need editing, or if any
existing test fails.

## Context for a fresh session
Run AFTER Phase 58A (`docs/PHASE_58A_RESULT.md`), which creates `docs/PHASE_58_STATUS.md`.

**Problem.** On the Record page every record input appears in one flat list: the machine-condition
checks (INS1–INS6 in the fixture), the direction/run boxes (Tension, Compression, 3′) and the note. The
technician cannot tell at a glance which boxes are the inspection and which choose the runs.

**Verified anchors. `src/modules/recorder/components/RecordInputsBlock.tsx` (3,607 bytes,
mtime 2026-10-11 21:40, read by planner). Locate each by CONTENT and report the lines you find:**
- `:19-33` props `fields, values, isReadOnly, onChange, onTextBlur, showVariableNames`
- `:35-37` `isNormal`: every checkbox with `mustBeTicked` must be `=== true`
- `:39-40` outer div `data-testid="record-inputs-block"`, title "Record inputs / ข้อมูลประจำใบบันทึก"
- `:41-78` one `fields.map(...)`: checkbox row (with optional `REC_<ID>` grey name and
  "(required)" tag) or text row (read-only shows value or "—"; editable saves on blur)
- `:80-82` status line `data-testid="machine-condition"`
- Used by RecordEntryPage (Record page) and TestDataRecordPreview (builder Test Data).

The Force template's record inputs, from fixture `src/services/__tests__/fixtures/forceIso7500Template.ts:28-…`:
INS1–INS6 are checkboxes with `mustBeTicked: true` (:29-64). The direction boxes (`TENS`, `COMP`, the
`enabledBy` of directions T/C at `:72-75`) and REV (3′) are checkboxes without `mustBeTicked` (:65-67).
The fixture has no text field; the live template may differ from the fixture (owner edits in the builder).

**Owner decision (2026-10-22).** Show three groups, each with a heading, divided by a line. Assign
fields automatically from the template, with no template or builder change:
1. **"Machine condition / ตรวจสภาพเครื่อง (ต้องติ๊กครบ)"**: checkboxes with `mustBeTicked`.
   The Normal/Abnormal status line moves to the end of this group.
2. **"Calibration runs / รอบการสอบเทียบ"**: checkboxes without `mustBeTicked`.
3. **"Note / หมายเหตุ"**: text fields.
Template order is kept inside each group. A group with no fields is not shown at all (no heading,
no line). A template with no record inputs still renders nothing.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1
  - docs/PHASE_58B_PROMPT_RECORD_INPUT_GROUPS.md — this file
  - src/modules/recorder/components/RecordInputsBlock.tsx — whole file
Then find (grep, do not survey) every test that renders RecordInputsBlock or queries
`record-inputs-block` / `machine-condition`, and read only those tests.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui
Work ONLY in C:\Users\seela\Desktop\LIMS-New. Never move work to GitHub or any cloud
copy. Do not commit; do not require a clean tree.

## Task 1 — Gate
1. `npm test` — record files/tests/pass (should equal Phase 58A's final count; report it).
2. Confirm the anchors in Context. If materially different, STOP and report.
3. List the tests found by the grep, with what each asserts about this block.

## Task 2 — Grouping (RecordInputsBlock.tsx only)
- Split `fields` into the three groups by the rule in Context (filter, keep order).
- Render: the existing outer div and title unchanged; then each NON-EMPTY group as a
  section with a small bold heading (text exactly as in Context); a `border-t border-gray-200`
  divider between shown groups (not above the first).
- Keep the checkbox row and text row JSX exactly as now (extract a small inner render
  helper used by all groups; do not duplicate the checkbox/text logic). Keep the
  "(required)" tag and the `showVariableNames` grey name.
- `isNormal` computed exactly as now. The `machine-condition` line renders at the end of
  group 1. If group 1 is empty, it renders where it is now (after all groups), so a
  template without required boxes looks the same as today apart from headings.
- Keep `data-testid="record-inputs-block"` and `data-testid="machine-condition"`.
- No change to props, onChange/onTextBlur calls, or any parent file.

## Task 3 — Test (new file only)
Create `src/modules/recorder/components/__tests__/phase58bRecordInputGroups.test.tsx`
(jsdom, render RecordInputsBlock directly). Cases:
  a. Force-like fields (6 required, 3 optional, plus 1 text): three headings in order; each
     field label under the right heading, template order kept
  b. only optional checkboxes: no "Machine condition" heading; status line still shown
  c. only text fields: only the Note heading
  d. no fields: renders nothing
  e. Normal/Abnormal: unticked required → "Abnormal: cannot commit"; all ticked → Normal;
     ticking an optional box does not change it
  f. clicking a checkbox calls onChange(id, true, true); text blur calls onTextBlur
  g. read-only: inputs disabled, text shows value or "—"

## Task 4 — Re-check
`npm test` (previous count + new), `npx tsc --noEmit`, `npx vite build`, and
`git diff --stat` confirming no other src/ file changed in this phase.

## Task 5 — Report
Write docs/PHASE_58B_RESULT.md: pre-work output, Task 1 outputs, changes with file:line,
test counts before/after, tsc, build, anything in this prompt that was wrong, and the
owner's by-eye check (Done-when list). Update docs/PHASE_58_STATUS.md: 58B row
"Run, awaiting owner check".

## Task 6 — Housekeeping
Phase 58A is CLOSED. Move docs/PHASE_58A_PROMPT_TABLET_KEYBOARD.md and
docs/PHASE_58A_RESULT.md into docs/completed/ (move, not copy, and no other files).

## Constraints
  - Touch ONLY: src/modules/recorder/components/RecordInputsBlock.tsx, the new test file,
    docs/PHASE_58B_RESULT.md, docs/PHASE_58_STATUS.md, and the two 58A docs moved in
    Task 6. Anything else, stop and ask.
  - Do NOT change templates, the builder, types, validation, the commit gate, or any service.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Do NOT commit, push, or work on any GitHub/cloud copy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
RESULT shows earlier tests unchanged and passing plus the new ones, tsc and build passing, and only the named files
changed. The owner opens a draft Force record (and the template's Test Data) and sees:
1. **Machine condition / ตรวจสภาพเครื่อง (ต้องติ๊กครบ)**: the inspection boxes (INS1–INS6), then the Normal/Abnormal line.
2. A divider line, then **Calibration runs / รอบการสอบเทียบ**: Tension, Compression, 3′.
3. A divider line, then **Note / หมายเหตุ**: the note box (shown only if the template has a text field).
4. Ticking works as before: the Tension/Compression panels appear when ticked, and Commit is still refused while
   any inspection box is unticked.
