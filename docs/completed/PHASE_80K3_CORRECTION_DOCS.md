# Phase 80K3 correction — notes, wording, and the Force version in use

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
Twelve exact text replacements in four docs, every old and new text given below and the resulting md5 of each file
computed in advance by the planner (the edits applied to copies outside the repo). Mechanical; the safeguard is the
md5. STOP on any old text that is not found exactly once, or any md5 that does not match: do not adjust the text to
make it fit.

## Context for a fresh session
Phase 80K3 (docs only) rewrote the documents for Template Verification: `docs/PHASE_80K3_PROMPT_DOCS.md`,
`docs/PHASE_80K3_RESULT.md` (planner VERIFY passed, 2026-11-25). Owner rulings after the VERIFY (series status file,
section "Owner rulings for 80K3"):
- V148: add the missing notes to ADR-018 (D4 not built; D7 names the retired record; Consequences) and fix the
  ambiguous wording "decimals set in the template set" (3 places).
- V149: the Force template version IN USE is verified by a Template Verification now; it is no longer grandfathered
  until its next version (ADR-018 D13). Calibration records committed before stand.
- V150: the "[To be decided by the laboratory]" markers of the QMS draft stay as they are.

Files and md5 (LF, no CR):

| File | md5 now (from the 80K3 RESULT) | lines now | md5 after this correction | lines after |
|---|---|---|---|---|
| `docs/adr/ADR-018-recorder-template-validation.md` | 1b166f2a2f8f203519cf6a2e04ad6eeb | 372 | f6a7d474b33a24135977750b8be89b73 | 391 |
| `docs/adr/ADR-022-template-verification.md` | 80efa530abf0aad35dbd945d41cd4615 | 270 | 1b52605020b7ff5a85d7c9d1ad620a04 | 275 |
| `docs/reference/DATA_MGMT_MODULE_GLOSSARY.md` | 7556d1edd5826a790fbe67d7fab633e7 | 343 | b72dc609fb73c6acb8f7fb11ef58ca13 | 343 |
| `docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md` | 5679e9929cb668cd2bf048ee8083c460 | 260 | 1b1058bd56ad2477caf9d4925c6b082f | 260 |

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 and RULE 9
  - docs/PHASE_80K3_CORRECTION_DOCS.md — this file; the edits are in the section "Edits" BELOW the prompt block
Do NOT read any other file. Do not re-read the four target files beyond what an edit needs.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup. Expected: feature/trace-ui at f78d7d6; two
worktrees (main and phase-75, do not touch the second); `git status --short` 77 lines (76 after 80K3 + this file).

## BASELINE — not run
Docs only: no vitest, tsc or build (PROJECT_INSTRUCTION "Checks"). Say so in the RESULT.

## Task 1 — Gate
Get-FileHash -Algorithm MD5 of the four files must equal the column "md5 now" of the table above. Any difference:
STOP and report.

## Task 2 — Apply the edits E1-E12
For each edit: the OLD text must occur exactly once in its file; replace it with the NEW text, byte for byte. The
text of each OLD / NEW is exactly what stands between its ~~~ lines (the ~~~ lines themselves are not part of it).
Keep LF line endings; no BOM; touch nothing else.

## Task 3 — Final checks
  - Get-FileHash -Algorithm MD5 of each file = the column "md5 after"; line count = "lines after"; CR count 0.
    Any difference: report it, do not "fix" it by hand.
  - git status --short | Measure-Object -Line   (expected 78: 77 + the RESULT)
  - git status --short -- . ":(exclude)docs"   (must equal the pre-work output)

## Task 4 — Report
Write docs/PHASE_80K3_CORRECTION_RESULT.md: pre-work output with HEAD; why no tests / build; Task 1 md5 table;
for each edit E1-E12: file, found once yes/no, applied yes/no; Task 3 output (md5 / lines / CR table, status
counts); anything in this prompt you found wrong.

## Constraints
  - Touch ONLY the four files in the table and the new RESULT. Delete nothing. No git add / commit / stash. No deploy.
  - No edit other than E1-E12; do not reflow text.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it. Assume this prompt contains an error
    and find it.
