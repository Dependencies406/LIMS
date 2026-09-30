# Phase 39A result — the broken test repaired, and the lock actually proven

Date: 2026-09-10
Branch: `feature/trace-ui`

**Outcome:** the suite is fully green — **88 files / 1819 tests, 0 failing, 0
skipped**. `RecorderTemplateBuilderPage.tsx` is byte-identical to where Phase 39
left it (SHA-256 shown twice below). Nothing was staged, committed, stashed or
pushed.

The new lock test was made to fail, deliberately, by removing the lock — and
five of its six assertions failed. Both runs are pasted in full under Task 3.

---

## Pre-work (CLAUDE.md RULE 3/4/8), verbatim

```
=== git branch ===
  feature/analysis-module
  feature/calculation-trace
  feature/ci-test-gate
  feature/data-recorder
* feature/trace-ui
  master
  recovery-before-20251128-113145
  recovery/20251128-115142

=== git worktree list ===
C:/Users/seela/Desktop/LIMS-New  1c00307 [feature/trace-ui]

=== git status ===
On branch feature/trace-ui
Your branch is up to date with 'origin/feature/trace-ui'.

Changes not staged for commit:
	modified:   firestore.rules
	modified:   src/pages/RecorderTemplateBuilderPage.tsx

Untracked files:
	docs/PHASE_38_PROMPT_SHIP_TIMEZONE_AND_CLEAN_RULES.md
	docs/PHASE_38_RESULT.md
	docs/PHASE_39A_PROMPT_RENAME_TEST_REPAIR.md
	docs/PHASE_39_PROMPT_RENAME_TEMPLATE_IDS.md
	docs/PHASE_39_RESULT.md
	docs/adr/ADR-020-template-id-rename.md
	src/services/__tests__/templateIdRename.test.ts
	src/services/templateIdRename.ts

no changes added to commit (use "git add" and/or "git commit -a")

=== pwd ===
/c/Users/seela/Desktop/LIMS-New
```

```
Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Select-Object ProcessId, CommandLine | Format-List

ProcessId   : 22504
CommandLine : "C:\Program Files\nodejs\\node.exe"  "C:\Program Files\nodejs\\node_modules\npm\bin\npx-cli.js" -y
              @modelcontextprotocol/server-pdf --stdio

ProcessId   : 14580
CommandLine : "node"   "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\.bin\\..\@modelcontex
              tprotocol\server-pdf\dist\index.js" --stdio

ProcessId   : 22912
CommandLine : "C:\Program Files\nodejs\\node.exe"  "C:\Program Files\nodejs\\node_modules\npm\bin\npx-cli.js" "-y"
              "@modelcontextprotocol/server-pdf" "--stdio"

ProcessId   : 31676
CommandLine : "node"   "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\.bin\\..\@modelcontex
              tprotocol\server-pdf\dist\index.js" --stdio
```

```
=== port 5173 ===
(nothing listening on 5173)

=== LIMS-New-Backup present? ===
./LIMS-New-Backup
(exists, nested inside project)
```

**Full paths, as required.**

- Working tree, and the only worktree: `C:\Users\seela\Desktop\LIMS-New`, on
  `feature/trace-ui` — the expected branch.
- No dev server was running at any point in this phase. Nothing was listening
  on port 5173.
- All four `node.exe` processes are MCP `@modelcontextprotocol/server-pdf`
  stdio servers, running from `C:\Program Files\nodejs\` and
  `C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\...`.
  **None runs from `C:\Users\seela\Desktop\LIMS-New\LIMS-New-Backup`.** That
  directory does exist, nested inside the project, and nothing is executing
  from it.
- The dirty tree is as the prompt predicted: `firestore.rules` modified,
  `RecorderTemplateBuilderPage.tsx` modified (Phase 39, uncommitted), and the
  Phase 38/39 documents plus the Phase 39 source files untracked. I changed
  none of it.

---

## Task 1 — baseline, verbatim

```
$ npx vitest run

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  src/pages/__tests__/builderTabInventory.test.tsx > test 12 — the controls are still WIRED, not just rendered > a Sections-tab edit still updates state
AssertionError: expected 'READ' to be 'NEW' // Object.is equality

