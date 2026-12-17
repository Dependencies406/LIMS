# Phase 99C — RESULT: STOPPED at the Task 1 gate

Date 2026-12-17. Prompt: `docs/PHASE_99C_PROMPT_EQUIPMENT_TEMPLATES.md`. Model Claude Opus 5.5.

**Status: STOPPED.** The Task 1 gate shows that the Equipment Control Record figures in Task 2 c) do not match
what `equipmentExportService.ts` draws today. Following the prompt ("a position in Task 2 does not match …: STOP"),
nothing after Task 1 was started: no script, no package.json line, no template, no Firestore access.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

- Branch: `feature/trace-ui` (active), HEAD `53b74df` — as expected.
- Worktrees: `C:/Users/seela/Desktop/LIMS-New` 53b74df [feature/trace-ui];
  `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b` 0a77e73 (detached) — left alone.
- `git status`: 201 lines of uncommitted changes from earlier phases (expected).
- node.exe processes: dev server `C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (PID 16400,
  started by `npm run dev` PID 4496) — the main project, **not** LIMS-New-Backup. The other node processes are the
  PDF viewer MCP server (npx cache), unrelated.
- No other Claude session was running (ListAgents).

## 2. Baseline

HEAD = 53b74df and the changed-file list since `docs/completed/PHASE_99B_RESULT.md` (16/12/2026 17:37:46) was
**empty**, so the suite was not run. Baseline carried: 369 files / 6,808 tests, 0 failed, tsc exit 0.

## 3. Task 1 gate — result

New test `src/services/__tests__/phase99cEquipmentTemplates.test.ts`: mocks copied from
phase99aEquipmentPdf.test.ts and extended to keep font size, bold, colour and align of every text, every line and
rectangle with its colour and width, the logo box and each autoTable's startY. It runs the three old functions with
equipment A (with a logo and a four-part address), its two events and three logs, and lists every difference from
the Task 2 figures that is not on the intended-differences list. Full run output:
`C:\Users\seela\AppData\Local\Temp\claude\s\011242046944\scratchpad\phase99c-gate-run.txt`.

| Form | Result |
|---|---|
| Equipment Register | Frame, footer, logo and table start (y54) all match. One unlisted item, see 3.2. |
| Equipment Usage Log | Frame, title, summary, stats, lines and table start (y86) all match (C1 colours and the centre join as intended). One unlisted item, see 3.2. |
| Equipment Control Record | **Does not match** from section 1's fifth row on — see 3.1. |

### 3.1 The error in the prompt: section 1 of the Control Record has FIVE rows, not four

Task 2 c) gives section 1 the row tops "66 73 80 87" (four rows). Today's code (`equipmentExportService.ts`
:327-333) draws five rows in section 1: Equipment Name, Manufacturer, Serial Number, Capacity, **Usage Criteria**.
Task 2 itself names Usage Criteria ("Usage Criteria and Authorized Users have no right-hand field") but gives it no
row top. So every figure after it is 7 mm too high. Measured today (gate run) against Task 2:

| Item | Task 2 | Today |
|---|---|---|
| Usage Criteria row (top) | — (missing) | 94 (label/value b98.5, row line y101) |
| "2. LOCATION & CUSTODIANSHIP" | b101, line y103 | b108, line y110 |
| Section 2 row tops | 106 113 120 | 113 120 127 |
| "3. CALIBRATION INFORMATION" | b134, line y136 | b141, line y143 |
| Section 3 row tops | 139 146 153 | 146 153 160 |
| "4. CALIBRATION HISTORY" | b167, line y169 | b174, line y176 |
| History table start | y172 | y179 |

Everything above (frame, title b44, ID line b49, line y51, heading 1 b61, rows 66-87) matches. Notes ("5. NOTES" b240)
and signatures are a fixed place by intention and were compared without y.

If the planner keeps today's positions, the corrected figures would be: section 1 tops 66 73 80 87 94; heading 2 b108;
rows 113 120 127; heading 3 b141; rows 146 153 160; heading 4 b174; history table y179, height to y233 (54 mm
instead of 61 mm). That is a proposal only — not applied.

### 3.2 Not on the intended list, but invisible

Register and Usage Log draw a white filled rectangle x0 y198, 297 x 12 mm (`rect(0, H-12, W, 12, 'F')`,
:537-538 and :767-768) to erase the first footer before writing it again with the real page count. Nothing shows
on the page; a template has no reason to copy it. Listed so the planner can rule it out.

### 3.3 Noticed, not a gate item

- Today the left column starts at x40 only when a logo loads; without a logo the company text starts at x17
  (`lx = margin + 3`, :133). Task 2 fixes it at x40 whatever the logo. Not on the intended list.
- Task 3 asks for ONE batch, while the imported `ScriptDb` has no batch (as the prompt says): the new script needs
  its own db type with `batch()`. Not a contradiction, just a note for the next run.

## 4. Files touched

| File | Why |
|---|---|
| `src/services/__tests__/phase99cEquipmentTemplates.test.ts` (new) | Task 1 gate. **It is red on purpose** (3 failed: the Control Record list in 3.1 and the white rectangle in 3.2) until the planner corrects Task 2. While it is red, `npm test` — and so the hosting predeploy — fails. |
| `docs/PHASE_99C_RESULT.md` (new) | This report. |

Not touched: `scripts/createEquipmentPdfTemplates.ts` (not created), `package.json`, any renderer, Builder,
Equipment page, `equipmentExportService.ts`, `firestore.rules`, any existing test. Firestore was not accessed.

## 5. Final checks

Not run: the phase stopped at Task 1. Only the new gate file was run (`npx vitest run
src/services/__tests__/phase99cEquipmentTemplates.test.ts`: 1 file, 3 tests, 3 failed — the expected gate failures).

## 6. What the planner must rule

1. The Control Record figures from Usage Criteria on: today's positions (3.1, +7 mm), or something else.
2. The invisible white rectangle (3.2): confirm it is not to be reproduced.
3. Optional: the x40 left column when no logo is set (3.3).

## 7. ถึงเจ้าของ (OWNER STEPS)

งานนี้หยุดที่ขั้นตรวจ (Task 1) ยังไม่มีสคริปต์ให้รัน ไม่ต้องทำอะไรกับ Firestore
กรุณาส่งข้อความทั้งหมดของรายงานนี้ (หรือไฟล์ `docs/PHASE_99C_RESULT.md`) ให้ผู้วางแผน
ระหว่างรอ ไฟล์ทดสอบใหม่ `phase99cEquipmentTemplates.test.ts` จะไม่ผ่าน (ตั้งใจ) จึงยังไม่ควร deploy hosting
