# Phase 48G correction — Duplicate needs Create too (owner decision P5)

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
This is a two-line source change plus updates to 48G's own new tests. It is fully
specified. The only risk is in the rules file, so change exactly the one `allow create`
line.

## Context for a fresh session
`docs/PHASE_48G_RESULT.md` (second run) built 48G. The owner deployed it and checks
(a)–(e) passed.

**What was missed:**
- The owner decided P5 in chat before the second run: "Duplicate is a create, so it needs
  BOTH Duplicate and Create. The Duplicate button shows only with both. The create rule
  checks `pdfTemplates.create` only."
- The prompt file that ran did not contain P5, so it was not built. As built today:
  - `firestore.rules` ~:789:
    `allow create: if request.auth != null && (callerHasPermission('pdfTemplates.create') || callerHasPermission('pdfTemplates.duplicate'));`
  - `src/components/PdfTemplateManagerModal.tsx`: `canDuplicate` (~:31) alone shows the
    Duplicate button (~:248, ~:259).

48G is not closed. Its new test files may therefore be updated to match P5. No test that
existed before 48G may be touched.

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_48G_CORRECTION_DUPLICATE_NEEDS_CREATE.md — this file
  - docs/PHASE_48G_RESULT.md
  - firestore.rules (the pdf_templates block only)
  - src/components/PdfTemplateManagerModal.tsx
  - src/components/__tests__/PdfTemplateManagerModal.phase48g.test.tsx
  - src/services/__tests__/firestoreRulesPdfTemplates.phase48g.test.ts

## STOP GATE — FIRST, BEFORE ANYTHING ELSE
Run ONLY in Claude Code on the owner's PC, in C:\Users\seela\Desktop\LIMS-New. STOP,
change nothing, and reply "Wrong copy — run this in Claude Code on the PC folder
C:\Users\seela\Desktop\LIMS-New" if:
  - the working directory differs;
  - `git merge-base --is-ancestor 53d04b2 HEAD` fails;
  - docs/PHASE_48G_RESULT.md is missing.
NEVER suggest or run commit, push, pull, clone, stash, branch checkout/switch, `git rm`,
a move to a cloud session, or any deploy.

## MANDATORY PRE-WORK
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report full paths.

## Task 1 — Baseline
`npm test`: expect 134 files / 2467 tests, all passing. Else STOP.

## Task 2 — The change
  a. firestore.rules, pdf_templates block: the create line becomes exactly
     `allow create: if request.auth != null && callerHasPermission('pdfTemplates.create');`
     In the comment above it, replace "A duplicate is a create, so either box allows it."
     with "A duplicate is a create, so it needs pdfTemplates.create (owner decision P5)."
     Nothing else in the file changes.
  b. PdfTemplateManagerModal: the Duplicate button shows only when
     `canDuplicate && canCreate`. The footer condition uses the same expression for
     duplicate. Nothing else changes.

## Task 3 — 48G's own tests
Update ONLY these two 48G test files:
  - PdfTemplateManagerModal.phase48g.test.tsx:
    - Duplicate alone → no Duplicate button, no footer;
    - Duplicate + Create → Duplicate and Create buttons;
    - every other case unchanged.
  - firestoreRulesPdfTemplates.phase48g.test.ts:
    - the create line is the new exact text;
    - the block no longer contains `callerHasPermission('pdfTemplates.duplicate')`;
    - the other assertions are unchanged.
Run `npm test`, `npx tsc --noEmit`, `npm run build`. All clean, with the same test count.

## Task 4 — Report
Append to docs/PHASE_48G_RESULT.md a section "Correction (P5: Duplicate needs Create)"
containing:
  - the pre-work output;
  - the diff;
  - the counts;
  - owner steps:
    1. `npm run build` → `firebase deploy --only hosting`;
    2. `firebase deploy --only firestore:rules`;
    3. reload LIMS tabs;
  - owner checks:
    (f) a role with Duplicate but not Create → no Duplicate button;
    (g) a role with Duplicate and Create → Duplicate works on a THROWAWAY template;
    (h) as admin, check (a) again: create, edit, duplicate and delete a throwaway
        template.

## Constraints
  - Touch ONLY: firestore.rules (that one line and its comment),
    src/components/PdfTemplateManagerModal.tsx (the Duplicate condition), the two 48G test
    files named above, and docs/PHASE_48G_RESULT.md.
  - Do NOT modify any test that existed before Phase 48G.
  - Do NOT deploy, commit or push.
  - If anything in this file proves wrong, STOP and report it.
```

## Done when
Tests, tsc and the build are clean, only the named files changed, the owner has
redeployed hosting and rules, and checks (f)–(h) pass.
