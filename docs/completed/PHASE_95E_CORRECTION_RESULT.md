# Phase 95E — Correction RESULT: two passages of the Excel Recorder QMS procedure

Run: 2026-12-10, Claude Code. Docs only. Touched: `docs/reference/QMS_PROCEDURE_EXCEL_RECORDER.md` and this file. No
commit, no deploy, no delete.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

| Check | Result |
|---|---|
| `git branch` | `feature/trace-ui` |
| `git rev-parse --short HEAD` | `53b74df` (expected) |
| `git worktree list` | `C:/Users/seela/Desktop/LIMS-New 53b74df [feature/trace-ui]`; `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b 0a77e73 (detached HEAD)` — not touched |
| `git status --short` lines | 39 (expected 39, with the correction prompt) |
| outside docs/ | 20 (expected 20) |
| node.exe | no output from `Get-CimInstance Win32_Process -Filter "Name='node.exe'"`: no node process was running at the time of the check (yesterday's dev server, PIDs 28220 / 10740, is gone) |
| Working folder | `C:\Users\seela\Desktop\LIMS-New` |

Nothing runs from LIMS-New-Backup (no node process at all). Docs only, so no served file changed.

## 2. Baseline — not run

Docs only: no vitest, tsc or build.

## 3. Task 1 — Gate (PASSED, before any edit)

1a. md5 of `docs/reference/QMS_PROCEDURE_EXCEL_RECORDER.md` = 88EA08344236F70E134A30D2D66F4725 (expected
88ea08344236f70e134a30d2d66f4725): yes. 170 lines, 0 CR.

1b. `src/services/excelRecorder/excelRecorderImportCheck.ts`, read :151 and :202-235 only.
`:151 const STRICT_DECIMAL = /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/;`, used in `pageGridValue` (:202).

| Value | Path through `pageGridValue` | Result | Confirmed |
|---|---|---|---|
| `-0.5` | :206 STRICT_DECIMAL matches (sign, `0`, `.5`); :207-209 `Number` finite, `{ ok: true, value: n }` | stored as the number -0.5 | yes |
| `1,000` | not strict; :227 commas removed -> `1000`; :228 is a number -> `unclear('would be read by the record page as a different number')` | refused | yes |
| `(5)` | :223-224 brackets removed -> `5`; :228 -> unclear | refused | yes |
| `5%` | :225-226 `%` removed -> `5`; :228 -> unclear | refused | yes |
| `$5` | :221-222 `$` removed -> `5`; :228 -> unclear | refused | yes |

1c. Each old text occurs exactly once (Python `str.count`: 1 and 1).

## 4. The two passages, before and after

Task 2: section 5.2 step 2. Before (lines 65-66):

```
2. Type numbers without thousands separators, percent signs, currency signs or
   dashes: `1000`, not `1,000`.
```

After (lines 65-68):

```
2. Type numbers as plain numbers: digits, a decimal point, and a minus sign in
   front of a negative value (`-0.5`). Do not use thousands separators, percent
   signs, currency signs or brackets, and do not join two numbers with a dash:
   `1000`, not `1,000`; not `1-2`.
```

Task 3: the last paragraph of section 5.4. Before (lines 117-120):

```
[To be decided by the laboratory: when the screen says the file belongs to a
different record, whether the technician first checks the Job and item named in
the file and, if the file is for another item, imports it on that item's record
page instead of copying its values into a new file for this one.]
```

After (lines 119-121):

```
When the screen says that the file belongs to a different record, stop. Do not
import the file on any record page and do not copy its values. Tell the Quality
Manager, who decides what is done. Keep the file unchanged until then.
```

The other "[To be decided by the laboratory]" items (5.3 step 4, 5.4 step 3, 5.6) are unchanged (F8).

## 5. Task 4 — Final checks

`docs/reference/QMS_PROCEDURE_EXCEL_RECORDER.md` after: **171 lines** (170 + 2 - 1), **0 CR**, no BOM, md5
**2959b899098c355b394f4c2c1cd6990b**.

The file is untracked, so it was compared with a copy taken before Task 2 (in the session scratchpad, outside the
repo), using `diff before after`. That is the whole output: only the two passages differ.

```
65,66c65,68
< 2. Type numbers without thousands separators, percent signs, currency signs or
<    dashes: `1000`, not `1,000`.
---
> 2. Type numbers as plain numbers: digits, a decimal point, and a minus sign in
>    front of a negative value (`-0.5`). Do not use thousands separators, percent
>    signs, currency signs or brackets, and do not join two numbers with a dash:
>    `1000`, not `1,000`; not `1-2`.
117,120c119,121
< [To be decided by the laboratory: when the screen says the file belongs to a
< different record, whether the technician first checks the Job and item named in
< the file and, if the file is for another item, imports it on that item's record
< page instead of copying its values into a new file for this one.]
---
> When the screen says that the file belongs to a different record, stop. Do not
> import the file on any record page and do not copy its values. Tell the Quality
> Manager, who decides what is done. Keep the file unchanged until then.
```

## 6. Points found in the correction prompt (none stops the run)

1. **`1-2` "refused as a possible date": not confirmed within the reads allowed.** In `pageGridValue`, `1-2` passes
   :206-228 without being refused (`Number("1-2")` is NaN). Two checks follow: first the complex-number check (:229,
   `COMPLEX_LIKE`, defined outside :202-235), then the date check (:230, `mayBeReadAsDate`, also outside). Which one
   refuses `1-2`, and so whether the reason is "date" or "complex number", cannot be seen without reading outside
   the permitted lines. The new text does not depend on it: it only says "not `1-2`". Its refusal rests on open point
   12 (95C), not on this run.
2. **The minus sign is confirmed for grid cells only.** `pageGridValue` reads grid cells. Number record inputs and
   other number cells go through other code, for example `parseFiniteNumber` (its body starts after :235). That code
   was not read, as the prompt asks. The new step 2 tells the technician that a leading minus works for every
   number. That is confirmed for the grid only.

## 7. git status

```
git status --short | Measure-Object -Line                          -> see closing line
git status --short -- . ":(exclude)docs" | Measure-Object -Line    -> see closing line
```

Closing line: `git status --short` = 40 (expected 40: 39 + this RESULT); outside docs/ = 20 (expected 20). No vitest, tsc or build (docs only).

Note on the count: the exported test file `docs/ExcelRecorder_SCS-CAL-26053_732721_20261209-1022.xlsx` (untracked,
listed in 95E's git status) is no longer in docs/. It is not ignored, and no file named `ExcelRecorder_*` is anywhere
under docs/. It was gone before this run started: the pre-work count of 39 = 95E's 39, minus the .xlsx, plus the
correction prompt. This run did not delete or move it.
