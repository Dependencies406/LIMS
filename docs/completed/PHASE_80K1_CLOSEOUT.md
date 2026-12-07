# Phase 80K1 — close-out note for the planner

Owner, 2026-11-25 14:44. Verified in the Cowork session against the working tree.

1. VERIFY: RESULT checked against the working tree. 62 status lines as expected;
   28 deleted files (17,528 lines) = the list; the report's diff matches git diff
   of the 15 edited files line for line; documentSize.ts and the fixture types
   are byte-identical to HEAD; CRLF kept (942/942); 1c search: no hit; dist
   checks pass; the Builder loads templateVerificationService by import() only.
   Test/tsc/build counts were not re-run by the verifier (from the RESULT only).
2. Owner dev check (Done-when 2): all three looks pass.
3. Deploy (Done-when 3): DEFERRED by the owner to the final phase, with the risks
   accepted:
   - until then the live site still has the old Validation page, the Part of
     work select, and the OLD reset guard (signed old records only);
     owner: no Reset Version on the live site until the deploy;
   - order: hosting must be deployed before or together with the 80K2
     rules/indexes change, never after it.
   Not committed yet (owner's choice).
4. V133 cannot be done: Reset Version on Force was refused with
   "Cannot reset — 21 record(s) reference this template." (record-count guard;
   nothing written; Force stays v2). Planner: please issue a ruling to replace
   V133.
5. Follow-up: phase80i1TemplateVerificationPage.test.tsx :326-329 still passes,
   but its title "stays admin-only" is stale (/validation now hits the * route).
