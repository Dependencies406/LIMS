# Phase 81C correction — Glossary: "At most one per version"

## Model and effort
**Claude Sonnet 5.5 · Effort: Medium**
One word-level edit in one docs file, fully specified, with the md5 before and after given. Nothing to design. Stop if
the md5 before or after does not match.

## Context for a fresh session
Phase 81C (`docs/PHASE_81C_RESULT.md`, "Errors found" 3) changed ADR-022 D1 to "has at most one Template
Verification" on the owner's instruction (ruling V169): a version whose changes are only Cosmetic is covered by the
earlier approved Template Verification and has no record of its own (ADR-022 D12). The glossary entry "Template
Verification" still says "One per version" (`docs/reference/DATA_MGMT_MODULE_GLOSSARY.md:231`). Owner ruling: change it
to "At most one per version".

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1
  - docs/PHASE_81C_CORRECTION_GLOSSARY.md — this file
  - docs/reference/DATA_MGMT_MODULE_GLOSSARY.md lines 228-234 only
Read nothing else.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    git status --short -- . ":(exclude)docs" | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup. Expected: branch feature/trace-ui at f78d7d6;
`git status --short` 94 lines; outside docs/ 55. Two worktrees: the main folder and
C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b. Do not touch the second.

## BASELINE — not run
Docs only. No vitest, tsc or build. Say so in the RESULT.

## Task 1 — Gate
md5 (Get-FileHash -Algorithm MD5) of docs/reference/DATA_MGMT_MODULE_GLOSSARY.md must be
29a04a0f466f9176445229350823ad16, and the text "One per version" must occur exactly once in it (line 231).
Otherwise STOP.

## Task 2 — The edit
In line 231 replace "One per version, stored at" with "At most one per version, stored at". Change nothing else; keep
LF line endings, UTF-8, no BOM.

## Task 3 — Final checks
    Get-FileHash -Algorithm MD5 docs\reference\DATA_MGMT_MODULE_GLOSSARY.md   (expected f2c5a57b1595b630f778837ec2db1efb)
    git status --short | Measure-Object -Line                                 (expected 95: 94 + the RESULT)
    git status --short -- . ":(exclude)docs" | Measure-Object -Line           (must be 55)
Line count (352), CR count (0).

## Task 4 — Report
Write docs/PHASE_81C_CORRECTION_RESULT.md: pre-work output with HEAD and both counts; why no tests / build; md5
before and after; line 231 before -> after; Task 3 output; anything in this prompt you found wrong.

## Constraints
  - Touch ONLY docs/reference/DATA_MGMT_MODULE_GLOSSARY.md (line 231) and docs/PHASE_81C_CORRECTION_RESULT.md (new).
  - Delete nothing. No git add / commit / stash / mv. No deploy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it. Assume this prompt contains an error
    and find it.
```

## Done when
Planner VERIFY passes: the RESULT shows the pre-work, md5 before 29a04a0f466f9176445229350823ad16 and after
f2c5a57b1595b630f778837ec2db1efb, and nothing outside docs/ changed. Then the owner closes 81C. No deploy (V168), no
commit (owner's own timing).
