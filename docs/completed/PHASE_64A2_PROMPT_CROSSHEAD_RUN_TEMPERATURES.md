# Phase 64A2 — Crosshead temperature per run (3 runs per direction), certificate line as Force

## Model and effort
**Claude Opus 5.5 · Effort: High**
No application code: two template files, one existing test adjusted under an owner ruling, one small new test.
The hard part is the ENV sentence on the certificate: a wrong round index or a wrong rounding prints a wrong
temperature without any error. That is a silent certificate error, so High, not Sonnet.
STOP (do not work around) if the Force-style mean ± half-spread cannot be written for Crosshead with what a
report-text placeholder `{…}` already supports, or if any test outside the two named test files fails.

## Context for a fresh session
- Status: `docs/PHASE_64A_STATUS.md` (row 64A2). Spec: `docs/CROSSHEAD_E2309_SPEC.md` §1, §7 and §9, already
  updated by the planner for this phase. Previous RESULT: `docs/completed/PHASE_64A_RESULT.md`.
- Crosshead recorder template `src/services/__tests__/fixtures/crossheadE2309Template.ts` (13,785 B, 2026-10-24):
  environment rounds block :85-93 — 4 rounds (1 Ascending start, 2 Ascending end, 3 Descending start,
  4 Descending end), requiredWhen ['ASC'] / ['DES']; `roundCount: 4` :257; `environmentRounds` :272.
  No formula in this file reads `ENV_TEMP_*` (u_temp was removed, spec §5) — checked by grep, re-check it.
- Crosshead certificate template `src/services/__tests__/fixtures/crossheadE2309CertificateTemplate.ts`
  (3,237 B, 2026-10-26): `mean(start, end)` :29-30 (two rounds); ENV block :44-49, fixed text "± 2 °C".
- The Force pattern to copy: `src/services/__tests__/fixtures/forceIso7500Template.ts` rounds :86-102 (labels
  "Tension Run 1 start" … "Run 3 end"), `roundCount: 16` :253; `src/services/__tests__/fixtures/
  forceIso7500CertificateTemplate.ts` `R`/`rounds`/`byDirection`/`mean`/`halfSpread` :53-63, ENV :105-108.
- Test that changes: `src/services/__tests__/phase64aCrossheadCertificateText.test.ts` (17,297 B): header list
  :10-12 and table :33-34; `ENV` helper :63; characters check :154-163; `Variation.temperatures`/`leaveOut`
  :109-112; `environment()` :119-124; case b :206-235, c :237-250, d :252-265; owner check :342-360.
- Tests that must NOT change and must still pass: `phase63CrossheadTemplate.test.ts` (ENVIRONMENT :81, 4 rounds),
  `phase63aReportUnit.test.ts` (ENVIRONMENT, 4 rounds), `src/pages/__tests__/phase63aReportUnitBox.test.tsx`.
  They pass rounds 1–4 only; the Crosshead calculation reads no temperature, so they should be unaffected.

Owner rulings (2026-10-26, this planning session):
  1. Crosshead has 3 runs per direction, NO reverse run (no Run 3′ and no checkbox for it).
  2. Certificate temperature as Force: "Temperature m ± v °C", m = mean of that direction's six rounds to 0.1 °C,
     v = the larger distance from m to the highest or lowest of those rounds, to 0.1 °C. Replaces "± 2 °C".
  3. In phase64aCrossheadCertificateText.test.ts ONLY the temperature inputs, the round lists, the ENV helper and
     the ENV expectations (with the describe/it titles and comments that name them) may change. Nothing else in
     that file, and no other existing test.

The problem: technicians record Crosshead temperature only at the start and end of each direction; the lab wants
start and end of each of the 3 runs, as Force, and the certificate line to follow Force.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_64A2_PROMPT_CROSSHEAD_RUN_TEMPERATURES.md — this file
  - src/services/__tests__/fixtures/crossheadE2309Template.ts :80-95 and :250-280 — what you change
  - src/services/__tests__/fixtures/crossheadE2309CertificateTemplate.ts — what you change
  - src/services/__tests__/fixtures/forceIso7500Template.ts :84-103 — label pattern
  - src/services/__tests__/fixtures/forceIso7500CertificateTemplate.ts :50-64 and :104-109 — ENV pattern
  - src/services/__tests__/phase64aCrossheadCertificateText.test.ts — the test you adjust
