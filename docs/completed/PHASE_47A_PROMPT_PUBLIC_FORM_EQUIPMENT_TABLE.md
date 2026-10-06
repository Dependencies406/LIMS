# Phase 47A — Public request form: equipment as a table

## Model and effort
**Claude Opus 5.5 · Effort: High**
This is a layout change only, in a large form that customers use. STOP if any change
would alter what is submitted, which fields are required, or the staff (signed-in) form.

## Context for a fresh session
Owner request (2026-10-06): in the public service-request form, the "Equipment
Information" section shows each instrument as a tall card of 14 fields, which is hard to
read. He wants it as a table.

Owner decisions:
1. Show the **main fields in the table row**:
   - Equipment type, Manufacturer, Model, Serial number (all required);
   - Capacity;
   - Calibration point with Unit.
   The other fields open under the row with a per-row "More details" toggle:
   Accessories, Preferred calibration method, Equipment location / site, Previous
   calibration date, Resolution, Asset / ID tag no., Special instructions / remarks.
2. **Customers also use phones.** Large screens get the table; phones keep today's cards.

Verified facts (read 2026-10-06; locate by CONTENT, report actual lines):
1. `src/components/ServiceRequestModal.tsx`:
   - The `standalone` prop means the public form.
   - The section starts at "Equipment Information" (~:928) with the Add button
     (`handleAddEquipment`, ~:370).
   - Each item is a card: `form.equipment.map` (~:989-1342) with duplicate/remove
     buttons and a 2-column grid of fields.
   - Several labels and help texts differ by `standalone`. Certificate number is staff
     only (`!standalone`).
2. Field behaviour that must survive:
   - Equipment type is a select when certificate types exist, otherwise text.
   - Manufacturer and model autocomplete from master lists. The open/closed state is ONE
     shared object for all rows (`showEquipmentSuggestions`, ~:120; used ~:1065-1112), so
     today a list can open under every card at once. In a table each list must belong to
     its own row.
   - The calibration-method autocomplete is already per row
     (`calibrationMethodSuggestRow`).
   - Typing a serial number triggers `checkEquipmentBySerialNumber` (~:310), which fills
     the row.
   - The "Your instruments in our system" table (46B-2, ~:930-985) adds rows to
     `form.equipment` through `addPortalRow`.
3. Suggestion lists are absolutely positioned. Inside a horizontally scrolling table they
   would be clipped. `JobModal.tsx` already solves this for its own table view by
   rendering such lists through a portal; follow that pattern.

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_47A_PROMPT_PUBLIC_FORM_EQUIPMENT_TABLE.md — this file
  - src/components/ServiceRequestModal.tsx — whole equipment section and its handlers
  - src/components/JobModal.tsx — ONLY the items table view and how its suggestion lists
    are rendered (portal)

## STOP GATE — FIRST, BEFORE ANYTHING ELSE
This prompt runs ONLY in Claude Code on the owner's own PC, in
C:\Users\seela\Desktop\LIMS-New. A cloud/web session or a fresh clone from GitHub is
the WRONG copy.
STOP at once, change nothing, and reply only "Wrong copy — run this in Claude Code on
the PC folder C:\Users\seela\Desktop\LIMS-New" if ANY of these is true:
  - the working directory is not C:\Users\seela\Desktop\LIMS-New
  - `git log --oneline -1` does not start with 39a7f66
  - docs/completed/PHASE_46H_RESULT.md is missing
NEVER suggest, ask for or run: commit, push, pull, clone, stash, checkout/switch of a
branch, `git rm`, or moving the work to a cloud/remote session. The owner commits
himself.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    git log --oneline -3
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Expected: clean working tree on feature/trace-ui.

## Task 1 — Baseline
`npm test`, `npx tsc --noEmit`, `npm run build`. Expected 104 files / 2160 tests, all clean.
Else STOP.

## Task 2 — Table on large screens (standalone only)
In standalone mode, at the `lg` breakpoint and wider:
  - Show the items as a table.
    - Columns: # | Equipment type* | Manufacturer* | Model* | Serial number* | Capacity |
      Calibration point + Unit (two inputs in one cell) | actions.
    - Actions: "More details" toggle, duplicate, remove (remove hidden when only one row,
      as today).
  - "More details" opens a full-width row directly under that item, holding the other
    seven fields (decision 1) with their current labels and help texts. Each row opens
    and closes on its own.
  - Show a small marker on the toggle when any hidden field of that row has a value, so a
    customer can see that details were filled in. This matters for rows added from "Your
    instruments in our system" or by the serial-number lookup.
  - Column help texts become placeholders or a short header hint; nothing important may
    be lost. Required fields keep their `required` and the red asterisk in the header.
  - Newly added rows (Add button, duplicate, "Add to request") appear as table rows.
Below `lg`, standalone keeps today's cards exactly.
Staff (non-standalone) mode: no change at all.

## Task 3 — Behaviour kept
  - Use the same handlers for both layouts (handleEquipmentChange, duplicate, remove,
    serial-number lookup, portal add). Do not copy logic. If a piece of the card's JSX is
    needed in both layouts, extract it as a small component or render function in the
    same file.
  - Manufacturer and model suggestions open only under the row being typed in, in BOTH
    layouts (fixes the shared-state issue in fact 2), and are not clipped by the table
    (fact 3).
  - The equipment-type select/text switch and the calibration-method suggestions behave
    as today.
  - What is submitted is identical. The form state shape does not change.

## Task 4 — Proof
Add a test only if it is cheap. ServiceRequestModal has no render test today, so a
render test needs many mocks; skip it if so and say why.
Run: `npm test`, `npx tsc --noEmit`, `npm run build`. All clean. No test modified.
If the dev server is running, check `/request-service` in the browser at a desktop
width and at a phone width (about 390 px), and report what you saw. You cannot submit
without writing data; do not submit.

## Task 5 — Report
docs/PHASE_47A_RESULT.md:
  - pre-work;
  - full diff;
  - test counts and build;
  - the browser check;
  - anything in this prompt that proved wrong;
  - owner deploy: hosting only;
  - owner checks:
    (a) public form on a computer: items show as a table; "More details" opens the extra
        fields for that row only;
    (b) on a phone: the cards look as before;
    (c) type a manufacturer in row 2: the suggestion list opens under row 2 only and is
        fully visible;
    (d) enter a company code and "Add to request" an instrument: it appears as a table
        row with its details marker;
    (e) staff form (Pending Jobs -> New request): unchanged.

## Constraints
  - Touch ONLY src/components/ServiceRequestModal.tsx (plus a new test if added) and
    docs/PHASE_47A_RESULT.md.
  - No change to staff mode, submitted data, validation, services or rules.
  - Do NOT add dependencies. Do NOT modify existing tests.
  - Do NOT deploy, commit or push.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_47A_RESULT.md` shows tests, tsc and the build clean, and only
   ServiceRequestModal.tsx changed.
2. After the hosting deploy: checks a–e pass.
