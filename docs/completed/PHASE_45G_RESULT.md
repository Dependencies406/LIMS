# Phase 45G — Result: garbled characters repaired in three screens

Prompt: `docs/PHASE_45G_PROMPT_GARBLED_TEXT_THREE_FILES.md` · Date: 2026-10-04 · Nothing committed, stashed, restored or cleaned.

## Pre-work (CLAUDE.md RULE 3/4/8)
- Working directory: `C:\Users\seela\Desktop\LIMS-New`
- Branch: `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate,
  feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142)
- `git worktree list`: one worktree, `C:/Users/seela/Desktop/LIMS-New  3158461 [feature/trace-ui]`
- `git log --oneline -3`: `3158461 Phase 45A…`, `f7ea8af docs: move phase prompts/results…`, `2bd2494 checkpoint: Phases 38-44…`
- `git status`: Phase 45B–45F work still uncommitted (as allowed).
- Dev server: `npm run dev` PID 22544 → `node …\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` PID 2192, run from
  `C:\Users\seela\Desktop\LIMS-New`. This is the one started during Phase 45F, from the main directory. The other
  node processes are the PDF MCP server.

## Tests and tsc
| | Test files | Tests | tsc --noEmit |
|---|---|---|---|
| Before | 99 passed | 2062 passed | clean (exit 0) |
| After  | 99 passed | 2062 passed | clean (exit 0) |

## Method
The prompt's method, unchanged: regex `PAT` finds runs, `fix()` re-encodes each run as cp1252 (bytes U+0080–U+009F
pass through as themselves) and decodes it as UTF-8. The pattern was written with explicit `\u` escapes in
`scratchpad/repair45g.py` so none of the prompt's characters could be misread. Raw bytes were read and written (no newline translation).
It ran read-only first, then with `--apply`. No run failed in `fix()`.

## Printed change list
Visible (non-comment) changes. These equal the prompt's table, line for line. Rows :318 and :340 each show 2 runs.
`ï¸`+U+008F is the second half of ⚠️, i.e. U+FE0F.

| File:line | Before (code points) | After |
|---|---|---|
| CustomerSignPage.tsx:244 | `â€¦` (E2 20AC A6) | `…` |
| CustomerSignPage.tsx:256 | `ðŸ”`+U+008D (F0 178 201D 8D) | `🔍` |
| CustomerSignPage.tsx:271 | `â`+U+008F`°` (E2 8F B0) | `⏰` |
| CustomerSignPage.tsx:287 | `âœ…` (E2 153 2026) | `✅` |
| CustomerSignPage.tsx:302 | `ðŸŽ‰` (F0 178 17D 2030) | `🎉` |
| CustomerSignPage.tsx:318 | `âš`+NBSP (E2 161 A0), then `ï¸`+U+008F (EF B8 8F) | `⚠` + U+FE0F = `⚠️` |
| CustomerSignPage.tsx:340 | `â`+U+008F`°` (E2 8F B0), and `ðŸ”—` (F0 178 201D 2014) | `⏰` and `🔗` |
| CustomerSignPage.tsx:399 | `Â·` (C2 B7) | `·` |
| CustomerSignPage.tsx:500 | `â€¦` | `…` |
| EquipmentSpreadsheetModal.tsx:2311 | `â€¦` | `…` |
| EquipmentSpreadsheetModal.tsx:2323 | `â†’` (E2 2020 2019) | `→` |
| EquipmentDetailPage.tsx:2892 | `â†`+U+0090 (E2 2020 90) | `←` |

Comment-only runs: 195, all `â”€` → `─` (box rules). 109 of them sit on CustomerSignPage.tsx:215 and :326 (two long rules). The rest
are on EquipmentSpreadsheetModal.tsx:144, 917, 1029, 2292, 2354 (5 lines, 86 runs); CustomerSignPage 120 − 11 visible = 109.
Total: 209 runs (CustomerSignPage 120, EquipmentSpreadsheetModal 88, EquipmentDetailPage 1).

## Zero-match proof
A fresh process re-ran `PAT` over the three files after the write:
```
CustomerSignPage.tsx            -- 0 runs
EquipmentSpreadsheetModal.tsx   -- 0 runs
EquipmentDetailPage.tsx         -- 0 runs
TOTAL runs: 0
```

## Diff stat
`git diff --stat` against HEAD (includes the earlier uncommitted Phase 45 edits):
```
 src/components/EquipmentSpreadsheetModal.tsx | 14 ++++++-------
 src/pages/CustomerSignPage.tsx               | 22 ++++++++++----------
 src/pages/equipment/EquipmentDetailPage.tsx  | 30 ++++++++++++++++++++--------
 3 files changed, 40 insertions(+), 26 deletions(-)
```
45G-only stat, against a snapshot copy taken just before the repair:
```
CustomerSignPage.tsx            11 insertions(+), 11 deletions(-)
EquipmentSpreadsheetModal.tsx    7 insertions(+),  7 deletions(-)
EquipmentDetailPage.tsx          1 insertion(+),   1 deletion(-)
```
Checked on the raw bytes, before vs after:
- Line count is identical in all three files.
- BOM is unchanged: CustomerSignPage yes, EquipmentSpreadsheetModal no, EquipmentDetailPage yes.
- Line endings are unchanged: CustomerSignPage 510 LF / 0 CRLF; EquipmentSpreadsheetModal 2598 LF / 0 CRLF;
  **EquipmentDetailPage 3073 CRLF / 0 bare LF**, so it is a fully CRLF file.
- On every changed line the ASCII-only text is identical before and after (no changed line differs except in its repaired characters).
- EquipmentDetailPage.tsx: the 45G change is exactly one line, :2892. The Phase 45 edits already in that file are untouched.

Dev-server check: the three modules, fetched through Vite from `C:\Users\seela\Desktop\LIMS-New`, all return 200 with no
mojibake and contain `…` `🔍` `⏰` `✅` `🎉` `⚠️` `🔗` `·` (CustomerSignPage), `…` `→` (EquipmentSpreadsheetModal) and
`← Back to Equipment` (EquipmentDetailPage). **Not checked by eye:** the signing page, the spreadsheet dialog and the equipment
page all need a real signing link or a Firebase sign-in, which I did not use. Done-when item 2 still needs the owner to look
at the pages.

## Anything in the prompt that proved wrong
- "EquipmentDetailPage.tsx … only line ~2892 **plus comment lines**": that file has no comment lines to repair, only :2892.
- The Context says the table has 12 visible repairs. That is 12 spots (rows), but the tool reports 14 visible runs, because
  :318 and :340 split into two runs each. The result is the same.
- The scan note ("1,694 damaged runs in `src/`") was not re-run. Only the three files were scanned.
- Nothing else in the prompt's facts proved wrong; every stated line, byte and expected result matched.
- Not part of the prompt, but noticed: the 45F result file lists `src/components/Layout.tsx` and others as
  "comments only" with small line counts. Those counts came from the narrower 45F scan and undercount, as this prompt says.
  These files were not touched.