Do not survey anything else. Work only in the local folder C:\Users\seela\Desktop\LIMS-New; never GitHub or a
cloud copy.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui. Uncommitted work is normal; do not commit, do not ask the owner to commit.
Baseline: `npx vitest run --testTimeout=30000` (not `npm test`, it writes test-results/). Status file says
244 files / 4157 tests. Run the suite, tsc and build one after another, never at the same time.

## Task 1 — the gate (nothing else starts until this is reported)
  a. grep `ENV_TEMP` in crossheadE2309Template.ts: report every hit. Expected: none. If any formula there reads a
     temperature, STOP and report (the round renumbering would change a calculation).
  b. Create src/services/__tests__/phase64a2CrossheadRunTemperatures.test.ts (Task 4) FIRST and make the
     Task 3 edits to the 64A test FIRST. Run both: they must fail against the unchanged templates. Report the
     failing output, then do Task 2 and make them pass.

## Task 2 — the two template files
crossheadE2309Template.ts:
  - CROSSHEAD_ENVIRONMENT_ROUNDS becomes 12 entries, round i+1 = entry i:
      1 'Ascending Run 1 start'   2 'Ascending Run 1 end'   3 'Ascending Run 2 start'
      4 'Ascending Run 2 end'     5 'Ascending Run 3 start' 6 'Ascending Run 3 end'     requiredWhen ['ASC']
      7 'Descending Run 1 start'  8 'Descending Run 1 end'  9 'Descending Run 2 start'
     10 'Descending Run 2 end'   11 'Descending Run 3 start' 12 'Descending Run 3 end'  requiredWhen ['DES']
  - roundCount: 12. Update the two comments that say 4 rounds / start and end per direction (:85, :87).
  - Nothing else in the file changes.
crossheadE2309CertificateTemplate.ts:
  - ENV text: `{DIR_NAME}: Temperature {FIXED(<m>, 1)} ± {FIXED(<v>, 1)} °C`, branching on DIR_IS_AS so the other
    direction's rounds are never read: AS = rounds 1-6, DS = rounds 7-12.
    m = ROUND(AVERAGE(the six rounds), 1); v = ROUND(MAX(MAX(six) - m, m - MIN(six)), 1) — the Force
    `mean`/`halfSpread` helpers (forceIso7500CertificateTemplate.ts :53-63) without the REC_REV branch.
  - Replace the `mean` helper and its comment (:29-30) and the "± 2 °C is the lab's own stability criterion"
    comment (:47). Keep ± and ° as String.fromCharCode (PLUS_MINUS, DEGREE). Nothing else in the file changes.

## Task 3 — adjust phase64aCrossheadCertificateText.test.ts (owner ruling 3: temperature parts only)
  - ENV helper :63 takes (name, mean, spread): `${name}: Temperature ${mean} ± ${spread} °C`.
  - Variation.temperatures: 12 values (rounds 1-12); default all 26.4. Update the :109 comment.
  - Characters check :156/:160: use ENV('Ascending', '26.4', '0.0'); the :156 substring becomes
    ` 26.4 ± 0.0 °C`.
  - b: ENV AS "Ascending: Temperature 26.4 ± 0.0 °C", DS "Descending: Temperature 26.4 ± 0.0 °C";
    title "rounds 1-12 = 26.4 °C".
  - c: temperatures AS rounds 1-6 = 26.4, 26.5, 26.4, 26.5, 26.4, 26.5; DS rounds 7-12 = 25.0, 25.1, 25.1, 25.2,
    25.2, 25.6. First assert the raw mean the template will round: (26.4+26.5+26.4+26.5+26.4+26.5)/6 is 26.45
    in JS (summed left to right). Then
      AS "Ascending: Temperature 26.5 ± 0.1 °C"   (26.45 half away from zero → 26.5; m − min = 0.1 is the larger)
      DS "Descending: Temperature 25.2 ± 0.4 °C"  (mean 25.2; max − m = 0.4 is the larger)
    If AVERAGE in the engine does not give 26.45 for the AS rounds, STOP and report the value it gives.
  - d: only ASC ticked, leaveOut rounds 7-12 → ENV "Ascending: Temperature 26.4 ± 0.0 °C"; only DES ticked,
    leaveOut rounds 1-6 → "Descending: Temperature 26.4 ± 0.0 °C". Titles name the new round numbers.
  - Owner check :342-360: rounds 1-6 = 26.4, 26.5, 26.4, 26.5, 26.4, 26.5, rounds 7-12 not typed (leaveOut);
    ENV "Ascending: Temperature 26.5 ± 0.1 °C"; title and comment say rounds 1-6 / 7-12.
  - Header list :10-12 and the D26 table row :33-34: the new rounds and the new example sentence.
  - Nothing else in this file changes (cases a, e, f, g, h, the harness, STANDARDS, SPEC_INPUTS, rowsOf).