Expected: "NEW"
Received: "READ"

 ❯ src/pages/__tests__/builderTabInventory.test.tsx:230:81
    228|     const sectionId = screen.getByPlaceholderText('e.g. CAL') as HTMLI…
    229|     fireEvent.change(sectionId, { target: { value: 'NEW' } });
    230|     expect((screen.getByPlaceholderText('e.g. CAL') as HTMLInputElemen…
       |                                                                                 ^
    231|   });
    232|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed | 86 passed (87)
      Tests  1 failed | 1812 passed (1813)
   Duration  139.49s
```

**87 files, 1813 tests, 1812 passing, 1 failing** — exactly the expected
numbers, with exactly the expected single failure. Verified by running it, not
trusted. This run was started before `renameIdControl.test.tsx` existed, so the
87 is a true baseline.

---

## Task 2 — the repaired test

Retargeted from the section ID box to the section LABEL box. Five lines of
body changed, seven lines of comment added; the test's name, position and
`describe` block are untouched, and no other test in this or any other file was
modified.

```diff
diff --git a/src/pages/__tests__/builderTabInventory.test.tsx b/src/pages/__tests__/builderTabInventory.test.tsx
--- a/src/pages/__tests__/builderTabInventory.test.tsx
+++ b/src/pages/__tests__/builderTabInventory.test.tsx
@@ -223,11 +223,18 @@ describe('test 12 — every control from the inventory still exists', () => {
 });

 describe('test 12 — the controls are still WIRED, not just rendered', () => {
+  // This probe was the section ID box until Phase 39A. It is now the section
+  // LABEL box, and must stay there: under ADR-020 D1 an ID box that holds a
+  // value is deliberately READ-ONLY, because a formula variable name is built
+  // from that ID and free typing rewrote it on every keystroke with nothing
+  // following the change. Changing an ID now goes through the Rename dialog,
+  // covered by renameIdControl.test.tsx. The label box proves exactly what
+  // this test was written to prove — a Sections-tab edit still reaches state.
   it('a Sections-tab edit still updates state', async () => {
     await openBuilder();
-    const sectionId = screen.getByPlaceholderText('e.g. CAL') as HTMLInputElement;
-    fireEvent.change(sectionId, { target: { value: 'NEW' } });
-    expect((screen.getByPlaceholderText('e.g. CAL') as HTMLInputElement).value).toBe('NEW');
+    const sectionLabel = screen.getByPlaceholderText('e.g. Measurements') as HTMLInputElement;
+    fireEvent.change(sectionLabel, { target: { value: 'NEW' } });
+    expect((screen.getByPlaceholderText('e.g. Measurements') as HTMLInputElement).value).toBe('NEW');
   });

   it('a Settings-tab edit still updates state', async () => {
```

The test was not renamed, moved, deleted, skipped or `.todo`-ed, and no vitest
exclude was widened. `RecorderTemplateBuilderPage.tsx` was not needed to repair
it — the prompt was right about that.

```
$ npx vitest run src/pages/__tests__/builderTabInventory.test.tsx

 ✓ src/pages/__tests__/builderTabInventory.test.tsx (14 tests) 2169ms

 Test Files  1 passed (1)
      Tests  14 passed (14)
```

---

## Task 3 — the lock now has a test, and the test is proven real

`src/pages/__tests__/renameIdControl.test.tsx` (new). It reuses the mock setup
already at `builderTabInventory.test.tsx:25-36` verbatim — fake Firestore, admin
`AuthContext`, permissive `usePermission` — rather than inventing a second
harness for the same page.

**Six assertions, not the five specified.** The prompt's assertion 1 was "the
ID box is read-only, **and** typing into it does not change its value". I split
it in two, because as one test the `readOnly` assertion short-circuits the
other — which is not hypothetical: it is exactly what happened on my first
mutation run, where the consequence was never reached and so never proven.
Split, both fail independently under mutation, and the evidence below shows
both doing so.

Two assertions are deliberately **state-level** rather than DOM-level.
`Focus section READ` is the navigator's `aria-label` for the section, rendered
from `section.id`, so asserting it still reads `READ` after a change event
proves the **draft** did not move. Asserting only that the input's own `value`
snapped back would also pass if React had merely restored a controlled input —
a weaker thing to know.

The rename dialog drove in jsdom on the first attempt; no assertion was
weakened to obtain a green run, and the dialog's Confirm was not driven.

### The mutation

One line, making the locked branch dead code:

```diff
--- a/src/pages/RecorderTemplateBuilderPage.tsx
+++ b/src/pages/RecorderTemplateBuilderPage.tsx
@@ -1048 +1048 @@ function renderIdInput(args: {
-    const unlocked = !args.value || editingIdKey === args.fieldKey;
+    const unlocked = true; // PHASE 39A TEMPORARY MUTATION — lock removed
```

The prompt suggested commenting out the locked branch; forcing `unlocked` makes
that branch unreachable with the same effect, in one reversible line. The DOM
dumped by the failing run confirms the box came back as plain free text:

```
  <input
    class="input font-mono text-xs w-28"
    placeholder="e.g. CAL"
    title="Short uppercase code. Formulas refer to this section's columns as SECTIONID_COLUMNID, e.g. CAL_IND."
    type="text"
    value="READ"
  />
```

— no `readonly`, no sibling `Rename` button.

### RUN WITH THE LOCK REMOVED — 5 of 6 fail

```
 RUN  v3.2.7 C:/Users/seela/Desktop/LIMS-New

 × renameIdControl.test.tsx > ADR-020 D1 — an ID that has a value cannot be typed over > the existing section ID box is read-only 99ms
   → expected false to be true // Object.is equality
 × renameIdControl.test.tsx > ADR-020 D1 — an ID that has a value cannot be typed over > a change event on the existing section ID box does not move the draft 76ms
   → Unable to find a label with the text of: Focus section READ
 × renameIdControl.test.tsx > ADR-020 D1 — an ID that has a value cannot be typed over > renders a Rename button beside the locked ID box 50ms
   → Unable to find an element with the text: Rename. This could be because the text is broken up by multiple elements. In this case, you can provide a function for your text matcher to make your matcher more flexible.
 × renameIdControl.test.tsx > ADR-020 D1 — an ID that has a value cannot be typed over > Rename opens the dialog, with a field for the new name 34ms
   → Unable to find an element with the text: Rename. This could be because the text is broken up by multiple elements. In this case, you can provide a function for your text matcher to make your matcher more flexible.
 × renameIdControl.test.tsx > ADR-020 D1 — an ID that has a value cannot be typed over > Cancel closes the dialog and leaves the section ID exactly as it was 53ms
   → Unable to find an element with the text: Rename. This could be because the text is broken up by multiple elements. In this case, you can provide a function for your text matcher to make your matcher more flexible.
 ✓ renameIdControl.test.tsx > ADR-020 D1 — an ID that has a value cannot be typed over > a newly added section still has a free-text ID box, and stays typable 79ms

 Test Files  1 failed (1)
      Tests  5 failed | 1 passed (6)
```

(File paths abbreviated to the basename for width; all six are
`src/pages/__tests__/renameIdControl.test.tsx`.)

**The two failures that carry the weight:**

- `expected false to be true` — `expect(box.readOnly).toBe(true)`. The
  attribute is gone.
- `Unable to find a label with the text of: Focus section READ` — the section's
  navigator label had become `Focus section NEW`. That is the draft actually
  moving, which is the damage ADR-020 D1 exists to prevent, caught at the level
  where it does harm.

**The one that passes is the control, and should pass.** "A newly added section
still has a free-text ID box" does not depend on the lock — a fresh section's
ID is `''`, so it is free text under both versions. Had it failed too, the
mutation would have been broader than the property under test and the evidence
weaker.

### Restore, and proof of byte-identity

```
$ sed -n '1048p' src/pages/RecorderTemplateBuilderPage.tsx
    const unlocked = !args.value || editingIdKey === args.fieldKey;

$ sha256sum src/pages/RecorderTemplateBuilderPage.tsx
0b10fcdc20d8090316369f3a87c9452e4334e883e9c61ae275c9963bb541f0bb *src/pages/RecorderTemplateBuilderPage.tsx

$ wc -c src/pages/RecorderTemplateBuilderPage.tsx
153189 src/pages/RecorderTemplateBuilderPage.tsx

$ grep -n "PHASE 39A TEMPORARY" src/pages/RecorderTemplateBuilderPage.tsx
(none)
```

The SHA-256 taken **before** any edit in this phase was
`0b10fcdc20d8090316369f3a87c9452e4334e883e9c61ae275c9963bb541f0bb`, at 153,189
bytes. It is the same hash and the same byte count now. The file is
byte-identical to where Phase 39 left it. (Restoration was a copy-back from a
pristine snapshot taken before the mutation, not a hand-edit, which is why the
hash can match exactly.)

### RUN WITH THE LOCK RESTORED — 6 of 6 pass

```
 RUN  v3.2.7 C:/Users/seela/Desktop/LIMS-New

 ✓ renameIdControl.test.tsx > ADR-020 D1 — an ID that has a value cannot be typed over > the existing section ID box is read-only 391ms
 ✓ renameIdControl.test.tsx > ADR-020 D1 — an ID that has a value cannot be typed over > a change event on the existing section ID box does not move the draft 178ms
 ✓ renameIdControl.test.tsx > ADR-020 D1 — an ID that has a value cannot be typed over > renders a Rename button beside the locked ID box 119ms
 ✓ renameIdControl.test.tsx > ADR-020 D1 — an ID that has a value cannot be typed over > Rename opens the dialog, with a field for the new name 229ms
 ✓ renameIdControl.test.tsx > ADR-020 D1 — an ID that has a value cannot be typed over > Cancel closes the dialog and leaves the section ID exactly as it was 385ms
 ✓ renameIdControl.test.tsx > ADR-020 D1 — an ID that has a value cannot be typed over > a newly added section still has a free-text ID box, and stays typable 190ms

 Test Files  1 passed (1)
      Tests  6 passed (6)
   Duration  18.18s
```

---

## Task 4 — final verification

### `npx tsc --noEmit`

```
$ npx tsc --noEmit
(exit 0)
```

No output, exit 0.

### `npx vitest run`

```
$ npx vitest run

 ✓ src/pages/equipment/__tests__/normalizeEquationName.test.ts (6 tests) 8ms
 ✓ src/services/__tests__/permissionCallSites.test.ts (5 tests) 11ms

 Test Files  88 passed (88)
      Tests  1819 passed (1819)
   Duration  53.88s
```

**Fully green.** No failing test, nothing skipped.

### Test counts, per file and total

| File | Before | After |
|---|---|---|
| `src/pages/__tests__/builderTabInventory.test.tsx` | 14 tests — 13 passing, **1 failing** | 14 tests — **14 passing** |
| `src/pages/__tests__/renameIdControl.test.tsx` | did not exist | **6 tests, 6 passing** (new file) |
| every other file | unchanged | unchanged |
| **Total** | **87 files / 1813 tests / 1812 passing / 1 failing** | **88 files / 1819 tests / 1819 passing / 0 failing** |

88 > 87 files and 1819 > 1813 tests, as "Done when" requires.

---

## Files touched

| File | Change |
|---|---|
| `src/pages/__tests__/builderTabInventory.test.tsx` | The one test named in Task 2: probe retargeted to the section label box, with a comment saying why it must stay there. |
| `src/pages/__tests__/renameIdControl.test.tsx` (new) | The 6 assertions covering ADR-020 D1 at the UI level. |
| `docs/PHASE_39A_RESULT.md` (new) | This document. |
| `src/pages/RecorderTemplateBuilderPage.tsx` | Temporarily mutated for the Task 3 experiment, then restored. **Byte-identical**, hash shown above. |

No dependency was added. `vite.config.ts` and every vitest config are
untouched. Nothing was staged, committed, stashed or pushed.

---

## Anything in this prompt that turned out to be wrong

Every stated fact and every anchor was checked. Nothing material was wrong.

| Claim | Result |
|---|---|
| `renderIdInput` at ~`:1039` | **Exact** — `:1039` |
| Locked branch keeps its `placeholder`, comment at ~`:1064` | Correct; the comment is at `:1067-1069` and the attribute at `:1070`. Three lines of drift on a `~` anchor — trivial. |
| Section ID `e.g. CAL` at `:1390` | **Exact** |
| Section label `e.g. Measurements` at `:1401` | **Exact** |
| Column label `e.g. Indicated value` at `:1487` | **Exact** |
| Rename dialog new name `e.g. RES` at `:2406` | **Exact** |
| `describe('test 12 — the controls are still WIRED…')` at `:225` | **Exact** |
| `it('a Sections-tab edit still updates state')` at `:226` | **Exact** |
| Mock setup at lines 25-36 | **Exact** |
| Baseline 87 files / 1813 tests / 1812 passing, one named failure | **Exact**, verified by running it |
| Repairing the test does not need a change to `RecorderTemplateBuilderPage.tsx` | **Correct** |
| The Rename dialog can be driven in jsdom | **Correct** — worked first attempt |
| This is the only failing test | **Correct** |

Two deliberate departures, both stated above rather than made silently:

1. **Six assertions instead of five**, splitting the prompt's assertion 1 so
   `readOnly` and its consequence are each independently proven. The unsplit
   version demonstrably hid the second half.
2. **`const unlocked = true` instead of commenting out the locked branch.**
   Same effect — the branch becomes unreachable — in one line that restores
   exactly.

---

## What a reader should NOT conclude from this evidence

- **Not that the Rename feature works end to end.** This file tests the
  *control*: that the box is locked, that the button is there, that the dialog
  opens, that Cancel is inert, and that a fresh ID is still typable. The
  dialog's Confirm is deliberately not driven here — applying a rename is
  covered by `src/services/__tests__/templateIdRename.test.ts` at the engine
  level. **Nothing in the suite exercises Confirm through the UI**, so the
  wiring between the dialog's button and `handleRenameConfirm`, and the
  certificate-layout write path, remain unproven by test. The Phase 39
  "Done when" walkthrough is still the thing that would establish them.

- **Not that all five ID boxes are locked.** The test drives the SECTION ID
  box only. All five go through the same `renderIdInput` helper, so the
  property is structurally shared — but "structurally shared" is an argument,
  not a test. A future change that stopped routing one of the five through the
  helper would not be caught here.

- **Not that the mutation proves every assertion is load-bearing.** It proves
  five of six fail when the lock is removed. It does not prove each assertion
  is individually necessary, nor that some other regression would be caught.

- **Not that `readOnly` alone would have been sufficient evidence.** It was
  not, and that is why the state-level probe exists: an input can be visually
  read-only while the draft still moves by some other route. The
  `Focus section READ` assertion is the one that would notice.

- **Not that the builder page is unchanged from `master`.** It is unchanged
  from where **Phase 39** left it — which is still 404 lines of uncommitted
  work sitting in the working tree, along with `firestore.rules` and the Phase
  38/39 documents. All of that is still yours to commit.
