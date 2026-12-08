# Phase 93 series status — opened 2026-12-07

Series: Jobs page "Overview" tab — a job dashboard (jobs by status, per staff, per month, per customer, items per
equipment type).
**Planner: read `docs/reference/PROJECT_INSTRUCTION.md` first and follow it exactly.**

| Phase | Work | State |
|---|---|---|
| 93 | Overview tab on the Jobs page: pure stats module + tests, view component + test, tab switch in JobsPage.tsx | PROMPT written 2026-12-07 — `docs/PHASE_93_PROMPT_JOB_DASHBOARD.md` |

2026-12-07 (93 INTERROGATE, planner chat). Owner rulings: tab switch on the Jobs page; sections = status, staff,
month, customer, items per equipment type (types come from data); Void + Superseded not counted; staff section
visible to everyone with Jobs access; plain CSS bars, no new dependency; month = received date (stored as startDate).
Finding: Job.completedDate is never written by src/, functions/src or scripts/ — so no TAT now; the existing
Staff Performance on-time % reads the same empty field (unverified against live data). Owner ruling: TAT dropped
from 93; a later phase records the completion date when a job is set to Completed.
Blocker: Phase 92 is still open (RESULT says NOT DONE). Phase 93 must not run until Phase 92 is closed — the prompt's
pre-work gate stops otherwise.
Next step: close Phase 92 in its planner chat; then the owner runs the 93 prompt in Claude Code (Opus 5.5 · High)
and brings docs/PHASE_93_RESULT.md back to a planner chat for VERIFY.
Later (not scheduled): record completedDate when a job is set to Completed, then add TAT to the Overview and
re-check Staff Performance on-time %.

2026-12-07 21:10 (93 VERIFY, planner chat): RESULT read — BUILT, 339 / 6217 / 0 failed, tsc 0, build 0. Owner's live
check: "Items per equipment type" UTM 19 / Crosshead Speed 7 / Crosshead Displacement 5 / Extensometer 1 / Type not set
116 — UTM number not true. Cause (code): the stats group by equipmentTypeId only; only JobModal stores the id, so
request-converted and older items carry the name alone (record creation already falls back to an exact active-name
match — calibrationRecordService.ts:1577-1590). Planner's prompt missed that fallback. Owner rulings: show items AND
unique instruments (customer + serial); fall back by exact active name like record creation; unmatched names get
their own "(name only)" row.
| 93 correction | name fallback + unique instruments + "(name only)" rows | PROMPT written 2026-12-07 — `docs/PHASE_93_CORRECTION_EQUIPMENT_TYPE.md` |
Next step: owner runs the correction in Claude Code (Opus 5.5 · High), brings docs/PHASE_93_CORRECTION_RESULT.md back
for VERIFY; then the planner Chrome check on the Overview.

2026-12-07 22:30 (93 correction VERIFY, planner chat): CORRECTION_RESULT read — gate passed; 339 files / 6222 tests /
0 failed, tsc 0, build 0; only the 5 Phase 93 files changed (planner md5 on disk = RESULT section 7); existing Phase 93
test edits listed with reasons (fixture name '' + new fields), none weakened. HEAD f158219, Phase 92 + 93 uncommitted.
Planner Chrome check (dev server, read-only, tab closed): Overview — Jobs counted 50, Instrument items 148, Unique
instruments 61, Void/Superseded 0; status 0/0/1/48/1 = 50; months 48 + No received date 2 = 50; equipment types:
Universal Testing Machine 93 items / 54 instruments, UTM - Crosshead Speed 28/27, UTM - Crosshead Displacement 23/23,
Compression Testing Machine 2/1, Extensometer 1/1, "Pendulum Impact Testing Machine (name only)" 1/1 — sum 148,
no "Type not set" row. Jobs tab: List view, "All jobs (50)", item counts of the 50 rows sum to 148.
Seen, not fixed (data, outside this phase): a staff row shows a raw uid (xBSZKEo…, 1 job) that matches no user;
"Pendulum Impact Testing Machine" has no active type of that exact name; Job ID SCS-CAL-26037 appears on two jobs.
Phase 93 CLOSED 2026-12-07. Prompt, RESULT, correction and correction RESULT moved to docs/completed/ (md5 equal).
Next step: none open. Owner commits Phase 92 + 93 when he chooses. Later (not scheduled): record completedDate when a
job is set to Completed, then TAT on the Overview.