## Task 4 — new test phase64a2CrossheadRunTemperatures.test.ts
  a. CROSSHEAD_TEMPLATE.roundCount is 12 and CROSSHEAD_TEMPLATE.environmentRounds equals exactly the 12
     { label, requiredWhen } entries of Task 2, in order.
  b. verifyTemplate(CROSSHEAD_TEMPLATE) and verifyTemplate(CROSSHEAD_CERT_TEMPLATE) are both [].
  c. No Run 3′: no label contains "3′" (\u2032) and no record input id is REV.
No harness copy needed; imports only the two fixtures and verifyTemplate.

## Task 5 — owner steps (write them in the RESULT in Thai, do NOT run --apply)
  1. In LIMS: delete the draft "Crosshead Displacement ASTM E2309" (Settings → Recorder Templates) — his own step.
  2. npm.cmd run import:template -- --file src/services/__tests__/fixtures/crossheadE2309CertificateTemplate.ts
       --export CROSSHEAD_CERT_TEMPLATE --equipment-type "UTM-Crosshead Displacement" --by <his email>
     report only (state the lines he must see, including the round count), then the same with --apply.
  3. Open the draft → Test Data: Job item Resolution 0.01, Unit mm; tick Ascending; type the 25 mm and 50 mm rows
     of the 64A owner check; type the six Ascending temperatures 26.4, 26.5, 26.4, 26.5, 26.4, 26.5. State what he
     sees in the temperature block (12 boxes, their labels, which ones are disabled/grey while only Ascending is
     ticked — read the Test Data code for this, do not guess), then "Show certificate text": ENV
     "Ascending: Temperature 26.5 ± 0.1 °C", the other five sentences as in the 64A owner check, no red
     [unresolved]. Do NOT publish.

## Task 6 — Report
Write docs/PHASE_64A2_RESULT.md: pre-work output; Task 1 grep and failing-first output; test counts before/after
(files and tests); the full new ENV text as built (printed from the template, not hand-copied); the 12 round
labels; the diff of phase64aCrossheadCertificateText.test.ts (to show only temperature parts changed); git status
before/after (only the two fixtures, the 64A test, the new test, this RESULT); a scratch-tsconfig type check of the
four test/fixture files (outside the repo, as PHASE_64A_RESULT did); `npm.cmd run build` exit code; Task 5 steps;
anything in this prompt that proved wrong.

## Constraints
  - Touch ONLY: crossheadE2309Template.ts, crossheadE2309CertificateTemplate.ts,
    phase64aCrossheadCertificateText.test.ts (temperature parts only, owner ruling 3), the new
    phase64a2CrossheadRunTemperatures.test.ts, and docs/PHASE_64A2_RESULT.md. Anything else, stop and ask.
  - Do NOT modify any other existing test (phase63CrossheadTemplate.test.ts, phase63aReportUnit.test.ts and
    phase63aReportUnitBox.test.tsx included). If one fails, STOP and report — do not edit it.
  - Do NOT touch any Force file, scripts/, app code under src/ outside the files above, firestore.rules,
    package.json, or any docs file other than the RESULT.
  - Do NOT add a Run 3′, a temperature warning, columns, summary fields or number formats.
  - Do NOT add dependencies. Do NOT run the import. Do NOT publish. Do NOT commit.
  - Do NOT change formula-engine or PDF code to make the sentence work — stop and report instead.
  - If a stated fact in this prompt turns out to be wrong (a line anchor, an expected string you can prove
    differs from the rule given, a variable name), STOP and report it. Assume this prompt contains an error and
    find it.
```

## Done when
`docs/PHASE_64A2_RESULT.md` shows: both tests green with every ENV string of Task 3 equal; 244 → 245 test files,
every other test unchanged and passing; build exit 0; git status = the four named src files + the RESULT. Then the
owner deletes the old draft, imports the new one, sees 12 temperature boxes in Test Data (Run 1–3 start/end per
direction) and "Ascending: Temperature 26.5 ± 0.1 °C" in "Show certificate text" with no [unresolved].
