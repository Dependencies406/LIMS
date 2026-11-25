# Phase 80C — RESULT: Part of work on each column in the Builder

**Date:** 2026-11-12 · **Model:** Claude Opus 5.5 · **Status:** built (Tasks 1–5), uncommitted, not deployed.
Nothing written to Firestore. Owner hand check pending.

History: the first run stopped after Task 1 (see §7, item 1). The owner chose **Option A** (2026-11-12): the select
works like every other column property. After that, Tasks 2–5 were built.

## Owner ruling A (2026-11-12)

The Builder has no screen that opens a published version, and no "start a new draft" action: it always edits the
template document, in any status, and the next Publish freezes it as `v(n+1)`. Under ruling A, the "Part of work"
select is:
- editable for anyone who may edit the template (`recorderTemplates.edit`), on a draft **and** on an active template;
- read-only (`disabled`) for a viewer without that permission. This is the existing `disabled={readOnly}` pattern
  (`readOnly = !canEdit`, `src/pages/RecorderTemplateBuilderPage.tsx:1113`).

A published version's part is fixed because each version is its own immutable `recorderTemplateVersions` document
(O2). The tests prove it: Task 1 (c), and the Task 3 test that publishes through the Builder.

Not chosen: B (read-only when active; changes only through Archive → Restore) and C (a new published-version view).

## 1. Pre-work

| Item | Result |
|---|---|
| Branch / HEAD | `feature/trace-ui` / `4cf4cb45941e25dcc5103cdd4477aa9ce048e5c0`, the same as `PHASE_80B_RESULT.md` line 12 (`feature/trace-ui` / `4cf4cb4`) |
| Worktrees | `C:/Users/seela/Desktop/LIMS-New` 4cf4cb4 [feature/trace-ui]; `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b` 0a77e73 [claude/phase-75-email-code-login-5aad3b] (not touched) |
| `git status` | 115 entries at start (the long-standing uncommitted phase work). Only the files in §4 were touched |
| Node processes | 4420 `npm-cli.js run dev`; 34908 `C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (listens on :5173); 30832/31172/43888/34212 are the PDF viewer's MCP server (npx cache), not the app |
| Dev server folder | `GET http://localhost:5173/docs/PHASE_80C_PROMPT_BUILDER_PART_OF_WORK.md` → 200. That file is untracked and exists only in the main folder, so vite serves `C:\Users\seela\Desktop\LIMS-New` |
| LIMS-New-Backup | The folder `C:\Users\seela\Desktop\LIMS-New\LIMS-New-Backup` exists; no process command line contains `LIMS-New-Backup` |
| BEFORE `npm test` | 293 files / 5226 tests, all passed (437 s), the same as the 80B result |

## 2. Confirmed paths and line ranges (after the edits)

| What | Path : lines | Matches prompt? |
|---|---|---|
| Builder page | `src/pages/RecorderTemplateBuilderPage.tsx` (3408 lines). The full column editor shows for the **focused** column only; other columns are compact cards. The new select is at `:1622-1633` | yes |
| Template column type | `src/types/index.ts` `RecordColumn` `:619-734` | not named in the prompt |
| Published version type | `src/types/index.ts` `RecorderTemplateVersion` `:1269-1276` | **differs** from ADR-018's `:1046-1054` (the ADR's numbers are stale; the prompt had marked them unverified) |
| Publish | `src/services/recorderTemplateService.ts` `publishTemplate` `:493` | **differs** from ADR-018's `:379` (stale, as above) |
| Snapshot build | same file: `templateToDocument` `:207-264` copies `sections: template.sections` (`:219`) whole, then `stripUndefinedDeep`; `documentToTemplate` `:124-169` reads `sections: docData.sections` (`:143`) whole | — |
| Builder test cited by ADR-020 | `src/pages/__tests__/builderTabInventory.test.tsx:226` exists | yes |

Because `sections` is copied whole in both directions, the field passes through save, publish and read **with no
change to `recorderTemplateService.ts`**. That file was not touched: it was last modified 2026-11-12 10:19:45, before
this session.

## 3. The field

`src/types/index.ts`, inside `RecordColumn` (`:726-733`), plus a new exported type (`:736-737`):