```

## Done when
1. Planner VERIFY passes (md5 of the four files = the table, only docs/ changed).
2. Owner reads `docs/adr/ADR-022-template-verification.md` and sections 4-8 of
   `docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md` (80K3 Done-when 2) and closes 80K3.
3. Planner updates the Project copy of `docs/reference/DATA_MGMT_MODULE_GLOSSARY.md`.
No deploy (V143). No commit.

## Edits

### E1 — `docs/adr/ADR-018-recorder-template-validation.md`
OLD:
~~~
version may be used whether or not a Template Verification exists); D13 (Force
grandfathered). D1, D2, D5, D6, D8 and D10-D13 carry a note dated 2026-11-25.
~~~
NEW:
~~~
version may be used whether or not a Template Verification exists). D13 is
superseded in part: the Force template version in use is verified (ADR-022 D12). D1,
D2, D4-D8, D10-D13, the Consequences and open question 1 carry a note dated
2026-11-25.
~~~

### E2 — `docs/adr/ADR-018-recorder-template-validation.md`
OLD:
~~~
cache path. Named here so their exclusion is a decision, not an oversight.

~~~
NEW:
~~~
cache path. Named here so their exclusion is a decision, not an oversight.

**Note 2026-11-25 (Phase 80K3):** Not built yet. Until it is, the printed text of the
certificate and the decimals set on the PDF template are not checked (ADR-022 D7, D11
and Open question 2).

~~~

### E3 — `docs/adr/ADR-018-recorder-template-validation.md`
OLD:
~~~
notice. This is a knowingly accepted risk, not an omission.

~~~
NEW:
~~~
notice. This is a knowingly accepted risk, not an omission.

**Note 2026-11-25 (Phase 80K3):** Stands. Where this decision says "Template
Validation Record" or "validation record", read "Template Verification" (ADR-022): a
template version may be used whether or not a Template Verification exists.

~~~

### E4 — `docs/adr/ADR-018-recorder-template-validation.md`
OLD:
~~~
**Note 2026-11-25 (Phase 80K3):** Stands. Force is not reset: a reset was refused
because calibration records reference the template, and a change to it is a new
published version (ADR-022 D12). The Superseded marking and badge named above are not
built yet (D8 note).
~~~
NEW:
~~~
**Note 2026-11-25 (Phase 80K3):** Superseded in part (owner ruling V149): the Force
template version in use is verified by a Template Verification (ADR-022 D12) instead
of waiting for the next version. Calibration records committed before stand. Force is
not reset: a reset was refused because calibration records reference the template,
and a change to it is a new published version. The Superseded marking and badge named
above are not built yet (D8 note).
~~~

### E5 — `docs/adr/ADR-018-recorder-template-validation.md`
OLD:
~~~
- D13 leaves a retrospective gap that does not close by itself.

~~~
NEW:
~~~
- D13 leaves a retrospective gap that does not close by itself.

**Note 2026-11-25 (Phase 80K3):** "Storage: validation records embed reference
cases" no longer applies (ADR-022 has no reference cases). D12 is superseded for Tier
2 (ADR-022 D8: two people), so the template tier now has an independent check; D7
stands, so the software still does not prevent use of an unverified version. D13: the
Force template version in use is now verified (ADR-022 D12); calibration records
committed before stand.

~~~

### E6 — `docs/adr/ADR-022-template-verification.md`
OLD:
~~~
D5, D6, D11, D12 for Tier 2.**
~~~
NEW:
~~~
D5, D6, D11, D12 for Tier 2, and D13 in part (the Force version in use is verified).**
~~~

### E7 — `docs/adr/ADR-022-template-verification.md`
OLD:
~~~
Verification exists); Force grandfathered (ADR-018 D13).
~~~
NEW:
~~~
Verification exists); calibration records committed under the Force template before
this process stand (ADR-018 D13), but the Force version in use is verified (D12).
~~~

### E8 — `docs/adr/ADR-022-template-verification.md`
OLD:
~~~
Record).

Source: V129, V136, V141;
~~~
NEW:
~~~
Record).

Force: the template version in use is verified by a Template Verification now, not
from its next version as ADR-018 D13 first said. Calibration records committed under
it before stand.

Source: V129, V136, V141, V149;
~~~

### E9 — `docs/adr/ADR-022-template-verification.md`
OLD:
~~~
The display decimals set in the template set are confirmed
~~~
NEW:
~~~
The display decimals that the template itself sets are confirmed
~~~

### E10 — `docs/reference/DATA_MGMT_MODULE_GLOSSARY.md`
OLD:
~~~
The display decimals of the template set are confirmed
~~~
NEW:
~~~
The display decimals that the template itself sets are confirmed
~~~

### E11 — `docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md`
OLD:
~~~
the number of decimal places that the
  template set shows.
~~~
NEW:
~~~
the number of decimal places that the
  template itself sets.
~~~

### E12 — `docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md`
OLD:
~~~
| 3 | The Recorder Template currently in use for force calibration (ISO 7500-1) was introduced before this procedure existed. It has no approved Template Verification [as of 2026-11-25 — laboratory to confirm]. It is grandfathered; verification applies from its next published version onward. It is not reset, because calibration records refer to it. | Accepted; open |
~~~
NEW:
~~~
| 3 | The Recorder Template version currently in use for force calibration (ISO 7500-1) was introduced before this procedure existed. Calibration records already committed under it stand. That version itself is to be verified by a Template Verification; it has no approved Template Verification yet [as of 2026-11-25 — laboratory to confirm]. It is not reset, because calibration records refer to it. | Open — verification of the version in use |
~~~
