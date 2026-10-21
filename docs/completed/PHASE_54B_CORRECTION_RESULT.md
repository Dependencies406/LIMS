# Phase 54B correction — Result: the version-reset refusal names the data record

**Done 2026-10-20.** Uncommitted, undeployed. **218 files / 3748 tests, all green; tsc 0.** No STOP.

New message (owner decision 2026-10-20):
`This template has been used for a certificate or data record, so its versions cannot be reset. Use Duplicate instead.`

---

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

| Check | Result |
|---|---|
| `git branch` | `* feature/trace-ui` |
| `git worktree list` | one worktree: `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]` |
| `git status` | 349 short-status lines, all earlier uncommitted work including Phase 54B; nothing unexpected |
| Dev server | PID 26232 `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (parent PID 4208 `npm run dev`). Nothing runs from LIMS-New-Backup. The other node processes are the PDF viewer MCP server |
| Baseline `npm.cmd test` | **218 files / 3748 tests**, all passed |
| Baseline `npx.cmd tsc --noEmit` | exit 0 |

---

## 2. Task 1 — Gate search

`grep -rn "used for a certificate" src scripts functions/src`:

```
src/components/__tests__/phase50g3PdfTemplateVersionReset.test.tsx:57:  'This template has been used for a certificate, so its versions cannot be reset. Use Duplicate instead.';
src/services/pdfTemplateService.ts:37:  'This template has been used for a certificate, so its versions cannot be reset. Use Duplicate instead.';
src/services/__tests__/phase50g3PdfTemplateVersionReset.test.ts:44:  'This template has been used for a certificate, so its versions cannot be reset. Use Duplicate instead.';
src/services/__tests__/phase54bDataRecordLayout.test.ts:339:    'This template has been used for a certificate, so its versions cannot be reset. Use Duplicate instead.';
```

These are exactly the four listed places, once each, so the gate passed. A wider search for `cannot be reset`, `RESET_REFUSED_USED`,
`USED_MESSAGE` and `for a certificate` found:
- the same four sentences;
- the places that use the constants: `pdfTemplateService.ts:339`, `phase50g3…test.ts:179,193`, `phase50g3…test.tsx:182,187` and `phase54b…test.ts:358,368`;
- two unrelated sentences, `builtinDocs.ts:336` ("…for a certificate summary.") and a 50D2B test title.

Nothing in `scripts/` or `functions/src` matched.

---

## 3. Lines changed (old → new)

Checked with `diff` against copies taken just before the edit. All four files are still LF (0 CR bytes).

| File | Line | Old | New |
|---|---|---|---|
| `src/services/pdfTemplateService.ts` | `:37` | `…has been used for a certificate, so its versions…` | `…has been used for a certificate or data record, so its versions…` |
| `src/services/__tests__/phase50g3PdfTemplateVersionReset.test.ts` | `:43` (new) | — | `// Phase 54B correction (owner decision 2026-10-20)` |
| | `:45` (was `:44`) | `…used for a certificate, so…` | `…used for a certificate or data record, so…` |
| `src/components/__tests__/phase50g3PdfTemplateVersionReset.test.tsx` | `:56` (new) | — | `// Phase 54B correction (owner decision 2026-10-20)` |
| | `:58` (was `:57`) | `…used for a certificate, so…` | `…used for a certificate or data record, so…` |
| `src/services/__tests__/phase54bDataRecordLayout.test.ts` | `:338` (new) | — | `  // Phase 54B correction (owner decision 2026-10-20)` |
| | `:340` (was `:339`) | `…used for a certificate, so…` | `…used for a certificate or data record, so…` |

Each sentence is otherwise character for character the same. After the edit, `grep "used for a certificate,"` over
`src`, `scripts` and `functions/src` finds nothing.

`RESET_REFUSED_USED` has **no doc comment**, so there was nothing to update. The `resetVersions` doc comment
(`pdfTemplateService.ts:322-327`) already says data-record events refuse too, "with the same message", which is still true.

---

## 4. Tests and tsc

| | Files | Tests | tsc |
|---|---|---|---|
| Before | 218 | 3748 (all passed) | 0 |
| After | 218 | 3748 (all passed) | 0 |

---

## 5. Prompt points found

1. **"The RESULT shows only the 4 lines changed"** can't be literally true. Task 2 also requires a comment in each test, so 7 lines changed: 4 sentence lines and 3 comment lines.
2. **"Update RESET_REFUSED_USED's doc comment"** — it has none (§3).
3. **"Mark 54B closed".** Done as instructed. But the 54B owner screen check (54B RESULT §11) was still pending when 54B was reported, and nothing in this session records it as done. So the status row says "Closed … on the correction prompt's instruction" and that the owner screen checks are not recorded as done. It does **not** say "owner screen check passed", as the 54A row does.

---

## 6. Housekeeping
- Moved into `docs/completed/`: `PHASE_54B_PROMPT_DATA_RECORD_PDF.md`, `PHASE_54B_RESULT.md`,
  `PHASE_54B_CORRECTION_RESET_MESSAGE.md` and this file.
- `docs/PHASE_54_STATUS.md`:
  - the 54B row now includes the correction, the close and the new file locations;
  - the 54C carry-over no longer lists the reset message;
  - the "four modules" test title is still open.

## 7. Owner check (after deploying hosting)
As Admin, go to PDF Templates and use **Reset versions** on a template already locked to a certificate or a data record. It must be refused with:
"This template has been used for a certificate or data record, so its versions cannot be reset. Use Duplicate instead."

(ภาษาไทย) หลัง deploy hosting: เข้าเป็น Admin → PDF Templates → กด **Reset versions** ที่ template ซึ่งเคยถูกล็อกกับใบรับรองหรือ data record แล้ว → ต้องถูกปฏิเสธด้วยข้อความ "…used for a certificate or data record, so its versions cannot be reset. Use Duplicate instead."