```ts
  partOfWork?: ColumnPartOfWork;
}

/** Phase 80C (R59): the parts of work a column can belong to. */
export type ColumnPartOfWork = 'calibrationResults' | 'uncertaintyBudget' | 'helperValues';
```

Absent means "not split into parts". Choosing "not split" in the Builder sets `undefined`, which `stripUndefinedDeep`
drops, so the key is removed rather than stored. No default is written and there is no migration. Summary fields and
report blocks have no such field.

## 4. Files changed

| File | Before | After | Change |
|---|---|---|---|
| `src/types/index.ts` | 1852 lines | 1864 | +12: doc comment, field, type. CRLF kept (1864 CR = 1864 LF) |
| `src/pages/RecorderTemplateBuilderPage.tsx` | 3381 | 3408 | +27: `ColumnPartOfWork` import; exported `PART_OF_WORK_OPTIONS` (`:120-131`); one select row in the focused column editor (`:1622-1633`) |
| `src/services/__tests__/phase80cPartOfWork.test.ts` | new | 320 | Task 1 and Task 3 tests |
| `docs/PHASE_80C_RESULT.md` | new | this file | |

This matches the Constraints. The compact column cards, the record screen, the reports, the snapshot code and the
existing tests are unchanged. No grouping, header or count was added anywhere (O3, O4).

## 5. Tests

- BEFORE (`npx vitest run --testTimeout=30000`: `npm test` plus the 30 s timeout, used because of the known random
  5 s time-outs): `Test Files 293 passed (293)` / `Tests 5226 passed (5226)`
