# Phase 81A correction — RESULT

Date 2026-11-26. Model: Claude Sonnet 5.5. Rulings V158, V159, V160 applied to `templateImpact.ts`.
Nothing committed, nothing deployed, no Firestore, no other file touched.

## 1. Pre-work

- Branch: `feature/trace-ui`; HEAD `f78d7d6` (other branches listed, none edited).
- Worktrees:
  - `C:/Users/seela/Desktop/LIMS-New`  f78d7d6 [feature/trace-ui]
  - `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b`  0a77e73 (not touched)
- `git status --short`: 86 lines at the start and 86 at the end. (The planner expected "85 + this file"; the correction
  prompt was already counted. The two edited files were already untracked from 81A, so they add no lines.)
- node processes (both from the main folder, nothing from LIMS-New-Backup):
  - PID 9304: `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`
  - PID 34512: `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"`

## 2. Baseline — carried

HEAD is f78d7d6 and the list of files changed after `docs/PHASE_81A_RESULT.md` (LastWriteTime 11/26/2026 10:37:41) was
EMPTY:

```
since: 11/26/2026 10:37:41
---end list---
```

So the baseline from the 81A RESULT stands: 314 files / 5764 tests, 0 failed, tsc 0. The suite was not run before the
edits.

## 3. Edits in `src/services/templateVerification/templateImpact.ts` (before → after)

| Where (after) | Before | After |
|---|---|---|
| :1-32 header | "Pure: types-only imports …"; no statement of these field rules | "Pure: type imports plus one pure function (`extractPlaceholders`) …"; new paragraph stating V158, V159, V160 |
| :34 | (no value import) | `import { extractPlaceholders } from '../reportBlockText';` — the only new import |
| :127 `ListSpec` | no flag | `trackOrder?: boolean` |
| :152-165 new `blockText` leaf | — | not a string on either side → computational "block text expression"; else `extractPlaceholders(x).map(p => p.expression)` compared as arrays: different → computational "block text expression", equal → cosmetic "block text" |
| :271 `BLOCK_RULES.text` | `leaf(COSMETIC, 'block text')` (was :233) | `blockText` |
| :194-197 `SECTION_COLUMN_RULES` | unitMode, unit, unitChoices, unitSourceColumn `leaf(COMPUTATIONAL, …)` (was :158-161) | `leaf(COSMETIC, …)`, rule names unchanged; conversionEnabled / conversionSourceUnit untouched (COMPUTATIONAL) |
| :236, :249, :297, :322, :334, :347 | no flag | `trackOrder: true` on SUMMARY_FIELDS, CUSTOM_FUNCTIONS, RECORD_INPUTS, DIRECTIONS, DIRECTION_INPUTS, RECORD_STANDARDS |
| :559-565 end of `diffList` | — | if `spec.trackOrder`: `beforeCommon` = keys present on both sides in verified's order, `afterCommon` in current's order; if they differ, ONE change at the list path, STRUCTURAL, rule "item order", `before` / `after` = those key arrays. Runs after the item changes, so it is listed after them. |

The order check sits after the two early returns for "invalid list item" and "duplicate id", so a list that already
produced "duplicate id" gets no "item order". Sections, columns, report blocks and block columns have no flag;
environmentRounds (index match) has none either.

Behaviour note: before this change a pure reorder of two summary fields gave `impact: 'none'` (the deep-equal said the
lists differed, every item was equal, nothing was pushed). It now gives one structural change.

## 4. Test changes (`src/services/__tests__/phase81aTemplateImpact.test.ts`)

Changed rows (group d):

