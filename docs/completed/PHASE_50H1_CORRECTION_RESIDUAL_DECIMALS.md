# Phase 50H1 correction — residual force printed at the resolution converted to the reporting unit

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
One block text, the test lines that assert it, and one new test case. Fully specified; High because a wrong
number of decimals is silent on a certificate.
STOP if `UUC_TO_N` or `REPORT_TO_N` is not available inside `{…}` of a text block, or if the golden result is not
exactly "0.02333 kN".

## Context for a fresh session
- `docs/PHASE_50H1_PROMPT_FORCE_CERTIFICATE_TEXT.md` and `docs/PHASE_50H1_RESULT.md` (§8 point 4 found the error).
- The planner's 50H1 rule "reporting unit, decimals of r" applied r's decimals in N (0.01 N → 2) to a value in kN,
  so the line printed "0.02 kN", 1000× coarser than the machine's resolution. Owner ruling 2026-10-19: decimals follow
  r converted to the reporting unit, the same rule as the Lower Limit (0.01 N = 0.00001 kN → 5 decimals → "0.02333 kN").
- RESID block text: `src/services/__tests__/fixtures/forceIso7500CertificateTemplate.ts:128-129`.
- Test lines asserting the old value: `src/services/__tests__/phase50h1ForceCertificateText.test.ts:32` (header
  table), `:74` (`const RESID`), `:387` (section g). The owner approves editing exactly these lines of this test
  (it is the 50H1 test, not an older one).
- `UUC_TO_N` is set in `src/services/recordEnvironment.ts:160`; `REPORT_TO_N` is in the same env (the LLV summary field
  of the Force template reads both).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1
  - docs/PHASE_50H1_CORRECTION_RESIDUAL_DECIMALS.md — this file
  - src/services/__tests__/fixtures/forceIso7500CertificateTemplate.ts :120-135
  - src/services/__tests__/phase50h1ForceCertificateText.test.ts (whole file, it is yours from 50H1)
Do not survey anything else. Local folder C:\Users\seela\Desktop\LIMS-New only; never GitHub or a cloud copy.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup. Expected branch: feature/trace-ui.
Baseline: npm.cmd test (expected 203 files / 3554 tests). Do not commit.

## Task 1 — the gate: change the test first
In phase50h1ForceCertificateText.test.ts (locate by content, report the line numbers you find):
  - :74  RESID becomes 'Residual force after unloading (mean of machine readings) = 0.02333 kN'
  - :387 the same string
  - :32  the header table cell becomes "(mean of machine readings) = 0.02333 kN", note "decimals of r in kN"
  - add ONE new case (describe "h. UUC unit kN"): golden data but uucUnit 'kN' and UUC_UNIT 'kN' →
      RES   "Machine Resolution, r:   0.01 kN"
      LLV   "The Lower Limit of Verification = r × 100 = 1 kN for class 2"
      RESID "Residual force after unloading (mean of machine readings) = 0.02 kN"
    (these three equal the Excel's A76 / A77 cell text and A152's value). Assert only these three plus no unresolved.
Run the file: the RESID assertions must FAIL against the old block.

## Task 2 — the block
forceIso7500CertificateTemplate.ts RESID: replace `DECIMALS(UUC_RES)` with
`DECIMALS(UUC_RES * UUC_TO_N / REPORT_TO_N)`. Nothing else in the file changes. Run the file: all pass.
If "h" gives a value other than the three strings above (e.g. "1.0 kN" from floating point), STOP and report.

## Task 3 — Report
Write docs/PHASE_50H1_CORRECTION_RESULT.md: pre-work; the failing run; the passing run; full npm.cmd test before/after
(files/tests); the exact diff of the two files (before/after copies, since fixtures/ is untracked); the new RESID
block text on ONE line for the owner to paste; git status (only these two files + the RESULT changed).

## Constraints
  - Touch ONLY: the RESID block in forceIso7500CertificateTemplate.ts, the named lines plus the one new case in
    phase50h1ForceCertificateText.test.ts, and docs/PHASE_50H1_CORRECTION_RESULT.md.
  - Do NOT modify any other test or source file. Do NOT add dependencies. Do NOT run any import. Do NOT commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it. Assume this prompt contains an error
    and find it.
```

## Done when
The RESULT shows the RESID assertions failing first, then everything green (203 files, 3555 tests or more — one new
case at least), and one line of RESID text. The owner then opens "Force ISO 7500-1 Rev.2" in the builder, replaces
the RESID block text with that line, Publishes, and in Test Data → "Show certificate text" sees the residual line
with the decimals of the resolution.