- After Task 1 only: `294 passed (294)` / `5232 passed (5232)`
- AFTER (Tasks 1–3), first full run: `Test Files 1 failed | 293 passed (294)` / `Tests 1 failed | 5237 passed (5238)`.
  The one failure was an **existing** test: `phase79cDeviationsSigning.test.tsx:757` ("unsaved deviation changes
  disable signing; Discard changes drops them and writes nothing"), `expected false to be true` on the Sign button's
  `disabled`. It does not import the Builder or the new field (checked with grep). Run alone it passed 3 times out of 3
  (28/28 each), and it passed in the BEFORE run and the Task-1-only run. Not modified.
- AFTER, second full run: `Test Files 294 passed (294)` / `Tests 5238 passed (5238)` (335 s). BEFORE → AFTER:
  +1 file, +12 tests, all of them the new file. Read the 79C failure as a timing flake under full-suite load. It is
  logged here, not fixed.
- `npx tsc --noEmit`: exit 0, no output. Tests and tsc cover `src/` only; nothing outside `src/` is claimed.
- New file `src/services/__tests__/phase80cPartOfWork.test.ts` (jsdom; uses the same fake Firestore and Builder
  stand-ins as `builderTabInventory.test.tsx`):

```
 ✓ src/services/__tests__/phase80cPartOfWork.test.ts (12 tests) 501ms
 Test Files  1 passed (1)
      Tests  12 passed (12)
```

| Prompt item | Test |
|---|---|
| T1 (a) | `round-trips through createTemplate / getTemplateById`; `round-trips through updateTemplate (the Builder Save path)`; `is frozen into the published version snapshot with the same values` |
| T1 (b) | `no column of the stored document, the read template or the snapshot has the key`; `clearing a part (undefined) removes the key instead of storing it` |
| T1 (c) | `v1 stored document is byte-for-byte the same after a part change is published as v2` |
| T3 four options, default "not split" | `shows the label and four options, default "not split into parts"` (labels written out in the test, not read from the constant) |
| T3 survives save and reopen | `a value set on a draft survives Save and reopening the template`; `setting it back to "not split" removes the stored key` |
| T3 published version read-only, adapted to ruling A | `a published template shows its value; read-only for a viewer without edit permission (ruling A)`; `on a published template an editor changes it, and the earlier version keeps its value (ruling A, O2)` (Builder Publish → v2; v1 stored JSON unchanged) |
| T3 no value, publish not blocked (O1) | `a template with no value opens with "not split" and Publish is not blocked (O1)` |

No existing test was modified. `builderTabInventory.test.tsx` and every other Builder test pass unchanged.

80A / 80B test files are unchanged. **`git diff --stat` cannot show this**, because all four are untracked (`??`) and the
diff is empty whatever their content. SHA-256 was used instead, taken at the start and again after the last edit:

| File | SHA-256 (same before and after) | Modified |
|---|---|---|
| `phase80aReportContentHtml.test.ts` | `718AAD843831429AB1601C417BEF973C23432FBE21DFD9EAA9290CF7936D8650` | 2026-11-12 11:31:19 |
| `phase80bReportDownloads.test.tsx` | `CD29AF49CB2E74043D5D56079DF1226066F7AE6331FC628BFF238FBD34BB5C4A` | 2026-11-12 13:18:24 |
| `phase80bVerificationReportPdf.test.ts` | `68FB10E9E0D88FDC7FD59BACD1CF9DDC7AE16645F6BC8AFF52A9F597026EBBDC` | 2026-11-12 13:18:24 |
| `phase80bVerificationReportPdfReal.test.ts` | `08A6DF8FCB99E904E4CF57A93FCC5AF2B7881B779E87997DE5BF1AC9C273F814` | 2026-11-12 13:18:24 |

Re-hashed after both AFTER runs: all four hashes and modified times are identical to the table.

## 6. Labels (exactly as in the code, the same as the prompt)

- Label: `ส่วนของงาน / Part of work` (the select also has `aria-label="Part of work"`, for tests and screen readers)
- Options, in order: `ยังไม่แบ่งส่วน / Not split into parts` (value `''`, stores nothing) · `ผลการสอบเทียบ / Calibration results`
  (`calibrationResults`) · `Uncertainty budget` (`uncertaintyBudget`) · `ค่าช่วยคำนวณ / Helper values (not printed in report)`
  (`helperValues`)
- Hover text (added, in English like the neighbouring controls): "Which part of the work this column belongs to, for
  the Verification Report. Not split into parts stores nothing. A change becomes a new version on the next Publish."

No difference from the prompt. The Thai is stored as real characters (checked with grep in the file), not `\u` escapes.

## 7. Self-falsification: what the prompt got wrong, and what is still unverified

1. **Wrong (caused the first stop):** the Builder cannot open a published version and has no "new draft" action. The
   owner ruled Option A (top of this file). Task 2's "on a published version, read-only" became "read-only without
   edit permission". Done-when step 4 is adjusted in §8.
2. **Wrong check:** Task 4's "`git diff --stat` for the 80A and 80B test files: empty" proves nothing for untracked
   files. SHA-256 was used instead (§5).
3. Line citations: R59 is at `PHASE_80B_STATUS.md:59-65` (not 52-58); R67 is at `:90` (not 83). The content matches.
4. ADR-018's line numbers are stale (§2). The prompt had marked them unverified.
5. Not a fault: the prompt allowed for changing the publish snapshot file. No change was needed.
6. **Not verified on screen.** The browser pane opened `http://localhost:5173` at the login page (email code), so I
   could not sign in. The dev server uses the real Firebase project, so I would not save templates there in any case.
   What is tested is the real page component in jsdom.
7. The Force v2 fingerprint (Done-when steps 1 and 5): this session did not read or write any record, snapshot or
   `recorderTemplateVersions` document in Firestore. Only the owner can check it.
8. Only the **focused** column shows its full editor, so there is one "Part of work" select on screen at a time.
   Click a column (or pick it in the navigator) to see its select.

## 8. What the owner checks by hand

1. Before anything else, write down the SHA-256 fingerprint shown for the signed Force v2 record.
2. Open any template in the Builder. Click each column in turn: each has "ส่วนของงาน / Part of work" set to
   "ยังไม่แบ่งส่วน / Not split into parts". The compact cards of the other columns show nothing new.
3. On a **test** template, set three columns to three different parts. Save, go back to the list, reopen: the three
   values are still there.
4. (Adjusted for ruling A.) Publish and note the version number. Change one column's part and Publish again: a new
   version number appears. That the older version keeps the old part has no screen; tests T1 (c) and T3 prove it.
5. The signed Force v2 record's fingerprint is exactly the one from step 1.
6. Optional: sign in as a user without template edit permission. The select shows the value but cannot be changed.
7. This file shows all tests passing, the 80A/80B test files unchanged (SHA-256), and the counts before and after.

Deploy note: hosting only, no rules or functions. Old templates load with "not split" and nothing is written to them.