| Row | Old expectation | New expectation |
|---|---|---|
| :144 column unitMode | computational | cosmetic ("unit mode") |
| :145 column unit | computational | cosmetic ("unit") |
| :146 column unitChoices | computational | cosmetic ("unit choices") |
| :147 column unitSourceColumn | computational | cosmetic ("unit source column") |
| :164 block text | text → `'Other wording'` (removed MODE's placeholder), cosmetic | text → `` `Mode: ${original} (as recorded)` `` (placeholder kept, words outside it changed), cosmetic, "block text" |

New tests (24; file 114 → 138):

- **m1, block text (9):** Force ENV `ROUND(AVERAGE` → `ROUND(MAX` (one change, computational, "block text expression");
  placeholder added; placeholder removed; two placeholders swapped (synthetic); the Force RES text with its two
  placeholders swapped; `{ X }` vs `{X}` cosmetic; words outside the braces only cosmetic; no placeholder anywhere,
  reworded, cosmetic; `text` removed (not a string) computational.
- **m2, units (2):** all four unit fields together → cosmetic, four changes in table order; conversionEnabled +
  conversionSourceUnit still computational.
- **m3, item order (13):** `it.each` over the six lists, two common items swapped → exactly one change at the list
  path, structural, "item order", with before / after key arrays (6); customFunctions keys are names; swap plus an added
  item → added-item change then item-order change with common keys only; an item removed with the rest in order → no
  item-order change; item order listed after the list's field changes; reorder in a list with a duplicate id → only
  "duplicate id"; sections / columns / report blocks reversed → none; environmentRounds swapped → label changes by
  index, no "item order".

No `.skip`, no `.only`. Type-check of the test file: scratch tsconfig
`C:\Users\seela\AppData\Local\Temp\claude\d957671e014b068b\7084df7e-b154-4e53-a7c1-953b4f543f36\scratchpad\tsconfig.test81a.json`
(outside the project, extends the project's, includes only that test file) → exit 0; `--listFiles` shows the test
file, `templateImpact.ts` and `reportBlockText.ts` were checked.

## 5. Files

| File | Lines | Bytes | CR bytes |
|---|---|---|---|
| `src/services/templateVerification/templateImpact.ts` | 675 | 24696 | 0 (LF only) |
| `src/services/__tests__/phase81aTemplateImpact.test.ts` | 878 | 51189 | 0 (LF only) |

(CR counted with `tr -cd '\r' | wc -c`.)

## 6. Final counts

- `npx vitest run --reporter=dot`: **314 files, 5788 tests: 313 files passed, 1 failed (1 test)**, exit 1.
  5764 baseline + 24 new = 5788, so no other test was lost or added.
- The 81A file alone: 1 file, 138 tests, all passed.
- The one failure: `src/pages/__tests__/phase80i3cCorrection.test.tsx` → "80I3C a-c - Start a correction > a: with approve …",
  line 458, `expect(toasts()).toContain('Correction draft created.')` got `[]`. Run alone it failed again: 4 of 4 runs
  (1 + 3 reruns), 14 passed / 1 failed each time. See section 7.
- `npx tsc --noEmit`: exit 0.
- `npm run build`: not run — `templateImpact.ts` is still imported only by its own test (grep for `templateImpact` in
  `src` finds one file: `phase81aTemplateImpact.test.ts`).

## 7. Things found wrong in the prompt, and choices

1. **The failing file does not pass alone.** The prompt's "Done when" allows "a flaky file that passes alone". The
   80I3C "a: with approve" test failed in the full run and in all four runs alone. It does not import
   `templateImpact.ts` or anything I changed (`templateImpact` appears in one file only, the 81A test), so I believe it
   is not caused by this change — but I have not proven that by running it on a tree without my edits (I did not stash
   or revert anything, per the stop rules). It is the same test the memory notes list as flaky after 80J3; it asserts a
   toast right after `findByText`, which looks like a timing race. The baseline said 0 failed, so it passed at 81A time.
   Not changed, as instructed. Owner ruling 2026-11-26: treated as the known flaky test (not a regression of this phase).
2. The prompt's header-comment instruction ("where it states the rules for these fields") — the header stated no
   field rules, and said "types-only imports", which is no longer true. I added a short paragraph for V158-V160 and
   corrected the "Pure" sentence. No other comment changed.
3. Placeholder parsing follows the app's own regex, so a stray or nested brace (`{ a {b} }`) yields only `b`: editing
   such an unmatched brace outside a placeholder is cosmetic by V158. It is the same parser the render path uses; no
   special case added.
4. `text` going from a string to absent (or the reverse) is computational "block text expression" — per Task 1a
   ("either side is not a string"). A block that gains a text with no placeholders from `undefined` is therefore
   computational too.
5. The prompt's expected `git status` count "85 + this file" = 86 matched exactly; it was 86 at the start and still 86
   after the code and test edits (both files were already untracked), 87 once this RESULT file exists.
6. Test choices: the recordStandards swap case adds a second standard (`TH`) to the Speed fixture before swapping,
   because the fixture holds only `SW`; the environmentRounds case sets two distinct labels first so the swap shows
   in the label changes.

Files changed in this phase: `src/services/templateVerification/templateImpact.ts`,
`src/services/__tests__/phase81aTemplateImpact.test.ts`, `docs/PHASE_81A_CORRECTION_RESULT.md` (this file).
