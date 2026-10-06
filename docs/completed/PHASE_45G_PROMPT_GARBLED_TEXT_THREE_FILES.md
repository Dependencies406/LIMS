# Phase 45G — Repair garbled characters in three screens (customer signing page first)

## Model and effort
**Claude Sonnet 5.5 · Effort: Medium**
A mechanical text repair with an exact method and an exact list of expected results.
No logic changes.

## Context for a fresh session
Phase 45F (`docs/completed/PHASE_45F_RESULT.md`) fixed the same damage in two files and
listed others. The owner asked for these three to be fixed. Most urgent is
`CustomerSignPage.tsx`, which customers see.

The damage: UTF-8 text was once read as Windows-1252 and saved again, so e.g. `…` became
`â€¦`. Bytes 0x80–0x9F that cp1252 does not define came through as U+0080–U+009F, and
`⚠` ends in a non-breaking space (U+00A0). A plain find-and-replace with typed
characters misses these, so use the method below.

Verified 2026-10-04 by running that method read-only on the real repo. The full
`src/` has 1,694 damaged runs, almost all in comments of other files, and those are
**out of scope**. Within the three files, the visible (non-comment) results are:

| File:line | Damaged | Becomes |
|---|---|---|
| CustomerSignPage.tsx:244 | `Loading signing formâ€¦` | `…` |
| CustomerSignPage.tsx:256 | `ðŸ”` + U+008D | `🔍` |
| CustomerSignPage.tsx:271 | `â` U+008F `°` | `⏰` |
| CustomerSignPage.tsx:287 | `âœ…` | `✅` |
| CustomerSignPage.tsx:302 | `ðŸŽ‰` | `🎉` |
| CustomerSignPage.tsx:318 | `âš` U+00A0 `ï¸` U+008F | `⚠️` |
| CustomerSignPage.tsx:340 | `â` U+008F `°` and `ðŸ”—` | `⏰` and `🔗` |
| CustomerSignPage.tsx:399 | ` Â· ` | ` · ` |
| CustomerSignPage.tsx:500 | `Submittingâ€¦` | `…` |
| EquipmentSpreadsheetModal.tsx:2311 | `Loading templatesâ€¦` | `…` |
| EquipmentSpreadsheetModal.tsx:2323 | `Settings â†’ Spreadsheet…` | `→` |
| equipment/EquipmentDetailPage.tsx:2892 | `â†` U+0090 ` Back to Equipment` | `←` |

Comment lines in these three files (`â”€` box rules) are repaired by the same method.
Phase 45F's scan missed :256 and :302, because they start with `ð`, not `â`/`Ã`/`Â`.

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_45G_PROMPT_GARBLED_TEXT_THREE_FILES.md — this file

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    git log --oneline -3
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Expected branch: feature/trace-ui. Phase 45 work may be
committed or uncommitted. Either is fine. Do not commit, stash, restore or clean.

## Task 1 — Baseline
`npm test`, `npx tsc --noEmit`. Expected 99 files / 2062 tests, clean. If anything fails,
STOP. If only the count differs, report it and continue.

## Task 2 — Repair, using exactly this method (Python)
Files: src/pages/CustomerSignPage.tsx, src/components/EquipmentSpreadsheetModal.tsx,
src/pages/equipment/EquipmentDetailPage.tsx.

    import re
    PAT = re.compile('[Â-ô][\u0080-¿ŒœŠšŸ'
                     'Žžƒˆ˜–—‘-„'
                     '†-•…‰‹›€™]+')
    def fix(run):
        b = bytearray()
        for c in run:
            o = ord(c)
            b += bytes([o]) if 0x80 <= o <= 0x9F else c.encode('cp1252')
        return b.decode('utf-8')

For each file: read the raw bytes, note whether it starts with the UTF-8 BOM, decode the
rest as UTF-8 with newline handling OFF (keep CRLF/LF exactly), replace every PAT match
m with fix(m), then write back with the same BOM and the same line endings.
If fix() raises for any run, STOP and report that run. Do not guess.
Print every change as  file:line  repr(before) -> repr(after).

## Task 3 — Prove it
  a. The visible changes printed must equal the table in this prompt's Context, line for
     line. Any extra or missing visible change -> STOP and report.
  b. Re-run PAT over the three files: zero matches.
  c. `git diff --stat` on the three files. `git diff` must show only the repaired lines
     changed. EquipmentDetailPage.tsx may already carry uncommitted Phase 45 edits; show
     that the 45G change there is only line ~2892 plus comment lines.
  d. `npm test`, `npx tsc --noEmit`: same counts as Task 1, clean.

## Task 4 — Report
docs/PHASE_45G_RESULT.md: pre-work, the printed change list, the zero-match proof, diff
stat, test counts before/after, and anything in this prompt that proved wrong.

## Constraints
  - Touch ONLY the three files above and docs/PHASE_45G_RESULT.md.
  - Do NOT change any other text, logic, formatting or encoding. Keep the BOM state and
    line endings exactly.
  - Do NOT repair other files, even though they have the same damage.
  - Do NOT add tests or dependencies. Do NOT modify existing tests.
  - Do NOT commit, push or deploy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_45G_RESULT.md` shows the 12 visible repairs exactly as listed, zero damaged
   runs left in the three files, tests unchanged and passing, and tsc clean.
2. The customer signing page shows `…`, ⏰, ✅, 🎉, ⚠️, 🔍, 🔗 and `·` correctly. The
   equipment page shows `← Back to Equipment`.
