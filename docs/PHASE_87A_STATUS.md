# Template validation series status — batched hosting deploy CLOSED 2026-11-29 (85A-87A, 81B, review / approve change live; V207 passed; not committed); 87A CLOSED 2026-11-28 (calculator photos in the HTML Verification Report, V204-V207; not deployed); 86B CLOSED 2026-11-27 (backup button Equipment Control, V199-V201; series 86 complete; not deployed); 86A CLOSED 2026-11-27 (backup buttons Customers & Instruments, Users & Roles, Service Requests, V194-V198; not deployed); 85B CLOSED 2026-11-27 (backup button Template Verifications + photos, V189-V193; not deployed); 85A CLOSED 2026-11-27 (backup buttons Templates + Calibration Records, V53 part 1; not deployed); 81C CLOSED 2026-11-26 (docs; with correction; series 81 CLOSED, not deployed V168); 81B CLOSED 2026-11-26 (Re-verification column on the list page); 81A CLOSED 2026-11-26 (template impact engine, with correction); 80I1 CLOSED 2026-11-20 (rules deployed); Phase 80D CLOSED 2026-11-12, owner hand check PASSED; 80E parked; verification redesign: 80F CLOSED 2026-11-16, 80G CLOSED 2026-11-18 (with correction); 80G2 CLOSED 2026-11-18; V4 report draft accepted; 80H CLOSED 2026-11-18 (storage, rules not deployed); 80H2 CLOSED 2026-11-19 (evidence photos, with correction); 80I2 CLOSED 2026-11-20 (with correction, V75); 80I2B CLOSED 2026-11-22 (V76-V85); 80I2C CLOSED 2026-11-22 (V86); 80I3 INTERROGATE: owner answered Q58-Q64 (V87-V93), 80I3 split in three (V88); 80I3 five statements agreed, prompt written; 80I3 CLOSED 2026-11-23 (CP confirmation section, V88-V90); 80I3B INTERROGATE opened 2026-11-23 (Q65-Q69, V94-V98); 80I3B CLOSED 2026-11-23 (review + Approve + approved view, V91-V98); 80I3C CLOSED 2026-11-23 (correction of an approved record, V99-V104; rules deployed); 80J INTERROGATE opened 2026-11-23 (Q76-Q81, V105-V111; split 80J1 / 80J2 / 80J3); 80J1 CLOSED 2026-11-23 (V112-V115); 80J2 INTERROGATE opened 2026-11-23 (Q82-Q85, V116-V119); five statements agreed; Q86 A (V120); 80J2 prompt written; 80J2 CLOSED 2026-11-23 (V116-V120; rules deployed, live = repo); 80J3 INTERROGATE opened 2026-11-23 (Q87-Q90 all A, V121-V124); five statements agreed; 80J3 prompt written; 80J3 planner VERIFY passed 2026-11-25 (V125: no download of the old records); committed f78d7d6; 80K planned (V126-V133, plan approved); next (new chat): 80J3 deploy retry + live check + close, then 80K1 five statements; 80J3 CLOSED 2026-11-25 (hosting deployed 13:32, owner live check passed; 80J series closed); 80K1 prompt written; 80K3 CLOSED 2026-11-25 (docs: ADR-022, ADR-018 notes, QMS draft 4-8, glossary, execution plan moved; with correction V148-V150); 80K series CLOSED 2026-11-26 (final deploy: hosting + rules, live = repo, not committed)

Series: build the Tier 2 part of ADR-018 (Reference Cases -> Validation Dossier -> Verification Report PDF), so that a
Recorder Template version has retained evidence for ISO/IEC 17025:2017 clauses 7.11.2 and 7.11.6.
Opened from a planning chat on 2026-11-11. This file was `PHASE_78_STATUS.md`, then `PHASE_79_STATUS.md`, then
`PHASE_79B_STATUS.md`, then `PHASE_79C_STATUS.md`, then `PHASE_79R_STATUS.md`, then `PHASE_79D_STATUS.md`, then `PHASE_80A_STATUS.md`, then `PHASE_80B_STATUS.md`, then `PHASE_80C_STATUS.md`, then `PHASE_80D_STATUS.md` (kept through 80I3C), then `PHASE_80J1_STATUS.md`, then `PHASE_80J2_STATUS.md`, `PHASE_80J3_STATUS.md`, `PHASE_80K1_STATUS.md`, `PHASE_80K2_STATUS.md`, `PHASE_80K3_STATUS.md`, `PHASE_80K4_STATUS.md`, `PHASE_81A_STATUS.md`, `PHASE_81B_STATUS.md`, ..., `PHASE_86B_STATUS.md`; renamed after each phase closed.
79A, 79B, 79C, 79R, 79D, 80A, 80B, 80C and 80D prompts and RESULTs are in `docs/completed/` (79C, 79R, 79D, 80A, 80B, 80C and 80D moved by the planner, 2026-11-12).
**Next step (2026-11-29 15:3x, deploy closed):** batched hosting deploy done and live-checked (section "Batched hosting deploy"). Next (each in a NEW chat, owner picks): record -> certificate transfer check (V202); AI-entered hand values (V203); docs fix QMS 5.4 + glossary :280 for the 2026-11-27 confirmation rule; the test-file type check (V187); the open backup items (86A / 86B). **Next step (2026-11-28 08:4x, closure):** 87A CLOSED by the owner ("ใช้เวลาไม่นานมาก ... ปิดเฟสนี้ได้เลย", 2026-11-28 08:40): on the dev server the Force v2 report was built and downloaded in a short time (not timed). Done-when 2b-2c (photos readable under Evidence, print preview size / page breaks) were not reported item by item; the owner closed the phase. Planner moved the 87A prompt and RESULT to `docs/completed/` (mv in the same drive; md5 after = before: prompt 63c587fed3c8329e30ce0c981d40035c, RESULT b78a163f747f087875cfd02cd71743f1); this file renamed from `PHASE_86B_STATUS.md`. Not deployed (V143), not committed; no rules change. OPEN for the batched hosting deploy (V207): download of the evidence photos from the deployed origin (Storage CORS; `cors.json` allows GET from "*", applied to the bucket UNVERIFIED), together with the 85B / 86 backup buttons. Next (each in a NEW chat, owner picks): record -> certificate transfer check (V202); AI-entered hand values (V203, docs + app first); the test-file type check (V187); the batched hosting deploy; the open backup items (86A / 86B). **Earlier (2026-11-27 22:2x, 87A VERIFY):** 87A planner VERIFY PASSED (section "Phase 87A — planner VERIFY"). Waiting for the owner: Done-when 2a-2c on the dev server (steps given in the chat); then the owner closes 87A; then the planner moves the 87A prompt and RESULT to `docs/completed/` and renames this file `PHASE_87A_STATUS.md`. Not deployed (V143, V207), not committed. **Earlier (21:4x, 87A):** 87A (calculator photos in the HTML Verification Report) INTERROGATE in the chat "เริ่มเฟส 87A". Planner pre-work (read only, GIT_OPTIONAL_LOCKS=0): `feature/trace-ui` f78d7d6, `git status --short` 127, worktrees main + phase-75 (prunable in the planner shell), no lock file; dev server folder not visible from the planner shell. Owner ruled V204-V207 (choices, section "Owner rulings for 87A"); owner agreed the five statements and the planner choices (choice). The handoff file of the previous chat (`docs/PHASE_87A_PROMPT_REPORT_PHOTOS.md`, md5 ebfbc05205049f72329ace1e89ef2abf) was REPLACED by the full prompt: Claude Opus 5.5 · High; 204 lines, LF, md5 63c587fed3c8329e30ce0c981d40035c; baseline REQUIRED (6 files outside docs/ newer than `docs/completed/PHASE_86B_RESULT.md`: the uncommitted Review / approve work of the previous chat, no RESULT); build required; expected `git status --short` 127 at pre-work, 131 before the RESULT, 132 after. Next: owner runs it in Claude Code and returns `docs/PHASE_87A_RESULT.md`; planner VERIFY; owner dev-server check (Done-when 2). No deploy (V143, V207). **Earlier (14:3x, closure):** 86B CLOSED by the owner (dev-server check 2026-11-27 14:26: Done-when 2a-2d passed; screenshot: 8 equipment, usageLogs 28, calibrationEvents 10, documents 44, conversionEquations 18, constants 27, calPlanDocuments 0; "Files: 43 of 43 written"; ZIP 100.7 MB; owner confirmed 8 = the Equipment Control page, ZIP + one PDF open, Service Requests still works). Planner moved the 86B prompt and RESULT to `docs/completed/` (mv in the same drive; md5 after = before: prompt f5268e073877d9d56b9f7cedf5e130fa, RESULT f0cdf31945e15d562e86913e803b99a4); this file renamed from `PHASE_86A_STATUS.md`. Not deployed (V143), not committed; no rules change. Series 86 (V185 backup group) COMPLETE. **OPEN (owner choice: record, decide later; not a blocker):** one equipment document has no `storagePath`, so its PDF is in no backup (V200 yellow list): `equipmentControl/CAL-FRC-001/documents/R7oGsJJHcKOWrOdzvG6l`, name "2025_Verify CAL-FRC-001.pdf" (JSON kept). Also still open from 86A: user avatar files and any old `customers/` Storage files are in no backup. Next (each in a NEW chat, owner picks): record -> certificate transfer check; the test-file type check (V187); the batched hosting deploy; the open items above. **Earlier (14:2x, 86B VERIFY):** planner VERIFY PASSED (section "Phase 86B — planner VERIFY" below). Waiting for the owner dev-server check (Done-when 2a-2d); then close 86B (move prompt + RESULT to `docs/completed/`, rename this file to `PHASE_86B_STATUS.md`). Series 86 then complete. **Earlier (14:1x, 86B):** INTERROGATE in the chat "เริ่ม 86B": V200-V201 (choices), five statements agreed (choice). Prompt `docs/PHASE_86B_PROMPT_BACKUP_EQUIPMENT_CONTROL.md` written (203 lines, md5 f5268e073877d9d56b9f7cedf5e130fa); `git status --short` 121 with it. Owner runs it in Claude Code (Opus 5.5, High) and brings `docs/PHASE_86B_RESULT.md` back for planner VERIFY. **Earlier (13:5x, closure):** 86A CLOSED by the owner ("Run ผลเทสแล้วผ่านทั้งหมด", 13:48: Done-when 2a-2e passed on the dev server). Planner moved the 86A prompt and RESULT to `docs/completed/` (mv in the same drive; md5 after = before: prompt bbf3f83c16368d93d85fe26f1740eb2a, RESULT ad46fc36357217ea06a68a3cb7557b09); this file renamed from `PHASE_85B_STATUS.md`. Not deployed (V143: the buttons go live with the batched hosting deploy), not committed; no rules change. Owner screenshot (13:48): Storage `users/<uid>/avatar/avatar.jpg` (image/jpeg, 425.13 KB, Dec 21, 2025) exists; avatar files are named by no document read by the Users & Roles ZIP, so they are in no backup: OPEN, for an owner decision later (not a blocker). Next (each in a NEW chat, owner picks): 86B (Equipment Control + 5 subcollections + documents + calPlanDocuments with files, V199); record -> certificate transfer check; the test-file type check (V187); the batched hosting deploy. **Earlier (13:4x):** Owner screenshot of the Storage root (13:47): folders company/, customerInstrumentLogs/, customerInstruments/, equipmentControl/, job-files/, jobs/, report_templates/, upload/, uploads/, users/; NO `customers/` folder, so RESULT §5 is closed (nothing missed). Noted: a `users/` folder exists (no current code writes there per planner grep; userService.ts:398 mentions Storage under users/{uid}); its files are named by no document, so not in the Users & Roles ZIP; contents asked. Still waiting: owner Done-when 2a-2e. **Earlier (12:0x):** 86A planner VERIFY PASSED (section "Phase 86A — planner VERIFY"). Waiting for the owner: Done-when 2a-2e on the dev server (steps given in the chat) and a look in the Firebase console for a Storage folder `customers/` (RESULT §5: files there are named by no document, so not in the ZIP); then the owner closes 86A; then the planner moves the 86A prompt and RESULT to `docs/completed/` and renames this file `PHASE_86A_STATUS.md`. Next after that (NEW chat): 86B (Equipment Control + calPlanDocuments, V199). **Earlier (11:5x):** Phase 86 (backup of the V185 group) INTERROGATE opened (chat "เริ่ม backup ชุดที่เหลือ (V185)"); owner ruled V194-V199 (choices, section "Owner rulings for 86"). Owner agreed the 86A five statements and the planner choices (choice): one JSON per collection + manifest.json; files at `files/<Storage path>` (STORE), photos incl. hidden, log attachments, a path once; a failed download is left out and listed (no SHA-256: none stored); the tick box does not apply; users documents only (no notifications / preferences); portalCode kept. Prompt written: `docs/PHASE_86A_PROMPT_BACKUP_CUSTOMERS_USERS_REQUESTS.md` (Claude Opus 5.5 · High; 204 lines, LF, md5 bbf3f83c16368d93d85fe26f1740eb2a; baseline carried if HEAD f78d7d6 and nothing outside docs/ is newer than `docs/completed/PHASE_85B_RESULT.md` (planner find -newer: empty); build required; expected `git status --short` 117 at pre-work, 120 at the end). Next: owner runs it in Claude Code and returns `docs/PHASE_86A_RESULT.md`; planner VERIFY; owner dev-server check (Done-when 2). No deploy (V143). Then 86B (Equipment Control + calPlanDocuments, V199) in a NEW chat. **Earlier (2026-11-27 11:2x, closure):** 85B CLOSED by the owner ("ผ่านทุกข้อ", 11:20: Done-when 2a-2f all passed on the dev server, so `getBytes` of the evidence photos works from the browser: CORS F8 is fine for localhost; no yellow line). Planner moved the 85B prompt and RESULT to `docs/completed/` (mv in the same drive; md5 after = before: prompt 9611653a4d5984d564aba19aa85269c9, RESULT e32d2724281d4aed9d9ecd99fb003530); this file renamed from `PHASE_81E_STATUS.md`. Not deployed (V143: the four backup buttons go live with the batched hosting deploy), not committed; no rules change. ADR-022 open question 3 (backup) is now built in code; the ADR text itself is not yet updated (docs phase or with the deploy). Owner ruling 2026-11-27: planner chats do not read or mention 01-About-Me (PROJECT_INSTRUCTION.md item 7, local and Project copy md5 88d9565d8d33e6026ec0f3eddddf22d4). Next (each in a NEW chat, owner picks): the other collections not in any backup (V185: customers, customerInstruments + logs, equipmentControl, users / roles, serviceRequests); record -> certificate transfer check; the test-file type check (V187); the batched hosting deploy. **Earlier (11:2x):** 85B planner VERIFY PASSED (section "Phase 85B — planner VERIFY"). Waiting for the owner: Done-when 2a-2f on the dev server (steps given in the chat; first live test of `getBytes` on the evidence photos, F8 CORS unknown); then the owner closes 85B; then the planner moves the 85B prompt and RESULT to `docs/completed/` and renames this file `PHASE_85B_STATUS.md`. ADR-022 open question 3 closes with 85B. **Earlier (11:xx):** 85B INTERROGATE done in the chat "เริ่ม 85B" (choices V189-V193, section "Owner rulings for 85B"). Prompt written by the planner: `docs/PHASE_85B_PROMPT_BACKUP_TEMPLATE_VERIFICATIONS.md` (251 lines, LF, md5 9611653a4d5984d564aba19aa85269c9). Owner runs it in Claude Code (Opus 5.5 · High), then brings `docs/PHASE_85B_RESULT.md` to a planner chat for VERIFY. **Earlier (10:5x, closure):** 81E CLOSED by the owner (choice "ปิด 81E เลย"); not deployed (test files only), not committed. Planner moved the 81E prompt and RESULT to `docs/completed/` (mv in the same drive; md5 after = before: prompt 9d286bfc8e172190fd7c9a8a0edfcc64, RESULT 1b91c3bf95d39b2beb66db7e8133040e); this file renamed from `PHASE_85A_STATUS.md`. V177 done. Open: V187 a type check of test files (tsconfig.json excludes them; `src/types/vitest.d.ts` hides vitest's types when included). Next (each in a NEW chat, owner picks): 85B (Template Verifications + entries + cpConfirmations + ranges + evidence photos, V180-V183), then the other collections (V185); record -> certificate transfer check; the test-file type check (V187); the batched hosting deploy. **Earlier (10:4x):** 81E planner VERIFY PASSED (section "Phase 81E — planner VERIFY"). Waiting for the owner to close 81E (no dev-server check: test files only); then the planner moves the 81E prompt and RESULT to `docs/completed/` and renames this file `PHASE_81E_STATUS.md`. **Earlier (10:xx):** 81E (the cpCode type error in test files, V177) INTERROGATE done in the chat "แก้ type error ที่บรรทัด 199 ของไฟล์เทสต์ (V177)". Planner pre-work (read only): `feature/trace-ui` f78d7d6, `git status --short` 106, worktrees main + phase-75 (prunable in the planner shell), no lock file; dev server folder not visible from the planner shell; 01-About-Me not connected. Planner finding: the same TS2322 (cpCode `string | null | undefined` vs `string | null`, `draftRecord` lists every field but cpCode) is in SIX test files: phase80i1 :178, 80i2b :178, 80i3CpConfirmationSection :152, 80i3b :190, 80i3c :199, 80j2 :201 (scratch tsconfig outside the repo; with the fix applied to copies outside the repo: no error, exit 0). Also: `src/types/vitest.d.ts:1-7` declares module 'vitest' with `any` exports and hides vitest's real types when a scratch config includes it (for the V187 phase). Owner rulings V186-V188 (section "Owner rulings for 81E"); owner agreed the five statements (choice). Prompt written: `docs/PHASE_81E_PROMPT_CPCODE_TEST_TYPE.md` (Claude Sonnet 5.5 · Medium; 210 lines, LF, md5 9d286bfc8e172190fd7c9a8a0edfcc64; baseline carried from 85A (317 / 5815) if HEAD f78d7d6 and nothing outside docs/ is newer than `docs/completed/PHASE_85A_RESULT.md` (planner find -newer: empty); build not required; expected `git status --short` 107 at pre-work, 112 at the end). Next: owner runs it in Claude Code and returns `docs/PHASE_81E_RESULT.md`; planner VERIFY. No deploy, not committed. **Earlier (09:5x, closure):** 85A CLOSED by the owner ("ผ่านทั้งหมด ปิด 85a", 2026-11-27 09:54: Done-when 2a-2e all passed on the dev server). Planner moved the 85A prompt and RESULT to `docs/completed/` (mv in the same drive; md5 after = before: prompt 8c5adad28f797c37f37a71339ebb3814, RESULT 07d66d7e62ed6020f1d7b2e0c7192604); this file renamed from `PHASE_81D_STATUS.md`. Not deployed (V143: the two buttons go live with the batched hosting deploy), not committed; no rules change. ADR-022 open question 3 stays open until 85B. Next (each in a NEW chat, owner picks): 85B (Template Verifications + entries + cpConfirmations + ranges + evidence photos, V180-V183), then the other collections (V185); record -> certificate transfer check; the :199 type error (V177); the batched hosting deploy. **Earlier (2026-11-26 16:3x):** 85A planner VERIFY PASSED (section "Phase 85A — planner VERIFY"). Waiting for the owner: Done-when 2a-2e on the dev server (steps given in the chat); then the owner closes 85A; then the planner moves the 85A prompt and RESULT to `docs/completed/` and renames this file `PHASE_85A_STATUS.md`. Next after that (NEW chat): 85B INTERROGATE (Template Verifications + entries + cpConfirmations + ranges + evidence photos, V180-V183). No deploy (V143), not committed. **Earlier (16:1x):** Phase 85 (backup, V53) INTERROGATE opened (chat "เริ่ม backup (V53)"). Planner pre-work (read only, GIT_OPTIONAL_LOCKS=0): `feature/trace-ui` f78d7d6, `git status --short` 99, worktrees main + phase-75; dev server folder not visible from the planner shell; 01-About-Me not connected. Owner ruled V178-V185 (choices, section "Owner rulings for 85"); owner agreed the 85A five statements and the planner choices (V184). Prompt written: `docs/PHASE_85A_PROMPT_BACKUP_TEMPLATES_RECORDS.md` (Claude Opus 5.5 · High; 198 lines, LF, md5 8c5adad28f797c37f37a71339ebb3814; baseline carried if HEAD f78d7d6 and nothing outside docs/ is newer than `docs/completed/PHASE_81D_RESULT.md` (planner find -newer: empty); build required; expected `git status --short` 100 at pre-work, 106 at the end). Next: owner runs it in Claude Code and returns `docs/PHASE_85A_RESULT.md`; planner VERIFY; owner dev-server check (Done-when 2). No deploy (V143). **Earlier (15:5x, closure):** 81D CLOSED by the owner (choice "ปิด 81D เลย"); not deployed (V143, test files only), not committed. Planner moved the 81D prompt and RESULT to `docs/completed/` (mv in the same drive; md5 after = before: prompt c4afe69997bdc6da4b649a3f8470652e, RESULT 16e2d155168291054a6ddcde1f66def1); this file renamed from `PHASE_81C_STATUS.md`. **Known flaky tests now:** none named. Fixed in 81D: phase80i3cCorrection a (V164) and c, phase77WorkEntryPage "summary -> Save" and "opening and leaving ..."; the files of phase79dCorrections 3c, phase80dPlatformValidationField and phase79cDeviationsSigning :757 were deleted in 80K1. Still known: the vitest `[vitest-worker]: Timeout calling "onTaskUpdate"` Unhandled Error under load (no test named; rerun the suite). Open: **V177** (owner choice) the pre-existing type error at phase80i3cCorrection.test.tsx :199 (`draftRecord`, cpCode `string | null | undefined` vs `string | null`; seen only with a scratch tsconfig that includes the test file) is recorded for a later small phase; Force version in use still has no approved Template Verification (QMS limitation 3). Next (each in a NEW chat, owner picks): backup (V53), record -> certificate transfer check, the :199 type error (V177), or the batched hosting deploy. **Earlier (15:5x):** 81D planner VERIFY PASSED (section "Phase 81D — planner VERIFY"). Waiting for the owner to close 81D; then the planner moves the 81D prompt and RESULT to `docs/completed/`, renames this file `PHASE_81D_STATUS.md` and drops the four tests from the known-flaky list. **Earlier (15:2x):** 81D run 1 STOPPED at the baseline, nothing edited (owner paste of the Claude Code report, 15:17): pre-work and Task 1 gate as expected (vite from `C:\Users\seela\Desktop\LIMS-New`); 80I3C alone 3 / 3 runs 15 tests, 1 failed = test "c" :505 (test a's toast still on screen: module-level toast list, 3 s life, not cleared between tests; planner confirmed by reading :484-506); test a passed 3 / 3. Owner ruled V176. Prompt revised (revision 2): edit 2d added; 80I3C expected 721 lines, md5 fe77746fa633c1b734758a1a1793c877, 21 insertions / 2 deletions; prompt 232 lines, LF, md5 c4afe69997bdc6da4b649a3f8470652e; `git status --short` 96. Next: owner runs revision 2 from the top. **Earlier (14:5x):** 81D (the flaky tests, V164) INTERROGATE done in the chat "เริ่มงาน แก้ test ที่ไม่เสถียร (V164)": owner rulings V171-V175 (section "Owner rulings for 81D"). Planner pre-work (read only, GIT_OPTIONAL_LOCKS=0): `feature/trace-ui` f78d7d6, `git status --short` 95, worktrees main + phase-75, no lock file; dev server folder not visible from the planner shell; 01-About-Me not connected. Prompt written: `docs/PHASE_81D_PROMPT_FLAKY_TESTS.md` (Claude Sonnet 5.5 · Medium; 209 lines, LF, md5 2dc915286642a77d255153e3c710520b; full-suite baseline carried from 81B (315 / 5800, nothing outside docs/ newer than its RESULT); each target file run alone 3x before the edit; edits checked by the planner on copies outside the repo: phase80i3cCorrection 702 -> 719 lines, md5 18d30465... -> c3d2f05e871e694d5cace77783c2eeeb; phase77WorkEntryPage 373 -> 376 lines, md5 888b2de4... -> fab0dcfe997563c82639c5495fc86338). `git status --short` 96 with the prompt. Next: owner runs it in Claude Code and returns `docs/PHASE_81D_RESULT.md`; planner VERIFY; at closure remove the three tests from the known-flaky list. **Earlier (14:4x):** 81C CLOSED by the owner (choice "ปิด 81C เลย"); series 81 CLOSED (81A, 81B, 81C), not deployed (V168: the Re-verification column goes live with a later series' hosting deploy), not committed. 81C correction planner VERIFY passed (section "Phase 81C correction — planner VERIFY"). Planner moved the 81C prompt, RESULT, correction prompt and correction RESULT to `docs/completed/` (mv in the same drive; md5 after = before: prompt 9160b8b3212a38e5e8478451f4e08577, RESULT 22a1c85248a2288646627b81d3a50208, correction efdb907029d4c9256c8069c7bbd28d87, correction RESULT 67be696fd6d695628325b5b59b46527f); this file renamed from `PHASE_81B_STATUS.md`; Project copy of the glossary updated. Open: the flaky test phase80i3cCorrection a (V164, small phase); Force version in use still has no approved Template Verification (QMS limitation 3). Next (each in a NEW chat, owner picks): the flaky test (V164), backup (V53), record -> certificate transfer check, or the batched hosting deploy. **Earlier (14:4x):** 81C planner VERIFY passed (section "Phase 81C — planner VERIFY"). Owner Done-when 2 met (choice "อ่านแล้ว ถูกต้อง": QMS section 6 and row 9 describe how the lab works). V170: glossary line 231 "One per version" -> "At most one per version" (choice). Correction prompt written: `docs/PHASE_81C_CORRECTION_GLOSSARY.md` (Claude Sonnet 5.5 · Medium; glossary md5 29a04a0f466f9176445229350823ad16 -> f2c5a57b1595b630f778837ec2db1efb; git status 94 -> 95). Next: owner runs it, returns `docs/PHASE_81C_CORRECTION_RESULT.md`; planner VERIFY; then close 81C, move the 81C prompt and RESULT to `docs/completed/`, rename this file `PHASE_81C_STATUS.md`, update the Project copy of the glossary. **Earlier (14:3x):** 81C INTERROGATE opened (chat "เริ่ม 81C"). Planner pre-work (read only, GIT_OPTIONAL_LOCKS=0): `feature/trace-ui` f78d7d6, `git status --short` 91, worktrees main + phase-75 (prunable), no lock file; dev server folder not visible from the planner shell; 01-About-Me not connected. Owner ruled Q113-Q116 (V165-V168, section "Owner rulings for 81C"). Owner agreed the 81C five statements (choice). Prompt written: `docs/PHASE_81C_PROMPT_REVERIFICATION_DOCS.md` (Claude Sonnet 5.5 · High; 275 lines, LF, md5 9160b8b3212a38e5e8478451f4e08577; no baseline, no tests / build: docs only; expected git status 92 at pre-work, 93 at the end). Next: owner runs it in Claude Code and returns `docs/PHASE_81C_RESULT.md`; planner VERIFY. **Earlier (14:1x):** 81B CLOSED by the owner (choice "ปิด 81B เลย", 14:1x). Owner Done-when 2 (14:10, screenshot of localhost): the column "Re-verification" sits between "Verification" and Open; all three active templates (Crosshead Displacement E2309 Rev.2 v1, Crosshead Speed E2658 v1, Force ISO 7500-1 Rev.3 v2) show "No verification" and "Never verified" in grey; no red text, no Show changes button (no approved Template Verification exists live). Not exercised live: Up to date / Covered / recommended / required and Show changes (tests a-l only); first seen when an approved verification exists and its template gets a new version. Prompt and RESULT moved to `docs/completed/` by the planner (mv in the same drive; md5 after = before: prompt a63c780db4e30d26037deea09324cdc9, RESULT 5ce602502362ea9e1d7ceed91b336f9e); this file renamed from `PHASE_81A_STATUS.md`. Not deployed (V143), not committed. Open: the flaky test phase80i3cCorrection a (V164, small phase later). Next (NEW chat): 81C INTERROGATE (docs: ADR-018 D10 vs V157-V160, ADR-022 D12 wording per V153, QMS / glossary as needed). **Earlier (14:0x):** 81B planner VERIFY passed (section "Phase 81B — planner VERIFY"). Waiting for the owner: Done-when 2 (dev-server look at the new column "Re-verification"); then the owner closes 81B; then the planner moves the 81B prompt and RESULT to `docs/completed/` and renames this file `PHASE_81B_STATUS.md`. Next after that (NEW chat): 81C (docs). **Earlier (12:0x):** 81B INTERROGATE opened (chat "เริ่ม 81B"). Planner pre-work (read only, GIT_OPTIONAL_LOCKS=0): `feature/trace-ui` f78d7d6, `git status --short` 87, worktrees main + phase-75, no lock file; dev server folder not visible from the planner shell; 01-About-Me not connected. Owner answered four questions (choices, 12:0x): V161-V164 (section "Owner rulings for 81"). Planner stated the 81B five statements (column, Show changes table, exact texts V163; SCOPE the list page + one new test file; no Firestore read added, no rules, no deploy; planner choices: archived rows follow the filter, a draft of the latest version does not change the state, before / after shown in full); owner agreed (choice, 12:1x). Prompt written: `docs/PHASE_81B_PROMPT_REVALIDATION_COLUMN.md` (Claude Opus 5.5 · High; 205 lines, LF, md5 a63c780db4e30d26037deea09324cdc9; baseline REQUIRED (81A correction ended with 1 failed); build required; gate 1b: the record snapshot must come from the stored version). `git status --short` 88 with the prompt. Next: owner runs it in Claude Code, then planner VERIFY. **Earlier (11:5x):** 81A CLOSED by the owner (choice "ปิด 81A เลย", 11:5x). Prompt, RESULT, correction prompt and correction RESULT moved to `docs/completed/` by the planner (mv in the same drive; md5 after = before: prompt efc5d90c70253220d253e41d9d42d30a, RESULT 461b4a562161ca924b7062fa0576c96f, correction prompt a8b20d89b8aaa6726f3f34f21906dc47, correction RESULT b3747895f2c64399834c88b4b4b5b1db); this file renamed from `PHASE_80K4_STATUS.md`. Not committed, not deployed (V143). Open: test fix for phase80i3cCorrection a (toast timing). Next (NEW chat): 81B INTERROGATE (the Template Verification list page shows the revalidation state; V156; uses `revalidationState` from `src/services/templateVerification/templateImpact.ts`). **Earlier (11:4x):** 81A correction planner VERIFY passed (section "Phase 81A correction — planner VERIFY"). One full-suite failure NOT caused by this phase (phase80i3cCorrection a, fails alone 4/4: open item). Waiting for the owner to close 81A; then the planner moves the four 81A files to `docs/completed/` and renames this file `PHASE_81A_STATUS.md`. Next: 81B INTERROGATE in a NEW chat. **Earlier (11:1x):** Owner ruled V158-V160 (choices, 11:1x). Correction prompt written: `docs/PHASE_81A_CORRECTION_TEMPLATE_IMPACT.md` (Claude Sonnet 5.5 · High; 129 lines, LF, md5 a8b20d89b8aaa6726f3f34f21906dc47; baseline carried if f78d7d6 and the change list since `docs/PHASE_81A_RESULT.md` is empty; build not required; templateImpact.ts + its test only). Next: owner runs it, planner VERIFY, owner closes 81A (prompt, RESULT, correction prompt, correction RESULT to `docs/completed/`), then 81B in a NEW chat. **Earlier (11:0x):** 81A planner VERIFY passed for what the prompt asked (section "Phase 81A — planner VERIFY"); the class table itself has a planner error (report-block text holds calculations, finding A) and two open points (unit labels E, list position D). Owner rulings asked; then a small 81A correction before 81B. **Earlier (10:4x):** Owner agreed the split 81A (engine, pure code) / 81B (Template Verification list page) / 81C (docs), the 81A five statements and the class table, with an added or removed FORMULA column = Computational (V157; ADR-018 D10 said Structural). Prompt written: `docs/PHASE_81A_PROMPT_TEMPLATE_IMPACT.md` (Claude Opus 5.5 · High; 226 lines, LF, md5 efc5d90c70253220d253e41d9d42d30a; baseline REQUIRED (80K4 ran one file only); build not required; two new files only). Next: owner runs it in Claude Code, then planner VERIFY. **Earlier (10:2x):** Phase 81 INTERROGATE opened (chat "เริ่มเฟส 81"). Owner answered four questions (choices, 10:2x; V153-V156, section "Owner rulings for 81"). Planner pre-work (read only): `feature/trace-ui` f78d7d6, `git status --short` 81, worktrees main + phase-75; dev server folder not visible from the planner shell; 01-About-Me not connected. Next: planner states the split (81A engine / 81B list page / 81C docs) and the 81A five statements; owner agrees; then the 81A prompt. **Earlier (10:0x):** 80K4 CLOSED by the owner (choice "ปิด 80K4 ได้", 10:0x). Planner VERIFY passed (read only on the owner PC): RESULT md5 14f353c65976b0bef961a08226919bf2 = the owner upload; test file md5 adf961a6d69dc2191093601d072d1955, 651 lines, :315 the new title, no "admin-only" left; HEAD f78d7d6, `feature/trace-ui`, `git status --short` 81 (80 + RESULT), no lock file; files newer than the prompt: the test file, the RESULT, this file (planner) only. Reported, not re-run by the planner: that file 20 / 20 passed before and after, the new title passed. Planner error (minor): the prompt said the phase-75 worktree shows "prunable"; that word appears only in the planner shell (it cannot reach the Windows path), not on the owner PC. Prompt and RESULT moved to `docs/completed/` (mv in the same drive; md5 after = before: prompt affc3bc2efb4b854915fc991006f3d23, RESULT 14f353c65976b0bef961a08226919bf2); this file renamed from `PHASE_80K3_STATUS.md`. No deploy (V143), not committed (V151). Next (each in a NEW chat, owner picks): 81 (impact class + revalidation badge), backup (V53), record -> certificate transfer check. **Earlier (10:1x):** 80K4 (the stale test title, V142) INTERROGATE done in the chat "เริ่มงาน แก้ชื่อเทสต์ที่ล้าสมัย": owner chose (choices, 10:0x) the phase name 80K4, the new title "the old validation route is gone and goes to Jobs (V126)", running only that test file, and agreed the five statements. Facts: the title is now at `phase80i1TemplateVerificationPage.test.tsx:315` (80K1 removed lines above), file MD5 be89428fc9ff31b6005bfa59cdedce7e, 651 lines; after the edit (planner copy outside the repo) adf961a6d69dc2191093601d072d1955. Prompt written: `docs/PHASE_80K4_PROMPT_STALE_TEST_TITLE.md` (Claude Sonnet 5.5 · Medium; 136 lines, LF, md5 affc3bc2efb4b854915fc991006f3d23); `git status --short` 80 with the prompt. Planner could not see which folder the dev server runs from (the shell cannot see Windows processes); 01-About-Me not connected to the chat. Next: owner runs it in Claude Code, then planner VERIFY. No deploy (V143), no commit (V151). **Earlier (2026-11-26 09:3x):** 80K series CLOSED after the final deploy step (hosting 2026-11-25 ~21:25, rules 2026-11-26 09:30; live = repo; section "80K final deploy step"). Not committed (V151). Next (each in a NEW chat, owner picks): the stale test title (V142, small), 81 (impact class + revalidation badge), backup (V53), record -> certificate transfer check. **Earlier (2026-11-25 21:1x):** 80K final deploy step started (section "80K final deploy step"; V151 deploy now, commit later; V152 rules only). Step 1 R18 paste done 21:16: live rules = HEAD byte for byte. Step 2 hosting deployed + live check passed (21:53). Waiting for the owner: step 3 `firebase deploy --only firestore:rules` + console check. **Earlier (21:0x):** 80K3 CLOSED by the owner (choice "อ่านแล้ว ปิด 80K3 ได้", 21:0x; Done-when 2 met: he read ADR-022 and QMS 4-8). Planner moved the prompt, RESULT, correction prompt and correction RESULT to `docs/completed/` (mv in the same drive; md5 after = before: prompt 1be02e97dd5be7ddf1fa418b3e464c44, RESULT 41e5f18774e9c55d4f77ca3e8d96b33e, correction prompt 05a78490945fe4d8a8795f437887870f, correction RESULT 1e61c9853e388d1a5a00c8f057d00116) and renamed this file from `PHASE_80K2_STATUS.md`. Project copy of the glossary updated to b72dc609fb73c6acb8f7fb11ef58ca13. Not committed, not deployed (V139, V143). Next (each in a NEW chat): the final deploy step of the 80K series (V139: R18 paste of the live rules, hosting, then rules + indexes), the stale test title (V142), then 81 (impact class + revalidation badge), backup (V53), record -> certificate transfer check. Earlier (20:5x): 80K3 correction planner VERIFY passed (section "Phase 80K3 correction — planner VERIFY"). Waiting for the owner: Done-when 2 (read ADR-022 and QMS 4-8), then close 80K3; then the planner moves the 80K3 prompt, RESULT, correction prompt and correction RESULT to docs/completed/, renames this file PHASE_80K3_STATUS.md and updates the Project copy of the glossary. Earlier (16:3x): Owner ruled V148-V150 (Q110-Q112, section "Owner rulings for 80K3"). Correction prompt written: `docs/PHASE_80K3_CORRECTION_DOCS.md` (Sonnet 5.5 · High; md5 05a78490945fe4d8a8795f437887870f). Next: owner runs it, planner VERIFY, owner reads ADR-022 and QMS 4-8 and closes 80K3; planner moves the 80K3 files to docs/completed/, renames this file PHASE_80K3_STATUS.md and updates the Project copy of the glossary. Earlier (16:1x): 80K3 planner VERIFY passed (section "Phase 80K3 — planner VERIFY"). Open for the owner: (a)-(d) in that section; owner Done-when 2 (read ADR-022 and QMS 4-8). Next: owner rulings on (a)-(d), then a correction prompt if he wants changes, else close; then the planner updates the Project copy of the glossary. Earlier (16:0x): Owner agreed the 80K3 five statements and asked to add the missing ADR index rows 019-021 (choices, 16:0x). Prompt written: `docs/PHASE_80K3_PROMPT_DOCS.md` (Claude Opus 5.5 · High; 253 lines, LF, md5 1be02e97dd5be7ddf1fa418b3e464c44; docs only, no baseline / tests / build; facts F1-F16 supplied in the prompt so Claude Code does not read this file). Planner refinement stated to the owner: the QMS header line :6 and the section-3 pointers to renamed subsections may change (otherwise they point to sections that no longer exist); sections 1, 2, 5.1, 9 untouched. `git status --short` 68 with the prompt. Next: owner runs it in Claude Code, then planner VERIFY, then owner reads ADR-022 and QMS 4-8, then planner updates the Project copy of the glossary. Earlier (15:4x): 80K3 INTERROGATE opened (chat "เริ่ม 80K3"): owner answered Q106-Q109 (V144-V147, section "Owner rulings for 80K3"). Next: planner states the 80K3 five statements; owner agrees; then the prompt (Claude Code, V147). Earlier (15:40): Owner chose to collect the working agreements in one place: section "OWNER WORKING AGREEMENTS" added near the top of `docs/reference/PROJECT_INSTRUCTION.md` (8 items incl. V143; local and the Project copy; md5 331642a9045328df2c8907cff3d06e1e, 275 lines). Owner to add one line to the Project instructions: read PROJECT_INSTRUCTION.md before anything else. Next: 80K3 INTERROGATE in a NEW chat. Earlier (15:35): Owner ruled V143 (deploy only when needed; standing rule, section "Owner rulings for 80K"). Next: 80K3 (docs only) INTERROGATE in a NEW chat; questions as choices. Earlier (15:30): 80K2 CLOSED by the owner ("ปิด 80K2", 15:20). Planner renamed this file from `PHASE_80K1_STATUS.md` at 15:2x (missed at the closure: planner error, owner pointed it out). Prompt and RESULT moved to `docs/completed/` by the planner (mv in the same drive; md5 after = before: prompt 2be7da9f34a62f995b4086279140d398, RESULT d654f392bd0e17b606152dc1c959b343). firestore.rules changed in the working tree only: not committed, not deployed (V139: final deploy step = R18 paste (live expected c7bfcb41dc41d962f8dddb2750c91cfd), hosting, then rules + indexes; answer No to any index delete). Next: 80K3 (docs only: ADR-018, QMS_PROCEDURE_LIMS_VALIDATION, VALIDATION_EXECUTION_PLAN, glossary; V132) INTERROGATE when the owner brings it. Open: stale test title phase80i1 :326-329 (V142). Earlier (15:25): 80K2 planner VERIFY passed (section "Phase 80K2 — planner VERIFY" below). Waiting for the owner to close 80K2; then the planner moves the prompt and RESULT to `docs/completed/`. The deploy stays in the final deploy step (V139). Next after that: 80K3 (docs only) INTERROGATE. Earlier (15:10): Owner agreed the 80K2 five statements ("โอเค", 14:58). Prompt written: `docs/PHASE_80K2_PROMPT_REMOVE_OLD_RULES.md` (Claude Sonnet 5.5 · High; 148 lines, LF, md5 2be7da9f34a62f995b4086279140d398; baseline carried if HEAD f78d7d6 and the change list since `docs/completed/PHASE_80K1_RESULT.md` is empty; build required; firestore.rules lines 360-446 deleted, expected md5 13b65d191f626a0e720c8b31200ffef8, 1440 lines; no deploy, V139). `git status --short` 64 with the prompt. Next: owner runs it in Claude Code, then planner VERIFY. Earlier (15:05): Owner answered Q101-Q105 all A except Q105 B (14:56; V138-V142, section "Owner rulings for 80K"). 80K1 CLOSED (V138). Planner put the final 80K2 five statements. Next: owner agrees, then the 80K2 prompt. Earlier (15:00): 80K2 INTERROGATE opened (chat "เริ่ม 80K2 ใน session นี้"). Planner read only on the owner PC: `feature/trace-ui` f78d7d6, `git status --short` 63 (the uncommitted 80K1 work + untracked), worktrees: main + the prunable `claude/phase-75-email-code-login-5aad3b`. `docs/PHASE_80K1_CLOSEOUT.md` (owner 14:44): hosting deploy deferred to the final phase; hosting must go live before or with the 80K2 rules/indexes change; V133 impossible (Force: "Cannot reset - 21 record(s) reference this template."), ruling asked; stale test title phase80i1 :326-329. Facts: `firestore.rules` 1527 lines, old block comment :360-387, `match /recorderTemplateValidations/{dossierId}` :388-445 (with `traces/{traceId}` :436-444), no other line names the collection; `firestore.indexes.json` fieldOverrides :88-109 hold FOUR exemptions (`indexes: []`): recorderTemplateValidations snapshotJson / cases / signature and collection group `traces` traceJson (the old sub-collection), not three as V132 says; they were added for the large JSON fields (79A RESULT §8.2 item 4), so removing them re-enables indexing of the kept data (effect unchecked); no hit for `recorderTemplateValidations` or a `traces` collection in src/ or functions/src. Asked Q101 (close 80K1), Q102 (deploy order), Q103 (the four exemptions), Q104 (V133 replacement), Q105 (stale test title). Next: owner answers, then the 80K2 five statements, then the prompt. Earlier (13:40): 80J3 CLOSED. Deploy attempt 3: predeploy tests start 13:23, 324 / 5902, 0 failed (`test-results/vitest-report.json`); `docs/validation-reports/platform-validation-local-2026-11-25T06-31-47-152Z-f78d7d6a7da5.md` (5902 passed, "DIRTY" = untracked/modified docs only, no src change); a second passing report at 06:18:24Z exists too (not explained, read only); dist built 13:32:31, `.firebase/hosting.ZGlzdA.cache` 13:32:37; dist checks: no `verificationReportPdf-*`, none of the three old texts (grep exit 1), `verificationReportDownload-*` present. Owner: "Deploy ผ่าน" (13:35, incl. the live check asked at 13:22). Planner moved the 80J3 prompt and RESULT to `docs/completed/` and renamed this file from `PHASE_80J2_STATUS.md`; the 80K1 prompt updated to the new paths and the sixth flaky test. Next: owner runs 80K1 (`docs/PHASE_80K1_PROMPT_REMOVE_OLD_VALIDATION.md`, Opus 5.5 · High), then VERIFY. Earlier (13:22): owner ran `phase77WorkEntryPage.test.tsx` alone (13:21, owner paste): 1 file / 10 tests passed, "opening and leaving without typing ..." 718 ms. Treated as a SIXTH known flaky test (same pattern: passes alone, file not touched, the full run was overloaded). Next: 80J3 deploy attempt 3 with other programs closed, then live check, then the planner closes 80J3. Earlier (13:05): 80J3 deploy attempt 2 (owner, start 11:51) STOPPED in the predeploy `npm test`: 324 / 5902, 1 failed = `phase77WorkEntryPage` "opening and leaving without typing shows no dialog (Cancel, ← Back, bottom bar, browser Back)" (:334, findByRole "Add work entry" after history.back; page still "Loading instrument..."), plus 2 unhandled "[vitest-worker]: Timeout calling onTaskUpdate"; duration 4126 s (normal 390-500 s): the PC was heavily loaded. Not the known phase77 flaky test ("summary → Save"), a sibling in the same file; 80J3 did not touch that file. Read by the planner from the owner paste + `test-results/vitest-report.json` (start 11:51:18, written 13:00). Nothing uploaded: dist/ still 10:07; `git status --short` 9, no file outside docs/ changed. Next: owner closes other heavy programs, runs that file alone (expect 10 / 10), then deploy attempt 3. Owner asked to close 80J3 at 11:49 (chose A: deploy first). Planner correction (13:2x): the 80K1 prompt called the new report title "owner decision pending"; wrong, V36 (:1062) keeps R47; owner showed the V4 draft (13:20); prompt Context line fixed. Earlier (11:45): 80K1 five statements AGREED by the owner (11:36, "เห็นด้วย", with V134-V136); prompt written: `docs/PHASE_80K1_PROMPT_REMOVE_OLD_VALIDATION.md` (Opus 5.5 · High). Owner: (1) 80J3 deploy retry + live check + close (still open); (2) run 80K1 in Claude Code; (3) bring back `docs/PHASE_80K1_RESULT.md` for VERIFY. Q100 answered A (V137, 11:48), added to Done-when 4. Earlier (11:25): 80K1 INTERROGATE (new chat): five statements stated to the owner (11:20, from the approved plan, every fact re-read on his PC); owner answered Q97 A, Q98 B, Q99 A (V134-V136, section "Owner rulings for 80K"). Waiting for his explicit agreement with the five statements (scope now includes the comment fixes of V135), then the planner writes the 80K1 prompt. 80J3 deploy retry NOT yet done at 11:25 (`test-results/vitest-report.json` is still attempt 1, start 10:57, 1 failed). Earlier (11:15): (1) 80J3: the owner retries `firebase deploy --only hosting` (attempt 1 stopped on the known flaky phase79dCorrections 3c; if it stops again, read `test-results/vitest-report.json` for the failing test), then the live check (Recorder Templates: Edit / Validation / Verification on Force; Validation page with no download buttons and no SHA-256 line; Verification page opens, nothing clicked), then the owner closes 80J3; the planner moves `docs/PHASE_80J3_PROMPT_OLD_REPORT_BUTTONS.md` and `docs/PHASE_80J3_RESULT.md` to `docs/completed/` and renames this file `PHASE_80J3_STATUS.md` (80J series closed). (2) 80K1: the plan below is APPROVED (V132), so state the 80K1 five statements from it (with the exact file list), get the owner's agreement, then write the prompt. Carry V133 (Reset of Force) into the 80K1 Done-when. Earlier (11:30): 80J3 deploy attempt 1 (10:57) stopped in the predeploy `npm test`: 324 / 5902, 1 failed = the known flaky `phase79dCorrections` 3c (:649; read by the planner from `test-results/vitest-report.json`, 11:04); the `spawn npm test ENOENT` lines are how firebase-tools on Windows reports the non-zero exit, not a missing npm. Nothing was uploaded. Next: owner runs the same deploy once more. Owner answered Q92-Q96 all A (11:08; V127-V131, section "Owner rulings for 80K") and asked for the plan of the coming phases before any other work; planner put it in the chat. Earlier (11:20): Owner asked why the list's Validation button stays (10:57); planner: not his ruling, a planner reading of V66 / Q88 (planner error: should have been asked). Owner ruled **V126** (Q91 B, 10:59): remove the old Template Validation Record feature completely, including the code it alone uses; only the new Template Verification stays. Phase 80K INTERROGATE opened (section "Owner rulings for 80K"); asked Q92-Q96. Hosting deploy of 80J3 waits for Q92. Earlier (11:00): Owner committed (V124, his choice) with the planner's step list: `f78d7d6` on `feature/trace-ui` ("Phases 71-84, 80F-80J3 ...", 246 files); left out on purpose (still untracked, not deleted): `.agents/`, `Claude outputs/`, `LIMS-Note.txt` (passwords), `docs/completed/PHASE_73B_DELETED_CUSTOMERS_BACKUP.json` and `docs/completed/PHASE_73_EXPRESS_CUSTOMERS.xlsx` (customer data), `serial-bracket-fix-backup-...json`, `skills-lock.json`; `git status --short` 7. Planner error on the way: the first list missed the four untracked `functions/src` files that the modified `functions/src/index.ts` imports (:19-20); the owner added them before committing. Not pushed. Next: owner `firebase deploy --only hosting` and the live check (Done-when 4). Earlier (10:55): 80J3 planner VERIFY passed (section "Phase 80J3 — planner VERIFY" below). Owner ruled V125 (10:47, "A"): the two old records are development test records, so V123 is dropped (Done-when 3 not needed). Owner Done-when 2 seen in his screenshots of localhost (10:45-10:47): the signed v2 and v2_c2 records show, no download buttons, no SHA-256 line. Next: owner hosting deploy and live check (Done-when 4, steps given in the chat); commit first is his choice (V124); then the owner closes 80J3 and the 80J series. Earlier (2026-11-23 17:40): Owner agreed the 80J3 five statements ("ตกลง", 17:19), including the leave to change the two test files. Prompt written: `docs/PHASE_80J3_PROMPT_OLD_REPORT_BUTTONS.md` (Claude Opus 5.5 · High; 231 lines, LF, md5 f31e323d5a40e92ba11b30c96500f089; baseline REQUIRED; build required; page removals given as line ranges, checked by the planner on a copy outside the repo (1362 lines remain, no download identifier left); phase80bReportDownloads Task 3 describe :236-370 replaced by 4 absence tests; phase80d test :618 loses its 8 download lines; dist checks: no verificationReportPdf-* chunk, none of three old texts). `git status --short` 231 with the prompt. Next: owner runs it in Claude Code (any time) and, independently, does the V123 download from the live site BEFORE any deploy; then planner VERIFY; then Done-when 2-4 (deploy last). Earlier (17:25): Owner answered Q87-Q90 all A (17:18; V121-V124, section "Owner rulings for 80J3"). Planner put the 80J3 five statements (including leave to change two existing test files) and the Q89 download steps. Next: owner agrees or corrects; owner downloads the two files of the signed Force v2 record from the live site (V123); then the 80J3 prompt. Earlier (17:15, chat "เริ่ม 80J3"): 80J3 INTERROGATE opened. Planner read the code (read only, `GIT_OPTIONAL_LOCKS=0`); facts and the questions Q87-Q90 in section "Owner rulings for 80J3" below. Next: owner answers Q87-Q90, then the planner states the 80J3 five statements. Earlier (17:15): 80J2 CLOSED by the owner ("ปิดเฟส 80J2", 17:09). Prompt and RESULT moved to `docs/completed/` by the planner (mv in the same drive; md5 after = before: prompt cb8bb5107a95dc1c6105717deea905e4, RESULT d152ddc72009b78817525327d4cfe881). This file renamed `PHASE_80J2_STATUS.md`. Firestore rules live = repo (md5 c7bfcb41dc41d962f8dddb2750c91cfd). Next: 80J3 INTERROGATE (P1: what the report button of the old Template Validation Record does, V110; so hosting can be deployed before the first real verification) in a new chat; baseline REQUIRED there (the 80J2 final run had a failure: a fourth known flaky test, phase80dPlatformValidationField "Fill in"). Earlier (17:10): 80J2 Done-when 3-4 MET (owner, 17:08, "deploy ผ่าน, 4a–4e ผ่าน"): rules deployed (`firebase deploy --only firestore:rules`; live = repo, md5 c7bfcb41dc41d962f8dddb2750c91cfd); on the dev server a draft was created under the new create rule, Download report gave the file with the draft mark and the CP code pending, Save CP code worked and survived F5 (first live write under isCpCodeUpdate), the next report printed the code, a user without approve saw the line only and could download, Delete draft passed with no red sentence. Not exercised live: approval with a CP code, the superseded line (tests only). Waiting for the owner to close 80J2; then the planner moves the prompt and RESULT to `docs/completed/`. Next after that: 80J3 INTERROGATE (P1, the old report button, V110); baseline REQUIRED there. Earlier (17:05): 80J2 Done-when 3 R18 paste: the live Firestore rules (owner upload 17:00, 1510 lines, no CR) have md5 d1924881743d60a868b98c0e5cbe9d69 = the repo file before 80J2, so the deploy will add exactly the 80J2 diff. Next: owner `firebase deploy --only firestore:rules`, then Done-when 4a-4e (steps given in the chat). Earlier (17:00): 80J2 planner VERIFY passed (section "Phase 80J2 — planner VERIFY" below). Next: owner Done-when 3 (paste the LIVE Firestore rules BEFORE deploying; planner checks md5 d1924881...; then `firebase deploy --only firestore:rules`), then Done-when 4a-4e on the dev server, then the owner closes 80J2; then the planner moves the prompt and RESULT to `docs/completed/`. Earlier (16:05): Owner answered Q86 A (15:35, V120). Prompt written: `docs/PHASE_80J2_PROMPT_REPORT_BUTTON_CP_CODE.md` (Claude Opus 5.5 · High; 394 lines, LF, md5 cb8bb5107a95dc1c6105717deea905e4; baseline carried if HEAD 4cf4cb4 and the change list since `docs/completed/PHASE_80J1_RESULT.md` is empty (planner: empty); build required; firestore.rules edit given line by line, expected md5 c7bfcb41dc41d962f8dddb2750c91cfd, 1527 lines (planner applied the edits to a copy outside the repo); then R18 paste (live must be d1924881...) and deploy in Done-when). Planner choice stated in the prompt: approve checks the CP code LAST (after the conclusion and the size check), so every existing refusal test keeps its message; only the successful approvals need the added line. Next: owner runs it in Claude Code, then planner VERIFY. Earlier (15:45): Owner agreed the 80J2 five statements and the planner choices ("ตกลง", 15:31). While preparing the prompt the planner found that the agreed layout (V116, V118) breaks five existing button checks (section "Owner rulings for 80J2"); asked Q86. Next: owner answers Q86, then the 80J2 prompt. Earlier (15:35): Owner answered Q82-Q85 all A (15:25; V116-V119, section "Owner rulings for 80J2"). Planner put the 80J2 five statements and its choices to the owner. Next: owner agrees or corrects, then the 80J2 prompt. Earlier (15:30): 80J2 INTERROGATE opened (chat "เริ่ม 80J2"). Planner read the code (read only); facts and the questions Q82-Q85 in section "Owner rulings for 80J2" below. Next: owner answers Q82-Q85, then the planner states the five statements of 80J2. Earlier (15:15): 80J1 CLOSED by the owner ("ปิด 80J1", 15:06). Prompt, RESULT and the two samples moved to `docs/completed/` by the planner (mv in the same drive; md5 after = before: prompt 1d023aff73bc7f15de14eb1b483b3cda, RESULT 6288c6ba2687ccee4c793f72c13cb2c1, draft sample 1d572185884fe3356d327120def107fc, approved sample 925d554b566a1f92b9d7ad4b45619e7d). This file renamed `PHASE_80J1_STATUS.md`. No rules change, no deploy. Next: 80J2 INTERROGATE (button on the Template Verification page, V106-V108; the CP code field typed by the approver, V111; RESULT §9 lists the inputs to load) in a new chat. Earlier (15:10): Owner look check of the two samples (15:04-15:06): V112-V115 below; no change asked. Next: owner closes 80J1; then the planner moves the prompt, RESULT and the two samples to `docs/completed/`. Then 80J2 INTERROGATE in a new chat. Earlier (15:05): 80J1 planner VERIFY passed (section "Phase 80J1 — planner VERIFY" below); the two Force samples are in docs/ for the owner look check (Done-when 2). Next: owner opens both in Chrome, prints to PDF, compares with the V4 draft and answers RESULT §8 items 1-2 and finding F1 (variable codes in the formula lines); then a small 80J1 correction if he wants changes, else 80J1 closes. Earlier (14:45): Owner agreed the 80J1 five statements and the three planner choices ("โอเคเขียน Prompt", 14:13). Prompt written: `docs/PHASE_80J1_PROMPT_REPORT_CONTENT.md` (Claude Opus 5.5 · High; 232 lines, LF, md5 1d023aff73bc7f15de14eb1b483b3cda; baseline carried if HEAD 4cf4cb4 and the change list is empty (planner find -newer: empty); build not required; three new files only). Planner refinement stated in the prompt: the variableDocs summaries are full sentences, so the short names of unlabelled reads come from one table in the new content file, written from them; the draft report also hides branch outcomes and the coverage-by-step table until every step has a hand value (same reason as V52). Next: owner runs it in Claude Code, then planner VERIFY. Earlier (14:30): Project folder connected (14:07). Planner read the code (read only, `GIT_OPTIONAL_LOCKS=0`: `feature/trace-ui` 4cf4cb4, `git status --short` 218, no lock file); facts in "Owner rulings for 80J". Owner answered Q81 B (V111). The 80J1 five statements put to the owner. Next: owner agrees or corrects, then the 80J1 prompt. Earlier (14:10): Owner ruled the split (V109) and Q80 A (V110). Project folder still not connected (only `docs` mounted). Next: owner connects `C:\Users\seela\Desktop\LIMS-New`; planner reads the code, then the 80J1 five statements. Earlier (14:05): 80J INTERROGATE opened (chat "เริ่ม 80J"): owner answered Q76-Q79 all as recommended (V105-V108, section "Owner rulings for 80J" below). The planner could read only `docs/` (the request to read the project folder was refused by the app, as in 80I3C). Next: owner connects the project folder; planner reads the code, puts the remaining questions (P1, split) and the five statements. Earlier (13:50): 80I3C Done-when 3-4 MET and 80I3C CLOSED by the owner (13:40-13:4x: rules deployed with `firebase deploy --only firestore:rules`; dev-server Create draft, Save edits and Delete draft passed, no red sentence; "ผ่านทุกข้อ ปิด 80I3C"). Prompt and RESULT moved to `docs/completed/` by the planner (mv in the same drive; md5 after = before: prompt 024c96c4aa8c4fec758c2c2f7f0c2dfd, RESULT baff529743f28e42351d68ddda9dcedb). Firestore rules live = repo (md5 d1924881743d60a868b98c0e5cbe9d69). Not exercised live: creating a correction and changing its reason (V103). Next: 80J (report) INTERROGATE when the owner brings it, in a new chat; carry the 80I3C VERIFY "Carried" list. Earlier (13:45): 80I3C Done-when 3 R18 paste: the live Firestore rules (owner upload 13:37, 1497 lines, CR removed) have md5 91c9ae3b1ff88cfa5ab29b0c1032c140 = the repo file before 80I3C, so the deploy will add exactly the 80I3C diff. Next: owner `firebase deploy --only firestore:rules`, then Done-when 4. Earlier (13:40): 80I3C planner VERIFY passed (section "Phase 80I3C — planner VERIFY" below). Next: owner Done-when 3 (paste the live Firestore rules BEFORE deploying; planner checks md5 91c9ae3b...; then `firebase deploy --only firestore:rules`), then Done-when 4 on the dev server, then the owner closes 80I3C; then the planner moves the prompt and RESULT to `docs/completed/`. Earlier (13:20): 80I3C prompt written: `docs/PHASE_80I3C_PROMPT_CORRECTION.md` (Claude Opus 5.5 · High; 286 lines, LF, md5 024c96c4aa8c4fec758c2c2f7f0c2dfd; baseline required; build required; firestore.rules edit, then R18 paste and deploy in Done-when 3). Owner answered Q75 A (V104) and agreed the five statements (12:51). Next: owner runs it in Claude Code, then planner VERIFY. Earlier (12:50): 80I3C INTERROGATE opened (chat "เริ่มเฟสถัดไป"): owner answered Q70-Q74 all A (12:45; V99-V103, section "Owner rulings for 80I3C" below). Next: planner reads the code (needs the project folder connected), then states the five statements; owner agrees, then the 80I3C prompt. Earlier (12:00): 80I3B Done-when 3 MET and 80I3B CLOSED by the owner ("ผ่าน ปิดได้", 11:57). Prompt and RESULT moved to `docs/completed/` by the planner (mv in the same drive; md5 after = before: prompt a46d568c151e8540edff6256c4c9c06e, RESULT c47bc313336f8d3845ffd1673b0a09ba). Rules unchanged, no deploy. Next: 80I3C INTERROGATE (correction of an approved record, V92) when the owner brings it, in a new chat; carry the "Carried to 80I3C" list of the 80I3B VERIFY. Earlier (11:15): 80I3B planner VERIFY passed (section "Phase 80I3B — planner VERIFY" below). Next: owner Done-when 3 on the dev server (draft pages as before, no Review / Approval on a draft; steps given in the chat), then the owner closes 80I3B; then the planner moves the prompt and RESULT to `docs/completed/`. Next after that: 80I3C INTERROGATE. Earlier (09:50): Owner agreed the 80I3B five statements ("ตกลง", 09:32) and Q69 A (09:35, V98: leave to change also `phase80i3CpConfirmationSection.test.tsx` test k :626-638 to "approved record: the section read only", and to ADD getEntries / approve to the 80I1 test mock; the planner had missed test k when asking V95: planner error). Prompt written: `docs/PHASE_80I3B_PROMPT_REVIEW_APPROVE.md` (Claude Opus 5.5 · High; 359 lines, LF, md5 a46d568c151e8540edff6256c4c9c06e; baseline carried if HEAD 4cf4cb4 and the change list since the 80I3 RESULT is empty (planner find -newer: empty); build required; no service / rules / type change; CP section gets two small edits). Planner choices stated in the prompt: preparer and date = the existing "Prepared by:" line; "both signatures" = the two name lines (drawings for 80J); without the approve permission no Approve button. Next: owner runs it in Claude Code, then planner VERIFY. Earlier (09:40): Owner answered Q65-Q68 all A (09:31; V94-V97, section "Owner rulings for 80I3B" below). Planner put the five statements of 80I3B, including the leave of V95. Next: owner agrees or corrects, then the 80I3B prompt. Earlier (09:35): 80I3B INTERROGATE opened (chat "เริ่มเฟส 80I3B"). Planner facts (read only, GIT_OPTIONAL_LOCKS=0): 4cf4cb4, `git status --short` 210, no lock file; a prepared / approved record shows only `SignedRecord` (`TemplateVerificationPage.tsx:515`, :721-735) plus the CP section for prepared (:624-633); `approve` `templateVerificationService.ts:1308-1370` refuses unless prepared, approver != preparer, approver entered no hand value, every formula confirmed and the LATEST confirmation of every formula is the approver's; it does not refuse disagreeing steps (V54); `submitCorrection` is draft only (:1011), so nothing in a prepared record can be corrected; the hand-value results table (`TemplateVerificationHandEntry.tsx:588-689`) has no formula / inputs column; `phase80i1TemplateVerificationPage.test.tsx:585-606` asserts a prepared / approved record shows status, names and dates only and NO button (conflicts with any review). No prepared record exists in Firestore (V83, V93). Asked Q65-Q68. Next: owner answers, then the five statements. Earlier (09:20): 80I3 CLOSED by the owner ("ปิดเลย", 09:15). Prompt and RESULT moved to `docs/completed/` by the planner (mv in the same drive; md5 after = before: prompt f1abba5ae5c493e259da3733b039c321, RESULT 8445853b6647d1b26b7f3b15176465b2; size and time unchanged). Rules unchanged, no deploy. Next: 80I3B INTERROGATE when the owner brings it (review of a prepared record + Approve with signature + approved view, V91, V93; carry the 80I3 VERIFY "Carried to 80I3B" list). Then 80I3C (correction, V92). Earlier (09:15): 80I3 Done-when 3 ALL MET (owner check list 09:13, a-g OK; d2 "Confirm formula enabled after a description" and g "no red sentence, back to Create verification draft" unmarked in the list, owner confirmed both passed, 09:14). So the cpConfirmations create rule works live (first live write, 3b, by the owner's admin account) and deleteDraft removed a draft holding two confirmations of one formula plus any of 3d without a red sentence. Not exercised live: a confirmation on a PREPARED record (covered by test j). Waiting for the owner to close 80I3; then the planner moves the prompt and RESULT to `docs/completed/`. Next after that: 80I3B INTERROGATE. Earlier (09:10): 80I3 planner VERIFY passed (section "Phase 80I3 — planner VERIFY" below). Next: owner Done-when 3a-3g on the dev server (steps given in the chat; 3b is the first live write of a cpConfirmation), then the owner closes 80I3; then the planner moves the prompt and RESULT to `docs/completed/`. Next after that: 80I3B INTERROGATE (carry RESULT §8.3 / §9). Earlier (2026-11-22 11:55): Owner agreed the 80I3 five statements and the Task 3 mock additions ("ตกลง", 11:39). Prompt written: `docs/PHASE_80I3_PROMPT_CP_CONFIRMATION.md` (Claude Opus 5.5 · High; 331 lines, LF, md5 f1abba5ae5c493e259da3733b039c321; baseline carried if HEAD 4cf4cb4 and the change list since `docs/completed/PHASE_80I2C_RESULT.md` is empty; build required; no service / rules / type change). Every line anchor checked against the files by the planner before saving (3 corrected). Planner findings while writing: both existing page tests reset every SVC mock in beforeEach (`mockReset`, :263 / :284), so the getConfirmations implementation is added in beforeEach as well as the mock name; `git status --short` 206 after the prompt file. Next: owner runs the prompt in Claude Code, then planner VERIFY. Earlier (11:45): 80I2C CLOSED by the owner (Q58 A, chat "เริ่มเฟส 80I3", 11:37). Prompt and RESULT moved to `docs/completed/` by the planner (mv in the same drive; md5 after the move = before: prompt 9f18e470f601965b5e53afecd9f17189, RESULT ec8842311e865be59fac806b261f2d1e; size and time unchanged). 80I3 INTERROGATE opened: owner answered Q58-Q64 (V87-V93, section "Owner rulings for 80I3" below). Planner put the five statements of 80I3 (CP confirmation section), including leave to ADD `getConfirmations` / `confirmFormula` to the service mocks of the two existing page tests. Next: owner agrees or corrects, then the planner writes the 80I3 prompt. Earlier (11:35): 80I2C planner VERIFY passed: RESULT `docs/PHASE_80I2C_RESULT.md` (Sonnet 5.5; md5 ec8842311e865be59fac806b261f2d1e; read from the owner's PC: the owner uploaded the prompt instead, md5 9f18e470... = unchanged). Reported: pre-work as expected (4cf4cb4, two worktrees, 203 lines; dev server running from the main folder); baseline run: 313 / 5733, 1 failed = a DIFFERENT flake, `src/services/__tests__/phase80dPlatformValidationField.test.tsx` ("signDossier refuses while the field is null": 'changed since you opened it', updatedAt 4 ms apart; passed alone 19/19); the owner ruled to continue; final 314 / 5738, 0 failed, exit 0; tsc 0; build 0. Planner checks (read only): files newer than the prompt in src / public / scripts / functions/src and the root: exactly the page, the 80I2B list test and the new test file; `git status --short` 205 (= RESULT + the RESULT itself); no lock file; the page 185 lines LF, the filter is `r.template.status === 'archived'` only (:112-113), box shown when archivedCount > 0, the 1d sentence when no row is shown; the 80I2B test: the archived row expectation gone, :205 `.toBe(6)` (the old :206); new test file 180 lines LF, no .skip / .only; dist built 11:25. Accepted: RESULT §6-2 (the prompt's quotes carried 4 extra spaces of markdown indentation: planner error), §6-3 (untracked files, diffs written from the edits). Known flakes now two: phase79dCorrections 3c and phase80dPlatformValidationField (a timestamp race; a fix is a separate decision). Owner Done-when 3 MET ("เช็คแล้วทำงานปกติ", 11:28). Waiting for the owner to close 80I2C; then the planner moves the prompt and RESULT to `docs/completed/`. Next after that: 80I3 INTERROGATE when the owner brings it. Earlier (11:20): Owner agreed the 80I2C five statements and the two test edits ("โอเค", 11:04). Prompt written: `docs/PHASE_80I2C_PROMPT_HIDE_ARCHIVED.md` (Claude Sonnet 5.5 · High; 132 lines, LF, md5 9f18e470f601965b5e53afecd9f17189; baseline REQUIRED because the 80I2B final run had the known flake; build required; phase80i2bListAndMenu.test.tsx :195 deleted and :206 7 -> 6 by the owner's leave). Next: owner runs it, then planner VERIFY. Earlier (11:10): 80I2B Done-when 3 ALL MET (owner check list sent 11:02, every step OK; e3 "F5, both texts still there" unmarked in the list, owner confirmed it passed). Owner closed 80I2B (answer "ปิดเลย ตัวกรองไปทำเป็นเฟสเล็กแยก", 11:0x). The prompt (md5 1ef911e5...) and RESULT (md5 396129fb...) moved to `docs/completed/` by the planner (md5 checked after the move). Rules unchanged, no deploy. Owner comment on 3a: filter archived templates out of the list -> **V86** (Q57 A): archived templates hidden by default, a tick box "Show archived templates" shows them. 80I2C INTERROGATE opened; the planner put the five statements, including leave to change two expectations of `src/pages/__tests__/phase80i2bListAndMenu.test.tsx` (the rows list :186-196 holds the archived 'C prepared' row; the count 7 at :207). Next: owner agrees, then the 80I2C prompt. Earlier (2026-11-20 17:15): 80I2B planner VERIFY passed (section "Phase 80I2B — planner VERIFY" below). Two STOPs of the run were ruled by the owner inside the Claude Code session (V84, V85, as the RESULT reports them). Next: owner Done-when 3a-3g on the dev server (steps given in the chat), then the owner closes 80I2B; then the planner moves the prompt and RESULT to `docs/completed/`. Earlier (16:05): Owner agreed the five statements and answered Q56 A ("เห็นชอบ 5 ข้อและ Q56 = A", 15:46; V83). Prompt written: `docs/PHASE_80I2B_PROMPT_PREPARER_SIGNING.md` (Claude Opus 5.5 · High; 344 lines, LF, md5 1ef911e585f6bd59c503d8ab62b274fc; baseline carried if the change list is empty; build required; no rules change; two existing test lines may change, phase80i2HandEntryModel.test.ts:187 and phase80i2HandEntrySection.test.tsx:277). Every line anchor in it checked against the files by the planner before saving (14 corrected). Planner design choices stated in the prompt, for the owner to object to: a photo stored less than 10 minutes ago is never deleted by 'Delete unused photos' (a submission may be between its upload and its entry; relies on the PC clock); the list page uses `template.version` (UNVERIFIED that it equals the highest stored version: Claude Code confirms or STOPs). Planner correction of Q56 A: the sign window opens only once every step has a hand value, so the owner check stops at Sign disabled with its reasons; the window is first opened in the first real verification. Next: owner runs the prompt in Claude Code, then planner VERIFY. Earlier (15:50): Owner answered Q52-Q55 (V79-V82, section "Owner rulings for 80I2B"). Planner put the five statements (GOAL / ACCEPTANCE / SCOPE / BLAST RADIUS / NOT DOING) and Q56 (how the preparer's signing is checked live: a prepared record can never be deleted and blocks a new draft of its version) to the owner. Next: owner agrees or corrects, then the planner writes the 80I2B prompt. Earlier (15:40): 80I2 CLOSED by the owner (answer "ปิด 80I2 และย้ายไฟล์", chat "เริ่มเฟส 80I2B", ~15:38), with its correction (V75). The four 80I2 files moved to `docs/completed/` by the planner (a rename in the same folder; size and time unchanged; md5: prompt 999db548..., RESULT 95750bde..., correction prompt 5e57dc45... = the values recorded earlier; correction RESULT 5c1a7451..., 11064 bytes). 80I2B INTERROGATE opened: owner answered Q48 (V76), Q50 (V77), Q51 (V78), section "Owner rulings for 80I2B" below. Planner findings: (1) the accepted V4 draft says the Platform Validation Report is filled by the system, while the service and rules take typed text (resolved by V78); (2) `deleteLeftoverEvidence` (`templateVerificationService.ts:1449-1466`) refuses while the record exists, so it cannot remove a photo left in an OPEN draft by a failed submission (the case named in 80I2 RESULT §9). Asked Q52-Q55. Next: owner answers, then the planner states the five statements. Earlier (15:35): 80I2 + correction Done-when 3 MET (owner, 15:33, "เทสแล้วผ่านทั้งหมด"; no result table sent): the admin part (steps with photos via file input, a wrong value + correction, View photo) was run by Claude in Chrome (Sonnet) from the owner's main account with the planner's prompt; the owner did the Ctrl+V paste, the non-admin preparer entry and Delete draft, the no-permission view and the Admin Delete draft. So the new Storage rules are live (uploads accepted) and the create rule fits the limit. What these checks did NOT exercise: the delete rule's record + entry case (a failed submission's leftover in an open draft) and the Admin branch reached after two reads; both deletes ran after the record was gone (one document). The R18 paste came after the deploy (deviation; the live ruleset = repo, md5 2c5550e3...). Waiting for the owner to close 80I2 with its correction; then the planner moves the four 80I2 files to `docs/completed/`. Next after that: 80I2B INTERROGATE (signing, the two texts, the menu item V71, leftover-photo button, keep unsaved set edits, Q48). Earlier (15:00): Done-when 3a: the owner's paste (14:55, 158 lines, CR removed) has md5 2c5550e3cc0889730a2575d31e37b76d = the NEW repo storage.rules, not the 80I1 ruleset (2758cc5a...). So either the new rules were already deployed before the R18 paste (deviation, as 80I1) or the text was copied from the local file; asked the owner to read the time of the newest entry in the console Rules history. Live checks 3c-3h given step by step (order: c, d, e, f as a non-admin preparer; then g with h inside it). Earlier (14:50): 80I2 correction planner VERIFY passed: RESULT `docs/PHASE_80I2_CORRECTION_RESULT.md` (Sonnet 5.5; read from the owner's PC; the owner uploaded the 80I2 RESULT again by mistake, md5 95750bde..., unchanged). Pre-work as expected (4cf4cb4, 193 lines, dev server from the main folder); baseline carried (empty list); gate passed (old md5 2758cc5a..., lines 96/143/144/145 as stated); block extracted by program (48 lines, md5 c3c006b0...); new storage.rules 158 lines, LF, md5 2c5550e3cc0889730a2575d31e37b76d = byte for byte the planner's own build (cmp); diff only lines 96-143; final 309 / 5610, 0 failed, exit 0; tsc 0; build not run (not required). Planner checks: HEAD 4cf4cb4; `git status --short` 194 (= 193 + RESULT); no lock file; prompt unchanged (md5 5e57dc45...); files newer than the prompt: storage.rules, the RESULT, this file (planner). NOT done by the planner: vitest, tsc, rules compile. Next: owner Done-when 3a (paste the live Storage rules BEFORE deploying), then 3b deploy, then live checks 3c-3h. Earlier (13:30): Owner ruled **Q49 A (V75**, section "Owner rulings for 80I2"). Correction prompt written: `docs/PHASE_80I2_CORRECTION_STORAGE_RULES.md` (Claude Sonnet 5.5 · High; storage.rules lines 96-143 replaced by a given 48-line block, extracted by program from the prompt; expected new file md5 2c5550e3cc0889730a2575d31e37b76d, 158 lines, LF; baseline carried; build not required). Next: owner runs it, planner VERIFY, then the owner deploys storage (R18 paste first) and does the live checks 3c-3h (they also complete 80I2 Done-when 3). Earlier (12:05): 80I2 owner check b FAILED live (11:42): submitEntry of step 1 with a pasted PNG refused by Storage: "the calculator photo could not be stored at templateVerifications/QEib8ZCJMfvIcreCVYNJ_v2/evidence/s1_1/8633B443...E5A: ... (storage/unauthorized). Nothing was written." The section kept the value and the photo (3g works). Ruled out (owner screenshots): the IAM grant exists (service-511921681509@gcp-sa-firebasestorage... holds "Firebase Rules Firestore Service Agent"); the Administrator role holds prepare and approve; storage.rules on disk = deployed (md5 2758cc5a...). Rules Playground (UID given) fails at storage.rules :112 with "Function not found [firestore.exists] / invalid_argument" (not conclusive). Admin deletes of 68A / 68B files have worked (owner), so firestore.get from Storage rules works for ONE document. **Cause (planner, from the Firebase docs "Enhance with Cloud Firestore", firebase.google.com/docs/storage/security/rules-conditions): no more than TWO Firestore documents may be accessed in a single Storage Rules evaluation.** The 80H2 create rule reads FOUR (users, roles, the record, the entry); the preparer branch of its delete rule also reads four (the Admin branch reads one). The 80H2 VERIFY had carried "4 distinct documents, limit UNVERIFIED" to 80I; the planner never checked it against the docs: planner error. Consequence: no calculator photo can be stored by anyone, so no number step can be entered; a non-admin preparer could not delete a draft's photos. The 80I2 code is not at fault. Draft QEib8ZCJMfvIcreCVYNJ_v2 kept (locked, confirmed, no entry). Next: planner proposes storage.rules options that read at most two documents (upload and delete), owner decides, then a correction prompt. Earlier (11:45): 80I2 planner VERIFY passed (section "Phase 80I2 — planner VERIFY" below). Next: owner Done-when 3 (dev-server check a-f, incl. trying Snipping Tool Text Actions), then the owner closes 80I2; then 80I2B INTERROGATE (carry Q48, the aggregate result). Open: the folder `Claude outputs/` at the project root (a byte-identical copy of the 80I2 prompt, written by the app at 10:43 during the bridge drop; it made 80I2 run its baseline); owner to decide whether to delete it. Earlier (10:50): 80I2 INTERROGATE (chat "เริ่มเฟส 80I2"): owner answered Q43-Q47 (V70-V74, section "Owner rulings for 80I2" below) and said to write the prompt at once ("ตกลง เขียน Prompt ได้เลย", 10:32); the planner stated GOAL / ACCEPTANCE / SCOPE / BLAST RADIUS / NOT DOING in the reply AFTER writing the prompt (deviation from PROJECT_INSTRUCTION stage 1, recorded; owner to object before running if any is wrong). Prompt written: `docs/PHASE_80I2_PROMPT_HAND_ENTRY.md` (Claude Opus 5.5 · High; baseline carried; build required; no rules change). The device bridge dropped during the first write (10:4x); the file was written afterwards from the planner's copy (10:48). OCR auto-fill asked by the owner (10:44): NOT in 80I2 (owner chose option 1, 10:47): during the 80I2 check the owner tries Windows 11 Snipping Tool "Text Actions" (no app change); an in-app OCR (Tesseract.js, Apache-2.0, a new dependency) would be a separate small phase, measured first on 5-10 real calculator captures. Next: owner runs the 80I2 prompt in Claude Code, then planner VERIFY. Earlier (10:35): 80I1 CLOSED by the owner ("ปิดได้เลย", 10:25), with its correction (Q42). The four 80I1 files (prompt, RESULT, correction prompt, correction RESULT) moved to `docs/completed/` by the planner (md5 checked). Next: 80I2 INTERROGATE when the owner brings it (hand values step by step + calculator photo paste box V57 + preparer texts and signature; a Technician's way to the page; carried: 80I1 RESULT §9, a refused Save edits drops unsaved edits, deleteLeftoverEvidence button, the Firestore-call limits of 80H / 80H2 to test live). Earlier (10:30): 80I1 Done-when ALL MET (owner, 10:24, "2-4 ผ่านหมด"): Storage deployed (`--only storage`); the latest live Storage ruleset (owner paste, 158 lines, CR removed) has md5 2758cc5a6a456c6c6fdb29734690598f = repo storage.rules, so firestore.rules and storage.rules live = repo; dev server Create -> Delete draft with no red sentence (the list rule works live); 5g: the Staff role holds `recorderTemplates.edit` (owner), so Save ranges enabled is correct. Waiting for the owner to close 80I1; then the planner moves the 80I1 prompt, RESULT, correction prompt and correction RESULT to `docs/completed/`. Open (outside 80I): a role with a Settings permission cannot open Settings (AdminRoute). Earlier (10:25): 80I1 correction planner VERIFY passed: RESULT `docs/PHASE_80I1_CORRECTION_RESULT.md` (Sonnet 5.5; md5 1056d504..., = the owner's upload); pre-work as expected (4cf4cb4, 184 lines, dev server from the main folder); baseline carried (empty list); final 307 / 5578, 0 failed, exit 0; tsc 0; build not required. Planner checks (read only): storage.rules 158 lines, LF, md5 2758cc5a6a456c6c6fdb29734690598f; removing its lines 144-151 gives 277c51135d249092bc501a689382bdcc (the deployed file), so exactly the 8 prompt lines were added; numstat storage.rules 57/0, firestore.rules 349/0 (unchanged); `git status --short` 185 (= 184 + RESULT); the only file newer than the prompt in src, public, scripts, functions/src and the root config is storage.rules. NOT done by the planner: vitest, tsc. Next: owner `firebase deploy --only storage`, paste the latest Storage ruleset, dev-server Create -> Delete draft with no red sentence; and the Staff role's `recorderTemplates.edit` (5g, Save ranges enabled). Earlier (10:15): Owner answered **Q42 A** (fix the list rule now as an 80I1 correction). Correction prompt written: `docs/PHASE_80I1_CORRECTION_EVIDENCE_LIST_RULE.md` (Claude Sonnet 5.5 · High; storage.rules only, 8 lines: `match /templateVerifications/{verificationId}/evidence/{entryId} { allow list: if request.auth != null; }`; baseline carried; build not required). Check 5g (10:03, user testtt@scslims.com, role Staff, direct URL): page opens; Create verification draft disabled with "You do not hold the permission 'templateVerification.prepare'." — PASSED for prepare. Save ranges shown ENABLED for that user: correct only if the Staff role holds `recorderTemplates.edit`; asked the owner to check Settings -> Roles -> Staff. Earlier (10:05): 80I1 owner check (09:59): Roles tick works (Settings -> Roles, group "Template Verification (1/2)"; the owner ticked `prepare` on "Standard user"); 5a-5e OK; 5f OK but showed the red sentence the planner flagged: deleteDraft deleted `QEib8ZCJMfvIcreCVYNJ_v2`, then listAll of `templateVerifications/QEib8ZCJMfvIcreCVYNJ_v2/evidence` was refused (storage/unauthorized). Cause (planner, from the Firebase docs example `match /images/{imageId} { allow list }`): listing a folder is checked against a match one level below it; storage.rules has only `evidence/{entryId}/{sha256}`, so listing `evidence/` matches nothing (default deny). No photo existed, so nothing is left in Storage. A defect of the 80H2 rules (planner VERIFY of 80H2 carried it as a live test). 5g not done: the owner's test user cannot open Settings (Settings is `AdminRoute`, App.tsx; a role holding a settings permission still cannot open it: pre-existing, outside 80I, recorded as open). Asked: Q42 (fix the list rule now as an 80I1 correction, or in 80I2). Earlier (2026-11-20 09:20): 80I1 Done-when 3: the owner deployed the rules BEFORE the R18 paste (deviation, as 79B; owner answer "ข." 09:16). The live Firestore rules he pasted afterwards equal the repo `firestore.rules` (CR removed, md5 91c9ae3b1ff88cfa5ab29b0c1032c140, 1497 lines). Planner fact: the repo file minus lines 447-708 (the 80H / 80H2 block) = md5 d1f8ce8961f0cb3d5c877ef26fa271ab = the live rules after the 79C deploy. Retroactive check asked: the Firestore and Storage rulesets live just BEFORE this deploy (console history). **Firestore retroactive check PASSED (09:20):** the ruleset live just before (owner paste from console history, CR removed, 1235 lines) has md5 d1f8ce8961f0cb3d5c877ef26fa271ab = the post-79C live rules = repo minus lines 447-708; so the deploy added exactly the 80H / 80H2 block and changed nothing else. **Storage NOT deployed (09:38):** the latest live Storage ruleset (owner paste) has md5 8806ccf7eb24cff3607992655f08b1d3, 101 lines = `git show HEAD:storage.rules` exactly; the repo file (150 lines, md5 277c51135d249092bc501a689382bdcc, the 80H2 evidence block) was not deployed (cause unverified; the unquoted comma in PowerShell is the likely one, 80I1 RESULT 8.1-5). Consequence: deleteDraft deletes the record, then listAll of the evidence folder is denied and it throws the "could not be listed" sentence (templateVerificationService.ts:1402-1409). Asked: `firebase deploy --only storage`, then paste the latest Storage ruleset. **Storage deployed and checked (09:42):** the latest live Storage ruleset (owner paste, 150 lines, CR removed) has md5 277c51135d249092bc501a689382bdcc = the repo `storage.rules`; the ruleset before it = HEAD (above), so the deploy added exactly the 80H2 evidence block. Both rule files are now live = repo; 80I1 Done-when 3 DONE. UNVERIFIED, to watch in check 5f: whether listAll of `templateVerifications/{id}/evidence` (one level above the rule's `{entryId}/{sha256}` match) is allowed; if 5f shows the "could not be listed" sentence, bring it back. Next: Done-when 4 (tick the permission) and 5a-5g. Earlier (2026-11-19 13:20): 80I1 planner VERIFY passed (section "Phase 80I1 — planner VERIFY" below). Next: owner Done-when 3-5: paste the live Firestore and Storage rules for the R18 diff BEFORE deploying; deploy with `firebase deploy --only "firestore:rules,storage"` (quoted, PowerShell); tick the permission; dev-server check 5a-5g. Then the owner closes 80I1. Earlier (11:55): 80I1 prompt written: `docs/PHASE_80I1_PROMPT_VERIFICATION_SETUP_SCREEN.md` (Claude Opus 5.5 · High; baseline carried; build required); owner agreed the five statements ("ตกลง", 11:20) and answered Q41 (V69). Next: owner runs it in Claude Code, then planner VERIFY; rules deploy (R18 paste first) and the owner check on the dev server are in its Done-when. Earlier (11:35): 80I INTERROGATE opened (chat "เริ่ม 80I"). Owner answered Q35-Q40 (V63-V68, section "Owner rulings for 80I" below): 80I split into 80I1 / 80I2 / 80I3; 80I1 five statements put to the owner. Earlier (11:12): 80H2 CLOSED by the owner ("ปิด 80H2", 11:11), with its correction (V62). The four 80H2 files (prompt, RESULT, correction prompt, correction RESULT) moved to `docs/completed/` by the planner (md5 checked). Rules NOT deployed (with 80I). Next: 80I (screen) INTERROGATE when the owner brings it; carry the "Open for 80I" list of the 80H VERIFY, RESULT §10 of 80H2 and its correction, and the paste box (V57). Earlier (11:15 entry, written before the closure): 80H2 correction planner VERIFY passed (section "Phase 80H2 correction — planner VERIFY" below). Waiting for the owner to close 80H2 (with the correction); then the planner moves the four 80H2 files to `docs/completed/`. Next after that: 80I INTERROGATE. Earlier (10:30): owner ruled Q34 A (V62) and agreed 80H2 Done-when 3 (paste box and RESULT §10 go to 80I), 10:19. Correction prompt written: `docs/PHASE_80H2_CORRECTION_EVIDENCE_PATH.md` (Claude Opus 5.5 · High; baseline required). Next: owner runs it, then planner VERIFY, then 80H2 closes. Earlier (10:40 entry, written before the ruling): 80H2 planner VERIFY passed (section "Phase 80H2 — planner VERIFY" below). Earlier (2026-11-18 17:05): 80H2 prompt written: `docs/PHASE_80H2_PROMPT_VERIFICATION_EVIDENCE.md` (Claude Opus 5.5 · High); owner agreed the five statements ("ตกลง 5 ข้อ", 16:55: PNG/JPEG <= 10 MiB stored as given; 80H service test may be edited only to add the Storage fake and the photo argument). Next: owner runs it in Claude Code, then planner VERIFY. Earlier: 80H2 INTERROGATE opened (chat "เริ่ม 80H2"); owner answered Q30-Q33 (V57-V60 below). Earlier (16:40): 80H CLOSED by the owner (Q29 A); prompt and RESULT moved to `docs/completed/` by the planner. Next: 80H2 (evidence files in Storage) or 80I (screen) INTERROGATE when the owner brings it; carry the "Open for 80I" list of the 80H VERIFY. Earlier (14:35): 80H planner VERIFY passed. Earlier (11:55): 80H prompt written: `docs/PHASE_80H_PROMPT_VERIFICATION_STORAGE.md` (owner agreed the five statements and answered Q27 A / Q28 B, 11:49; rulings V47-V55 below). Earlier (11:45): 80H INTERROGATE opened (chat "ต่อไปเริ่ม 80H"). Before that (11:21): V4 DONE: the owner accepted the revised draft and the acceptance criterion (V46, "โอเค แบบนี้ใช้ได้"). Next: 80H (storage) INTERROGATE when the owner brings it; the accepted draft decides what must be stored. Draft: `docs/V4_REPORT_DRAFT_FORCE_REV3.html` (section "V4 report draft" below). Before that (10:36): 80G2 CLOSED (Q19 A). Next: V4 — the planner drafts the Verification Report with the real Force numbers (80G sets + 80G2 plan) and shows it to the owner BEFORE 80H (storage) is scoped, because the report decides what must be stored; to start in a new chat. Earlier: 80G CLOSED by the owner (Q15 A, 09:14); 80G2 INTERROGATE opened in the chat "เริ่มเฟส 80G ในแชทนี้". Planner measurement for 80G2 (greedy cover over the corrected sets, planner script outside the repo; a cell covers itself, the functions it calls and the outcomes it takes): Force 103 cells for 57 items + 104 outcomes, E2309 78 for 46 + 84, E2658 60 for 45 + 42 (upper estimates). Open owner question from the 80G correction VERIFY: add a separate type check of test files to PROJECT_INSTRUCTION. Redesign round opened in the chat "กลับมาทำงาน Verification and Validation (เฟส 80E)". Rulings V1-V20 below: a new verification process for every Recorder Template (blind hand calculation on mock-up inputs), and the report is rewritten for it. Before that: 80E PARKED by the owner 2026-11-13 ("มาผิดทางมาก ๆ ... เริ่มต้น Design กันใหม่"); the report design (R57-R68, E1-E4) is to be redone from the start in a new chat. Report rework rulings R57-R68 below;
split and the five statements agreed (R67). Owner hand check 80B a-d: **passed**
(owner, 2026-11-12; "เมื่อแก้ไฟล์แล้ว SHA256 เปลี่ยนไปจริง"). Next planned work after the rework: 81.
79C indexes deploy (the `signature` exemption): confirmed done by the owner, 2026-11-12.

**Planner: read `docs/reference/PROJECT_INSTRUCTION.md` first and follow it exactly.** Then the CLAUDE.md pre-work
checklist. Governing documents: `docs/adr/ADR-018-recorder-template-validation.md` (D2 trace, D5, D6, D7, D8, D11
storage and immutability, D12), `docs/reference/VALIDATION_EXECUTION_PLAN.md`, `docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md`,
`docs/reference/DATA_MGMT_MODULE_GLOSSARY.md` section Validation (:211-261; NOT :211-249).
Phase 78 files: `docs/completed/PHASE_78_PROMPT_REFERENCE_CASE_COMPARISON.md`, `docs/completed/PHASE_78_RESULT.md`
(section 8 = the exported types Phase 79 stores), `docs/completed/PHASE_78_WORKBOOK_VALUES.md`.

| Phase | Work | State |
|---|---|---|
| 78 | Reference Case + comparison engine. Pure code: no screen, no Firestore. | **CLOSED 2026-11-11** — owner closed after planner VERIFY |
| 79A | Dossier storage, no screen: case no. 1 in app code, one-line-per-formula trace, builder, service, rules, ADR-018 D11 note. | **CLOSED 2026-11-11** — owner closed after planner VERIFY. Rules NOT deployed. |
| 79B | The screen, no signing (R17): from the Recorder Templates list, run case no. 1 on the latest published version, save / replace / delete the draft, view results / not checked / trace; rules R19 + index exemptions ready; owner deploys and checks by hand. | **CLOSED 2026-11-11** — planner VERIFY passed; live run 1116 / 0 / 10; rules + indexes deployed by the owner, retroactive rules diff clean |
| 79C | Deviations and signing on screen (R21-R26): R6 statement stored, failed case needs a deviation, what you see is what you sign, signature size on screen, role case in the dossier rules, `signature` index exemption. | **CLOSED 2026-11-12** — planner VERIFY passed; rules deployed (live = repo); Force v2 dossier SIGNED by the owner |
| 79R | R28 rename: "Dossier" -> "Template Validation Record" on screen and in ADR-018, QMS procedure, glossary (R30-R33). | **CLOSED 2026-11-12** — planner VERIFY passed; owner deployed hosting and confirmed all Done-when checks |
| 79D | Corrections of a signed validation record on screen (R35-R40): no reset with a signed record, newest signed only + one open draft, reason, copied deviations, unsaved-change warning. | **CLOSED 2026-11-12** — planner VERIFY passed; owner deployed hosting and passed all Done-when checks |
| 80A | Report content (shared by PDF and HTML) + the full-results HTML file, built the same byte for byte every time, + its SHA-256 (R48-R50). Pure code + tests, no screen. | **CLOSED 2026-11-12** — owner closed after planner VERIFY |
| 80B | Verification Report PDF (prints the HTML's SHA-256) + download buttons + the fingerprint on screen (R41-R47, R49, R51-R55). | **CLOSED 2026-11-12** — owner closed after planner VERIFY; owner hand check a-d passed 2026-11-12 |
| 80C | Column "part of work" in the Builder (R59). | **CLOSED 2026-11-12** — planner VERIFY passed; owner reported tests / hand check passed. Rulings O1-O4 + ruling A below. |
| 80D | Platform Validation Report field on the validation record (R64, R69-R73). | **CLOSED 2026-11-12** — planner VERIFY passed; owner deployed hosting and passed the hand check. No rules change. |
| 80E | New PDF / HTML content for an assessor (R57-R63, R65) + Thai tone-mark stacking in the PDF (R68); needs 80C and 80D. | **PARKED 2026-11-13** by the owner after the run; not verified. RESULT `docs/completed/PHASE_80E_RESULT.md`. Code changes stay UNCOMMITTED and NOT DEPLOYED in the working folder (5 report source files + 4 test files changed; pdfThai.ts and the 80E test file new) — a hosting deploy would ship them. **Superseded 2026-11-16** by the verification redesign (V3: report content written anew); prompt and RESULT moved to `docs/completed/` by the planner at the owner's request, NOT verified. |
| 80F | Calculation inventory of a Recorder Template: every formula, what it reads, the order, template-set decimals, the branches (V5 step 1, V19). Pure code. | **CLOSED 2026-11-16** — owner closed after planner VERIFY (rebuild 0 mismatches; final 300 / 5346, 1 failed = known flake 3c, passed alone; tsc 0). Prompt and RESULT in `docs/completed/`. Done when 3 (owner reads the Force order table) still open |
| 80G | Probed evaluation (equal to evaluateMockup cell by cell) + mock-up input generator + which branches each input set went through (V8, V9, V17, V21-V27). | **CLOSED 2026-11-18** — owner closed after planner VERIFY of 80G and its correction (Q15 A). Prompts and RESULTs moved to `docs/completed/` by the planner. |
| 80G2 | The program proposes the hand-calculation sample: which cells, every formula and every branch outcome at least once (V5 step 2, V26). | **CLOSED 2026-11-18** — owner closed after planner VERIFY (Q19 A: workload accepted; Force 103 / E2309 77 / E2658 60 steps). Prompt and RESULT moved to `docs/completed/` by the planner. |
| 80H | Storage of the new verification: data model, service, firestore.rules (V47-V56). | **CLOSED 2026-11-18** — owner closed after planner VERIFY (Q29 A). Prompt and RESULT in `docs/completed/`. Rules NOT deployed (with 80I). |
| 80H2 | Evidence photos in Storage + `storage.rules` (V57-V60). | **CLOSED 2026-11-19** — owner closed after planner VERIFY of the phase and its correction (V62). Prompts and RESULTs in `docs/completed/`. Rules NOT deployed (with 80I). |
| 80I1-80I3 | Screen (V63): 80I1 set-up and test data; 80I2 hand values and preparer; 80I3 CP confirmation and approval. | **80I1 CLOSED 2026-11-20** (with correction Q42); rules deployed, live = repo. Prompts and RESULTs in `docs/completed/`. **80I2 CLOSED 2026-11-20** (with correction V75); prompts and RESULTs in `docs/completed/`. 80I2B INTERROGATE opened 2026-11-20 (V76-V78; one phase, V77); **80I2B CLOSED 2026-11-22**; **80I2C CLOSED 2026-11-22** (V86). 80I3 split (V88): 80I3 CP confirmation; 80I3B review + approve + view approved; 80I3C correction. **80I3 CLOSED 2026-11-23** (prompt and RESULT in `docs/completed/`; first live cpConfirmation write passed); **80I3B CLOSED 2026-11-23** (prompt and RESULT in `docs/completed/`; approval not exercised live, V93/V94); **80I3C CLOSED 2026-11-23** (prompt and RESULT in `docs/completed/`; rules deployed, live = repo; correction not exercised live, V103) |
| 80J | Report (V105-V120): 80J1 content + HTML file; 80J2 button + CP code field; 80J3 old report (P1). | **80J1 CLOSED 2026-11-23** (prompt, RESULT, samples in `docs/completed/`); **80J2 CLOSED 2026-11-23** (V116-V120; prompt and RESULT in `docs/completed/`; rules deployed); **80J3 CLOSED 2026-11-25** (V121-V125; prompt and RESULT in `docs/completed/`; hosting deployed 13:32) |
| 80K | Remove the old Template Validation Record (V126-V152): 80K1 code + tests; 80K2 rules block; 80K3 docs; final deploy. | **CLOSED 2026-11-26** — hosting deployed 2026-11-25, rules deployed 2026-11-26 09:30 (live = repo); indexes untouched (V140, V152); old data kept (V128); not committed (V151) |
| 81 | Impact class of a template change + "revalidation due" badge (ADR-018 D8, D10): 81A engine; 81B list page; 81C docs (V153-V160). | **81A CLOSED 2026-11-26** (with correction V158-V160; files in `docs/completed/`); **81B CLOSED 2026-11-26** (V161-V164; prompt and RESULT in `docs/completed/`; not deployed, not committed); **81C CLOSED 2026-11-26** (docs, V165-V170, with correction; files in `docs/completed/`; not deployed V168, not committed) |
| later | Record -> certificate PDF transfer check (ADR-018 D4). | Separate phase (R5) |

Numbers 80 and later are provisional.

## Batched hosting deploy (2026-11-29 12:3x, planner, chat "งานค้าง" -> "เอา 1 มา")
- Planner facts (docs/ only; the project folder was not connected, request refused by the app): last hosting deploy
  2026-11-25 ~21:25 (80K), last rules deploy 2026-11-26 09:30. RESULTs 81A-87A report no firestore.rules /
  storage.rules / CORS / index change. Six app files changed after 86B closed (2026-11-27 14:11), listed in
  `docs/completed/PHASE_87A_RESULT.md` Baseline (TemplateVerificationReview.tsx, reviewModel.ts,
  templateVerificationService.ts + three tests); no prompt or RESULT for them; never planner-verified.
- **V208** (owner, choice) Those six files were changed by Claude Code while the owner reviewed / approved a real
  verification; owner tried it and it works.
- **V209** (owner, choice) Planner checks the six files (read only: diff + tests) BEFORE any hosting deploy; then the
  deploy steps. Waiting: owner connects C:\Users\seela\Desktop\LIMS-New to the chat.
- Planner check of the six files (2026-11-29 12:5x, read only, GIT_OPTIONAL_LOCKS=0): `feature/trace-ui` f78d7d6,
  `git status --short` 132 (78 outside docs/), worktrees main + phase-75 (prunable in the planner shell), no lock file;
  no file outside docs/ newer than the 87A RESULT. Six-file diff vs HEAD (numstat 7/5, 9/5, 4/7, 14/13, 4/10, 4/13) holds
  three things only: (1) TemplateVerificationReview.tsx: the `alive` ref is set true on every mount (StrictMode fix,
  "Loading hand values..." forever); (2) approve and approveBlockers no longer require the approver to hold the latest
  confirmation of every formula (refusal + REVIEW_TEXT.notYours removed; every formula still needs one confirmation);
  three existing tests changed to match (owner ruling 2026-11-27, ADR-022 amended :7, :153-157); (3) carried from
  earlier phases: import validationDossierBuild -> templateVerification/documentSize (80K1) and `cpCode: null,` (81E).
  Tests with these files in place: 87A baseline 323 / 5863, 0 failed, tsc 0 (RESULT). Accepted.
- OPEN (docs, not a deploy blocker): QMS_PROCEDURE_LIMS_VALIDATION.md 5.4 (:136-141) and DATA_MGMT_MODULE_GLOSSARY.md
  :280 still say the approver confirms formula by formula; ADR-022 says any holder of approve. To fix in a docs phase.
- Deploy scope (read only): firestore.rules md5 13b65d191f626a0e720c8b31200ffef8 and storage.rules 2c5550e3cc0889730a2575d31e37b76d
  = live; firestore.indexes.json, firebase.json, cors.json, .firebaserc, package*.json unchanged vs HEAD; so HOSTING ONLY.
  firebase.json hosting predeploy: npm test, writePlatformValidationReport.ts, npm run build. cors.json (2025-11-28)
  allows GET/HEAD from "*"; whether it is on the bucket is checked by the live photo download (V207).
- Next: owner `firebase deploy --only hosting` + live check (steps given in the chat).
- Hosting deployed 2026-11-29 ~13:03 +07 (planner evidence, read only): predeploy report
  `docs/validation-reports/platform-validation-local-2026-11-29T06-03-05-940Z-f78d7d6a7da5.md`: 324 files / 5881 tests,
  0 failed, working tree DIRTY (expected, V151); dist/index.html 13:03:33, `.firebase/hosting.ZGlzdA.cache` 13:03:43.
  Live check (owner, 15:31): c PASSED (approved Force verification: hand values load; report shows calculator photos).
  a: screenshot shows the eight buttons; the "Download Template Verifications" ZIP (V207) not yet reported.
  b: the screenshot was the Recorder Templates page; the Re-verification column is on the Template Verification page
  (menu item, route /template-verification). Both asked again.
- Owner (15:33): a and b PASSED ("ผ่านหมด"). **Batched hosting deploy CLOSED 2026-11-29**: live hosting = working tree
  (85A-87A, 81B, the 2026-11-27 review / approve change); rules unchanged; NOT committed (V151, owner's timing).

## Owner rulings for 87A (2026-11-27 21:3x, chat "เริ่มเฟส 87A", choices)
Carried from the previous chat (handoff file, owner decisions): embed every calculator photo of a hand value in the HTML Verification Report; inside each step block, not an appendix; if any photo cannot be downloaded or its SHA-256 does not match `evidence.sha256`, do not create the report and name the failed step(s) / file(s); its own phase.
- **V204** (choice) Only the photo of each step's LATEST entry is printed (and downloaded); photos of earlier, corrected entries are not printed (they stay in Storage).
- **V205** (choice) Printed size: at most 80 mm wide and 60 mm high, aspect ratio kept, never enlarged.
- **V206** (choice) No sentence is added to the report saying the photos were checked against SHA-256.
- **V207** (choice) Downloading the photos from the deployed origin (Firebase Hosting; Storage CORS) is checked at the batched hosting deploy, together with the 85B / 86 backup buttons that read photos the same way. Planner fact: `cors.json` in the repo allows GET from origin "*"; whether it is applied to the bucket is UNVERIFIED.
Planner choices agreed by the owner: draft / prepared reports get the photos and the same failure rule; the evidence row keeps its text `fileName · SHA-256 ...` and the photo follows it; only the printed photos are downloaded and checked.

## Phase 87A — planner VERIFY (2026-11-27 22:2x) — PASSED
- RESULT `docs/PHASE_87A_RESULT.md` (Opus 5.5; 122 lines, md5 b78a163f747f087875cfd02cd71743f1 = the owner upload). Pre-work: `feature/trace-ui` f78d7d6, two worktrees (phase-75 left alone), 127 status lines; vite PID 788 on :5173 runs from `C:\Users\seela\Desktop\LIMS-New`; nothing from LIMS-New-Backup. Baseline RUN (required): change list = exactly the six expected files; 323 / 5863, 0 failed; tsc 0. Final (reported, not re-run by the planner): new file 18 / 18; whole suite 324 / 5881, 0 failed, exit 0 (+1 file, +18 tests); tsc 0; build 0.
- Planner checks on the owner PC (read only, GIT_OPTIONAL_LOCKS=0): HEAD f78d7d6; `git status --short` 132 (= expected); no lock file. Files newer than the prompt in src / functions/src / public / scripts / the root: exactly the three edited files and the new test. md5 / lines = RESULT: content 6f94d0fe... 1209, html 081fa0bc... 296, download 6301e4d7... 177, test ad8733f7... 551; LF; no .skip / .only. numstat 5/0, 2/1, 76/1. Diffs read in full: photo keyed by `result.latest.id` through `safeDrawing`; `.calc` max 80 mm x 60 mm; the img in the evidence cell after the text, only when photo != null; `loadReportPhotos` = latestEntries, evidence not null / undefined, ascending stepNo, every failure collected, the exact message; Firebase imported dynamically only when a latest entry has a photo; no catch. dist/index.html rebuilt.
- RESULT section "wrong or incomplete", accepted: (1) evidence `undefined` would throw in the unchanged content builder; real data cannot hold it (planner read `templateVerificationService.ts:341-343`: `documentToEvidence` refuses undefined), so P7 "report saved" uses null: accepted. (2) the prompt said steps without a photo print "byte for byte as today"; every report now has the one extra `.calc` style line (planner wording imprecise; the step blocks are unchanged). (3) an entry of a step not in the plan would be fetched but not printed (not possible in real data; left as specified). (4) one failure line per step (SHA-256 checked before the content type): accepted.

## Owner rulings (2026-11-27 14:3x, planner chat "ทบทวน Process การ Verify records และ certificate", choices)
Planner read only: `PHASE_86B_STATUS.md`, ADR-018 D4, ADR-022 D2-D7 / D11 / open questions,
`QMS_PROCEDURE_LIMS_VALIDATION.md` 5.2-5.3, `src/types/templateVerification.ts`. No code changed.
- **V202** (choice) Record -> certificate transfer check (ADR-018 D4, R5): data = **mock-up**, checked **once per
  template version** (not every issued certificate). Reverses the reading of ADR-018 D4 "for a generated certificate".
  OPEN, UNVERIFIED: whether the PDF template is versioned and pinned to a record like the Recorder Template. If it is
  not, a later PDF-template edit changes certificates while the check still reads passed -> must be answered at the
  start of that phase. Owner: the existing Template Verification process (all mock-up) needs no change.
- **V203** (choice, after the planner raised the record-integrity point once) Hand calculation of a Template
  Verification may be done by **Claude (AI) through the Chrome extension**, on condition that the record says so
  truthfully. Planner facts: `HandEntry.enteredBy` (`src/types/templateVerification.ts`:130) is the signed-in uid, so
  today an AI entry would read as the Preparer's own hand value; `calculatorUsed` (:79) is one free-text field per
  verification; ADR-022 D4/D5 and QMS 5.3 say the Preparer calculates by hand with a calculator photo. Therefore
  **no AI-entered step until** ADR-022, QMS 5.3 / section 8, the glossary (Hand Value, Preparer), the report wording
  and the app's stored record are changed (a new phase; Claude never signs). Planner notes recorded once: the AI sees
  the whole page, so "app value hidden until submit" rests on the AI's statement unless the value is not on the page
  before submission (UNVERIFIED); an assessor may question an AI tool as the independent check; a Windows calculator
  app is outside the Chrome extension.
  Questions for that phase's INTERROGATE: per-step or per-verification record of who / what calculated; evidence in
  place of the calculator photo (web-calculator screenshot, a computation log with the substituted expression, or
  both); what the Preparer's review covers; whether the app value is in the page before submission; independence
  (the AI calculates from the formula shown, not from the app's code).

## Phase 85B — planner VERIFY (2026-11-27 11:2x) — PASSED
- RESULT `docs/PHASE_85B_RESULT.md` (Opus 5.5; 160 lines, LF, md5 e32d2724281d4aed9d9ecd99fb003530 = the owner upload).
  Pre-work: `feature/trace-ui` f78d7d6, two worktrees (phase-75 untouched), 113 status lines; vite (PID 788, :5173)
  serves `C:\Users\seela\Desktop\LIMS-New` (command line + probe of the 85B prompt file, with an SPA-fallback
  control); nothing from LIMS-New-Backup. Baseline carried (empty change list since the 81E RESULT; 317 / 5815).
  Final (reported, not re-run by the planner): 319 / 5833, 0 failed, exit 0 (+2 files, +18 tests); tsc 0; build 0.
  Mutation (SHA-256 comparison always equal -> only test f fails; restored, 11 / 11).
- Planner checks on the owner PC (read only, GIT_OPTIONAL_LOCKS=0): HEAD f78d7d6; `git status --short` 116; no lock
  file. Files newer than the prompt: exactly the two edited and two new code / test files, the RESULT, and this file +
  PROJECT_INSTRUCTION.md (planner). md5 / line counts of the four = RESULT section 3; LF. Unchanged (md5): both 85A test
  files (8c8fbf56..., 24efd479...), driveBackupService.ts (d6664161... = 85A), verificationEvidence.ts, fakeFirestore.ts.
  `buildTemplateVerificationsBackup` read in full: whole `templateVerifications` (no status filter), per-verification
  `entries` / `cpConfirmations` by direct path (no collectionGroup, no listAll), sorted by _verificationId then _docId,
  ranges, four JSON files always written, photos only for entries with evidence, `getBytes(ref(getStorage(),
  evidence.path))` one at a time, SHA-256 mismatch listed AND written, a failed photo listed and not written, photos
  STORE, manifest.photos only on this kind. 85A functions untouched (only the `kind` type line changed). Window: third
  button, handleExport branch, photo lines and the two yellow lists; tick box not passed. No `.skip` / `.only`.
- Accepted (RESULT section 7): expected status count 117 was a planner error (backupExportService.ts was already
  untracked; 116 is right); F2 ":183" is the tick box, not a download button (planner error, harmless); "everything
  else must be additions" could not hold for the two changed type lines (planner wording); `evidence` undefined treated
  as no photo; `getStorage()` inside the per-photo try; subcollection names as literals.
- Not exercised: a real ZIP from the live database and Storage, and whether the bucket allows `getBytes` (CORS, F8):
  owner Done-when 2.

## Phase 85A — planner VERIFY (2026-11-26 16:3x) — PASSED
- RESULT `docs/PHASE_85A_RESULT.md` (Opus 5.5; 189 lines, LF, md5 07d66d7e62ed6020f1d7b2e0c7192604; = the owner upload).
  Pre-work: `feature/trace-ui` f78d7d6, two worktrees, 100 status lines; vite (PID 34512, :5173) serves
  `C:\Users\seela\Desktop\LIMS-New` (probed by a main-folder-only file); nothing from LIMS-New-Backup. Baseline carried
  (empty change list shown; 315 / 5800). Final (reported, not re-run by the planner): 317 / 5815, 0 failed, exit 0;
  tsc 0; build 0.
- Planner checks on the owner PC (read only, GIT_OPTIONAL_LOCKS=0): HEAD f78d7d6; `git status --short` 106 (as
  expected); no lock file. Files newer than the prompt: exactly the five named code / test files, the RESULT and this
  file (planner). Line counts, LF and md5 of all five = RESULT section 3. `git diff` of driveBackupService.ts = the 4
  `export` words only. `backupExportService.ts` (173 lines) read in full: the 12 collections in the stated order,
  `getDocs(query(collection(...)))`, voided filter on `records` only, every file always written, `_docId` sort, manifest
  as specified, uint8array DEFLATE 6, no Storage, no write. Modal diff read in full: tick box text, the section and two
  buttons, `handleExport` (no history), success box with per-collection counts and voided line; Jobs `handleDownload`
  unchanged. No `.skip` / `.only` in the two new test files.
- Accepted (RESULT section 7): `getFirestore` added in the test's mock factory (fake unchanged); the Jobs button's
  onClick wraps `handleDownload` to set `lastKind` (prompt 2c vs 2d conflict: planner error); "Running…" only on the
  running Jobs button; `BlobPart` cast; F4 wording (the planner had not grepped `src/` for the locks constant: planner
  error, harmless).
- Not exercised: a real ZIP from the live database (owner Done-when 2).

## Owner rulings for 85 (2026-11-26, planner INTERROGATE in the chat "เริ่ม backup (V53)", choices)
Facts (planner, read only on the owner PC): the in-app backup is Settings -> "Backup & Export" (`SettingsPage.tsx:290`,
Settings is AdminRoute) -> `DriveBackupModal.tsx` (322 lines) -> `downloadBackup` in `src/services/driveBackupService.ts`
(270 lines): one ZIP built in the browser with JSZip, `jobs` only (:154) plus Job equipment attachments from Storage
(:206-219), tick box "include deleted" for jobs (:158-160), history of the last 10 runs in localStorage (:30-66). No
restore from a ZIP exists. Not in the backup: `recorderTemplates`, `recorderTemplateVersions`,
`recorderTemplateActiveLocks`, `pdf_templates`, `pdfTemplateVersions`, `pdfTemplateArchive`, `records`,
`recordNumberCounters`, `certificateLayouts` (+Events), `dataRecordLayouts` (+Events), `templateVerifications` (+
`entries`, `cpConfirmations`), `templateVerificationRanges`, evidence photos in Storage
(`templateVerifications/{id}/evidence/{entryId}/{sha256}`). Every one of these is readable by any signed-in user
(`firestore.rules` read lines :316, :343, :355, :1250, :1280, :1303, :706, :843, :820, :833, :856, :869, :511, :569,
:602, :642; `storage.rules` :125): no rules change is needed to read them. Records are voided by status 'voided' (`src/types/index.ts:1283`), not
deleted. Only test touching the modal: `SettingsPage.phase48g.test.tsx:41` (mocks it to null).
- **V178** (choice) "Templates" in the backup = Recorder Templates AND PDF templates (certificate / data record).
- **V179** (choice) Voided calibration records follow the existing tick box "include deleted" (unticked = left out).
- **V180** (choice) The evidence photos of Template Verifications go into the ZIP as files.
- **V181** (choice) Separate download buttons per category, not one ZIP with everything.
- **V182** (choice) Four buttons: Jobs (the existing one, unchanged) / Templates (Recorder + PDF) / Calibration Records
  / Template Verifications with their photos. The tick box applies to Jobs and Calibration Records.
- **V183** (choice) Two phases, each in a new chat: 85A = the Templates and Calibration Records buttons; 85B = the
  Template Verifications button with the photos.
- **V184** (choice) Owner agreed the 85A five statements and the planner choices: one `<collection>.json` per
  collection + `manifest.json`; Templates = recorderTemplates, recorderTemplateVersions, recorderTemplateActiveLocks,
  pdf_templates, pdfTemplateVersions, pdfTemplateArchive (archived always included); Records = records (voided per the
  tick box) + recordNumberCounters + certificateLayouts/Events + dataRecordLayouts/Events (always all); PDF-template
  images referenced by URL stay as URL text; history stays Jobs only; no restore; no automatic backup.
- **V185** (choice) Planner finding: customers, customerInstruments (+ logs), equipmentControl, users / roles and
  serviceRequests are not in any backup either. Recorded as a later phase after 85B, not in 85A / 85B.

## Owner rulings for 86 (2026-11-27, planner INTERROGATE in the chat "เริ่ม backup ชุดที่เหลือ (V185)", choices)
Planner pre-work (read only, GIT_OPTIONAL_LOCKS=0): `feature/trace-ui` f78d7d6, `git status --short` 116, worktrees main +
phase-75 (prunable in the planner shell only); dev server folder not visible from the planner shell.
Planner facts: every V185 collection is readable by any signed-in user (`firestore.rules` users :22, customers :87,
customerInstruments :118, customerInstrumentLogs :141, equipmentControl + usageLogs / calibrationEvents / documents /
conversionEquations / constants :969-988, serviceRequests :1015, roles :1034, calPlanDocuments :1376); user subcollections
notifications / preferences readable by the user or an admin (:34-47). Storage reads (`storage.rules`): customerInstruments
photos :74, customerInstrumentLogs files :87, equipmentControl/** :63. Files are named by: customerInstruments `photos`
lists (`storagePath`, `customerInstrumentPhotos.ts:17-19`), customerInstrumentLogs `attachments[].path`
(`customerInstrumentLog.ts:58-68`), equipmentControl documents `storagePath` (`equipmentControlService.ts:524-532`),
calPlanDocuments `storagePath` (:626-638, Storage `equipmentControl/_common/cal_plan/`). No code writes
`customers/{id}/files` or user avatars (planner grep). Passwords are in Firebase Auth, not in `users`. `customers` hold
`portalCode`. About 25 other collections used by the app are in no backup either (settings, system, certificate_number_configs,
certificateNumberAllocations, jobNumberAllocations, unitConversionRules, the pop-up lists, document_index, staffDocuments,
trainingRecords, notifications, jobLogs, staffLogs, equipment, spreadsheet_templates, ...).
- **V194** (choice) Only the V185 group now (customers, customerInstruments + logs, equipmentControl, users / roles,
  serviceRequests); the other collections are not in this series.
- **V195** (choice) Storage files of this group go into the ZIP as real files.
- **V196** (choice) `portalCode` is kept in the backup as stored (the ZIP must be kept safe like the other backups).
- **V197** (choice) Separate buttons per group: Customers + customer instruments / Equipment Control / Users + Roles /
  Service Requests.
- **V198** (choice) Two phases, each in a new chat: 86A = Customers + instruments, Users + Roles, Service Requests;
  86B = Equipment Control.
- **V199** (choice) `calPlanDocuments` (with its files) goes into the Equipment Control button (86B).

## Phase 86A — planner VERIFY (2026-11-27 12:0x)
RESULT `docs/PHASE_86A_RESULT.md` (Opus 5.5; md5 ad46fc36357217ea06a68a3cb7557b09 = the owner upload, 154 lines). Reported:
pre-work as expected (f78d7d6, two worktrees, 117 lines; vite PID 788 from `C:\Users\seela\Desktop\LIMS-New\node_modules`);
baseline carried from 85B (empty change list shown); gate 1a / 1b passed; final 321 / 5850 (5833 + 17), 0 failed, exit 0;
tsc 0; build 0. Planner checks (read only, GIT_OPTIONAL_LOCKS=0): HEAD f78d7d6 on `feature/trace-ui`; `git status --short`
120; no lock file; prompt unchanged (md5 bbf3f83c...); files newer than the prompt: backupExportService.ts, DriveBackupModal.tsx,
the two new test files, the RESULT, this file (planner) only, so no existing test was touched; md5 and line counts = RESULT
§Files (471 / 551 / 333 / 232, LF); no `.skip` / `.only`; buildBackup gains only the `documents` return (callers unchanged);
namedCustomerFiles reads every array under `photos` (storagePath) and `attachments` (path), first naming kept; files at
`files/<path>` STORE, one at a time, failures listed and the ZIP continues; Users & Roles / Service Requests read no Storage;
handleExport passes the tick box only to Records. NOT done by the planner: vitest, tsc, build.
Planner errors found by the RESULT (accepted): Done-when 2a "seven buttons under Other backups" = six there (the seventh,
Jobs, is above); Task 3d "four existing rows" = three under Other backups; LogAttachment is :58-67; the rules anchors were
the `allow read` lines. Open (RESULT §5): `storage.rules:32` allows `customers/{id}/files/*` and firestoreOwnership names
Storage `customers/{id}/**`; no current code writes there; whether old files exist is unknown (owner looks in the console).

## Phase 86B — planner VERIFY (2026-11-27 14:2x) — PASSED
RESULT `docs/PHASE_86B_RESULT.md` (Opus 5.5; md5 f0cdf31945e15d562e86913e803b99a4 = the owner upload, 135 lines). Reported:
pre-work as expected (f78d7d6 on `feature/trace-ui`, two worktrees, 121 lines; vite PID 788 from
`C:\Users\seela\Desktop\LIMS-New\node_modules`); baseline carried from 86A (empty change list shown); gate 1a / 1b passed;
final 323 / 5863 (5850 + 13), 0 failed, exit 0; tsc 0; build 0. Prompt errors: none found (3 notes, accepted).
Planner checks (read only, GIT_OPTIONAL_LOCKS=0): HEAD f78d7d6; `git status --short` 124; no lock file; prompt unchanged
(md5 f5268e07...); files newer than the prompt: backupExportService.ts, DriveBackupModal.tsx, the two new test files, the
RESULT, this file (planner) only, so no existing test touched (86A test md5s unchanged: 9174f7ed..., aaf38c16...); md5 and
line counts = RESULT §Files (631 / 593 / 357 / 182, LF); no `.skip` / `.only`; `collectionGroup` / `listAll` appear only in
comments; buildEquipmentControlBackup reads each of the five subcollections by direct path per equipment, no status filter;
storagePath non-empty string -> named (dedup, first kept), otherwise -> noPath with name, no use of `url`; files at
`files/<path>` STORE, failures listed, ZIP continues; buildCustomersBackup does not set noPath; modal: import, kind,
handleExport branch (tick box not passed), row after Service Requests, yellow noPath block after the failed list.
NOT done by the planner: vitest, tsc, build.

## Owner rulings for 86B (2026-11-27, planner INTERROGATE in the chat "เริ่ม 86B", choices)
Planner pre-work (read only, GIT_OPTIONAL_LOCKS=0): `feature/trace-ui` f78d7d6, `git status --short` 120, no lock file;
code files newer than the 86A RESULT: none (find -newer, empty); dev server folder not visible from the planner shell.
Planner facts: `equipmentControl` + usageLogs / calibrationEvents / documents / conversionEquations / constants read if
signed in (`firestore.rules` :968-990); `calPlanDocuments` read if signed in (:1375-1378); Storage
`equipmentControl/{equipmentId}/**` read if signed in (`storage.rules`:62-64; the plan files sit at
`equipmentControl/_common/cal_plan/`, `equipmentControlService.ts`:618). Files are named by `documents.storagePath`
(written :513/:531) and `calPlanDocuments.storagePath` (:618/:633); `EquipmentDocument.storagePath` is optional
(`src/types/index.ts`:1684). No other Equipment Control field names a Storage file (planner grep of uploads).
- **V200** (choice) A document (equipment `documents` or `calPlanDocuments`) with no string `storagePath` is NOT
  downloaded and no path is guessed from its `url`; it is listed (collection, equipment, document, name) in the manifest
  and in a yellow list in the result box. Its JSON stays in the ZIP.
- **V201** (choice) Only files a document names go into the ZIP (as 85B / 86A); no listing of the Storage folder.

## Owner rulings for 85B (2026-11-27, planner INTERROGATE in the chat "เริ่ม 85B", choices)
Planner pre-work (read only on the owner PC): `feature/trace-ui` f78d7d6, `git status --short` 112, worktrees main +
phase-75 (prunable in the planner shell), no lock file; nothing outside docs/ newer than PHASE_81E_RESULT; 01-About-Me
not connected. Planner facts: entries' `evidence.path` names the Storage photo (`src/types/templateVerification.ts:107-117`);
`sha256HexOf` is pure (`verificationEvidence.ts:32-39`); the Jobs backup uses `getBytes` (`driveBackupService.ts:214-215`),
the app shows photos with `getDownloadURL` (`templateVerificationPhoto.ts:13`). UNKNOWN: whether `cors.json` (repo root)
was ever applied to the Storage bucket; `getBytes` in a browser needs it. The owner's dev-server check decides.
- **V189** (choice) The Template Verifications ZIP holds every status: draft, prepared and approved.
- **V190** (choice) Photos: only those an entry names (entries and corrections); no leftover Storage files.
- **V191** (choice) Each photo's SHA-256 is checked against `evidence.sha256`; a mismatch is listed on screen and in
  manifest.json, and the photo is still written.
- **V192** (choice) A photo that cannot be downloaded does not stop the ZIP: left out, listed on screen and in
  manifest.json (as the Jobs button does).
- **V193** (choice) Owner agreed the 85B five statements and the planner choices: four JSON files
  (templateVerifications, templateVerifications.entries, templateVerifications.cpConfirmations,
  templateVerificationRanges; subcollection documents carry `_verificationId`), photos at
  `photos/<verificationId>/<fileName>` stored without recompression, one photo at a time; the tick box does not apply;
  no history, no restore, no automatic backup, no rules change, no deploy.

## Owner rulings for 81E (2026-11-27, chat "แก้ type error ที่บรรทัด 199 ของไฟล์เทสต์ (V177)")
- **V186** (choice) Fix the cpCode error in all six test files (`cpCode: null,` in each `draftRecord`), not only the
  phase80i3cCorrection :199 of V177.
- **V187** (choice) A type check of test files (tsconfig.json excludes them) is a separate later phase, not 81E;
  81E does not measure the other test-file errors.
- **V188** (choice) Phase name 81E.

## Phase 81E — planner VERIFY (2026-11-27 10:4x)
RESULT `docs/PHASE_81E_RESULT.md` (Sonnet 5.5; md5 1b91c3bf95d39b2beb66db7e8133040e = the owner upload, 143 lines). Reported: pre-work as expected (f78d7d6, two worktrees, 107 lines; vite PID 788 from `C:\Users\seela\Desktop\LIMS-New\node_modules`); baseline carried (empty change list shown); gate 1c exactly the six cpCode TS2322, exit 2; after the edit the scratch check printed nothing, exit 0; final 317 / 5815, 0 failed, exit 0; tsc 0; build not run (test files only).
Planner checks (read only, GIT_OPTIONAL_LOCKS=0): HEAD f78d7d6 on `feature/trace-ui`; `git status --short` 112; no lock file; prompt unchanged (md5 9d286bfc...); files newer than the prompt: the six test files, the RESULT, this file (planner) only; the six test files match the prompt's after-MD5 and line counts, LF, `    cpCode: null,` at :201 / :201 / :175 / :213 / :222 / :224; the four clean files' diff is that one added line only; phase80i1 and phase80i3c minus the new line = their before-MD5 (adf961a6..., fe77746f...), so nothing else in them changed. NOT done by the planner: vitest, tsc.

## Phase 81B — planner VERIFY (2026-11-26 14:0x)
RESULT `docs/PHASE_81B_RESULT.md` (Opus 5.5; md5 5ce602502362ea9e1d7ceed91b336f9e = the owner upload, 200 lines, LF).
Reported: pre-work as expected (f78d7d6, two worktrees, 88 lines; vite PID 34512 from `C:\Users\seela\Desktop\LIMS-New\node_modules`);
baseline RUN 314 / 5788, **0 failed** (the V164 test passed), tsc 0; gate 1a / 1b / 1c passed before any edit (1b: the record
snapshot is `published.snapshot` of the stored version, `templateVerificationService.ts:616`, :666); final 315 / 5800, 0 failed,
tsc 0, build 0 (`TemplateVerificationListPage-*.js` 15.89 kB). Tests a-l pass (12 `it(`).
Planner checks (read only on the owner PC): HEAD f78d7d6, `feature/trace-ui`, `git status --short` 91, no lock file; files
newer than the prompt: the page, the new test file, the RESULT, this file (planner) only; page 350 lines / 16278 B, test
435 / 19821 B, LF; numstat page 178 / 13; the removed lines are only the old :20-21 comment, the type import, and rowOf /
load / the row map being reshaped (Verification status computed as before); `templateImpact` imported by the page and the
two tests only (V156); 4 lines hold U+2013; texts = V163 character for character; tones as the prompt; Re-verification th / td
after Verification; changes row inside the shownRows map, `data-testid="revalidation-changes"`, colSpan 6; still one
getAllVersions and one listForTemplate per template; revalidationOf catches every throw; no `.skip` / `.only`.
Not done by the planner: vitest, tsc, build. Carried (RESULT §9, same as the planner note in the prompt): a field that a
later phase normalises in `documentToTemplate` would show as a change against older approved records; the Show changes
table makes it visible. Owner Done-when 2 open. Note: the existing 80I2B mock `t-draft` now shows a red reason in cell 5
(its mock records have no snapshotJson); test data only.

## Phase 81A correction — planner VERIFY (2026-11-26 11:4x)
RESULT `docs/PHASE_81A_CORRECTION_RESULT.md` (Sonnet 5.5; md5 b3747895f2c64399834c88b4b4b5b1db = the owner upload).
Reported: pre-work as expected (f78d7d6, two worktrees, 86 lines, vite PID 34512 from the main folder); baseline carried
(empty change list shown); templateImpact.ts 675 lines / 24696 B, test 878 / 51189 B, LF; 81A test file 114 -> 138 tests
(rows :144-147, :164 changed as the prompt allows; 24 new); final 314 files / 5788 tests, **1 failed**, exit 1; tsc 0;
build not run (the file is still imported only by its test).
Planner checks (read only): HEAD f78d7d6; `git status --short` 87 (86 + RESULT); files newer than the correction prompt:
the two files, the RESULT, this file (planner) only; the only new import is `extractPlaceholders` from
'../reportBlockText' (`templateImpact.ts:34`; that module imports types only); no `.skip` / `.only`; `templateImpact`
is named in one src file only (its test). Independent re-run (planner script, esbuild, outside the repo): the three
fixtures vs clone / JSON round trip -> none; Force ENV ROUND(AVERAGE -> ROUND(MAX -> computational "block text
expression" and revalidationState 'required'; words added outside braces and spaces inside braces -> cosmetic; the four
unit fields -> cosmetic (four changes); conversionEnabled -> computational; summaryFields F0/FN swapped -> one structural
"item order" with the key arrays; sections reversed -> none. All as V158-V160.
**The failure:** `src/pages/__tests__/phase80i3cCorrection.test.tsx` "a: with approve" :458 (`toasts()` empty after
`findByText` of the new draft); failed alone 4 / 4. Not caused by this phase: the file was last modified 2026-11-23,
nothing it imports changed (only templateImpact.ts and its test are newer than the prompt, and templateImpact.ts is
imported by no page). Mechanism (planner reading): the toast is removed after 3000 ms of real time
(`src/hooks/useToast.ts:32-39`) and the test reads it only after the page has reloaded; a slow PC makes it fail. Same
test failed once in the 80J3 final run and passed alone then. The Claude Code session reports an owner ruling (treat as
flaky). OPEN: a small test fix phase (read the toast before the reload, or with fake timers), owner's choice when.

## Phase 81A — planner VERIFY (2026-11-26 11:0x)
RESULT `docs/PHASE_81A_RESULT.md` (md5 461b4a562161ca924b7062fa0576c96f = the owner upload). Reported: pre-work as
expected (f78d7d6, two worktrees, 82 lines; vite PID 34512 from `C:\Users\seela\Desktop\LIMS-New`); baseline RUN
313 / 5650, 0 failed, tsc 0; final 314 / 5764, 0 failed (+1 file / +114 tests), tsc 0; build not run (new files only).
Planner checks (read only on the owner PC): HEAD f78d7d6, `git status --short` 85, no lock file; files newer than the
prompt: `templateImpact.ts` (625 lines, 22272 B), `phase81aTemplateImpact.test.ts` (664 lines, 40700 B), the RESULT,
this file (planner) only; LF only; imports types only; no Firebase / Date.now / Math.random / Intl / toLocale /
localeCompare; no `.skip` / `.only`; nothing else imports the new file. Rule sets are mapped types over each
interface's keys (`templateImpact.ts:147`, :311). Independent re-run (planner script, Linux VM, esbuild 0.24.2,
outside the repo): the three fixtures vs a clone and vs a JSON round trip -> 'none'; formula label -> cosmetic;
formula expression -> computational; added formula column -> computational; added number column -> structural;
unknown top key -> computational; revalidationState neverVerified (none / prepared only), verified, covered,
recommended, required, and c2 used over c1 — all as specified.
Planner errors found by the RESULT: (A) the agreed table puts report-block `text` as cosmetic, but text blocks hold
calculations: 32 / 32 Force text blocks contain `{...}`; planner check: Force block ENV with ROUND(AVERAGE -> ROUND(MAX
gives one change, cosmetic. Template Verification never checks text-block calculations
(`calculationInventory.ts:159` skips non-table blocks). (B) the flaky list named two test files deleted in 80K1.
(C) Task 1b's read list was too narrow (`recorderTemplateMockup.ts` needed). (H) anchor :142-158 should be :142-157.
Open points: (D) position of list items without `order` (summaryFields, customFunctions, recordInputs, directions,
directionInputs, recordStandards) is not reported; summary evaluation is topological
(`recorderTemplateMockup.ts:361-381`). (E) unit fields are labels by rule (`types/index.ts:667-676`, ADR-014 D5) and
conversion is display only (:694-711), yet classed computational. (F) resolved: `partOfWork` is read nowhere in app
code except `templateImpact.ts:152`; cosmetic stands. (G) noted only (owner ruling stands).

## Owner rulings for 81 (2026-11-26, planner INTERROGATE in the chat "เริ่มเฟส 81")
Planner facts (read only, f78d7d6): version snapshots cannot be updated (`firestore.rules:346`) but an Admin may delete
a version no calibration record pins (`recorderTemplateService.ts:839-860`; a Template Verification does not block
it); every Template Verification keeps its own copy of the template (`snapshotJson`, `verificationRecord.ts:195`);
`numberFormat` is not read anywhere under `src/modules/recorder/formula` (display only); the list page shows the
latest stored version and its newest record's status (`TemplateVerificationListPage.tsx:67-83`, :148-151);
`listForTemplate` returns whole records (`templateVerificationService.ts:414-419`). ADR-018 D10 ("Cosmetic:
revalidation not recommended") and ADR-022 D12 ("a new version is verified on its own") disagreed: settled by V153.
- **V153** The impact class decides what follows (ADR-018 D10): Cosmetic -> the earlier approved verification still
  applies, no new verification needed; Structural -> a new verification recommended; Computational -> a new
  verification required. ADR-022 D12 wording to be updated to match (docs phase).
- **V154** The new version is compared with the template copy held by the newest APPROVED Template Verification of
  that template (all changes since the last verification; works even if that version was deleted). No approved
  verification at all -> "never verified", no class.
- **V155** The comparison and its class are computed when the page opens, from the two copies that cannot change;
  nothing new is stored, no rules change, no rules deploy.
- **V156** Shown on the Template Verification list page (side menu) only. Not on the verification page, not on the
  Recorder Templates list, no "Superseded" line on older approved records.
- **V157** (10:4x) Split agreed: 81A engine, 81B list page, 81C docs. Class table agreed as written in the 81A prompt; an added or removed formula column (or formula report column) is Computational, not Structural as ADR-018 D10 lists it (a new formula was never hand-checked). Section / column `order` Structural, subject to the 81A gate (Claude Code confirms order cannot change a value).
- **V158** (11:1x, 81A finding A) Report-block text: different placeholder expressions (`extractPlaceholders`, `reportBlockText.ts:65`) -> Computational; wording outside the braces only -> Cosmetic. Recorded: Template Verification does not check text-block calculations (`calculationInventory.ts:159`); "required" here is a warning; the check itself belongs to the record -> certificate transfer check (ADR-022 open question 2).
- **V159** (finding E) unitMode, unit, unitChoices, unitSourceColumn -> Cosmetic (labels, ADR-014 D5); conversionEnabled, conversionSourceUnit stay Computational (printed numbers change).
- **V160** (finding D) A change in the relative order of common items in summaryFields, customFunctions, recordInputs, directions, directionInputs, recordStandards -> one Structural change "item order" (safe side: not fully proven that order never changes a value).
- **V161** (81B INTERROGATE, chat "เริ่ม 81B", 12:0x, choices) The revalidation state is a NEW column "Re-verification" after the existing "Verification" column of the Template Verification list page (the two existing list test files check only the first 4 cells: no change to them).
- **V162** A button "Show changes (n)" in that cell opens a table under the row: where it changed (path), what changed (rule), impact class, value before -> after.
- **V163** Wording approved, character for character: "Never verified" (grey); "Up to date" (green); "Covered by v2 – no change" / "Covered by v2 – cosmetic changes only" (green); "New verification recommended – structural changes since v2" (amber); "New verification required – calculation changes since v2" (red); an approved correction is written "v2 (correction 2)".
- **V164** The open flaky test phase80i3cCorrection "a: with approve" is NOT touched in 81B; a separate small phase later. 81B's final run may show that one failure (known) and nothing else.

## Owner rulings for 81C (2026-11-26, planner INTERROGATE in the chat "เริ่ม 81C", choices)
Planner facts (read only, f78d7d6): ADR-018 D8 (:200-215) still describes a Superseded marking and a badge; D10 (:227-243)
still lists a formula column as Structural and says the class is stored; ADR-022 D12 (:207-225) says "a new version is
verified on its own", Open question 1 (:256-257) and Revisit-when line 1 (:268) say not built; QMS draft section 6
(:193-214) says every new version needs its own verification, has the "Not built yet" paragraph (:204-206) and the
"[To be decided by the laboratory ...]" marker on full / partial verification; QMS limitation 9 (:254) "Open — planned";
glossary Impact Class (:305-309) "retained as documented evidence ... Planned (Phase 81), not built".
- **V165** (Q113) ADRs: dated notes (2026-11-26, Phase 81C) under ADR-018 D8 and D10, as in 80K3; ADR-022 D12 wording
  updated to V153. No new ADR.
- **V166** (Q114) QMS: the "[To be decided by the laboratory: full or partial verification]" marker is replaced by the
  V153 rule (Cosmetic: the earlier approved verification still applies; Structural: new verification recommended;
  Computational: new verification required). This settles that one marker (V150 kept the markers for the owner to fill).
- **V167** (Q115) Structural: the Quality Manager decides case by case whether a new Template Verification is made, and
  records the decision and its reason in the laboratory's quality records, outside the application.
- **V168** (Q116) No hosting deploy at the end of series 81; the 81B column goes live with a later series' deploy.
- **V169** (owner, in the Claude Code session of 81C, "Yes, amend D1") ADR-022 D1 reads "has at most one Template
  Verification" and D1 is on the Amended line; the D1 heading is unchanged. Recorded in `docs/PHASE_81C_RESULT.md`
  "Errors found" 3.
- **V170** (owner, 14:4x, choice) Glossary "Template Verification" entry (line 231): "One per version" -> "At most one per
  version", by a small correction prompt.

## Phase 81D — planner VERIFY (2026-11-26 15:5x) — PASSED
RESULT `docs/PHASE_81D_RESULT.md` (Sonnet 5.5, prompt revision 2; md5 16e2d155168291054a6ddcde1f66def1 = the owner upload).
Reported: pre-work as expected (f78d7d6, two worktrees, 96 lines, vite PID 34512 from `C:\Users\seela\Desktop\LIMS-New`);
baseline alone: 80I3C 15 tests, test c failed 2 / 3 (:505), test a passed 3 / 3; phase77 10 / 10 x3; gate as expected;
edits match (80I3C 721 lines, +21 / -2; phase77 376 lines, +7 / -4, AFTER_BACK at 158 276 279 335 337); proof 20 / 20
single-file runs exit 0 (80I3C runs 5-10 at ~35 s, a slower PC); full suite 315 / 5800, 0 failed, exit 0 (400 s); repo
tsc 0; scratch tsc of the two test files exit 2: one error at phase80i3cCorrection :199 (`draftRecord`, cpCode
`string | null | undefined` vs `string | null`).
Planner checks (read only on the owner PC): HEAD f78d7d6; `git status --short` 99 (96 + 2 test files + RESULT); no lock
file; prompt unchanged (md5 c4afe699...); files newer than the prompt: the two test files, the RESULT and this file
(planner) only; test files md5 fe77746fa633c1b734758a1a1793c877 / fab0dcfe997563c82639c5495fc86338 = the planner's own
builds; LF; no .skip / .only. The :199 error is PRE-EXISTING: lines 198-212 are the same in HEAD, and
`src/types/templateVerification.ts` is unmodified against HEAD (`cpCode: string | null`, :83); the spread of a
`Partial<TemplateVerification>` (cpCode?: undefined) causes it. Not caused by 81D; tsconfig excludes __tests__ and vitest
does not type-check, so it never showed. Open item (owner choice). Accepted: RESULT section 8 (scratch config needed
vite/client + linebreak.d.ts: planner omission; the baseline did not reproduce V164 / phase77, so the proof is 20 clean
runs plus a clean full run, not a reproduction).
NOT done by the planner: vitest, tsc.

## Owner rulings for 81D (2026-11-26, planner INTERROGATE in the chat "เริ่มงาน แก้ test ที่ไม่เสถียร (V164)", choices)
Planner facts (read only, f78d7d6): V164 test `phase80i3cCorrection.test.tsx` "a: with approve" reads the toast at :458
after the reloaded draft is drawn (:457); the page shows the toast before `await load()` (`TemplateVerificationPage.tsx`
:372-382); `useToast.tsx:32-39` removes it after 3000 ms of real time; test "e" (:552) reads its toast right after the
click and has not failed. Mechanism not proven (the findBy default wait is 1 s, so the 3 s expiry needs a long blocked
event loop); the fix does not depend on it. phase77WorkEntryPage "summary -> Save" (:252) and "opening and leaving ..."
(:311) fail only in full runs, at the findBy right after `window.history.back()` (:276, :334; 1 s default wait); seen in
79C, 80H, 80J3; alone 10/10 every time. Both test files tracked and unmodified.
- **V171** Phase name 81D.
- **V172** V164 fix: the test records every toast drawn (a test-only list filled by the test's Toasts component) and test
  a checks the list (exactly once) instead of the screen after the reload. No app change.
- **V173** Scope widened (owner choice, not the planner's recommendation): the two phase77 tests are included; fix = a 5 s
  wait (`AFTER_BACK`) on the four findBy lines right after browser Back in those two tests; what is checked is unchanged.
  Not included: phase77 "after typing ..." (:338), tests c and e of 80I3C, the vitest worker RPC timeout, any global
  Testing Library setting.
- **V174** Proof: each file alone 10 times + one full suite run; 0 failed.
- **V175** Owner agreed the five statements (choice "ตกลง เขียน Prompt ได้เลย", 14:5x).
- **V176** (15:2x, choice, after run 1 stopped on 80I3C test c :505) Test c is fixed in 81D the same way: it checks
  the record of shown toasts (`shownToasts`) instead of the screen. Scope is now four tests.
- **V177** (15:5x, choice) The pre-existing type error at phase80i3cCorrection.test.tsx :199 is recorded and fixed in a
  later small phase. 81D closed (choice "ปิด 81D เลย").

## Phase 81C correction — planner VERIFY (2026-11-26 14:4x) — PASSED
- RESULT pre-work: `feature/trace-ui` f78d7d6; status 94, outside docs/ 55; worktrees main + phase-75; vite runs from
  `C:\Users\seela\Desktop\LIMS-New\node_modules`. Gate md5 29a04a0f466f9176445229350823ad16 matched.
- Planner re-check on the owner PC (read only): glossary md5 f2c5a57b1595b630f778837ec2db1efb (= expected), line 231
  "At most one per version, stored at", "One per version" 0 hits, 352 lines, 0 CR; git status 95, outside docs/ 55;
  ADR-018 / ADR-022 / QMS md5 unchanged since the 81C VERIFY. Nothing found wrong in the prompt.

## Phase 81C — planner VERIFY (2026-11-26 14:4x) — PASSED
- Pre-work in the RESULT: `feature/trace-ui` f78d7d6; status 92 (outside docs/ 55) as expected; worktrees main +
  phase-75; dev server (vite, PID 34512) runs from `C:\Users\seela\Desktop\LIMS-New\node_modules`; nothing from
  LIMS-New-Backup. No baseline / tests / build: docs only (outside docs/ still 55, re-counted by the planner).
- Gate: the four md5 matched; every code anchor F3-F8 "yes".
- Planner re-check on the owner PC (read only): md5 of the four files = the RESULT's after-values (ADR-018
  a1aa4a6ceb8040730796b47d1207bcea, ADR-022 2adfaf24837032eda20c9c02e9ade613, QMS 7fbc590931491727d0ac60df01623a29,
  glossary 29a04a0f466f9176445229350823ad16); 0 CR, no BOM; line counts 430 / 285 / 275 / 352; git status 93. Every
  text of Tasks 2-5 found in its file (whitespace-normalised match, 11 of 11); the replaced texts are gone (6 of 6);
  placement checked by reading ADR-022 1-7, 45-52, 208-233, QMS 192-230, ADR-018 212-220, 250-257, 366-375.
- Planner errors in the prompt (the planner was wrong): Task 3a said ADR-022 line 4 is the "Supersedes:" line; it is
  line 5 (Claude Code followed the text anchor, correct). "(prunable)" came from the planner's Linux shell, where the
  Windows worktree path does not resolve; on Windows the worktree folder exists and is not prunable.
- Out-of-prompt edit: ADR-022 D1 "at most one" (V169), owner-approved in the session; accepted.
- Planner finding: `docs/reference/DATA_MGMT_MODULE_GLOSSARY.md:231` (Template Verification entry) still says "One per
  version", the same wording D1 had before V169. Owner to rule.

## Phase 80F — CLOSED 2026-11-16 (planner VERIFY passed; owner closed)
- Pre-work in the RESULT: branch `feature/trace-ui` 4cf4cb4, the two known worktrees, the dev server (vite) runs from
  `C:\Users\seela\Desktop\LIMS-New\node_modules`. Baseline was run (the change list caught `.agents/...` and
  `skills-lock.json`, not app code): 299 / 5304, 1 failed = the known flake `phase79dCorrections` 3c (passed alone).
- Files newer than the prompt (planner `find -newer`, 2026-11-16): only `calculationInventory.ts` (411 lines),
  `phase80fCalculationInventory.test.ts` (386 lines, 22 `it(`, no `.skip`/`.only`), the RESULT and this status file
  (planner's own edit, 12 s after the prompt). LF only. Source imports only types, the formula index and
  `customFunctionToSource` / `preRowSummaryIds`; no evaluation.
- Independent rebuild (planner script, Linux VM outside the repo, esbuild, the RESULT's code copied in): for all three
  fixtures every item is present with the stored expression, the per-item ternary count equals a fresh parse, the
  readable form of EVERY item equals the planner's own token scan, every read comes earlier in the order, and
  `reads.formulaColumns` / `reads.summaries` equal a fresh walk. Counts = the prompt's table; issues 0; 0 mismatches.
- Accepted from RESULT section 8: functions are not a computed stage in the app (bound up front, called when reached);
  the inventory lists them first as a reading order. M_DT shared position is 1:2 (parentheses dropped).
- Planner error: the first VERIFY read the RESULT as saved at 15:49 (+07:00), before Claude Code finished it at 15:57;
  the three FILL_ placeholders were filled by then. Re-read 2026-11-16 16:08: no FILL_ left, 274 lines.
- Final checks (RESULT section 7): `npx vitest run --reporter=dot` 300 files / 5346 tests, 1 failed (exit 1) = the known
  flake `phase79dCorrections` "3c", which failed in BOTH full runs of this phase (baseline and final) and passed alone
  both times; `npx tsc --noEmit` exit 0. 42 new tests = planner count of the test file (13 + 16 + 5 + 8). Build not
  required (new files only, nothing imports them).
- `--reporter=dot` CONFIRMED on the owner's PC: it prints the summary and the failing file and test name. The baseline
  change-list command worked as written, but it also lists untracked non-app files (`.agents/...`, `skills-lock.json`).
  (To carry into `docs/reference/PROJECT_INSTRUCTION.md` when the owner agrees.)
- Owner closed 80F 2026-11-16 ("ปิดเฟสเลย"); prompt and RESULT moved to `docs/completed/` by the planner. Still open:
  Done when 3 (owner reads the Force order table, RESULT section 5).

## Owner rulings for the verification process redesign (2026-11-16, planner INTERROGATE)
Planner facts read 2026-11-16 (owner's PC, branch `feature/trace-ui`, HEAD 4cf4cb4): the whole validation module
(Phases 78-80E: `src/modules/validation/`, `src/services/validationReport/`, `validationDossier*`, `dossier*`,
`referenceCase*`, `TemplateValidationPage.tsx`, their tests) is UNTRACKED (`git status` `??`), never committed; there
is no copy of the 80D state of the report files. `dist/` was built 2026-11-16 (Phase 84) and contains the 80E report
code. `ReferenceCaseSource` already has `hand-calculation` (`src/services/referenceCaseComparison.ts:60`); a cell with
no expected value is listed as not checked (`NotCheckedEntry` :117-122). Formulas branch (`"-" if M_PT == 0 else`,
`src/services/__tests__/fixtures/forceIso7500Rev3Template.ts:44`; REV ticked :78; class `< 99 else "N/A"` :101-102).
Unverified: whether `src/modules/recorder/formula/validator.ts` can list which formula reads which.
- **V1** Report core = formula by formula: the formula, the values put in, the app's result, the reference value, match
  or not. (Replaces the per-part-of-work summary design of R58/R59 as the report's core.)
- **V2** The report follows the steps of the lab procedure 3.5.2.2 (test data -> software result -> independent
  result -> compare -> conclusion -> sign).
- **V3** The 80E report code is not continued: the report content is written anew. Layers kept: comparison engine
  (78), storage / screen / signing (79A-80D; the signed Force v2 record stays as it is). Pieces of the report layer
  that may be reused: the SHA-256 mechanism, the Thai tone-mark fix (`pdfThai.ts`), the x 10^-n formatter, the
  company header. P1 stands until then: do not deploy hosting (it would ship the 80E report).
- **V4** A draft of the report, with the real Force numbers, is shown to the owner before any prompt is written.
- **V5** The process (all Recorder Templates): (1) the program lists every value the template calculates, its order
  and its branches; (2) the program proposes the sample, the user confirms; the acceptance criterion is fixed before
  any result is seen; (3) the program generates mock-up inputs, the user may edit, then they are locked; (4) blind
  entry by the user, with evidence; (5) the app calculates and compares with the existing comparison engine;
  (6) mismatches resolved (below); (7) report and signature.
- **V6** The user SEES the app's formula and calculates from it; in addition the user confirms, formula by formula,
  that the formula is correct according to the lab's Calibration Procedure (CP, e.g. SCS-CP-01 for Force).
  Planner note (recorded once): with this choice, whether the formula is the right one rests on that confirmation, not
  on the hand calculation; the hand calculation proves the app executes the formula correctly. The confirmation is
  therefore stored per formula with who / when, and the formula must be shown in a readable form.
- **V7** Chained calculations: step by step. Each step uses the app's values of the steps before it; those values
  are revealed only after the user has submitted that earlier step.
- **V8** Sample: every formula at least once, and every branch of every formula.
- **V9** Inputs: mock-up generated by the program (Job readings not used). Reverses R66's "readings from a real Job".
- **V10** The format of displayed text (decimals, "N/A", "-") is NOT checked by the user in this process.
  Recorded consequence: the reported-text check (exact strings, ADR-018 D5) is not covered by the hand-calculation
  case; how it is covered, or whether the report says it is not, is still open.
- **V11** (planner, from the data-integrity principle, owner not objected) A user's entry, once submitted, is never
  overwritten: a correction keeps the original value and adds the new one with a reason. An app error is fixed as a
  new template version, then verified again.
- **V12** (owner, 2026-11-16) Acceptance criterion for a hand-calculated value: agrees to at least 8 significant
  digits. Planner notes, to confirm in the scope round: the screen must show the earlier steps' app values (V7) with
  more than 8 significant digits; the check is implemented as a relative difference (rounding both values to 8 digits
  and comparing misbehaves at a rounding boundary), with an absolute limit for values at or near zero.
- **V13** (owner) The same person confirms the formulas against the CP (V6) and signs (ADR-018 D12 stays).
- **V14** (owner) Evidence (calculator photo) is uploaded into the app (Firebase Storage). Planner facts: Storage is
  already used (`storage.rules`: customer instrument photos JPEG < 5 MB :71-80, work entry files <= 20 MB :82-93, both
  create-only, delete Admin only); the in-app ZIP backup downloads Storage files only for Job attachments, as far as
  read (`src/services/driveBackupService.ts:206-214`), so the new evidence would not be in the backup unless added.
- **V15** (owner agreed to the planner's proposal, 2026-11-16) Display format (V10 follow-up): the formatting code is
  shared and covered by Tier 1 (Platform Validation, glossary); the per-column display setting (decimals) is shown
  next to each formula and confirmed against the CP in the V6 step. Branches that give "-" or "N/A" are checked under
  V8 as the expected outcome of that branch, not as a format check.
- **V16** (owner) Evidence files of a SIGNED record can be deleted by an Admin only (as the existing attachments).
  Recorded consequence (planner raised it once): the signed record is immutable (ADR-018 D11) but its evidence file
  is not. Planner proposal for the storage phase: the record stores each file's name and SHA-256 when it is signed,
  and a deletion is written to the audit trail, so a missing or replaced file is detectable.
- Planner facts (2026-11-16) for the inventory phase: `TernaryNode` `src/modules/recorder/formula/ast.ts:88-95`,
  `walk()` :133; the evaluator's probe reports every name it resolves and from where (`ResolveSource`
  `evaluator.ts:216-227`: row-column, summary, ...) and every untaken ternary branch / short-circuited `and`/`or`
  side (`branch-skipped` :259-266, emitted :359, :365, :386), and enters custom functions (`call-entered`).
  Template fixtures exist for Force Rev.3, Crosshead E2309 (Rev.2) and E2658 (`src/services/__tests__/fixtures/`);
  whether they equal the versions published in Firestore is unverified.
- Proposed split, NOT yet agreed (planner, 2026-11-16): 80F calculation inventory + branch coverage (pure code);
  80G mock-up input generator (pure code); report draft shown to the owner (V4) before 80H, because the report decides
  what must be stored; 80H storage (Firestore + Storage rules, evidence, append-only entries, backup ZIP); 80I screen
  (confirm formulas vs CP, blind step-by-step entry, reveal, compare, corrections, sign); 80J report PDF + HTML.
  81 stays reserved (impact class).
- **V17** (owner, 2026-11-16) One verification may use several mock-up input sets (some branches cannot meet in one
  record, e.g. REV ticked / not ticked).
- **V18** (owner) A verification cannot be signed until every branch is covered (no signing with a deviation for an
  uncovered branch). Planner note: a branch no valid input can reach then has to be removed from the template (a new
  version, V11).
- Planner measurement (2026-11-16; own script, esbuild bundle in the Linux VM outside the repo, the repo not touched;
  parser `parseExpression` + `walk`, cross-checked by a regex count of `if` / `and|or`, equal for every template):

  | Fixture (`src/services/__tests__/fixtures/`) | formula columns (with numberFormat) | summary fields | custom functions | ternaries in columns+summaries / in functions | and-or in columns+summaries / in functions | text blocks |
  |---|---|---|---|---|---|---|
  | Force Rev.3 `FORCE_REV3_TEMPLATE` | 44 (10) | 7 | 6 | 36 / 16 | 4 / 17 | 32 |
  | Crosshead E2309 Rev.2 `CROSSHEAD_REV2_TEMPLATE` | 34 (0) | 5 | 7 | 20 / 22 | 1 / 8 | 12 |
  | Crosshead Speed E2658 `CROSSHEAD_SPEED_CERT_TEMPLATE` (67F) | 38 (0) | 3 | 4 | 4 / 17 | 0 / 6 | 11 |

  No table-block formula columns in any of them. Each has 2 directions and 10 rows.
- **Planner correction of V15 (2026-11-16):** V15 assumed the display decimals are set on the template columns. Only
  10 of Force's 44 formula columns and none of the Crosshead columns carry `numberFormat`; the rest get their decimals
  on the PDF template element (`forceIso7500Rev3Template.ts:67` "54C3 sets data-record decimals on the PDF element").
  So the V6/V15 confirmation can cover only the template-set decimals; the PDF-set decimals belong to the record ->
  certificate transfer check (ADR-018 D4, R5). **Owner agreed 2026-11-16 (V20).**
- **V19** (owner, 2026-11-16) A "branch" = one outcome of an `if ... else` (ternary); each ternary has two. The
  sub-conditions of `and` / `or` are NOT counted. Force Rev.3: 52 ternaries (36 + 16 in custom functions) = 104 outcomes.
- **V20** (owner) The V15 correction above: template-set decimals are confirmed in the V6 step; PDF-set decimals go to
  the record -> certificate transfer check (R5).
- 80F five statements agreed by the owner 2026-11-16 (calculation inventory; ACCEPTANCE numbers = the planner
  measurement table above). Then found by the planner while reading for the prompt (2026-11-16), so the scope is put
  back to the owner before the prompt is written:
  - The record calculation `evaluateMockup` (`src/services/recorderTemplateMockup.ts:339`) calls `evaluate()` without a
    probe (:405, :469, :508, :566, :599, :623). The trace (`traceExpression`) keeps only the NAMES not evaluated
    (`notEvaluated`, `src/modules/recorder/formula/trace.ts:233-240`), so a branch whose untaken side has no name
    (e.g. `"-" if M_PT == 0 else ...`) cannot be told from it. A ternary's position is its whenTrue's position
    (`parser.ts:84`), so two nested ternaries can share one position.
  - Hence "which branches a given input set went through" needs either a probe passed through `evaluateMockup` (an
    existing file that the live record calculation uses: `useLiveRecalculation.ts`, `calibrationRecordService.ts`,
    `recordRecalculation.ts`, `TestDataRecordPreview.tsx`, `RecorderTemplateBuilderPage.tsx` and others; 46 test files
    import the module) or a separate probed evaluation proven equal to `evaluateMockup` cell by cell.
  - Planner proposal: 80F = the static inventory only (new files only, as agreed); the coverage check moves to 80G
    with the mock-up generator, where that choice is made. **Owner agreed 2026-11-16.**

## 80K final deploy step (2026-11-25 21:1x, planner, chat "เริ่มเฟสถัดไป")
- Planner checks (read only, GIT_OPTIONAL_LOCKS=0): branch feature/trace-ui, HEAD f78d7d6; `git status --short` 78;
  `git show HEAD:firestore.rules` md5 c7bfcb41dc41d962f8dddb2750c91cfd (= live after 80J2); working firestore.rules md5
  13b65d191f626a0e720c8b31200ffef8, 1440 lines; `git diff --numstat HEAD` of firestore.rules / firestore.indexes.json /
  storage.rules / firebase.json / .firebaserc = only `0 87 firestore.rules`; no file outside docs/ newer than the 80K2 RESULT;
  no lock file. firebase.json hosting predeploy: npm test, writePlatformValidationReport.ts, npm run build. Project scs-lims.
  Dev-server process not checked (the planner bridge cannot see Windows processes).
- **V151** (owner, 21:1x, choice) Deploy now, commit later (owner's own timing).
- **V152** (owner, 21:1x, choice) Rules deploy is `firebase deploy --only firestore:rules`; indexes are not deployed
  (firestore.indexes.json unchanged, V140). Replaces the indexes part of V139.
- Order: (1) R18 paste of the live rules, diff against HEAD (c7bfcb41...); (2) `firebase deploy --only hosting` + live check;
  (3) `firebase deploy --only firestore:rules`; (4) console check that the published rules have no recorderTemplateValidations.
- Step 1 DONE (21:16): owner pasted the live rules (file upload, 1527 lines, 79,561 bytes, LF, no CR). md5
  c7bfcb41dc41d962f8dddb2750c91cfd = `git show HEAD:firestore.rules` byte for byte. So the rules deploy changes only the 87
  removed lines (repo file 13b65d191f626a0e720c8b31200ffef8). Next: step 2 hosting deploy + live check.
- Step 2 DONE (owner, 21:53): `firebase deploy --only hosting` ended "Deploy complete!" (owner's word; terminal closed, output
  not kept). Live check passed (a) no Validation button, Verification button present; (b) Force Verification page opens;
  (c) Builder has no Part of work column; (d) /recorder-templates/<id>/validation goes to /jobs. Next: step 3 rules deploy.
  Planner evidence for step 2: the hosting predeploy wrote
  `docs/validation-reports/platform-validation-local-2026-11-25T14-25-26-208Z-f78d7d6a7da5.md` (21:25 +07): test files 313,
  tests 5650, passed 5650, failed 0 (= the 80K2 final counts).
- Step 3 DONE (owner, 2026-11-26 09:30): `firebase deploy --only firestore:rules` output (pasted): compiled successfully,
  "released rules firestore.rules to cloud.firestore", "Deploy complete!"; no index line beyond "reading indexes" (nothing
  deployed for indexes, V152). Console screenshot (09:31): new active version "Today 9:30 AM" above Nov 23 5:02 PM.
  Planner check (09:3x, read only): firestore.rules md5 still 13b65d191f626a0e720c8b31200ffef8 (mtime 2026-11-25 15:02 +07,
  before the deploy), 0 `recorderTemplateValidations`, 1 `match /templateVerifications/` -> live = repo file. Owner's
  Ctrl+F check in the console not reported (not needed: the released file is the checked file).
- **80K series CLOSED 2026-11-26** (80K1, 80K2, 80K3 and the final deploy). Live = working tree (hosting + rules); NOT
  committed (V151: owner commits on his own timing; `git status --short` 79 = 78 + the platform-validation report).

## Owner rulings for 80K (2026-11-25, planner INTERROGATE, same chat as 80J3)
- **V126** (owner, 10:59, Q91 B: "เอาออกไปให้หมด รวมถึง Code ที่ไม่ได้ใช้ในส่วนนี้แล้วด้วย จะใช้เฉพาะฟีเจอร์ที่อยู่ใน Verification
  ใหม่") Remove the old Template Validation Record feature (78-80E) completely: the list button, the route, the page and every
  file only it uses, and their tests. Only the new Template Verification (80F-80J3) stays. Everything is in commit f78d7d6, so a
  deleted file can be brought back from git.
- Planner facts (2026-11-25 11:1x; import graph of a copy of src/ at f78d7d6 outside the repo, script outside the repo):
  - Reached by the app ONLY through the old page: `TemplateValidationPage.tsx`, `modules/validation/components/DossierTraceViewer.tsx`,
    `services/dossierView.ts`, `services/referenceCases/index.ts` + `forceIso7500Rev3Case1.ts` (3498 lines).
  - Not reached by the app at all: the six files of `services/validationReport/`.
  - Old files also used elsewhere: `validationDossierService.ts` by `RecorderTemplateBuilderPage.tsx:20`, :1012 (79D R35: Reset
    version is refused while the template has a signed old record; `recorderTemplateService.resetTemplateVersion` takes the
    count as an optional 4th argument, :726-760); `validationDossierBuild.ts` by the new code for `documentBytes` /
    `MAX_DOSSIER_DOCUMENT_BYTES` only (`templateVerificationService.ts:96`, `templateVerification/reviewModel.ts:33`,
    `templateVerification/preparerModel.ts:22`; tests 80h record :26, 80i2b preparer :31, 80i3b review :19);
    `referenceCaseComparison.ts`, `dossierTrace.ts`, `types/validationDossier.ts` only by old files, except that the 80G test
    fixture `__tests__/fixtures/forceIso7500Rev3ReferenceCase.ts` (:37-42 types; :45 `forceIso7500WorkbookPrinted.ts`) is used
    by `phase80gBranchCoverage.test.ts:58`.
  - Old code in all: about 10,058 lines in 17 source files; old tests about 8,261 lines (phase78, 79a-d, 80a, 80b x3, 80c,
    80d, 80e, fixture forceIso7500WorkbookPrinted).
  - 80C "part of work" (R59): `partOfWork` in `RecorderTemplateBuilderPage.tsx` and `types/index.ts`; read only by the old
    report (`validationReport/`); its test `phase80cPartOfWork.test.ts` (320 lines). Stored on existing templates.
  - List button `RecorderTemplatesListPage.tsx:206-214`; route `App.tsx:41-42` (lazy) and :206; test of the button
    `phase80i1TemplateVerificationPage.test.tsx:303-308`.
  - Firestore: `firestore.rules` block `match /recorderTemplateValidations/{dossierId}` from :388 (comment from :372);
    `firestore.indexes.json` :90-110 (three field overrides of that collection). Data: at least the two signed development
    test records (V125).
  - The new code has no Reset-version guard of its own (`RecorderTemplateBuilderPage.tsx` does not call templateVerification).
- Asked **Q92** (80J3 deploy now, or after 80K); **Q93** (the old collection: keep data, remove rules + indexes / keep rules /
  delete data); **Q94** (Reset-version guard: replace with "an APPROVED Template Verification exists" / drop it); **Q95**
  (80C "part of work" column: remove from the Builder, stored field untouched / keep); **Q96** (split 80K1 code + tests,
  80K2 rules + indexes / one phase).
- **V127** (Q92 A) Deploy 80J3 now; 80K deploys again later.
- **V128** (Q93 A) Keep the old collection's data; remove its rules block and its indexes (80K2).
- **V129** (Q94 A) Reset version is refused while the template has an APPROVED Template Verification (replaces the 79D guard).
- **V130** (Q95 A) Remove the 80C "part of work" column from the Builder and its test; stored values untouched; the phase must
  prove that saving a template keeps stored data unchanged, or stop.
- **V131** (Q96 A) Split: 80K1 code + tests + hosting deploy; 80K2 rules + indexes + rules deploy. Docs (ADR-018, QMS
  procedure, execution plan, glossary) as a separate docs phase (planner proposal 80K3, put to the owner with the plan).
- **V132** (owner, 11:13, "แผนที่ว่ามาทั้งหมดฉัน Approve") The plan is approved as given in the chat (11:10):
  - 0: 80J3 deploy (retry), live check, close 80J3 (80J series closed).
  - 80K1 (Opus 5.5 · High): delete 16 source files (TemplateValidationPage.tsx; modules/validation/components/DossierTraceViewer.tsx;
    services/validationDossierService.ts, validationDossierBuild.ts, dossierView.ts, dossierTrace.ts, referenceCaseComparison.ts;
    services/referenceCases/index.ts + forceIso7500Rev3Case1.ts; types/validationDossier.ts; services/validationReport/ x6) and
    12 test files (phase78ReferenceCaseComparison, phase79aDossierStorage, phase79bDossierScreen, phase79cDeviationsSigning,
    phase79dCorrections, phase80aReportContentHtml, phase80bReportDownloads, phase80bVerificationReportPdf,
    phase80bVerificationReportPdfReal, phase80cPartOfWork, phase80dPlatformValidationField, phase80eReportForAssessor);
    edit App.tsx (route), RecorderTemplatesListPage.tsx (button), RecorderTemplateBuilderPage.tsx (V129 guard + V130 column),
    recorderTemplateService.ts as needed for the guard; move documentBytes / MAX_DOSSIER_DOCUMENT_BYTES into a new file under
    services/templateVerification/ (3 source + 3 test imports); 80G fixture forceIso7500Rev3ReferenceCase.ts stops importing
    old types (fixtures forceIso7500Rev3ReferenceCase.ts and forceIso7500WorkbookPrinted.ts are KEPT: 80G uses them);
    80I1 test :303-308 changed to "no Validation button". Gate: saving a template keeps stored data (partOfWork) unchanged,
    and no new-verification file depends on a deleted file. Checks: suite, tsc, build, dist has no old page; dev-server
    check; then commit (owner's choice) and hosting deploy.
  - 80K2 (Sonnet 5.5 · High): remove the recorderTemplateValidations rules block and its 3 index overrides; R18 paste of the
    live rules first; `firebase deploy --only "firestore:rules,firestore:indexes"` (answer Yes to deleting indexes); data kept.
  - 80K3 (approved): docs only: ADR-018, QMS_PROCEDURE_LIMS_VALIDATION, VALIDATION_EXECUTION_PLAN, glossary say Template
    Verification replaced the old Validation Record; old prompts / RESULTs stay in docs/completed/.
  - After 80K (not started): 81 impact class + revalidation badge; backup of templates / records / verifications (V53);
    record -> certificate transfer check.
- **V133** (owner, 11:13) He wants to RESET the Force template's version after 80K1. Planner told him: after 80K1 the reset is
  refused only by an APPROVED Template Verification (none exists yet) or by any calibration record that references the
  template at any version (`recorderTemplateService.ts:745-749`; whether Force has any is UNVERIFIED); the reset changes live
  data and cannot be undone. Put it as an owner step at the end of 80K1 (after the deploy), not as a test.

- Planner checks for 80K1 (2026-11-25 11:20, new chat, read only on the owner PC, `GIT_OPTIONAL_LOCKS=0`): branch
  `feature/trace-ui`, HEAD f78d7d6; `git status --short` 8 (this file modified + the 7 known untracked items). The 28 files to
  delete (16 source + 12 tests of V132) are all tracked, `git diff HEAD` of them is empty, 17,528 lines in all. Found beyond
  the plan: `phase80i1TemplateVerificationPage.test.tsx:110` mocks `../TemplateValidationPage`; comments naming deleted files
  in `TemplateVerificationPage.tsx:115,218`, `templateVerification/preparerModel.ts:11,43,47`,
  `templateVerification/mockupInputSet.ts:14`, `templateVerification/verificationRecord.ts:15`; Builder texts naming the old
  record `RecorderTemplateBuilderPage.tsx:1000`, :1021-1023; fixture `forceIso7500Rev3ReferenceCase.ts:37-42` needs the five
  types of `referenceCaseComparison.ts:60-102`; `templateVerificationService.ts:95` imports recorderTemplateService, so the
  V129 count is injected from the Builder (same pattern as :730-761).
- **V134** (owner, 11:25, Q97 A) 80K1 may also remove `phase80i1TemplateVerificationPage.test.tsx:110` (the mock of the old page).
- **V135** (owner, 11:25, Q98 B) 80K1 also rewrites the comments that name deleted files (list above) so they no longer
  point to a deleted file; comments only, no code change in those files.
- **V136** (owner, 11:25, Q99 A) Reset refused message: "Cannot reset — this template has N approved Template Verification(s).
  Publish a new version instead."; the confirm text says "approved Template Verification" instead of "signed Template
  Validation Record".
- **V137** (owner, 11:48, Q100 A) The V133 reset of Force is accepted although the two old signed development records
  (V125) will then name a deleted v2 snapshot. Before the reset the owner opens Force → Verification; if a draft or
  prepared Template Verification exists he stops and tells the planner. Added to the 80K1 Done-when 4.
- **V138** (owner, 14:56, Q101 A) 80K1 CLOSED. Planner moved its prompt, RESULT and CLOSEOUT to `docs/completed/` (mv in the
  same drive; md5 after = before: prompt cf7ab55c0f72657a217c098109a9d006, RESULT 8cc1ba07d12cbf8b48bb9b837e322e3f, CLOSEOUT
  30ee3610d13857bf0ba2c29a92a470af) and renamed this file from `PHASE_80J3_STATUS.md`. 80K1 not committed and not deployed
  (owner's choice, CLOSEOUT item 3).
- **V139** (owner, 14:56, Q102 A) 80K2 edits files and runs checks only; it deploys nothing. All deploys go to the final
  deploy step: R18 paste of the live rules first, then `firebase deploy --only hosting`, then
  `firebase deploy --only "firestore:rules,firestore:indexes"` (hosting never after the rules).
- **V140** (owner, 14:56, Q103 A) Keep all four `indexes: []` exemptions in `firestore.indexes.json` (three of
  recorderTemplateValidations + collection group `traces` traceJson); remove only the rules block. Replaces the index part
  of V128 / V132 (the data is kept, so the exemptions stay with it). `firestore.indexes.json` is not touched in 80K2.
- **V141** (owner, 14:56, Q104 A) V133 and V137 dropped: Force is not reset (21 records reference it; the guard refuses by
  design). A change to a template is made by publishing a new version.
- **V142** (owner, 14:56, Q105 B) The stale test title `phase80i1TemplateVerificationPage.test.tsx:326-329` ("stays
  admin-only") is left for a later small phase; 80K2 touches no test.
- **V143** (owner, 15:2x, standing rule for every phase from now on) Deploy only when needed. A phase CLOSES when the
  planner VERIFY passes and the owner's dev-server check (if any) passes; no deploy is needed to close. Exception: a phase
  that ADDS or changes Firestore / Storage rules that its new screen needs (the dev server uses the live database) has a
  rules deploy (R18 paste first) in its Done-when so the screen can be checked. Hosting deploys are batched: one at the end
  of a series. A rules change that only REMOVES access waits for that final deploy (hosting first, as V139).
- Owner reminders (15:24), planner errors this chat: (1) every new phase starts in a NEW chat to save tokens; the planner
  told the owner to continue 80K3 here; (2) questions to the owner are asked as clickable choices (AskUserQuestion), not
  as Q-numbers he must type; (3) the status file was not renamed at the 80K2 closure (fixed).
- Planner facts for 80K2 (14:5x, read only, copy outside the repo): `firestore.rules` 1527 lines, LF, md5
  c7bfcb41dc41d962f8dddb2750c91cfd (= live after 80J2, 17:10 entry); deleting lines 360-446 (comment :360-387, block
  :388-445, blank :446) gives 1440 lines, md5 13b65d191f626a0e720c8b31200ffef8, no `recorderTemplateValidations` and no
  `dossier` left; :358 `}` of recorderTemplateActiveLocks, :359 blank, :360 the Template Verifications comment. No file
  outside docs/ newer than the 80K1 RESULT (find -newer: empty).

## Phase 80K3 correction — planner VERIFY (2026-11-25)
RESULT `docs/PHASE_80K3_CORRECTION_RESULT.md` (103 lines, LF, md5 1e61c9853e388d1a5a00c8f057d00116; run on Opus 5.5
although the prompt named Sonnet 5.5: harmless). Owner first uploaded the 80K3 RESULT again (17:22); the planner found
the correction not yet run and told him. Reported: pre-work f78d7d6, two worktrees, 77; gate md5 all equal; E1-E12
each found once and applied by a script reading the prompt; final md5 / lines = the planned values; status 78, outside
docs 51 (byte-identical). Planner checks (read only, 20:5x): ADR-018 f6a7d474... 391, ADR-022 1b526050... 275,
glossary b72dc609... 343, QMS 1b1058bd... 260, all LF; prompt unchanged (05a78490...); `git status --short` 78, outside
docs 51; no file outside docs/ newer than the prompt; no lock file. Accepted: finding 1 (the ~~~ blocks are read
without the final newline; planner lesson: say so in a future prompt); finding 2 (D13 heading keeps "grandfathered":
planner judgment, ADR headings are history like D11 / D12, the note says "Superseded in part"); finding 3 (node list
instead of netstat, as every prompt of the series); finding 4 (model).

## Phase 80K3 — planner VERIFY (2026-11-25)
RESULT `docs/PHASE_80K3_RESULT.md` (Opus 5.5 · High; 280 lines, LF, md5 41e5f18774e9c55d4f77ca3e8d96b33e; owner upload =
the file on the PC). Reported: pre-work feature/trace-ui f78d7d6, two worktrees (main + phase-75, untouched), 68 lines;
node.exe (npm run dev, vite) from `C:\Users\seela\Desktop\LIMS-New`; no baseline / tests / build (docs only, as the
prompt); gate 1a md5 all equal, README 9e182568...; 1b every anchor "yes" (note: `firestore.rules:370`, :473 are
comments, the check is :482); 1c ADR-022 absent. Planner checks (read only, GIT_OPTIONAL_LOCKS=0, 16:1x): md5 of every
file = RESULT (ADR-022 80efa530... 270; ADR-018 1b166f2a... 372; README fa0706af... 39; QMS 5679e992... 260; glossary
7556d1ed... 343; plan in completed/ 927a2f3e... 126, `tail -n +3` = 9fbdfd87... original; reference/ copy gone); all LF;
`git status --short` 76, outside docs 51 (unchanged); no file outside docs/ newer than the prompt; no lock file;
`git diff --numstat` docs: ADR-018 54/1, README 5/1, glossary 95/31, QMS 165/92, plan 0/124 (moved); prompt unchanged
(1be02e97...). Content read in full by the planner: ADR-022, the ADR-018 diff, README diff, QMS 1-12 and 34-260,
glossary 211-343: every statement traceable to F1-F16; the in-app ZIP backup reads only `jobs` (`driveBackupService.ts:154`),
so "templates, records and verifications are not in the backup" is true. Accepted: RESULT findings 3, 4 (glossary row
:279 and the two kept entries changed, within the allowed lines), 5, 7.
Open for the owner (planner): (a) findings 1 / 2 / 6: ADR-018 D7 (original text names the retired record), D4 (not
built, no note) and Consequences ("D7 and D12 together ... enforces nothing") have no note; (b) wording "decimals set in
the template set" (ADR-022 :134; glossary CP Confirmation; QMS 5.4) is ambiguous; (c) ADR-018 D13 / QMS section 8 row 3
say Force is grandfathered and verification applies "from its next published version", while the Force v2 verification
draft (`QEib8ZCJMfvIcreCVYNJ_v2`, 80I) shows the lab verifying the CURRENT version: a planner carry-over from D13, owner
to rule; (d) four "[To be decided by the laboratory]" markers in the QMS draft (5.3 disagreeing step, 6 partial
verification, 7 backup, 8 row 3).

## Owner rulings for 80K3 (2026-11-25, planner INTERROGATE in the chat "เริ่ม 80K3")
- Planner start-of-chat (read only on the owner PC): PROJECT_INSTRUCTION.md md5 331642a9045328df2c8907cff3d06e1e (= recorded);
  `feature/trace-ui` f78d7d6; `git status --short` 67 (= 66 + `docs/reference/PROJECT_INSTRUCTION.md` modified 15:40).
  01-About-Me is not connected to the session (told the owner).
- Planner facts (read only): the four docs of V132 name only the old feature, never "Template Verification":
  `docs/adr/ADR-018-recorder-template-validation.md` (319 lines, LF, md5 0a161d53217602e528d9497403fada2b),
  `docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md` (187, LF, e3cfb9d05fd3bffcdb835ce1126c6c1c),
  `docs/reference/VALIDATION_EXECUTION_PLAN.md` (124, LF, 9fbdfd87b8ff3a3c380e137327185af2),
  `docs/reference/DATA_MGMT_MODULE_GLOSSARY.md` (279, LF, 35c07e09d577fe0157fb977325aee536; section "Validation (ADR-018)"
  :211-266; row :278 "validation for a syntax check -> Verification (static) vs Validation" clashes with the name Template
  Verification). No other doc outside docs/completed/ names the old feature. ADR-022 is free (highest ADR-021).
  `docs/adr/README.md` index lists 001-018 only (019-021 missing). The Calculation Trace (ADR-018 D2/D3) is still in the app
  (`CalculationTraceModal.tsx`, `recordCalculationTrace.ts`, `formula/trace.ts`, evaluator probe) and source comments cite
  ADR-018 D2/D3/D11. Conflicts doc vs built system: D12 single signer vs V43/V49 two people (rules: approver != preparer);
  D2/D5/D6 trace + reference cases + tolerance/exact strings vs V5-V9, V12, V42 (mock-up inputs, step-by-step hand
  calculation with photo, formula confirmed against the CP, 8 significant digits, printed text not checked); D11
  `recorderTemplateValidations` + PDF vs V48/V105 `templateVerifications` + HTML report; D8 badge / D10 impact class not built
  (81); D4 transfer check not built.
- Planner error (owner, 15:4x, "ถามภาษาไทยโว้ย"): the first round of choice questions was in English. Agreement 3 says
  Thai to the owner. Asked again in Thai.
- **V144** (Q106 A) ADR: a NEW `docs/adr/ADR-022-template-verification.md` for the new process; ADR-018 becomes "partly
  superseded by ADR-022" with a note at each decision that changed. Tier 1 (D1 Tier 1 part, D9), the Calculation Trace as
  an app feature (D2/D3), D7 (no gate) and D13 stay in ADR-018. Precedent: ADR-003 superseded by ADR-012.
- **V145** (Q107 A) QMS draft: rewrite sections 4-8 to describe the new process an assessor would see (two people, mock-up
  inputs, step-by-step hand calculation with photo, formula confirmation against the CP, 8 significant digits, HTML
  report, correction); the accepted-risks table kept and updated. Plain language.
- **V146** (Q108 A) Execution plan: a banner at the top ("historical; replaced by the 80F-80K series, see ADR-022"), then
  moved from `docs/reference/` to `docs/completed/` (md5 checked before and after). Nothing deleted.
- **V147** (Q109 B) Claude Code makes the changes from a planner prompt (normal loop), not the planner directly.
- **V148** (Q110 A, 16:2x) 80K3 correction: add the missing ADR-018 notes (D4 not built; D7 names the retired record;
  Consequences) and fix the ambiguous "decimals set in the template set" (ADR-022, glossary, QMS 5.4).
- **V149** (Q111 A) The Force template version IN USE is verified by a Template Verification now; it is no longer
  grandfathered until its next version (ADR-018 D13 superseded in part). Calibration records committed before stand.
  Planner error recorded: the 80K3 prompt (F16, Task 4b row 3) carried "Force grandfathered" from D13 without asking.
- **V150** (Q112 A) The four "[To be decided by the laboratory]" markers of the QMS draft stay; the owner fills them
  when he adapts the draft to his QMS.
- Correction prompt `docs/PHASE_80K3_CORRECTION_DOCS.md` (Claude Sonnet 5.5 · High; 249 lines, LF, md5
  05a78490945fe4d8a8795f437887870f): 12 exact replacements E1-E12, generated by program from the planner's edit list
  and re-parsed from the file and applied to copies outside the repo; expected md5 after: ADR-018 f6a7d474... (391),
  ADR-022 1b526050... (275), glossary b72dc609... (343), QMS 1b1058bd... (260). `git status --short` 77 with it.

## Phase 80K2 — planner VERIFY (2026-11-25)
RESULT `docs/PHASE_80K2_RESULT.md` (Sonnet 5.5 · High; md5 d654f392bd0e17b606152dc1c959b343 = the owner upload, read from the
owner PC). Reported: pre-work feature/trace-ui f78d7d6, `git status --short` 64 before the edit; node.exe (npm run dev, vite)
from `C:\Users\seela\Desktop\LIMS-New`, nothing from LIMS-New-Backup; baseline carried (change list empty); gate all as
stated; edit by `sed -i '360,446d'`; numstat 0/87; MD5 13B65D19...; 1440 lines; no CR, no BOM; final 313 / 5650, 0 failed,
exit 0; tsc 0; build 0. Planner checks (read only, GIT_OPTIONAL_LOCKS=0, 15:2x): firestore.rules md5
13b65d191f626a0e720c8b31200ffef8, 1440 lines, byte-identical (cmp) to the planner copy; `git diff --numstat` of
firestore.rules / firestore.indexes.json / storage.rules = only `0 87 firestore.rules`; no `recorderTemplateValidations` or
`dossier`, 0 CR; `git status --short` 66 (= 64 + firestore.rules + the RESULT); files newer than the prompt: firestore.rules,
the RESULT and this file (planner) only; no lock file. Prompt unchanged (md5 2be7da9f...). NOT done by the planner: vitest,
tsc, build. Contradiction (RESULT §7): the prompt said the phase-75 worktree is "prunable"; on Windows it is not. Planner
error: the planner's `git worktree list` ran in the Linux bridge, where the Windows path does not exist, so git labelled it
prunable there. Harmless; worktree untouched.

## Phase 80J3 — planner VERIFY (2026-11-25)
RESULT `docs/PHASE_80J3_RESULT.md` (Opus 5.5 · High; md5 a0520306d82c1f836322fdf2ab6b7c5e, read from the owner's PC = the
owner's upload). Reported: pre-work as expected (4cf4cb4, two known worktrees, 231 lines, no dev server running); baseline
run 324 / 5907, 0 failed, tsc 0; gate 1a-1d pass; final 324 / 5902 (= 5907 - 9 + 4), **1 failed**:
`src/pages/__tests__/phase80i3cCorrection.test.tsx` "a: with approve ..." (:458, the toast read right after findByText),
15 / 15 passed alone; a full rerun the same day 324 / 5902, 0 failed, exit 0; tsc 0; build 0; dist checks pass.
Planner checks against the owner's PC (read only, `GIT_OPTIONAL_LOCKS=0`):
- HEAD 4cf4cb4; `git status --short` 232 (= 231 + RESULT); no lock file; prompt unchanged (md5 f31e323d...).
- `TemplateValidationPage.tsx` md5 9363c3438af07c9b38ab7609f8802c23, 1362 lines, LF: byte for byte (cmp) the planner's own
  build (the six ranges removed from the 4cf4cb4-era copy, :234 and :18-19 replaced as the prompt says).
- Files newer than the prompt outside docs/, node_modules, .git, dist: exactly the page and the two test files.
- phase80b test file 279 lines, 4 `it(`, no .skip / .only; phase80d 698 lines, the download names survive only in the
  unused constants :533-546 (allowed). Test-file diffs taken from the RESULT (§5; the files are untracked).
- dist/ built 2026-11-25 10:07 (+07): no `verificationReportPdf-*`; `verificationReportDownload-DGXbP5wI.js` and
  `TemplateValidationPage-NiHnDqxz.js` present; none of the three old texts in dist/assets/*.js (grep exit 1).
- Accepted: RESULT §8 items 2-4 and the choices. Item 1: the 80I3C failure is treated as a FIFTH known flaky test
  (same pattern as the others: passes alone, unrelated file, clean full rerun). The hosting predeploy runs `npm test`,
  so a flaky failure can stop the deploy: run it again once.
- NOT done by the planner: vitest, tsc, build.
- **V125** (owner, 2026-11-25 10:47, "A") The signed old records `QEib8ZCJMfvIcreCVYNJ_v2` (79C check) and `_v2_c2`
  (reason "test phase 80D") are development test records; their report files are not downloaded. V123 dropped;
  Done-when 3 not needed. The records stay in Firestore and on the old page.

## Owner rulings for 80J3 (2026-11-23, planner INTERROGATE in the chat "เริ่ม 80J3")
Scope from V110: what the report buttons of the old Template Validation Record page do, so hosting can be deployed
(P1) before the first real verification. Nothing is deleted without a diff shown to the owner first.
- Planner facts (2026-11-23 17:1x, read only, `GIT_OPTIONAL_LOCKS=0`): `feature/trace-ui` 4cf4cb4; worktrees = the main
  folder + the known leftover `phase-75-email-code-login-5aad3b` (prunable from the Linux mount only); `git status --short`
  230; no lock file. The dev server was NOT checked (the Linux shell cannot see Windows processes).
- The old page `src/pages/TemplateValidationPage.tsx` (1501 lines, untracked) is the only app file that imports
  `src/services/validationReport/`: `buildFullResultsFile` statically (:41) and `verificationReportPdf` by dynamic import on
  click (:528, :537-544). Buttons "Download Verification Report (PDF)" / "Download full results (HTML)"
  (`ReportDownloadsSection` :852-890, used :705-710), and the SHA-256 line of the full-results file. App route: lazy
  (`App.tsx:41-42`); list button "Validation" (`RecorderTemplatesListPage.tsx:209-212`) beside "Verification" (:218-221).
- Test files importing `validationReport/`: phase80aReportContentHtml, phase80bReportDownloads, phase80bVerificationReportPdf,
  phase80bVerificationReportPdfReal, phase80dPlatformValidationField, phase80eReportForAssessor. Two of them render the old
  page and click the two buttons: `phase80bReportDownloads.test.tsx` (:133-134, :236-269) and
  `phase80dPlatformValidationField.test.tsx` (:545-546, describe "Task 2d" :550). Removing the buttons would break them.
- All six files of `validationReport/` were changed or added by 80E (80E RESULT §3: reportContent, reportLabels, pdfLabels,
  verificationReportPdf, fullResultsHtml changed; pdfThai new), including `fullResultsHtml.ts`, so the SHA-256 the old page
  shows is no longer the 80D value (80E changed the 80D test constant :392). The 80E session kept copies of the files
  before its edits in `C:\Users\seela\AppData\Local\Temp\claude\d957671e014b068b\cab8b948-096c-44b8-a396-36435df99330\scratchpad\before\`
  (80E RESULT :39); UNVERIFIED whether they still exist. `LIMS-New-Backup` (2026-09-01) has no `validationReport/`.
- Live hosting: 80D says "owner deployed hosting" (table :31), so the live site is expected to hold the 80D report code;
  the 84 status (:37) says the commit the live site was deployed from is NOT known. Unverified by the planner.
- `firebase.json` hosting predeploy :4-7: `npm test`, `npx tsx scripts/writePlatformValidationReport.ts`, `npm run build`.
  So a deploy runs the whole suite first; four known flaky tests can stop it. A deploy ships every uncommitted change
  since the live commit (Phases 71-78, 82-84 incl. the 83A key monitor shown only with `?keylog=1`, 80E, 80F-80J2).
- Asked **Q87** (the two old download buttons: A remove buttons + SHA line, old page keeps showing the record, the old code
  and its tests stay in the folder unused, leave needed for the two page tests / B keep them with the unverified 80E code,
  80E verified first / C restore the 80D files from the 80E scratchpad copies if they exist); **Q88** (the rest of the old
  page after the deploy: A unchanged, V66 / B read only: no new draft, run, sign or correction); **Q89** (before the
  deploy, download the signed Force v2 record's PDF and HTML from the LIVE site and keep them as the record's report: A yes
  / B not needed); **Q90** (the hosting deploy: A the last Done-when step of 80J3, R18-style check of what is live first /
  B a separate step later).
- **V121** (Q87 A) Remove the two download buttons and the SHA-256 line from the old Template Validation Record page; the
  page keeps showing the record (results, trace, signature). `src/services/validationReport/` and its tests stay in the
  folder, unused by the app; nothing is deleted. Leave needed for the two page test files (put in the five statements).
- **V122** (Q88 A) The rest of the old page is unchanged (V66): create draft, run, sign, correction stay as they are.
- **V123** (Q89 A) Before the hosting deploy the owner downloads the PDF and HTML of the signed Force v2 record from the
  LIVE site and keeps them as that record's report.
- **V124** (Q90 A) The hosting deploy is the last Done-when step of 80J3, after a check of what is live; whether to
  commit first is the owner's choice.
- Planner facts for the scope (17:2x, read only): the page's fingerprint state and effect :238-260 (`buildFullResultsFile`
  :246), `downloadsBlockedByChanges` :262 (used only by the downloads :514, :708), the two download handlers :512-548,
  `saveDownload` :103-112, `ReportDownloadsSection` used :705-711 and defined :848-892, header comment :18-19, import :41.
  Tests that use the buttons or the SHA-256 line: `phase80bReportDownloads.test.tsx` describe "Task 3" :236 onward (tests
  :237, :244, :254, :269, :295, :306, :328, :348, :355); `phase80dPlatformValidationField.test.tsx` the test at :618
  (download assertions inside it, around :622-641). `phase80dPlatformValidationField.test.tsx` Task 3 (:369) and the
  80A / 80B PDF / 80E tests test the report code itself, not the page: unaffected.

## Phase 80J2 — planner VERIFY (2026-11-23)
RESULT `docs/PHASE_80J2_RESULT.md` (Opus 5.5 · High; 446 lines; md5 d152ddc72009b78817525327d4cfe881, read from the
owner's PC = the owner's upload). Reported: pre-work as expected (4cf4cb4, two known worktrees, 224 lines, dev server
PID 11000 from the main folder); baseline carried (empty change list, HEAD 4cf4cb4); gate 1a-1d pass; final 324 files /
5907 tests (= 320 + 4 new files, 5852 + 55 new tests), **1 failed**: `phase80dPlatformValidationField.test.tsx` "Task 2d -
TemplateValidationPage ... Fill in: the hint word for word ..." (:589), 19 / 19 passed alone; tsc 0; build 0
(`verificationReportDownload-*.js` its own 44 kB chunk).
Planner checks against the owner's PC (read only, `GIT_OPTIONAL_LOCKS=0`):
- HEAD 4cf4cb4; `git status --short` 230 (= 224 + verificationReportDownload.ts + 4 new test files + RESULT; cpCodeModel.ts
  sits in the already-untracked templateVerification/ folder); no lock file; prompt unchanged (md5 cb8bb510...).
- `firestore.rules` md5 c7bfcb41dc41d962f8dddb2750c91cfd, byte for byte (cmp) the planner's own build of the Task 2 edits.
- Files newer than the prompt: exactly the six source files, the two new source files, the four new test files, the
  seven existing test files of Task 6, firestore.rules, the RESULT and this file. Nothing else.
- Existing test lines: exactly Task 6 at the reported lines (80h :274 / :830 / :846, 80h2 :590, 80i3b model :92, 80i3b page
  :239 / :361, 80i1 :603, 80i3c :378 / :642, CP :352). The test files are untracked, so the planner could NOT diff them
  against their state before; their other lines are taken from the RESULT (§5) and the line counts.
- New code read: `cpCodeModel.ts` (41 lines) and `verificationReportDownload.ts` (102) as Task 3g / 5a; `documentToVerification`
  :255-256 / :301 (missing -> null); `draftDocument` :689 / :721 `cpCode: null`; `setCpCode` :969-987; `approve` CP-code check
  :1383-1385, after refuseOverSize, before the update; `approveBlockers` :258; page: dynamic import :492, the button :592 and
  :865, the note :533. No .skip / .only; CR 0 in every new file.
- Accepted: RESULT §9 (gate 1c spreads carry cpCode; 2f wording; 7a anchor shift after 6a; company settings readable by all,
  `match /system/companyInfo` `allow read: if true`, read by Claude Code, not by the planner).
- New flaky test: the failing test is in the same file as the known flake (TemplateValidationPage, not touched or imported by
  80J2) and passes alone; treated as a fourth known flaky test. Next phase: baseline REQUIRED (the final run had a failure).
- RESULT §10 recorded: after the deploy the create rule needs `cpCode: null`, so a client without 80J2 cannot create a
  draft (hosting has no verification page: P1); a prepared record stored before the deploy needs its CP code before approval.
- NOT done by the planner: vitest, tsc, build, rules compile.

## Owner rulings for 80J2 (2026-11-23, planner INTERROGATE in the chat "เริ่ม 80J2")
Scope from V109 / V111: the "Download report" button on the Template Verification page (V106 draft mark, V107 superseded
line, V108 everyone) and the CP code field typed by the approver, frozen at approval. Inputs to load: 80J1 RESULT §9.
- Planner facts (2026-11-23 15:2x, read only, `GIT_OPTIONAL_LOCKS=0`; one plain `git status` ran first without it, no
  lock file found after it): `feature/trace-ui` 4cf4cb4; worktrees = the main folder + the known leftover
  `phase-75-email-code-login-5aad3b` (prunable); `git status --short` 223; nothing outside docs/ newer than
  `docs/completed/PHASE_80J1_RESULT.md` (empty list). The dev server was NOT checked (the Linux shell cannot see
  Windows processes; Claude Code's pre-work does it).
- No `cpCode` in the record type (`src/types/templateVerification.ts:51-88`). firestore.rules: `isApproval` (:559-569)
  allows only status / approvedSignature / conclusionJson / updatedAt / updatedBy; both draft branches use `hasOnly`
  lists, so no existing branch can write a new field; `isCorrectionReasonUpdate` (:571-581) is the pattern of a
  one-field update by a holder of approve. `approve` `templateVerificationService.ts:1308-1370`; `ApproveSection`
  `TemplateVerificationReview.tsx:421-542`; `approveBlockers` `reviewModel.ts:208`; CP section
  `TemplateVerificationCpConfirmation.tsx:139` (shown on draft / prepared / approved; forms only for holders of approve, V89;
  BLIND, V52).
- Existing tests that approve or expect no blocker on a record without a CP code (would fail if the CP code is required):
  `phase80hVerificationService.test.ts` (:274, :829, :844), `phase80h2VerificationEvidence.test.ts` (:590),
  `phase80i3bReviewModel.test.ts` (:241, :246 `toEqual([])`), `phase80i3bReviewApprove.test.tsx` (:424 no blockers).
  Test files are excluded from tsc (`tsconfig.json` exclude), so a new type field breaks no test at compile time.
- The page already has `supersededBy(id)` = the approved record whose `supersedes` is id (`TemplateVerificationPage.tsx:326-327`),
  `userName` (:217-222, from `useUsers`), the records of the template loaded with the page, and the read-only view of an
  older approved record (:821).
- Company: `getCompanyInfo` (`src/services/companyInfoService.ts:43`) keeps the logo as a Storage URL (`logoUrl`);
  `resolveCompanyLogo` (`src/services/companyLogo.ts:48-61`) downloads it to a data URL, returns '' on failure and never
  throws. The old `loadVerificationReportCompany` is in the untracked `validationReport/` folder (80J3; not to be imported).
- 80J1 takes the CP code as its own input (`verificationReportContent.ts:53-66`), so the report code needs no change.
- **V116** (Q82 A) The CP code has its own box and "Save CP code" button in the CP confirmation section, for a holder of
  templateVerification.approve while the record is a draft or prepared; saved at once, changeable until approval, frozen
  at approval. A draft's report shows it once saved.
- **V117** (Q83 A) Approve needs a saved CP code: the Approve button is disabled with a reason, and the service and the
  Firestore rules refuse the approval without it. Leave: Claude Code may ADD a CP code to the test data of the existing
  tests listed above (no expectation removed or changed); the prompt names the lines.
- **V118** (Q84 A) "Download report" at the top of the record (beside the status line) at every status, for every
  signed-in user, and in the read-only view of an older approved record (the only way to the V107 superseded line).
- **V119** (Q85 A) If the company logo cannot be downloaded, the file is still made without the logo and the page shows
  a yellow note; any other load failure makes no file and shows the reason in red.
- Planner fact: `documentToVerification` refuses a record whose text-or-null field is missing
  (`templateVerificationService.ts:236-251`); every stored record lacks `cpCode`, so a missing `cpCode` must read as null.
  The 80H draft and correction tests use `toMatchObject` (:294, :879), so a new `cpCode: null` breaks neither.
- Planner finding (15:40, writing the prompt): existing page tests list the ONLY buttons allowed in a section, so the agreed
  layout breaks them: `phase80i1TemplateVerificationPage.test.tsx:603`, `phase80i3bReviewApprove.test.tsx:359-361`,
  `phase80i3cCorrection.test.tsx:377-379` and `:641-643` ("View photo" / "Reload hand values" / "Close" only: a "Download
  report" button inside the record or the viewed record breaks them), `phase80i3CpConfirmationSection.test.tsx:351-352`
  (every button of the CP section for a holder of approve is "Confirm formula": "Save CP code" breaks it). Not broken if the
  new button is disabled while the page is busy: `phase80i1...:398`, `phase80i3c...:448-454`. V117's leave covers only
  adding a CP code to test data. Asked **Q86**: A leave to ADD "Download report" / "Save CP code" to those allowed lists
  (nothing removed) / B put the button and the box just outside those sections, no existing button check changed.
- **V120** (Q86 A) Leave: Claude Code may ADD "Download report" (and in the CP section "Save CP code") to the allowed
  button names of the five checks above; nothing removed or otherwise changed; the prompt names the lines.

## Phase 80J1 — planner VERIFY (2026-11-23)
RESULT `docs/PHASE_80J1_RESULT.md` (Opus 5.5 · High; 135 lines; md5 6288c6ba2687ccee4c793f72c13cb2c1 = the owner's upload).
Reported: pre-work as expected (4cf4cb4, two known worktrees, dev server PID 11000 from the main folder); baseline
carried (empty change list); G1-G8 and H1-H5 pass (ternaries 52 / 42 / 21 = planner measurement); final 320 files /
5852 tests, 0 failed, exit 0; tsc 0; build not run (not required).
Planner checks against the owner's PC (read only, `GIT_OPTIONAL_LOCKS=0`):
- HEAD 4cf4cb4; `git status --short` 221 (= 218 before the prompt + prompt + test file + RESULT; the RESULT's "219, not
  218" is the prompt file itself: planner counted before writing it); no lock file; prompt unchanged (md5 1d023aff...).
- Files newer than the prompt: exactly A (1204 lines), B (295), C (620), the RESULT and this file (planner). No existing
  file changed. CR 0 in all three; no .skip / .only; 18 `it(` with 5 loops over the 3 fixtures = 28 tests.
- Imports of A / B: types, the formula module, templateVerification/* only; nothing from validationReport/.
- Samples built by the planner from the new code (copy of src/ in the Linux VM outside the repo, esbuild, Node 22.23.5;
  script outside the repo): `docs/PHASE_80J1_SAMPLE_FORCE_DRAFT.html` (draft, 5 hand values; md5 1d572185...) and
  `docs/PHASE_80J1_SAMPLE_FORCE_APPROVED.html` (approved, 103 steps, one correction at step 2, all confirmations, two
  drawn signatures; md5 925d554b...). Sample people, clauses, company and calculator are marked "ตัวอย่าง / sample".
  Checked in the text: the draft shows step 6+ with no app value / inputs / outcomes, conclusion pending, the draft mark;
  the approved shows "All steps agree", section 6 lists the step 2 correction, no draft mark; no "MOCK-", no "http".
- **Finding F1 (planner error in the prompt):** the formula lines of sections 3 and 4 still print 34 variable codes
  (STD_C0-C5, STD_K1-K4, STD_TO_N, REPORT_TO_N, ENV_TEMP_R1-R16, DIR_IS_T, DIR_IN_Z1-Z3, REC_REV ...). Rule 4 asked for
  the inventory's readable form, which replaces only column / summary names; V45 asked for readable names in the
  formulas too (the V4 draft did). The short names exist in A's table (used in "values put in").
- Accepted: RESULT §8 items 3-12. Owner to confirm item 1 (section 4 intro says "shown at 12 significant digits") and
  item 2 (signatures print the name frozen at signing).
- NOT done by the planner: vitest, tsc.

## Owner rulings for 80J (2026-11-23, planner INTERROGATE in the chat "เริ่ม 80J")
Governing design: the accepted V4 draft `docs/V4_REPORT_DRAFT_FORCE_REV3.html` (V34-V46; sections 1 identification,
2 test data, 3 CP confirmation, 4 formula by formula, 5 coverage, 6 mismatches and corrections, 7 not covered,
8 conclusion, 9 signatures; evidence printed as the photo's file name and SHA-256). Carried: V78 (the Platform
Validation line prints the preparer's typed text, not "filled by the system"); the 80I3C VERIFY "Carried" list.
- **V105** (Q76 A) The report is an HTML file that looks like the V4 draft; the user opens it in Chrome and prints or
  saves it as PDF. The app does not build a PDF. Page numbers on paper depend on Chrome's print settings.
- **V106** (Q77 B) A report can be produced at any status; a draft or prepared record is marked clearly
  "ร่าง — ยังไม่อนุมัติ / Draft — not approved".
- **V107** (Q78 B) The report of an approved record that a later approved correction replaced carries a line
  "ถูกแทนที่โดยการแก้ไขครั้งที่ n / Superseded by correction n" at the top. Recorded consequence: that file is then no
  longer byte for byte the file as approved.
- **V108** (Q79 A) Anyone who can open the Template Verification page (every signed-in user, V69) can produce the
  report; it shows nothing the page does not.
- **V109** (owner, 14:05, "แบ่งเฟสย่อยไป") 80J is split. Planner split (owner to object): 80J1 = the report content
  and the HTML file built from a stored verification record, pure code + tests, nothing in the app imports it yet;
  80J2 = the button on the Template Verification page that produces the file (V106 draft mark, V107 superseded line,
  V108 who), owner check on the dev server with a draft; 80J3 = P1 (V110).
- **V110** (Q80 A) P1 is the last sub-phase of 80J (80J3): after the new report works, decide what the report button of
  the old Template Validation Record (Force v2, signed 2026-11-12) does, so hosting can be deployed before the first
  real verification. Nothing is deleted without a diff shown to the owner first.
- **V112** (owner, 15:04) Done-when 2: the draft mark shows on every printed page (Chrome, Save as PDF).
- **V113** (owner) RESULT §8 item 1 accepted: section 4 says values are shown at 12 significant digits.
- **V114** (owner) RESULT §8 item 2 accepted: section 9 prints the signer's name frozen at signing.
- **V115** (owner, 15:06, "ไม่เปลี่ยน") F1: the formula lines keep the variable codes; the "values put in" table
  gives their readable names. No correction of 80J1.

- Planner facts (2026-11-23 14:1x, read only): the record type `src/types/templateVerification.ts` :51-88 holds no CP code
  (only `CpConfirmation.cpClause` per formula :141); the template has `name` / `description` only. People are stored as
  uids (`enteredBy`, `confirmedBy`, `setsLockedBy`, `SetEdit.editedBy`); the page turns them into names
  (`TemplateVerificationPage.tsx:216-221`). A step's app value leaves `stepResults` only once the step has an entry
  (`handEntryModel.ts:208-231`, V52); values are shown at 12 significant digits (`shownValue` :45-53, V73). Readable
  formulas replace column / summary names by their labels only (`calculationInventory.ts:208-229`); a read with no
  label (e.g. `STD_K4`) has `label` null (`samplePlan.ts:80-89`); fixed-name descriptions exist in
  `src/modules/recorder/formula/variableDocs.ts` (`STD_DOCS` :184, `REPORT_DOCS` :193, `UUC_DOCS` :216, `ENV_PATTERN_DOCS`
  :269). Company name / address / logo come from `getCompanyInfo` (`src/services/companyInfoService.ts:43`), used by the
  old report (`validationReport/verificationReportPdf.ts:86-92`). The whole `src/services/validationReport/` folder and
  `TemplateValidationPage.tsx` are untracked (`??`).
- **V111** (Q81 B) The CP code and issue ("SCS-CP-01 ...") is typed once by the approver in the CP confirmation section
  and frozen at approval; storing it (field, rules, screen) is 80J2; 80J1 prints it when given, "รอกรอก / Pending"
  otherwise.

## Phase 80I3C — planner VERIFY (2026-11-23)
RESULT `docs/PHASE_80I3C_RESULT.md` (Opus 5.5; 536 lines; md5 baff529743f28e42351d68ddda9dcedb = the owner's upload).
Reported: pre-work as expected (4cf4cb4, two known worktrees, 216 lines, dev server PID 11000 from the main folder);
baseline RUN: change list empty; 318 / 5809, 0 failed, tsc 0 (run again on the original files after an overlap with
the edits, §8.1; accepted: the clean run is the baseline); gate 1a-1c passed (only draftDocument and setDraftText write
correctionReason to templateVerifications); final 319 files / 5824 tests, 0 failed, exit 0; tsc 0; build 0.
Planner checks against the owner's PC (read only, `GIT_OPTIONAL_LOCKS=0`):
- HEAD 4cf4cb4; `git status --short` 218 (= 216 + the test file + RESULT); no lock file; prompt unchanged (md5
  024c96c4...). Files newer than the prompt: exactly firestore.rules, the page, the CP section, the new test file, the
  RESULT and this file (planner). No existing test file changed. Line counts = RESULT §4; CR 0 in all four; no .skip /
  .only in the new test. Last source write 06:21 UTC (test file), build `dist/index.html` 06:30 UTC.
- firestore.rules md5 d1924881743d60a868b98c0e5cbe9d69, byte for byte the planner's own build (cmp).
- Page: Correction region :726 and Viewed record region :822 sit after the record region closes (:722); keys
  `viewed-review-` / `viewed-cp-`; createCorrection / setCorrectionReason only in the two press handlers (:461, :471);
  no new role="status".
- Accepted: §8.2 (the review's View photo / Reload hand values stay enabled during an action, as since 80I3B; they
  change nothing), §8.4, §8.5, §8.6.
- Planner error, stated plainly (§8.3): the prompt missed that `phase80i1TemplateVerificationPage.test.tsx` :613 is
  titled "... without actions" while its approved v1 row now has Open; its assertions still pass; retitle later with
  the owner's leave.
- Carried: an approver holding only approve cannot delete a correction draft he started by mistake (rules FR6 keeps
  delete with prepare); 80J prints correctionReason, supersedes and "Superseded by" (derived, nothing stored); the
  rules compile first at the deploy.
- NOT done by the planner: vitest, tsc, build, the screen.

## Owner rulings for 80I3C (2026-11-23, planner INTERROGATE in the chat "เริ่มเฟสถัดไป")
Planner could read only `docs/` in this chat (the request to read the project folder was refused by the app); no code
fact below is new. Code anchors to be read before the prompt is written.
Planner facts read 12:5x (project folder connected after the owner's "ตกลง"; read only, `GIT_OPTIONAL_LOCKS=0`):
`feature/trace-ui` 4cf4cb4, `git status --short` 215, no lock file.
- `createCorrection` `templateVerificationService.ts:790-835` already refuses a blank reason (:796), any record of the
  version not approved (:798-806, one open record per version), a version with no approved record (:808); corrects the
  newest approved (:809), id `_c{n}` with n = 1 + highest (:810-811); re-checks in the transaction (:813-828). No
  permission check in the service (screen and rules only). `setCorrectionReason` :961-962 via `setDraftText` :938-958:
  draft only (:945), correction records only (:946-948), so the reason is frozen once the preparer signs (V100 as built).
- `firestore.rules` record create :574-589 requires `canPrepare()` for a first verification AND a correction
  (`isCorrection` :495-503 with `correctsApprovedRecord` :504-509); draft updates incl. `correctionReason` :591-596
  require `canPrepare()`. So V99 (approve holder starts a correction) needs a rules change: today an approver without
  `prepare` is refused.
- Page `TemplateVerificationPage.tsx` (981 lines): shows only the latest published version (:248-249) and its record
  with the highest correctionNo (:289-294); no screen calls `createCorrection` / `setCorrectionReason`; other records
  of the template are a table of id + status with no way to open them (:295, :676-696; asserted by
  `phase80i1TemplateVerificationPage.test.tsx:619`). Nothing marks a superseded record (`supersedes` only on the
  correction, :652-701).
- **V99** (Q70 A) Only a holder of `templateVerification.approve` may start a correction of an approved record (an act of
  authority).
- **V100** (Q71 A) A correction needs a written reason before it starts; the reason may be edited until the preparer
  signs, then it is frozen; shown on screen and printed in the report (80J). As R37 (79D).
- **V101** (Q72 A) Only the newest approved record of a version may be corrected, and only while no correction of that
  version is open: one line `_v2` -> `_c2` -> `_c3`. As R36 (79D).
- **V102** (Q73 A) The earlier record stays the one in force until the correction is approved; then it shows
  "superseded by correction n" and stays viewable read only from a history list of that version's records.
- **V103** (Q74 A) No live correction in the owner check (no approved record exists, V93): covered by automated tests;
  the owner checks on the dev server that the existing pages work as before. The first real correction comes after the
  first real verification.
- **V104** (Q75 A, 12:51) Once a correction is open, only a holder of `templateVerification.approve` may change its
  reason (the preparer may not).
- Five statements agreed by the owner ("ตกลงเขียน Prompt", 12:51). Planner choices stated in the prompt: the
  Correction and Viewed-record sections sit outside the "Verification record" region, so no existing test changes
  (the leave to change `phase80i1TemplateVerificationPage.test.tsx:619` is not used: the table heading is kept);
  only approved rows of the records table get Open; the rules edit is planner-written (expected firestore.rules 1510
  lines, md5 d1924881743d60a868b98c0e5cbe9d69); baseline required (80I3B final had the known flake).

## Phase 80I3B — planner VERIFY (2026-11-23)
RESULT `docs/PHASE_80I3B_RESULT.md` (Opus 5.5; 358 lines; md5 c47bc313336f8d3845ffd1673b0a09ba = the owner's upload).
Reported: pre-work as expected (4cf4cb4, two known worktrees, 211 lines, dev server PID 11000 from the main folder);
baseline carried (empty change list); gate 25 / 25; final 318 files / 5809 tests, 1 failed = the known flake
phase80dPlatformValidationField (19 / 19 alone); tsc 0; build 0.
Planner checks against the owner's PC (read only, `GIT_OPTIONAL_LOCKS=0`):
- HEAD 4cf4cb4; `git status --short` 215 (= 214 + RESULT); no lock file; prompt unchanged (md5 a46d568c...). Files
  newer than the prompt: exactly the eight named source / test files, the RESULT and this file. Line counts = RESULT §4;
  CR 0 and no .skip / .only in all eight. Last source write (the page, 10:49 local) before the final run (10:53) and the
  build (`dist/index.html` 11:04).
- Code read: reviewModel.ts in full (pure; chains read s{k}_1, s{k}_2 ... and {key}_1 ... until a gap, = the service's
  stepEntries / itemConfirmations :590-609; conclusion from conclusionOf on those chains; blockers in the service's
  order; room as preparedSignatureRoom with status approved + conclusionJson). The review file: an approved record's
  summary comes from storedConclusion only (:312-317, :347-367); reviewSummary only when not approved; no role
  attribute, no dangerouslySetInnerHTML; "Prepared by:" only in comments. Page: Review only for status != draft
  (:527-536), the draft block :538 unchanged, CP section also for approved (:645), Approval for prepared only.
- Planner error, stated plainly: the prompt gave the review and approval sections `key={record.id}`, the same key as
  the CP section beside them; React re-mounted them without end and the first test run hung over an hour (two workers
  ~3.5 GB each, killed with the owner's leave). Claude Code fixed it with distinct keys (RESULT §8.1). Accepted.
- Accepted: §8.2 (mirror approve's chain reads), §8.3 (two added blockers noPlan / noPreparer, mirroring :1323-1325),
  §8.4-8.7, §8.9-8.10.
- Carried to 80I3C: the CP section's header comment still says it is never shown on an approved record (stale,
  `TemplateVerificationCpConfirmation.tsx:10`); the Task 4a assertion and test g's read-only-buttons check must be
  revisited when a "start a correction" button is added; `isApproval` rules never exercised live.
- NOT done by the planner: vitest, tsc, build, the screen.

## Owner rulings for 80I3B (2026-11-23, planner INTERROGATE in the chat "เริ่มเฟส 80I3B")
Planner facts: in the "Next step" entry of 09:35 above. Reads of records, entries and confirmations are open to any
signed-in user (`firestore.rules:572`, :626, :659); no rules change is needed.
- **V94** (Q65 A) No live look at the review screen in 80I3B (no prepared record exists, V83): covered by automated
  tests; the owner's dev-server check covers that the draft pages work as before. The first look is the first real
  verification.
- **V95** (Q66 A) Leave to change ONE existing test: `src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx`
  :585-606 ("a %s record: status, names and dates only; no action buttons") becomes: a user without
  `templateVerification.approve` sees no button that changes the record (View photo allowed); names and dates still shown.
- **V96** (Q67 A) An approved record also shows the formula confirmations against the CP in full, read only (the 80I3
  section without buttons: every formula, CP clause, who, when, history).
- **V97** (Q68 A) No "return to preparer": an approver who finds the preparer's work wrong approves it as it is (the
  stored conclusion says not all agree) and the lab makes a correction record (80I3C).
- **V98** (Q69 A, 09:35) Leave also for `src/pages/__tests__/phase80i3CpConfirmationSection.test.tsx` test k (:626-638):
  an approved record shows the CP section read only (57 rows, no form, no permission sentence); and to ADD `getEntries`
  / `approve` to the service mock of the 80I1 page test. Planner error: test k was missed when V95 was asked.

## Phase 80I3 — planner VERIFY (2026-11-23)
RESULT `docs/PHASE_80I3_RESULT.md` (Opus 5.5; 268 lines; md5 8445853b6647d1b26b7f3b15176465b2 = the owner's upload).
Reported: pre-work as expected (4cf4cb4, two known worktrees, 206 lines, dev server PID 13384 from the main folder);
baseline RUN because the change list held `src/pages/TemplateVerificationListPage.tsx` (written 2026-11-22 11:26:30,
57 s after the 80I2C RESULT): 314 / 5738, 1 failed = the known flake phase79dCorrections 3c (25/25 alone); tsc 0; gate
17 / 17 with 57 / 46 / 45 rows; no STOP; final 316 files / 5767 tests, 0 failed, exit 0; tsc 0; build 0.
Planner checks against the owner's PC (read only, `GIT_OPTIONAL_LOCKS=0`):
- HEAD 4cf4cb4; worktrees as before; `git status --short` 210 (= 209 + RESULT); no lock file. Prompt unchanged (md5
  f1abba5a...). Files newer than the prompt: exactly the seven named source / test files, the RESULT and this file
  (planner). `dist/index.html` 2026-11-22 11:58 local (the build). Line counts = RESULT §4; CR 0 in all seven; no .skip /
  .only in the two new test files.
- Page (untracked, no pre-copy): the 80I3 lines are exactly RESULT §4 (header :18, import :57, APPROVE :67, canApprove
  :202, the section :624-633 after the draft block, before the record section closes; condition draft or prepared and
  snapshot; key record.id); 927 -> 942 = 15 added lines. The two existing tests (untracked): the SVC blocks and
  beforeEach blocks equal the planner's reads of 2026-11-22 plus exactly the two SVC lines and the one beforeEach line;
  647 -> 650 and 592 -> 595; anchors read before (NO_PREPARE assertion, "Prepared by" / "Approved by" assertions, the
  prepared signing test) unchanged and moved by 3 lines.
- Code read: cpConfirmationModel.ts in full (types only; latest = highest n; prefill newest confirmedAt, ties the later
  one; blockers in the prompt's order; toConfirmationInput trims, blank note null, description only for a function,
  reason only with a latest). The section reads only record.id and record.status (:159, :179, :211, :229), the snapshot
  and getConfirmations; no planJson / generatedReportJson / setsJson / conclusionJson / entries / appValue;
  no dangerouslySetInnerHTML.
- Independent re-run (planner script, Linux VM, tsx, a copy of src/ outside the repo): rows 57 / 46 / 45 = inventory
  items, kinds 44 columns + 7 summaries + 6 functions / 34 + 5 + 7 / 38 + 3 + 4 (= the 2026-11-16 measurement), order
  = inventory order, numberFormat on 10 / 0 / 0 rows, inventory issues 0; for every row, first and changed: a valid form
  gives exactly the input confirmFormula accepts (0 mismatches).
- Planner errors, stated plainly: (1) the prompt expected an empty change list without the planner running it; the
  80I2C list page was written 57 s after its RESULT (and after its build), so 80I2C's final run did not cover that last
  write; this phase's baseline and final runs and build now do. (2) 4b's first option (compare call counts with a
  record without the section) cannot exist; the stack spy was used. (3) The prompt left out the 80I1 test's assertions
  that the record section of a prepared / approved record has no button (:600 now) and that its service mock has no
  importOriginal (RESULT §8.3); they hold only because those tests never hold APPROVE.
- Accepted: RESULT §8.4 (in an unlocked draft the section follows the test-data tables), §8.5 (refusal also shown in
  the section, rows hidden while a load has failed, every control disabled during a press).
- Carried to 80I3B (RESULT §9): approved view (reuse the section read only, or a list on confirmationView); the page
  needs its own getConfirmations or an onConfirmationsChange callback for an Approve button; a test holding APPROVE on a
  prepared record conflicts with the 80I1 "no buttons" assertion (owner leave needed then). Delete draft with
  confirmations needs `templateVerification.prepare` (rules :676-678).
- NOT done by the planner: vitest, tsc, build, the screen.


## Owner rulings for 80I3 (2026-11-22, planner INTERROGATE in the chat "เริ่มเฟส 80I3")
Planner facts read 2026-11-22 11:3x (owner's PC, read only, `GIT_OPTIONAL_LOCKS=0`): `feature/trace-ui` 4cf4cb4; two
worktrees (main; `phase-75-email-code-login-5aad3b` 0a77e73); `git status --short` 205; no lock file. Dev server not
checkable from the planner's side.
- Service already built (80H), no screen calls it: `confirmFormula` `templateVerificationService.ts:1207` (draft or
  prepared; CP clause required; description required for a function, null otherwise; reason from the item's second
  confirmation), `getConfirmations` :429, `approve` :1308, `createCorrection` :790, `setCorrectionReason` :961-962.
  Rules: `cpConfirmations` :658-680 (create with `templateVerification.approve`, record draft or prepared via getAfter;
  never updated), `isApproval` :559-569; cpConfirmations block :658-679. No rules change is needed for 80I3.
- Page: a prepared or approved record shows only `SignedRecord` (`TemplateVerificationPage.tsx:511`, :706-719); the
  draft content is under `record.status === 'draft' && snapshot` (:513); HandEntrySection / PreparerSection :596-617.
  Permissions read with `usePermission` (:197-198); constants PREPARE / RANGES :64-65 (no APPROVE constant yet).
- Inventory items (`buildCalculationInventory`, `calculationInventory.ts:131`; item fields :52-74: label, readable,
  numberFormat, params, kind column / summary / function): Force 57, E2309 46, E2658 45.
- The two page tests mock the service with a fixed list that has no `getConfirmations` / `confirmFormula`:
  `src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx:65-76`, `phase80i2bPreparerSection.test.tsx:62-82`.
- **V87** (Q58 A) 80I2C closed; prompt and RESULT moved to `docs/completed/` by the planner.
- **V88** (Q59 A) 80I3 split in three: 80I3 = the CP confirmation section; 80I3B = review of a prepared record +
  Approve with signature + viewing an approved record with its conclusion; 80I3C = correction of an approved record.
- **V89** (Q60 A) The approver may confirm formulas whenever the record is a draft or prepared (as built: service :1221,
  rules :661), in parallel with the preparer's entry. The section shows formulas only, never an app value. Deleting a
  draft deletes its confirmations (V55).
- **V90** (Q61 B) The CP clause box is pre-filled with the clause of the record's most recent confirmation; the user may
  change it; every formula is confirmed by its own press (no "confirm all").
- **V91** (Q62 A, for 80I3B) Before approving the approver sees: on top the conclusion that will be stored (steps,
  steps that disagree, formulas answered "not per CP"), the calculator used, the Platform Validation Report, the
  preparer and date; per step the readable formula, the values put in, the app value, the hand value(s) with
  corrections and reasons, agree / disagree, and a button to view the calculator photo. An approved record shows the
  same, read only, with both signatures.
- **V92** (Q63 A, for 80I3C) Correction as built: `createCorrection` makes a whole new draft `_c{n}` from the same
  published version (new test data, every step and every formula again, both signatures); nothing is copied
  (`draftDocument` :658-729); the approved record stays. A wrong template formula is fixed as a new version (V11).
- **V93** (Q64 A, for 80I3B) The owner check does not approve (a prepared record is never deleted and an approved record
  never changes); it stops at Approve disabled with its reasons. Approval is covered by automated tests; the first real
  approval is the first real verification.

## Phase 80I2 — planner VERIFY (2026-11-20)
RESULT `docs/PHASE_80I2_RESULT.md` (Opus 5.5 High; 465 lines; md5 95750bde7aeefd1dc8d33d5556adb7af, = the owner's
upload). Reported: pre-work as expected except the count 187 (the extra line is `Claude outputs/`, a copy of the prompt);
dev server PID 21364 serves the main folder (checked by HTTP); baseline RUN because that copy was in the change list:
307 / 5578, 0 failed, exit 0, tsc 0; gate passed with the 1g counts (first run failed on the test's own coincidence
rule, 1f vii read as "occurs in" an input, model unchanged); 17 + 15 new tests; no STOP; final 309 files / 5610 tests,
0 failed, exit 0; tsc 0; build 0 (page chunk 128.02 kB); scratch type check of the two test files 0.
Planner checks against the owner's PC (read only, `GIT_OPTIONAL_LOCKS=0`):
- HEAD 4cf4cb4; two worktrees; `git status --short` 192 (= 187 + 5 of RESULT §3); no lock file. Prompt unchanged
  (md5 999db548...). Files newer than the prompt: exactly the six allowed source / test files, the RESULT, and this file
  (the planner's own edit).
- Full scope check: `diff -r` of src/ against the planner's copy taken 2026-11-20 ~10:36 (before the run): only the five
  new files and TemplateVerificationPage.tsx differ (plus the planner's own two-line hook in the copy's samplePlan.ts);
  no existing test changed. The page diff is exactly RESULT §3.1 (header comment, one import, deleteConfirm, the section
  block after :487). New files LF; no .skip / .only.
- Code read: handEntryModel.ts in full (pure; stepCard refuses an unentered earlier step; never appValue / outcomes /
  covers; stepResults only for steps with an entry); templateVerificationPhoto.ts (getDownloadURL by evidence.path only);
  the section reads planJson only in planOf (:85-87, one call :199), renders the card only with prepare (:342-345) and
  results only from stepResults.
- Independent re-run (planner script, Linux VM, esbuild, the new model copied into the planner's src copy): steps
  103 / 77 / 60; laterStepReads 0 / 0 / 0; inputs 278 / 168 / 118; aggregates 2 / 6 / 2; card keys exactly the ten;
  no card or result leaks a later step; V73 re-run through the model's own shownValue: 0 disagreements, worst 3.28e-10 /
  1.78e-10 / 3.12e-10.
- Planner errors, stated plainly: Task 5a said step 1 has inputs (Force step 1 is `col_max([Cal. point])`, no reads);
  1d asked the card to show an aggregate's RESULT (RESULT §8.2: for a step whose formula is the aggregate alone the
  result is the app value; measured: all 10 aggregate steps of the three plans have ONE value, result = that value, so
  nothing is revealed beyond the value list today); line slips (RESULT 8.1-4).
- **Q48** (open, for 80I2B): hide an aggregate's result on the card (show only its values), always or only when the
  formula is the aggregate alone. Planner recommendation: always hide it (the user computes the aggregate himself).
- NOT done by the planner: vitest, tsc, build, the screen.

## Phase 80I2B — planner VERIFY (2026-11-20)
RESULT `docs/PHASE_80I2B_RESULT.md` (Opus 5.5 High; 297 lines; md5 396129fbcfd36c3642a6d682b56b1445 = the owner's
upload). Reported: pre-work as expected (4cf4cb4, two known worktrees, 195 status lines = 194 + the prompt file and the
STATUS edit, both docs; no dev server, only the PDF MCP node processes); baseline carried (empty list); gate passed
(classifier 21 gate tests, 500 seeded files: remove 176 / named 46 / recent 278 / unrecognised 0, every remove satisfies
storage.rules :138-141 recomputed; signature rooms Force 743 405, E2309 797 569, E2658 820 792 characters, with 300 Thai
characters per text and a correction 3); two STOPs ruled by the owner (V84, V85); final 313 files / 5733 tests, 1 failed
= the known flake phase79dCorrections 3c (passes alone, 25/25); tsc 0; build 0.
Planner checks against the owner's PC (read only, `--no-optional-locks`):
- HEAD 4cf4cb4; worktrees as before; `git status --short` 202 (= RESULT); no lock file. Prompt unchanged (md5
  1ef911e5...). Files newer than the prompt: exactly the 8 edited and 8 new files the prompt names, the RESULT, and this
  file (planner). `dist/index.html` 16:57 local (the build). Line counts = RESULT §3; all new files LF; no .skip / .only.
- `git diff HEAD` of the two tracked files: App.tsx 33/0 -> 46/0 (the lazy list page and the `template-verification`
  route under ProtectedRoute + Layout); Layout.tsx: the 80I2B part is the PermissionAction import, VerificationIcon,
  `anyPermission`, the item before Settings and the filter `(old condition) && (!anyPermission || some can)`; the BOM
  kept; the rest of its diff is Phase 77 (LeaveGuard), already uncommitted. The untracked edited files (service, model,
  hand entry, page, the two 80I2 tests) cannot be diffed (no pre-copy this session): read in the changed regions; the
  two test lines are exactly 3c.
- Code read: evidenceCleanup.ts in full (the rules in the prompt's order; an invalid date counts as recent);
  deleteUnnamedEvidence (record must exist and be a draft; list, metadata and entry reads before any delete; each
  removable photo's entry read again just before its delete); preparerModel.ts in full (room measured as signPrepared;
  signBlockers mirrors signPrepared, plan read only for stepNo / isNumericStep); the preparer's sign (room check, then
  signPrepared with signedByUid); the page's run() (no discardEdits on a refusal), 4c, 4d; the list page (highest
  STORED version, V84). recorderTemplates and recorderTemplateVersions readable by any signed-in user
  (firestore.rules :315-316, :342-343).
- Independent re-run (planner script, Linux VM, node 22 type stripping, a copy of evidenceCleanup.ts, own generator
  seed 20261120 and the storage.rules condition written separately): 8000 files: remove 3524, named 496, recent 2548,
  unrecognised 1432; 0 disagreements; no named file in remove.
- Accepted: RESULT §8 items 4-13 (all stricter than the prompt). Recorded limitation (§8-12): the 10-minute check uses
  the browser clock; a clock more than 10 minutes fast, with a second person pressing Delete unused photos during a
  submission, could delete a photo between its upload and its entry write. Planner errors: 5a's UNVERIFIED fact was
  false (V84); 4a as written would mis-show a locked record (V85); 194 counted before the prompt existed; 4e named the
  wrong render pattern.
- NOT done by the planner: vitest, tsc, build, the screen.
- **V86** (Q57 A, 2026-11-22) The Template Verification list hides templates whose status is 'archived' by default; a
  tick box "Show archived templates" shows them. Done as a separate small phase 80I2C (owner: "ปิดเลย ตัวกรองไปทำเป็น
  เฟสเล็กแยก").
- **V84** (owner, in the 80I2B session, STOP 1) The list page uses the highest STORED version (`getAllVersions`, as the
  verification page); a template with no stored version is not listed; `version > 0` only skips never-published
  templates. Cause: `recorderTemplateService.deleteVersion` (:840-864) removes one stored version and leaves the counter.
- **V85** (owner, in the 80I2B session, STOP 2) Edits kept after a refusal on a record that was locked meanwhile are
  shown apart under "These edits were not saved", with Discard edits; the tables show the locked values.

## Owner rulings for 80I2B (2026-11-20, planner INTERROGATE in the chat "เริ่มเฟส 80I2B")
Planner facts read 2026-11-20 15:3x (owner's PC, read only, `--no-optional-locks`): `feature/trace-ui` 4cf4cb4; two
worktrees (main; `phase-75-email-code-login-5aad3b` 0a77e73, "prunable" from the Linux mount only); `git status --short`
194; no lock file under `.git`. The dev server cannot be checked from the planner's side.
- Service (`src/services/templateVerificationService.ts`): `setCalculator` :950 and `setPlatformValidationReport` :952-953
  (both `setDraftText` :932: draft only, 1-300 characters after trimming, `MAX_VERIFICATION_TEXT_LENGTH` :133);
  `signPrepared` :1257-1296 (`checkedSignature` :539; refuses a step with no hand value, a number step whose latest entry
  has no photo, a blank calculator or Platform Validation Report, a correction with no reason; `refuseOverSize` :527
  against `MAX_DOSSIER_DOCUMENT_BYTES` 900 000, `validationDossierBuild.ts:51`); `firestore.rules` `becomesPrepared`
  :549-556 reads no entry. `deleteLeftoverEvidence` :1449-1466 refuses while the record exists; `deleteDraft` :1370
  removes every photo of the folder after its transaction; `photoRemoval` :1038-1045 tells the user that deleting the
  draft removes a photo it could not remove.
- Screen: side menu `PRIMARY_NAV` / `SECONDARY_NAV` `src/components/Layout.tsx:127-139`, filtered by `adminOnly` /
  `can('settings.view')` :215-216 (`usePermissions` :168). Signing pattern: `RecordSignOffModal`
  (`src/modules/recorder/components/RecordSignOffModal.tsx:25-49`, name and Position read-only) as used at
  `TemplateValidationPage.tsx:265-284` (`signatureDataRoom`; a blank Position blocks signing). The page's `run()`
  `TemplateVerificationPage.tsx:281`. App version: `package.json:3` "0.1.0", read nowhere in src (grep).
- **V76** (Q48 A) An aggregate's result is never shown on the step card, only the values it takes; the user works the
  aggregate out himself.
- **V77** (Q50, the owner chose one phase over the planner's proposed split) All of V70 plus V76 in ONE phase 80I2B: the
  two texts, the preparer's signature, V76, keeping unsaved set edits after a refused Save edits, the side-menu item and
  the list page (V71), the leftover-photo button.
- **V78** (Q51 A) The Platform Validation Report is typed by the preparer (as built: `setPlatformValidationReport`, R64).
  The V4 draft's "filled by the system" line is to be changed when the report is built (80J). No app release number is
  introduced.
- **V79** (Q52, both) Leftover photos: (a) in an OPEN draft, a new service function deletes the photos of the record's
  evidence folder that no stored entry names (entry missing, no evidence, or another SHA-256: exactly the storage.rules
  delete case :138-141 of the rule :136-142, record + entry, not yet exercised live), with a button on the page; (b) after a deleteDraft whose
  photo removal failed, a button for `deleteLeftoverEvidence` (as built).
- **V80** (Q53 A) The calculator used: free text (1-300 characters, as built) with a line under the box saying it must
  display at least 10 digits (V46). No tick box; the approver judges the text.
- **V81** (Q54 A) The preparer must have a Position in User Management to sign (as `TemplateValidationPage.tsx:281`);
  name and Position shown read-only in `RecordSignOffModal`.
- **V82** (Q55 A) The new list page: one row per Recorder Template with a published version (`version > 0`): the latest
  published version and the status of its newest verification record (none / draft / prepared / approved), linking to
  the verification page.
- **V83** (Q56 A, 15:46) No real signing in the 80I2B owner check (a prepared record is never deleted, V55, and is the
  one open record of its version); signing is covered by automated tests, and the first real signing is the first
  real verification (a refusal then writes nothing: one transaction). Owner agreed the five statements at the same
  time, including the two existing test lines of V76.

## Owner rulings for 80I2 (2026-11-20, planner INTERROGATE in the chat "เริ่มเฟส 80I2")
Planner facts read 2026-11-20 (owner's PC, read only, `GIT_OPTIONAL_LOCKS=0`): `feature/trace-ui` 4cf4cb4, the two known
worktrees, `git status --short` 185 lines; no file in src, public, scripts, functions/src, the root config or the rule
files newer than `docs/completed/PHASE_80I1_CORRECTION_RESULT.md`. The 80H / 80H2 service already has what 80I2 / 80I2B
call and no screen calls it yet: `submitEntry` :1099, `submitCorrection` :1146, `setCalculator` /
`setPlatformValidationReport` :950-953, `signPrepared` :1257 (reads every step's entries in ONE transaction: the
Firestore limits carried from 80H / 80H2 are to be tested live in 80I2B), `deleteLeftoverEvidence` :1449
(`src/services/templateVerificationService.ts`). Signing pattern to reuse: `RecordSignOffModal` with the user's Position
(`TemplateValidationPage.tsx:267-282`, :766-771). Side menu: fixed lists `Layout.tsx:127-139`; `recorderTemplates` readable
by every signed-in user (`firestore.rules:316`).
- **V70** (Q43 A) 80I2 split: 80I2 = hand values step by step with the calculator photo, reveal and comparison,
  corrections; 80I2B = calculator used and Platform Validation Report texts, preparer's signature, a Technician's way to
  the page (V71), the leftover-photo button (deleteLeftoverEvidence), keeping unsaved set edits after a refused Save
  edits (80I1 RESULT §9).
- **V71** (Q44 A) Technician's way in (80I2B): a side-menu item "Template Verification", shown only to holders of
  `templateVerification.prepare` or `.approve`, opening a new list of published templates with their verification
  status, each linking to the verification page.
- **V72** (Q45 B) The calculator photo: paste (Ctrl+V of a screen capture) and, as a fallback, choose a file.
- **V73** (Q46 B) Values shown for the hand calculation (inputs, earlier steps' app values, the revealed app value) at
  12 significant digits; the comparison uses the stored full-precision app value. Planner measurement (own scripts,
  esbuild, Linux VM outside the repo, a copy of src/; each step re-evaluated from contexts whose numbers were rounded to
  12 significant digits, result rounded to 10 digits as a calculator display, then compareHandValue): 0 disagreements
  for Force / E2309 / E2658; worst relative difference 3.3e-10 (Force step 23), 1.8e-10 (E2309 step 41), 3.1e-10
  (E2658 step 9). At 10 shown digits E2658 step 9 (M_E2P) disagrees (2.9e-7); at 8 digits 5 / 4 / 13 steps disagree.
  The planner had recommended full precision (A); with this measurement 12 digits holds with a margin of about 30x.
- **V74** (Q47 A) A correction may be entered for any step that has a hand value while the record is a draft, with a
  reason; a number step needs a new photo.
- Planner measurement for the prompt: steps 103 / 77 / 60; steps that read or aggregate the cell of a LATER step under
  the conservative rule of the prompt (1b): 0 / 0 / 0; reads 278 / 168 / 118 (max 11 / 6 / 9 per step), aggregates
  2 / 6 / 2; read values numbers or texts only.
- OCR (owner question 10:44, answer 10:47 "option 1"): not in 80I2; see the next-step entry above.
- **V75** (Q49 A, 2026-11-20 13:20; options put by the planner 13:18) Storage rules may read at most two Firestore documents per evaluation (Firebase docs). Calculator-photo create: Storage checks WHO (prepare: users + roles) and the file only; the draft state is left to firestore.rules (an entry may name a photo only on a locked, confirmed draft). No update at all (a stored photo is never overwritten). Delete: anyone signed in when the record is gone or, in a draft, when no entry names the photo (record + entry); an Admin at any time (V16), checked last. Accepted: stray photos by a prepare holder in any folder (never named, never reported); a signed-in user may delete an unnamed photo of an open draft; an Admin cannot delete a named photo of an OPEN draft (three documents). Rejected: B (record state, no who), C (custom claims: a Cloud Function and the whole permission system; a separate project if ever).

## Phase 80I1 — planner VERIFY (2026-11-19)
RESULT `docs/PHASE_80I1_RESULT.md` (Opus 5.5 High; 626 lines; md5 3fb080ff8a4e5146cee24fed77e48fa5, = the owner's
upload). Reported: pre-work as expected (4cf4cb4, two known worktrees, 179 lines, no dev server, only the PDF MCP node
processes); baseline carried (empty list); gate passed on the first run with the 1f counts; no STOP; final run 307 files
/ 5578 tests, 0 failed, exit 0; tsc 0; build 0 (new page chunk 109.41 kB); scratch type check of the two test files 0.
Planner checks against the owner's PC (read only, `GIT_OPTIONAL_LOCKS=0`):
- HEAD 4cf4cb4; worktrees as before; `git status --short` 183 (= 179 + page + two tests + RESULT); no lock file.
  Prompt unchanged (md5 6151b07d...). Files newer than the prompt outside docs/: exactly the six allowed; in docs/ the
  RESULT and this file (planner's edit, 11 s after the prompt). Line counts = RESULT 3.1; LF only; no .skip / .only.
- `git diff --numstat HEAD`: App.tsx 20/0 -> 33/0, RecorderTemplatesListPage.tsx 9/0 -> 18/0 (earlier figures from the
  79B VERIFY): additions only, exactly the lines of RESULT 3.2. The route sits under ProtectedRoute + Layout, not
  AdminRoute (read at App.tsx:117-128).
- Page read: imports only the two services, the defaults, diffSets, the screen model and hooks; calls getTemplateById,
  getAllVersions, getRanges, listForTemplate, saveRanges, createDraft, saveSets, lockSets, confirmSample, deleteDraft
  only; planJson parsed only in planView (:130-139), which returns planStepRows + the three totals;
  generatedReportJson, appValue, reads, aggregates, conclusionJson not read. No dangerouslySetInnerHTML.
- Independent rebuild (planner script, Linux VM outside the repo, esbuild, a fresh copy of src/): editableLeaves
  against the planner's own classifier for EVERY leaf of EVERY set (not only S01): 0 mismatches in path, editable,
  blankAllowed; 866 / 661 / 205, 414 / 270 / 144, 288 / 200 / 88; every editable leaf of every set edited once:
  exactly one diffSets difference at its path, input never mutated (661 / 270 / 200); every read-only leaf refused
  (205 / 144 / 88); planStepRows 103 / 77 / 60 rows, seven keys, none of the five words, no app value of 8+ characters
  in the rows' JSON. The gate test file run alone in the VM (vitest 3.2.4): 30 / 30 passed.
- Prompt errors (the planner's own, found by Claude Code, none changed a result): applyLeafEdit needs the template to
  name `where` (RESULT 8.1-1, accepted); 1a's STOP example "a null outside the rows" contradicted the 1f counts, which
  the planner had computed with a null `reportUnit` read-only (8.1-2, accepted: the path rule); " " on a number refused
  (8.1-3); the Ranges section stays on prepared / approved records (8.1-4); line slips (8.1-6). The Done-when deploy
  command needs quotes in PowerShell: `firebase deploy --only "firestore:rules,storage"` (8.1-5).
- Claude Code choices accepted (RESULT 8.2): one row per leaf in collapsed sets; extra `where` texts; a refusal reloads
  the record and drops unsaved edits; a getRanges refusal is shown in the Ranges section; "Functions called" column;
  no dialog for Confirm sample; refusal toasts 10 s; the back link sends a non-admin to Jobs.
- Carried to 80I2 (RESULT 9): a Technician's way to the page; hand entry after "Sample confirmed"; app values only for
  steps with an entry; a refusal of Save edits drops the unsaved edits (consider keeping them).
- NOT done by the planner: the full suite, tsc, build, the 20 page tests (they render the real App and its whole
  import tree), the screen, any rules compile.

## Owner rulings for 80I (2026-11-19, planner INTERROGATE in the chat "เริ่ม 80I")
Planner facts read 2026-11-19 (owner's PC, read only, `GIT_OPTIONAL_LOCKS=0`): `feature/trace-ui` 4cf4cb4, the two known
worktrees, `git status --short` 178 lines. The 80E report code is still untracked (`src/services/validationReport/`,
`phase80eReportForAssessor.test.ts`), so P1 stands. `dist/index.html` built 2026-11-19 03:47 UTC (the 80H2 correction
build). Ranges are written only with `recorderTemplates.edit` (`firestore.rules:700-705`); records with
`templateVerification.prepare` / `.approve` (:483, :486). List page: the Validation button `RecorderTemplatesListPage.tsx`
:207-215 (shown when `template.version > 0`); `canEdit` = `usePermission('recorderTemplates.edit')` :26. A plan step
carries `appValue` and `reads` (app values) (`samplePlan.ts:80-124`).
- **V63** (Q35) 80I is split in three: 80I1 = entry, ranges, draft, test sets (view and edit), lock, sample
  confirmation, delete draft, first rules deploy; 80I2 = hand values step by step with the calculator photo (paste box
  V57), reveal and comparison, corrections, preparer's texts and signature; 80I3 = formula confirmation against the CP,
  approval, viewing an approved record, correction of an approved record.
- **V64** (Q36) Before the lock the user may edit the values of the test sets in a table (stored as setEdits); the lock
  re-checks full coverage.
- **V65** (Q37) 80I is used and checked through the dev server on the PC (live Firebase; only the rules are deployed).
  P1 (hosting deploy blocked by the uncommitted 80E code) is decided separately, before a real verification is done.
- **V66** (Q38) Entry: a new button next to the existing Validation button on the Recorder Templates list, to a new
  page; the old validation page and records are not touched.
- **V67** (Q39) 80I1 ranges: the user picks one of the three approved default range sets and saves it for the
  template (shown, not editable). A range editor is a later phase.
- **V68** (Q40) Editable before the lock: every typed or ticked value (row cells, direction inputs, temperatures, UUC
  resolution, tick boxes, the mock standards' constants). Not editable: adding or removing rows, sets or directions.
- **V69** (Q41, 2026-11-19) The new Template Verification page is open to every signed-in user (not under
  `AdminRoute`; the Recorder Templates list and the old validation page are `AdminRoute`, `App.tsx:164-187`); every
  action is enabled only for a holder of its permission. A Technician's way to the page (e.g. a menu item) is 80I2.
- Five statements for 80I1 agreed by the owner 2026-11-19 11:20 ("ตกลง"). Planner measurement for the prompt (own
  script, esbuild, Linux VM outside the repo, copy of src/): sets 11 / 8 / 4, steps 103 / 77 / 60; no step reads or
  aggregates the cell of a later step (0 / 0 / 0); leaves of the generated sets under the V68 rules: Force 866 = 661
  editable + 205 read-only, E2309 414 = 270 + 144, E2658 288 = 200 + 88. Rules deploy (R18 paste first) and the
  owner's dev-server check are in the 80I1 Done-when.

## Phase 80H2 correction — planner VERIFY (2026-11-19)
RESULT `docs/PHASE_80H2_CORRECTION_RESULT.md` (665 lines; md5 8ce1dba6..., = the owner's upload). Reported: pre-work as
expected (4cf4cb4, 177 lines, no node process); baseline run clean after one mixed run (305 / 5524, 0 failed, exit 0;
tsc 0); gate 3-i failed on the old code and passes after; 4 new tests; final run 1: 2 failed = known flaky
phase80dPlatformValidationField 1e / 2d (19 / 19 alone), run 2: 305 / 5528, 0 failed, exit 0; tsc 0; build 0; test-file
type check 0. fakeStorage.ts got one hook (`afterNextUpload`), with the reason the prompt required (RESULT 3.8).
Planner errors, stated plainly: photoRemoval is also used by storePhoto's size-mismatch removal (the prompt said "only
after a failed transaction"; the guard sits in withPhotoRemoved, production is protected by the delete rule); "six"
files to copy (seven / eight); small line ranges; the gate's end state in the fake is "no file", not "PB's bytes"
(RESULT 9.1).
Planner checks against the owner's PC (read only, `GIT_OPTIONAL_LOCKS=0`):
- HEAD 4cf4cb4; two worktrees; `git status --short` 178 (= 177 + the RESULT); no lock file. Prompt unchanged
  (md5 089adb42...). Files newer than the prompt outside docs/: exactly the eight of RESULT 3.1; in docs/ the RESULT and
  this file (planner's edit, 21 s after the prompt). No .skip / .only.
- `git diff --numstat HEAD`: storage.rules 49 / 0 (43 of 80H2 -> 49), firestore.rules 349 / 0 (unchanged count; the
  path line :616 reads `... + entryId + '/' + data.evidence.sha256`). The storage block :96-142 read line by line
  against 3b; the delete rule's parentheses balance.
- Independent run (Linux VM, outside the repo: a copy of src/, vitest 3.2.4 + firebase 12.18.0 installed in the scratch
  folder): the 80H2 test file + the 80H service test: 2 files / 51 tests passed (19 + 32). Then, in the copy only,
  evidencePathOf put back to the shared path and the clean-up guard removed: 3-i fails with exactly RESULT 4.2's diff
  (atBTransaction 62D39667... = B's photo, afterCleanUp null).
- NOT possible: a byte diff of the edited files against `%TEMP%\phase80h2c-before` (outside the connected folders).
  RESULT 3.2-3.8 diffs and the line counts agree with the files as read.
- Carried to 80I: a Storage delete makes up to 9 Firestore calls as written (limit UNVERIFIED; a `let` of the entry
  would cut it to 8); flat-shape files would be undeletable through the rules (none exist); show a photo only by
  entry.evidence.path; deploy storage.rules and firestore.rules together.
- NOT done by the planner: the full suite, tsc, build, any rules compile.

## Phase 80H2 — planner VERIFY (2026-11-19)
RESULT `docs/PHASE_80H2_RESULT.md` (Opus 5.5 High; 776 lines; md5 1f35260063a272897667a625f3a379bd, = the copy the owner
uploaded). Reported: pre-work as expected (4cf4cb4, two known worktrees, 172 lines, no node process, nothing from
LIMS-New-Backup); baseline carried (empty list); gate passed; one STOP at Task 4, ruled by the owner in the session
(V61); 15 new tests; full suite run twice: 305 files / 5524 tests, 0 failed, exit 1 in both ONLY from the listed worker
RPC timeout (run 2 had it twice); tsc 0; build 0; scratch type check of the test files exit 0. Rules NOT deployed,
never compiled.
- **V61** (owner, in the 80H2 session, STOP at Task 4: "A") One added line (edit kind e3) in the 80H test's `toEqual`
  of entry s19_2: the `evidence` map. Planner error, stated plainly: the prompt said e1 / e2 would keep all 32 80H tests
  passing; the `toEqual` at old :348 lists every HandEntry field, which the planner had not read. The prompt also said
  "22 calls": there are 19 (22 lines contain the names; 3 are test names). Off-by-one line ranges (RESULT 9.1-3).
Planner checks against the owner's PC (read only, `GIT_OPTIONAL_LOCKS=0`):
- HEAD 4cf4cb4; worktrees as before; `git status --short` 176 (= 172 + the four lines of RESULT 3.6); no lock file.
  Prompt unchanged (md5 52a9afbb...). Files newer than the prompt outside docs/ (`find -newer`): exactly the eight
  allowed; in docs/ the RESULT and this file (the planner's own edit, 21 s after the prompt). New files LF; no
  .skip / .only; no import from __tests__ or validationReport in the production files.
- `git diff --numstat HEAD`: storage.rules 43 added / 0 removed; firestore.rules 349 / 0 (= 87 earlier + 242 of 80H +
  20 of 80H2). Both new rule blocks read line by line against 3a / 3b: as RESULT 6.1. Storage reads 4 distinct
  documents, 6-7 calls (limit UNVERIFIED, carried to 80I).
- Service read at submitEntry (:980-1129), signPrepared photo check (:1256-1261), deleteDraft / deleteEvidenceFiles /
  deleteLeftoverEvidence (:1385-1440): the transaction comes before the Storage deletes (V60); a photo is removed only
  while its entry does not exist (the rule also refuses it afterwards).
- 80H test: the before-copy in `%TEMP%\phase80h2-before` could not be read (folder access refused in this session), so
  no byte diff. Consistency check instead: 892 -> 917 = +25 lines = e1 (+16) + e2 support (+8) + e3 (+1); the 19 call
  sites each gain only the last argument; every 80H2 marker line is one of the listed edits.
- Independent rebuild (planner script, Linux VM outside the repo, esbuild 0.25, the RESULT's module bundled from the repo):
  sha256HexOf = node:crypto for empty, "abc" and the 70-byte test PNG (497790947D46...1581); plans as 80G2 builds them:
  Force 103 = 76 number / 27 text, E2309 77 = 69 / 8, E2658 60 = 53 / 7, no boolean; evidenceIssue and the path /
  file names as RESULT 4.
- Open: **Q34** the race of RESULT 9.3 (two submissions of the same step id share one Storage path; the loser's bytes
  can stay under the winner's SHA-256, and the rule then refuses removing them). Planner proposal: put the SHA-256 in
  the path (`evidence/{entryId}/{sha256}`) as an 80H2 correction before 80I builds on the path. Done-when 3 (paste box
  to 80I) waits for the owner.
- NOT done by the planner: vitest, tsc, build, any rules compile.
- **V62** (owner, 2026-11-19 10:19, "Q34 = A. ตกลง") The SHA-256 goes into the photo's Storage path
  (`templateVerifications/{id}/evidence/{entryId}/{sha256}`), as an 80H2 correction before 80I. Planner additions in
  the correction prompt: the Storage delete rule lets a preparer remove a draft's photo that no stored entry names
  (never the one it names), and the service's clean-up keeps a file the stored entry names (same photo sent twice).
  80H2 Done-when 3 agreed by the owner (paste box V57 and RESULT §10 carried to 80I).

## Owner rulings for 80H2 (2026-11-18, planner INTERROGATE in the chat "เริ่ม 80H2")
Planner facts read 2026-11-18 (owner's PC, read only, `GIT_OPTIONAL_LOCKS=0`): `feature/trace-ui` 4cf4cb4, the two known
worktrees, `git status --short` 171 lines (= after 80H). No 80H2 file existed. The accepted V4 draft has an evidence cell
"calculator photo: file name and SHA-256" in every step (103 in the Force draft). The 80H record has no file field
(`src/types/templateVerification.ts:49-86`); hand values are create-only `entries` (:100-115; rules `firestore.rules`
:602-636). `storage.rules` (101 lines): create-only pattern with Admin-only delete at :69-80 (68A) and :82-93 (68B); the
role is read with `firestore.get`. No audit-trail collection exists. `phase80hVerificationService.test.ts` calls
submitEntry / submitCorrection 22 times (numeric steps without evidence). No Firebase emulator or rules-unit-testing
package in `package.json`.
- **V57** (Q30) One photo per step (each entry its own file). Owner addition: on the screen the photo is put in by
  pasting (Ctrl+C on a screen capture, Ctrl+V into the box), no save-then-upload. Planner: the paste box is screen work
  (80I); 80H2 must accept what a paste gives (a browser clipboard image is normally PNG — unverified per browser).
- **V58** (Q31) A photo is required for every numeric step before the preparer signs; optional for a text step
  (Force: 76 numeric / 27 text, V39).
- **V59** (Q32) The photo is attached with the hand value in one submission; the entry document holds the file name and
  SHA-256; a correction of a numeric step carries its own new photo.
- **V60** (Q33) Deleting a draft (V55) deletes its photos with it. Signed records: Admin-only delete stays (V16).

## Phase 80H — planner VERIFY (2026-11-18)
RESULT `docs/completed/PHASE_80H_RESULT.md` (Opus 5.5 Max). **Owner closed 80H 2026-11-18 16:35 (Q29 A).** Reported: pre-work as expected (4cf4cb4, 165 lines, dev server serves
the main folder, checked by HTTP); baseline carried (empty list); one STOP at gate 1b, ruled by the owner in the Claude
Code session (V56); gate passed (plans from the stored sets = 80G2 plans byte for byte, 103 / 77 / 60; records 255,706 /
201,340 / 178,050 bytes); 61 + 32 new tests; FR1-FR9 mapped to `firestore.rules` :471-687 (block :447-688, 242 added
lines, none changed); final run 5: 304 files / 5509 tests, 0 failed, exit 0 (run 3: the known worker RPC timeout; run 4:
`phase77WorkEntryPage.test.tsx` "summary -> Save ..." timed out under load, passed alone 10/10 and in runs 1, 3, 5);
tsc exit 0 (+ scratch check of the two test files); build exit 0. Rules NOT deployed, never compiled.
- **V56** (owner, in the 80H session, gate 1b STOP: "Use stored form") `snapshotJson = JSON.stringify(snapshot)`; the
  generator, plan and inventory run on `JSON.parse(snapshotJson)`; assertJsonSafe stays strict on that stored form.
  Planner error, stated plainly: the prompt asserted assertJsonSafe would pass on the templates; fixture and published
  templates hold Date objects (createdAt / updatedAt) and a published snapshot read by documentToTemplate holds
  `description: undefined`. The planner had not checked it.
Planner checks against the owner's PC (read only, `GIT_OPTIONAL_LOCKS=0`):
- `git status --short` 171 (= 165 + types/templateVerification.ts, templateVerificationService.ts, the two tests, the
  RESULT, roleService.ts modified; the new templateVerification/ files fall under the folder line that was already
  untracked). Files newer than the prompt outside docs/: exactly the nine allowed; in docs/ only the RESULT. No lock file
  in .git. New code LF; no .skip / .only; no __tests__ import in production files.
- `git diff HEAD -- src/services/roleService.ts`: exactly the three lines. PermissionAction: one line added (:20).
  `firestore.rules` with lines 447-688 removed vs HEAD: 87 added, 0 removed lines = the earlier uncommitted lines only.
- Independent rebuild (planner script, Linux VM, tsx, outside the repo): buildDraftContent + planFromSets on the stored
  form = JSON of buildSamplePlan(template, generateMockupSets(...)) for all three; built twice = identical;
  DEFAULT_TEMPLATE_RANGES deep-equal the fixtures and survive a JSON round trip; every plan step's app value text agrees
  with itself; compareHandValue on 16 own cases matches V46 (incl. hand '0' vs app 1e-8 agree, vs 2e-8 disagree; ' 1' and
  '1,0' not a number).
- Rules read line by line against FR1-FR9: as listed in RESULT section 6; the extra conditions of 6.1 are stricter, not
  looser. What only the service checks is listed in RESULT 6.2 (e.g. approver entered no hand value).
- Open for 80I (not 80H defects): (1) the rules were never compiled; (2) Firestore counts document access calls per
  transaction (20 for a transaction or batch; Firebase "Usage and limits"), and deleteDraft deletes up to 500 documents in
  one transaction, each delete rule reading users, roles and the record: whether repeated reads of the same documents
  count once is UNVERIFIED, so deleting a draft with many hand values may be refused in production; test it live in 80I
  before relying on it; (3) the default ranges carry the fixtures' template ids (RESULT 9); (4) add
  `phase77WorkEntryPage.test.tsx` "summary -> Save ..." to the known-flaky list.
- NOT done by the planner: vitest, tsc, build, any rules compile.

## Owner rulings for 80H (2026-11-18, planner INTERROGATE in the chat "ต่อไปเริ่ม 80H")
Planner facts read 2026-11-18 (owner's PC, `feature/trace-ui` 4cf4cb4, `git status --short` 164 lines = 163 after 80G2 +
`docs/V4_REPORT_DRAFT_FORCE_REV3.html`; read with `GIT_OPTIONAL_LOCKS=0`, nothing written to the repo except this file):
- JSON sizes (planner script outside the repo, `npx tsx`, Linux VM): sample plan Force 73,175 bytes (sets 14,266, steps
  58,754, largest step 1,776), E2309 51,953, E2658 36,882; CoverageReport 17,750 / 10,640 / 7,005; inventory 27,986 /
  20,948 / 18,678; template 23,189 / 13,268 / 12,577. One document holds a whole verification well under 900,000 bytes.
- `buildSamplePlan` (`samplePlan.ts:671`) reads `report.sets` (:492, :659-660) and `report.seed` (:658), as far as
  grepped (other fields unverified).
- Existing record rules `firestore.rules:388-447` (`recorderTemplateValidations`): admin only, one signature, a draft
  freely editable. Permission check by role exists (`callerHasPermission`, e.g. :62-66, :478-482; fails closed when
  `roles/{role}` is missing). `PermissionAction` `src/types/index.ts:3`; `ALL_PERMISSIONS` `src/services/roleService.ts:23`;
  a new action must be ticked in Settings -> Roles before the stored role grants it (Phase 37 precedent :162-172).
- The ZIP backup exports only `jobs` and Job attachments (`driveBackupService.ts:154`, :206-214): no records, templates
  or validation records.
- Hosting deploy is still blocked (P1, 80E code uncommitted in the working folder). New permissions appear in the
  Roles screen only after a hosting deploy: to be resolved before 80I.
- **V47** (Q20 A) Split: 80H = data model + service + `firestore.rules` (no files); 80H2 = evidence photos in Storage +
  `storage.rules`.
- **V48** (Q21 A) A NEW collection, separate from `recorderTemplateValidations`; the existing records (signed Force v2)
  and their rules are not touched. Corrections of an approved record follow the D11 pattern (`_c2`, `_c3`).
- **V49** (Q22 A) Two new permissions: prepare (hand calculation) and approve (formula confirmation against the CP +
  approval). The rules enforce approver != preparer. Recorded consequence: the lab needs two people holding them
  (relates to ADR-018 D12 open question 1).
- **V50** (Q23 A) Mock-up ranges are stored in Firestore per template; the three approved range sets are the defaults;
  an Admin edits them later on screen. The verification record keeps its own copy of the ranges it used.
- **V51** (Q24 A) Custom function descriptions are written by the laboratory manager in the verification record during
  the CP confirmation, stored per function with the CP clause; the template is not changed.
- **V52** (Q25 A) Blind entry is a procedural control: the screen hides the app value until the hand value is
  submitted; the hand value is stored with the server time; the report states the control is procedural.
- **V53** (Q26 A) Backup is not done in 80H / 80H2: a separate phase after 80J covers templates, records and validation
  records.
- **V54** (Q27 A) A verification may be signed (and approved) when some steps disagree; the system computes the
  conclusion ("all steps agree" / "do not agree"), as in section 8 of the accepted V4 draft.
- **V55** (Q28 B) A record may be deleted at any time until the preparer signs, even after hand values were entered.
  Recorded consequence (planner, once): V11 (a submitted entry is never overwritten) then holds only within a record
  that is kept; deleting a draft removes its hand values and confirmations with it.
- Five statements agreed by the owner 2026-11-18 11:49 ("ตกลงกับ 5 ข้อ"): GOAL = store the new verification (draft from
  the published version + the template's ranges; sets edited then locked; plan rebuilt at lock, refused without full
  coverage; sample confirmed; hand values append-only, in step order, corrections with a reason, server time; CP
  confirmation per formula by the laboratory manager; preparer signs, then a different person approves; nothing changes
  after approval), plus ranges per template in Firestore with the three approved sets as defaults in code. NOT DOING:
  screen (80I), evidence photos (80H2), report (80J), backup (V53), old records, Template Builder, rules deploy (with
  80I, as 79A), hosting deploy (P1). New permissions are not given to the Standard user by default.

## V4 report draft (2026-11-18, planner, chat "เริ่มร่างรายงาน V4")
- File: `docs/V4_REPORT_DRAFT_FORCE_REV3.html` (HTML, opens offline in Chrome; prints to about 76 A4 pages). Not app
  code; nothing else in the repo was touched. Numbers produced by the planner's script in the Linux VM outside the repo
  (Node 22.23.4, esbuild): `buildSamplePlan(FORCE_REV3_TEMPLATE, generateMockupSets(FORCE_REV3_TEMPLATE, FORCE_RANGES))`
  -> candidates 1008, universe 161, steps 103, sets 11, seed 8007, templateVersion 0 (the fixture).
- Planner check: all 103 steps (step, set, direction, row, item, label, functions, outcomes, app value) equal the table
  in `docs/completed/PHASE_80G2_RESULT.md` §5.5 (Windows run): 0 mismatches. Coverage in the draft: 57 / 57 items,
  104 / 104 outcomes. Each condition text was printed from the parsed formula and matched to the 80F inventory by the
  condition's line:column.
- Structure (V2 = procedure 3.5.2.2): 0 identification and acceptance criterion; 1 test data (the 11 sets in full,
  mock-up statement V25 / V30); 2 formula confirmation against the CP (57 items, template decimals; V6, V13, V20);
  3 formula by formula, 103 steps (formula, function body, branches taken, values put in with their source, app value,
  hand value, comparison, evidence, who / when; V1, V7, V31, V32); 4 coverage (V8, V18, V19); 5 mismatches and
  corrections (V11); 6 not covered (V10, V15, V20); 7 conclusion; 8 signature (V13).
- Owner answers in this chat (2026-11-18 10:4x): the draft is an HTML page that looks like the report; hand values
  left blank, marked "รอกรอก / Pending" (no invented numbers).
- **V34** (owner) The new report keeps headings and labels "ไทย / English" (R42 stays).
- **V35** (owner) All formula-by-formula steps (103 for Force) are in the main body of the report, not an appendix.
- Open points marked "[ยังไม่ตัดสิน / Open]" in the draft, for the owner: title (R47 was set for the old report);
  record id; the published Force version vs the fixture (version 0, unverified); CP code / issue; the relative and
  near-zero absolute limits for V12; whether the 80D Platform Validation field stays; who edited / when the sets were
  locked (80H); whether a CP clause is entered per formula; how the exact printed-text check (ADR-018 D5) is covered or
  stated as not covered (V10); 3.5.2.2 item 5 (lab manager approves separately) vs V13 / ADR-018 D12 (one signer).

## V4 draft — owner review round 1 (2026-11-18 11:11) and revision (planner, 11:20)
- **V36** Report title stays as R47.
- **V37** (owner statement, not checked by the planner) The fixture `FORCE_REV3_TEMPLATE` equals the Force template
  version published in Firestore.
- **V38** CPs: Force SCS-CP-01 (confirmed); Crosshead Displacement E2309 SCS-CP-03; Crosshead Speed E2658 SCS-CP-04
  (owner wrote "Crosshead Displacement" twice; confirmed by answer, 2026-11-18).
- **V39** Acceptance criterion: owner asked for references that justify the value. Planner PROPOSAL (not yet approved):
  numbers |app - hand| / |hand| <= 1e-8; hand value 0 -> |app| <= 1e-8; text identical; calculator shows >= 10 digits.
  Basis: the NIST StRD "LRE" (log relative error = number of agreeing significant digits; absolute error when the
  certified value is 0), NPL Software Support for Metrology reports (significant figures of agreement, fitness for
  purpose), GUM 7.2.6 (uncertainty reported to at most 2 significant digits). Force plan facts: 76 numeric / 27 text
  steps; app value exactly 0 in steps 31, 32, 83, 94; smallest non-zero |app| 0.000831 (step 46); binary artefacts
  such as 5.399999999999999 (step 19) and -0.0011114999999999999 (step 54) pass a relative test.
- **V40** Platform Validation Report field: owner rule "keep if related". Planner judgment: kept, because it names the
  software release that did the calculation and the "not covered" section relies on it for the shared number-format code.
- **V41** The CP clause is entered for EVERY formula (stored per formula).
- **V42** The exact printed-text check is NOT done; the report states it is not covered.
- **V43** (supersedes V13 and the single signer of ADR-018 D12 for this record) A Technician prepares (hand
  calculation, evidence); the laboratory manager confirms the formulas against the CP and approves. Two signatures.
  Planner fact: built-in app roles are 'admin' | 'staff' (`src/types/index.ts:56`); how "Technician" and "laboratory
  manager" map to roles / permissions is open for 80H / 80I.
- **V44** Procedure code: clause 3.5.2.2 is in LAB-QP-08.
- **V45** (owner's editing notes) Sections numbered from 1; no ruling codes (V.., R.., ADR) in the report; no
  developer terms (seed, fixture, program internals); variable names and codes replaced by short readable names
  (e.g. STD_K4 -> "Std cal. uncertainty (%)", INS1-INS6 -> "Pre-calibration inspection", MOCK ids -> "Mock standard,
  tension"). Planner: every formula is re-printed with readable names and checked to parse back to the same formula
  tree (57 / 57); function descriptions added next to each custom function (written by the planner from the function
  bodies) — a template field to hold them does not exist yet (decision for 80H).
- Revised file: `docs/V4_REPORT_DRAFT_FORCE_REV3.html` (about 87 A4 pages). Numbers unchanged (same run).
- **V46** (owner, 2026-11-18 11:21, "โอเค แบบนี้ใช้ได้") The revised V4 draft is accepted, including the V39 acceptance
  criterion (relative <= 1e-8; |app| <= 1e-8 when the hand value is 0; text identical; calculator >= 10 digits).
  The "proposed" mark was removed from the draft.

## Phase 80G2 — planner VERIFY (2026-11-18)
RESULT `docs/PHASE_80G2_RESULT.md` (Opus 5.5 High). Reported: gate passed (1008 / 585 / 328 candidate cells, each
re-evaluated alone = app value, outcomes = 80G hits); plan Force 103, E2309 77, E2658 60 steps, full coverage, no
redundant step, each the exact minimum for these sets (branch and bound, also test 2b); no set dropped. Baseline
carried (HEAD 4cf4cb4, empty change list); final run 1: 302 / 5416 passed but one vitest "Unhandled Error" (worker RPC
timeout `onTaskUpdate`, no test named, other processes running) -> exit 1; run 2 alone: 302 / 5416, 0 failed, exit 0;
tsc exit 0 (+ scratch check of the test file, exit 0); build not run.
Planner checks against the owner's PC (read only):
- Files newer than the prompt (pruned tree): samplePlan.ts (673 lines), phase80g2SamplePlan.test.ts (391), the RESULT,
  and this status file (planner's own edit after writing the prompt). LF only; no .skip / .only; no Math.random /
  Date; only the new test imports samplePlan.ts; production imports within the allowed list. `git status --short`
  163 (= 161 + test file + RESULT).
- Independent rebuild (planner script, Linux VM, Node 22, outside the repo): buildSamplePlan twice -> identical JSON;
  every plan step matched to the planner's own per-cell evaluation (context rebuilt from evaluateMockup's results,
  own ternary map, functions from call-entered): app value equal and covers (item + functions called + outcomes)
  equal for all 103 / 77 / 60 steps; 0 universe keys uncovered; 0 redundant steps; sets used 11 / 8 / 4 = sets with a
  step, none dropped. The planner's greedy gave 103 / 78 / 60; the plan's 77 for E2309 covers everything, so it beats
  the planner's estimate (the exactness claim itself not re-run by the planner).
- Planner errors in the prompt (found by Claude Code, none changed a result): "greedy" is not minimal for E2309 (78
  vs 77; Claude Code added a 2-for-1 swap step); rule 1b wording on functions (the ternaries must be mapped on the
  bound function bodies the evaluator runs, which are that same parse); `call-entered` type is :244-254; 1b named only
  `env`, while `report` / `uuc` / `rec` / `dir` / `rstd` reads also come from the env map (all checked).
- Workload facts for the owner: Force 103 steps, of which S01 T 51 (one whole row + the direction's summaries) and
  S07 C 23 (the point-0 row, whose answers are "-" or 0); 27 / 8 / 7 steps have a text answer ("-", "N/A", class
  letters). The screen and the comparison must handle text equality as well as numbers (RESULT §8).
- NOT done by the planner: vitest, tsc.

## Owner rulings for 80G2 (2026-11-18, planner INTERROGATE in the chat "เริ่มเฟส 80G ในแชทนี้")
- **V31** (Q16 A) A cell that calls a custom function is hand calculated in ONE step, function body included; that step
  counts as verifying the cell's formula and every function it calls.
- **V32** (Q17 A) A value a sampled step reads from a cell that is not in the sample is shown with the app's value;
  it is not hand calculated (consistent with V7).
- **V33** (Q18 A) A mock-up set with no sampled step is dropped from the verification; the report shows only the sets
  used.
- Owner (2026-11-18): do NOT add a separate type check of test files to PROJECT_INSTRUCTION ("ไม่").

## Phase 80G correction — planner VERIFY (2026-11-18)
RESULT `docs/PHASE_80G_CORRECTION_RESULT.md` (Opus 5.5 High). Reported: Task 1 gate 14 / 14 before and after; Force
104/104 in 11 sets (S11 2 rows, C only, for `M_B20#0:true`), E2309 84/84 in 8 sets (`M_T3#1:true` in S04: DS only,
M_PT 300, MOCK-DMN k2 0.43 %: M_USTD 1.29 > M_ALLOW / 3 = 0.5), E2658 42/42 in 4 sets; nothing not found. Baseline
carried (HEAD 4cf4cb4, empty change list); final 301 / 5389 (+8), 0 failed, exit 0; tsc exit 0; build not run.
Planner checks against the owner's PC (read only):
- Files newer than the correction prompt (tree, node_modules / .git / .claude / backup pruned): exactly
  mockupGenerator.ts, mockupRanges.ts, the fixture, the test file and the RESULT. probedEvaluation.ts,
  mockupInputSet.ts, calculationInventory.ts not newer (not edited). Task 1 tests not changed: not provable by diff
  (the files are untracked; no before copy in the repo); the 14 gate tests pass before and after (RESULT §4).
- Independent rebuild (planner script, Linux VM, Node 22, outside the repo): two runs per fixture give identical
  JSON; coverage re-derived without the 80G probe (each cell evaluated alone with evaluateWithProbe in a context
  rebuilt from evaluateMockup's results): 1008 / 585 / 328 cells, 0 mismatches, covered sets and per-set newKeys equal
  the reports (104 / 84 / 42). Planner's own checks, 0 issues: every standard id starts with MOCK-; Force per
  direction: key by direction, C1 sign, H / |C1| in [0.5, 2.5] (|C1| in [5, 150] when H = 0), |C2|, |C3| <= 0.001
  |C1|, C0 = C4 = C5 = 0, 6 significant digits, K ranges and 2 significant digits; MOCK-DMN [0, 1], "mm", K ranges;
  MOCK-ELC k1 / k2 ranges and digits, k3 in the list; every round typed exactly when its requiredWhen boxes are all
  ticked; M_U3R / M_S3R null exactly when REV is not ticked or M_PT = 0, else M_U3R and M_F3R within +/-5 %; M_U1-3
  within +/-5 %. Force S04 and E2309 S04 values printed = RESULT §6.1 / §6.2.
- Planner errors in the correction prompt (found by Claude Code, none changed a result): E2309 rounds and M_F3R / M_V
  cited from the Rev.1 files (`crossheadE2309Template.ts`, `forceIso7500Template.ts`; M_V is :187), not the Rev.2 /
  Rev.3 fixtures (same rules there); "C2/C1 about 1-3 x 10^-4" (tensile 004 is 1.09 x 10^-5); "r 0.5-2.5 mV/V as a
  real load cell" (Reference Case no. 1 gives about 0.40 mV/V at 50 kN on CAL-FRC-004; the approved range was kept);
  StandardRule :115-128, materialise loop :944-953; test helpers at :444-639.
- Found by Claude Code, for the owner (PROJECT_INSTRUCTION candidate): `tsconfig.json` excludes `src/**/__tests__/**`,
  so `npx tsc --noEmit` never type-checks test or fixture files (vitest does not either); it checked them with a
  scratch config (exit 0).
- Claude Code choices accepted (RESULT §9.2): coefficients written [0, C1, C2, C3, 0, 0]; one Force standard per
  direction for all its points (tiny signal at 0.0005 kN next to 25 kN in S11); 2b kept on the full comparison with
  the real standards listed as outside by design; 3g refuses real ids, real coefficients and whole real constant sets,
  not single 2-digit K values that happen to equal a real one (Force T K3 0.02 in six sets; E2309 S04 K4 0.11);
  reverse run may equal the forward runs (S04 C, S07 T) through the sibling operators.
- NOT done by the planner: vitest, tsc.

## Phase 80G — planner VERIFY (2026-11-17)
RESULT `docs/PHASE_80G_RESULT.md` (Claude Opus 5.5, Maximum). Outcome as reported: gate passed (probed evaluation =
evaluateMockup on every cell of the real data of the three fixtures, both directions, plus damaged-input error paths);
keys 104 / 84 / 42; Force 104/104 in 10 sets (S10 2 rows for `M_B20#0:true`), E2309 83/84 in 6 sets (not found
`M_T3#1:true`, 1000 tries), E2658 42/42 in 5 sets; seed 8007 (mulberry32), budget 100 per outcome per row count.
Baseline 300 / 5346, 1 failed = `phase80dPlatformValidationField` "Task 1e" (1 ms timestamp race; passed alone);
final 301 / 5381, 0 failed, exit 0; tsc exit 0; build not run (new files only).
Planner checks against the owner's PC (read only, `GIT_OPTIONAL_LOCKS=0`):
- HEAD 4cf4cb4; `git status --short` 158 lines (= 155 + 2 new untracked test entries + the RESULT; the four production
  files sit in the already untracked `templateVerification/`). Files newer than the prompt (whole tree, node_modules,
  .git, .claude, LIMS-New-Backup pruned): exactly the six new source / test files and the RESULT. Line counts = RESULT
  §3. LF only. No `.skip` / `.only`. Nothing outside the new files imports them. Production imports: only the allowed
  modules plus the new sibling files. No Math.random / Date in the generator or the probe.
- Pre-work: no node process at 09:13; at 10:15 vite served the main folder (proved by an HTTP fetch of the new
  `mockupGenerator.ts` through port 5173). Accepted.
- Independent rebuild (planner script, Linux VM, Node 22.23.4, esbuild, outside the repo): `generateMockupSets` on the
  three fixtures twice gives identical JSON; the Force sets printed are the same values as RESULT §6.6 (the Windows
  run), so the output is the same on both machines. Coverage re-derived WITHOUT the 80G probe: each cell of every set
  evaluated alone with `evaluateWithProbe` in a context rebuilt from `evaluateMockup`'s own results, ternaries mapped by
  the planner's own walk: 899 / 429 / 369 cells, 0 value mismatches; covered sets equal the report's (104 / 83 / 42);
  per-set newKeys equal; no key outside the inventory. Range spot checks (planner code): Force points in the list,
  M_U and reference forces M_F1-3 within +/-5 % of the point, standard 003 below 20 kN / 004 from 20 kN, temperatures
  20.0-30.0 one decimal, resolutions in the 1-2-5 list; E2309 M_B within +/-5 %; E2658 positions, times and speed
  within their ranges: 0 issues.
- `M_T3#1:true` re-derived by the planner from the formulas: `M_USTD = MAX(STD_K1, STD_K2 / 100 * M_PT)`
  (`crossheadE2309Template.ts:194`), `M_T3` :210, `M_ALLOW = allow(M_CLSN, M_PT)` :209, `allow` gives at least
  MAX(0.025, 0.005 x a) for classes 1-4. With DMN_001 (k1 0.0034, k2 0.01): M_USTD = MAX(0.0034, 0.0001 x PT) is
  always below M_ALLOW / 3 >= MAX(0.00833, 0.00167 x PT). The outcome cannot occur with this standard, whatever the
  inputs (agrees with RESULT §6.7). It needs a standard whose k1 > 0.00833 mm (or k2 large enough).
- Planner errors in the 80G prompt (found by Claude Code, none changed a value, rule or key): status count 154 (the
  planner counted before writing the prompt file itself, which is the 155th); the 80D flake was named "Task 2d", this
  time "Task 1e" failed (both are in `phase80dPlatformValidationField`: treat the file as flaky); E2309 data lines
  (rounds :109-110, boxes :112-117, uuc :126); "5 decimals [data]" for E2309 M_B and E2658 M_ST, while the data has a
  few 6-decimal values.
- Claude Code choices accepted (RESULT §8.2): the precision rule's mechanics (toFixed, then toPrecision(4) when fewer
  than 4 significant digits; values below 10 kN carry more decimals than the data, Z texts down to 0.000004717);
  relations checked on the typed value; temperatures typed for every round, even of an unticked direction; M_U3R /
  M_S3R generated in every row; E2658 M_EN as a speed deviation; Z base = the direction's highest M_PT; one row count
  for all enabled directions of a set (S10 T has 2 rows though only C needed them); addedRowsFor = newKeys.
- NOT done by the planner: vitest, tsc (Windows node_modules).

## Owner rulings for 80G (2026-11-16/17, planner INTERROGATE in the chat "เริ่มเฟส 80G ในแชทนี้")
Planner facts read 2026-11-16 (owner's PC, `feature/trace-ui` 4cf4cb4, `git status --short` 154 lines = end of 80F; read
with `GIT_OPTIONAL_LOCKS=0`, nothing written to the repo):
- `evaluateWithProbe` `src/modules/recorder/formula/evaluator.ts:300`; `branch-skipped` carries the skipped NODE (:386,
  ternary; also :359, :365 for `and`/`or`); `call-entered` carries the function's bound `body` (:274-283 type, :768-788).
- `evaluateMockup` (`recorderTemplateMockup.ts:339`) parses each expression afresh on every call (:405, :469, :508, :566,
  :599, :623) and passes no probe. `traceRecord` (`recordCalculationTrace.ts:1161`) already mirrors evaluateMockup's
  structure in its own file (header :26-37 gives the reason) and `recordCalculationTrace.test.ts:107` proves its values
  equal evaluateMockup: the precedent for V21.
- Input column types: `'text' | 'number' | 'selection' | 'formula' | 'standard'` (`src/types/index.ts:628`); no min/max
  found on a column (unverified beyond that read).
- Names read (80F inventory run on the three fixtures, planner script outside the repo): Force rows M_PT, M_U1-3, M_S1-3,
  M_S3R (M_U3R is read by NO formula); other ENV_TEMP_R1-R16, DIR_IN_Z1-3, DIR_IS_T, REC_REV, UUC_RES, STD_C0-5,
  STD_K1-4, STD_TO_N, UUC_TO_N, REPORT_TO_N. E2309 rows M_PT, M_B1-3; other STD_K1-4, UUC_RES. E2658 rows M_S,
  M_ST1-3, M_EN1-3, M_TM1-3; other STD_K1-4, RSTD_SW_K1-3, UUC_RES.
- **V21** (Q1 A) Which branches an input set went through: a NEW file that evaluates in evaluateMockup's order with
  `evaluateWithProbe`, proven equal to `evaluateMockup` cell by cell (values and errors) on the three fixtures and on
  every generated set. `evaluateMockup` and the formula module are not changed. Planner design: a branch is identified
  by the ternary node object of the probed evaluation's own parse (not by position: M_DT shares one, 80F); `and`/`or`
  skips are ignored (V19); a function's branches are recorded per call (set, direction, row, calling item).
- **V22** (Q2 A, Q5 A) Each template has range data for its typed inputs; 80G holds it for the three fixtures as test
  data; where it lives in the app is decided in the storage / screen phases. Drafted by the planner from repo data and
  the templates' own thresholds; approved by the owner (V25).
- **V23** (Q6 A) Standard constants and unit conversions (STD_C*, STD_K*, RSTD_SW_K*, *_TO_N) are NOT generated: the
  fixed real values of the fixture data. Generated: row inputs, temperatures, direction inputs, the REV tick, UUC_RES.
- **V24** (Q3 B, Q7, Q8 A) Each input set has ONE row, so every value of the row can be hand calculated. The program may
  add rows only for a branch that cannot be reached with one row, with the fewest rows, and names the branch. Planner
  proof that this is needed: Force `M_B20` = `1 if [Cal. point] > 0 and [Cal. point] < 0.2 * [Highest point F_N] else 0`
  can never give 1 with one row (F_N is that row's point).
- **V25** (Q9 A) The ranges deliberately cross every threshold in the template's conditions, beyond realistic lab
  readings (e.g. Force `cmc` splits at 1 / 100 / 2000 / 247000 N, `cls` gives "N/A" over 3 %, while the 49I data is
  0-50 kN with UUC error up to about 1.6 %). The report must say the inputs are mock-up data made to cross every
  criterion, not measurements. Approved table (owner, 2026-11-17; [data] = repo data, [formula] = template threshold,
  [planner] = planner's number):
  - Force (data `forceIso7500Excel.ts` via `forceIso7500Rev3ReferenceCase.ts`): M_PT 0 or from a list = the data's
    points + values crossing `cmc` (e.g. 0.0005 / 0.05 / 1 / 250 kN) [planner], at most 4 decimals; M_U1-3 = point x
    (1 + d), d within +/-5 % [planner] (crosses `cls` 3 % [formula]), 2 decimals [data]; M_S1-3, M_S3R = the signal
    giving a reference force = point x (1 + s), s within +/-5 % [planner], 5 decimals [data]; Z1-Z3 within +/-0.4 % of
    F_N (crosses `f0cls` 0.3 % [formula]), 2 decimals [data]; temperatures 20.0-30.0 degC [planner], 1 decimal [data];
    UUC_RES from a 1-2-5 sequence 0.001-100 N [planner] (crosses a = 0.25 / 0.5 / 1 / 1.5 % [formula]); REV ticked
    and not ticked (separate sets), INS1-6 always ticked (`mustBeTicked`); standard 003 for 2-15 kN, 004 for 20-50 kN
    as the data, constants fixed (V23).
  - E2309 Rev.2 (data `phase65aCrossheadRev2Template.test.ts:86-98`): machine reading A = the data's 25-300 mm + values
    crossing `cmcd` (2.5 / 50 / 1000 mm) and `M_LLA-D` (400 / 200 / 100 / 67 x UUC_RES) [formula]; B1-3 = A x (1 + d),
    d within +/-5 % [planner] (crosses `clserr` 3 % / 0.25 mm [formula]), 5 decimals [data]; UUC_RES 1-2-5 sequence
    [planner] (crosses `clsres` [formula]).
  - E2658 (data `phase67fCrossheadSpeedTexts.test.ts:119-131`): speed setting from the data's 2-250 mm/min; positions
    5 decimals [data]; times 5-300 s [planner] (so U of the standards can cross 1/3 of `limspd` [formula]); measured
    speed within +/-30 % of the setting [planner] (crosses `clsspd` 20 % [formula]).
- **V26** (Q4 B) Split: 80G = probed evaluation + generator + coverage; 80G2 = the program proposes the hand-calculation
  sample.
- Planner decisions in the 80G prompt (stated here, owner to see in the RESULT): an input set = one record; the
  generator chooses which directions to enable (at least one), one row per enabled direction; "precision rule": where
  the approved decimals would round a tiny value to nothing (e.g. Force point 0.0005 kN), 4 significant digits are used
  instead; M_U3R (read by no formula) copies M_U3; E2309 / E2658 UUC resolution bounds 0.001-100 as Force; crosshead
  temperatures fixed at the data's 26.4 degC (no formula reads them); Force standard 003 below 20 kN, 004 from 20 kN.
- **V28** (owner, 2026-11-17, Q10 A) E2309 `M_T3#1:true` (unreachable with DMN_001, planner VERIFY below): a second
  REAL standard of the lab with k1 > 0.00833 mm (or k2 large enough) is added for mock-up sets, used only where the
  outcome cannot be reached with DMN_001. An exception to V23 for that case only. Owner to give: equipment id, range /
  equation name, unit, coefficients, k1-k4. NOT yet given (2026-11-17 16:48).
- **V29** (owner, 2026-11-17, Q11) Two Force values are not acceptable for an assessor and are corrected before 80G2:
  temperatures typed for rounds of a direction that is not ticked; `M_U3R` copied from `M_U3`. Accepted as they are:
  very small Z texts and signals, the all-zero S01, the other S01-S10 values. Owner CONFIRMED the planner's rules
  2026-11-17 16:48 ("A"): a round is typed only when every box in its `requiredWhen` is ticked (else left out, as an unused round);
  `M_U3R` / `M_S3R` drawn like Run 1-3 (own deviation of M_PT) only when REV is ticked and M_PT > 0, else blank
  (Reference Case no. 1 leaves them blank at point 0).
- **V30** (owner, 2026-11-17 16:50, Q13 B) EVERYTHING in a mock-up set is mock data, including the reference standards'
  coefficients and constants (STD_C*, STD_K*, RSTD_SW_K*). Reverses V23 and supersedes V28 (no real second standard
  is needed: `M_T3#1:true` becomes reachable with mock constants). Constant ranges APPROVED by the owner 2026-11-17 16:58 (Q14 A; the table is in
  `docs/PHASE_80G_CORRECTION_MOCK_STANDARDS.md`); units stay fixed.
- **V27** (planner, stated to the owner, not objected) A branch outcome counts as covered only if the cell that took it
  produced a value (no error). An outcome the search did not reach is reported as "not found after N tries", never as
  "unreachable" (the program cannot prove that; V18 stays a human decision). The generator is seeded: the same template
  gives the same sets byte for byte.

## Owner ruling and feedback on parking 80E (2026-11-13)
- **P1** Option A: the 80E code stays uncommitted in the working folder; decided in the redesign round. Do NOT deploy
  hosting until then (a deploy would ship the 80E report).
- **P2** Owner feedback: the Verification Report does not serve its purpose. It talks about ADRs and file paths, which
  an assessor does not use. The report should show that the calculation PROCESS has been checked and found correct.
  "ถ้าฉันที่ทำแอพนี้มาตั้งแต่ต้นอ่านแล้วยังงง ผู้ตรวจที่ไม่สันทัดด้านโปรแกรมจะอ่านไม่รู้เรื่องแน่นอน"
- Owner asked for an inventory of the existing validation-record code to judge what can be reused; if nothing, the
  module is rebuilt.

## Owner rulings for 80E (2026-11-12, planner INTERROGATE in the chat "เริ่ม 80E")
- **E1** One phase (no 80E/80F split), although it has 6 tasks.
- **E2** Identity line: "ฉบับแรก / First issue" for correctionNo 1; "แก้ไขครั้งที่ {n−1} / Correction {n−1}" for `_c{n}`.
- **E3** Upper vowel over ป ฝ ฟ touching the tall stroke (e.g. "เปิด"): NOT fixed now.
- **E4** Approved: section headings 1-10, section 3 "Calibration points" and "Acceptance criteria" wording, section 5
  headers / how-compared / group names (Helper values shown as a row so totals add up), R62 English wording.
- Planner facts (fontTools, 2026-11-12): Sarabun has raised tone marks `uni0E48.small`..`uni0E4C.small` (glyphs 736,
  739, 742, 745, 747, both weights) that jsPDF never picks (no GSUB/GPOS); the fonts have NO superscript minus U+207B,
  so 80E draws the × 10⁻ⁿ exponent itself. Planner decision: the HTML does not print the Platform field (80D test
  :393-395); 80D test :392 HTML hash constant may change (value only).

## Phase 80D — closed 2026-11-12 (planner VERIFY passed; owner reported hand check passed)
RESULT: `docs/completed/PHASE_80D_RESULT.md`. Tests 294 / 5238 -> 295 / 5257 (+19, all in the new file
`src/services/__tests__/phase80dPlatformValidationField.test.tsx`), 0 failed; tsc exit 0 (as reported).
- Field `platformValidationReport?: string | null` (`src/types/validationDossier.ts:69-76`); setter
  `setPlatformValidationReport` and sign refusal in `validationDossierService.ts` (refusal :622-628, after viewedUpdatedAt,
  before R22). Screen: section before Deviations, header line on every record, value in the Signing section (R69).
- **Ruling Option A** (owner, inside the session): the 5 existing screen tests that check the exact list of Sign
  reasons on never-signed drafts (79C :755 it.each x2, :861, :888; 79D :817) got the field in their stored literal; no
  assertion changed. The 9 screen tests that sign / expect Sign enabled were changed under R73.
- Firestore rules not changed (md5 d1f8ce8961f0cb3d5c877ef26fa271ab, mtime 2026-11-11, before the prompt).
Planner checks against the owner's PC: files newer than the prompt in src, functions/src, public, scripts, docs and rules
= exactly the RESULT §3 list; line counts equal RESULT §3; the four 80A / 80B test files' SHA-256 equal RESULT §6; no
`.skip` / `.only` in the new or changed test files; added-line counts in the three 79 test files match §5 / §5a.
Prompt errors (planner's own): R73 set narrower than the change (5 reason-list tests, led to Option A); the Task 1 gate
ran before the screen, so screen tests could not be listed there; R69 (value next to Sign) missing from Task 2;
"and the other way round" in 2b described a rule the code does not have; the 79C / 79D screen tests live in
`src/services/__tests__/`. Second worktree `.claude/worktrees/phase-75-email-code-login-5aad3b` still present, untouched
(known since 80C). NOT done by the planner: vitest, tsc, the screen check (owner did it).

## Owner rulings for 80D (2026-11-12, planner INTERROGATE in the chat "เริ่ม 80D")
- **R69** The Platform Validation Report field is on the draft page, saved with the draft (as R37); anyone who may edit
  the draft fills it in; the signer sees the saved value next to Sign. `RecordSignOffModal` unchanged.
- **R70** Free text; the app does not check its form; the screen shows an example file name as a hint.
- **R71** A new correction draft starts with the field blank (not copied from the corrected record).
- **R72** A record signed before the field existed shows on screen "Not stated (signed before this field existed)".
- **R73** Owner approves changing existing tests only where a test signs a draft or expects Sign enabled, and only by
  filling in the field; every changed line shown in the RESULT.
- Planner decisions: no rules change (`firestore.rules:422-433` restricts no field names; `:423` freezes signed);
  saved trimmed, blank refused, max 300 characters; Run again / rerun keep the stored value; unsaved edit blocks Sign
  and downloads (R53). Owner informed (not in scope): the newest Platform Validation Report (2026-11-12 09:50) says the
  working tree was DIRTY at deploy time.

## Phase 80C — closed 2026-11-12 (planner VERIFY passed; owner reported tests / hand check passed)
RESULT: `docs/completed/PHASE_80C_RESULT.md`. Tests 293 / 5226 -> 294 / 5238 (+12, all in the new file), 0 failed in the second full
run; first full run had 1 failure in the existing `phase79cDeviationsSigning.test.tsx:757` (passed 3/3 alone; read as a timing flake,
not modified). tsc exit 0 (as reported).
- **Ruling A** (owner, inside the 80C session): the Builder has no published-version view and no "new draft" action, so the
  "Part of work" select is editable for anyone with `recorderTemplates.edit` on draft and active templates, read-only otherwise;
  a published version keeps its part because each version is its own immutable document (O2). Done-when step 4 adjusted accordingly.
- Field: `RecordColumn.partOfWork?: ColumnPartOfWork` (`'calibrationResults' | 'uncertaintyBudget' | 'helperValues'`), absent =
  not split; `src/types/index.ts:726-737`. Select `RecorderTemplateBuilderPage.tsx:1622-1633`, options `:120-131`.
  `recorderTemplateService.ts` not touched (sections copied whole).
Planner checks against the owner's PC:
- Files newer than the prompt in src, docs, functions/src, public, scripts and the root: only `src/types/index.ts`,
  `RecorderTemplateBuilderPage.tsx`, the new test file and the RESULT (plus this status file). Line counts 1864 / 3408 / 320 =
  RESULT §4; `index.ts` CRLF kept (1864 CR), the other two LF.
- `recorderTemplateService.ts` modified 2026-11-12 03:19:45 UTC, before the prompt.
- The four 80A / 80B test files: SHA-256 equal to RESULT §5.
- Labels in the code equal the prompt; no `.skip` / `.only` in the new test file.
- Prompt errors (planner's own): the Builder cannot open a published version (led to ruling A); `git diff --stat` proves nothing
  for untracked files (SHA-256 used); R59 / R67 line numbers; ADR-018 line numbers stale.
- NOT done by the planner: vitest, tsc, the screen check (owner did it).

## Owner rulings for 80C (2026-11-12, planner INTERROGATE in the chat "เริ่ม 80C")
- **O1** Template with no part set: every column shows "not split into parts"; nothing filled in automatically; publishing is NOT blocked.
- **O2** A part is changed only in a draft; a published version's parts are fixed; a change becomes a new version on the next publish (ADR-018 line 244).
- **O3** A "helper values" column (not printed in the report) still shows on the record screen; the record screen does not change in 80C.
- **O4** No part headers on the record screen in 80C.
Planner wording for the two English-only values (owner to confirm at the hand check): ยังไม่แบ่งส่วน / Not split into parts; ค่าช่วยคำนวณ / Helper values.

## Owner rulings for the report rework (2026-11-12, planner INTERROGATE, /grill-with-docs, after the 80B hand check)
Owner: "เนื้อหา Report ... คนทำงานทั่วไปที่ไม่ใช่ Programmer อ่านไม่รู้เรื่อง ... เอาร่างให้ชัดก่อนแล้วค่อย Code".
- **R57** Both the PDF and the full-results HTML are reworked. Main reader: an ISO/IEC 17025 assessor (knows calibration,
  not programming). Every internal code (column/summary/text ids such as `M_U`, `CLSN`, direction ids, record id) is
  printed as a readable name with the code in brackets, e.g. "Expanded uncertainty U, Compression, 40 kN (M_U)". Planner
  fact: the readable names come from the template snapshot the record stores (`snapshotJson`; column labels e.g.
  `forceIso7500Rev3Template.ts:46-59`), so a signed record needs no change.
- **R58** PDF section order (owner approved): header (logo, name, address; title R47) -> 1 identity -> 2 conclusion ->
  3 scope of the check -> 4 Platform Validation relied on -> 5 results by part of work -> 6 failed items or "none" ->
  7 where LIMS deliberately differs from the reference (the case's notes as stored) -> 8 deviations -> 9 signature ->
  10 attached file. Identity first; identified by template name + version + correction (first issue / correction n),
  record id in brackets; R45 stays (no form code). Identity also keeps Template id, Created, Last updated and the
  Source note (owner chose to keep all four). Scope (3): reference case and source, directions, force points,
  acceptance criteria in words.
- **R59** Results grouped by part of work. Each column gets a "part of work" set by the template author in the Builder
  (any template), from: ผลการสอบเทียบ (values in the results table) / Uncertainty budget / ค่าช่วยคำนวณ (not printed).
  Summary fields and report texts are their own groups. A record whose template has no parts (e.g. the signed v2) shows
  its calculated columns as one group "not split into parts". Table: part | how compared | Tension pass/total |
  Compression pass/total, plus the largest difference. Planner wording (owner not objected): the exact-text group is
  "shown in the record", never "on the certificate" (Phase 78 carried item: the 240 strings prove the record screen's
  text; the certificate's only where no element format is set).
- **R60** Numbers in the PDF: 3 significant figures as "8.93 × 10⁻¹¹", with the criterion in words (e.g. "not more than
  1 × 10⁻⁹ of the value"). Not `e-11`, not `1e-9 / 1e-12`.
- **R61** The "Not checked" table is removed from the PDF, and the PDF says nothing about what was not checked, including
  the record -> certificate PDF transfer check (ADR-018 D4, R5). Reverses R41 in part. **Recorded consequence**
  (planner raised it once, owner kept the ruling): an assessor reading only the PDF is not told that QMS procedure 5.3
  item 4 (data transfer to the certificate) has not been checked. The not-checked entries stay in the app and the HTML.
- **R62** The SHA-256 and the Get-FileHash sentence move from page 1 to section 10 "attached file". Thai wording approved:
  "ไฟล์ {ชื่อไฟล์} เก็บผลการเปรียบเทียบครบทุกรายการ เปิดด้วยเว็บเบราว์เซอร์ได้โดยไม่ต้องเข้าสู่ระบบ ลายนิ้วมือของไฟล์ (SHA-256): {ค่า}
  ถ้าไฟล์ถูกแก้แม้เพียงตัวอักษรเดียว ลายนิ้วมือจะเปลี่ยน วิธีตรวจ: บน Windows เปิด PowerShell แล้วพิมพ์ Get-FileHash {ชื่อไฟล์}
  ค่าที่ได้ต้องตรงกับค่าข้างต้นและค่าที่แสดงในแอปพลิเคชัน". English wording: to be shown to the owner in the prompt round.
- **R63** Conclusion wording approved: pass "ผลการตรวจ: ผ่าน — แอปพลิเคชันให้ผลตรงกับค่าอ้างอิงทุกรายการที่ตรวจ ({ผ่าน} จาก
  {ทั้งหมด} รายการ) / Result: PASS — the application matched the reference values in every item checked ({passed} of
  {total})." then the case's "what this case shows" statement (R6 for a workbook case); fail "ผลการตรวจ: ไม่ผ่าน — {n}
  รายการไม่ตรงกับค่าอ้างอิง ดูหัวข้อ 6 / Result: FAIL — {n} items did not match the reference values; see section 6."
- **R64** New field on the validation record: the Platform Validation Report relied on (Tier 1, ADR-018 D1), typed by the
  signer; editable while draft, frozen when signed; blank = signing refused (as a blank Position). A record signed
  before the field existed prints "ไม่ได้ระบุ (ลงนามก่อนมีช่องนี้) / Not stated (signed before this field existed)" (planner).
- **R65** HTML: lines grouped by part of work, then by force point ("40 kN", not "row 8"); expected / actual kept in full
  digits, plus a difference column (× 10⁻ⁿ). Every HTML's bytes and SHA-256 change again (as R56).
- **R66** Reference cases (next series, after the report rework): readings from a real Job + hand calculation of
  sampled points by the QM (source `hand-calculation`; cf. LAB-QP-10 §3.7.2.2). The Excel workbook is not used ("ไม่ต้อง
  สนใจ Excel ตอนนี้ Focus เฉพาะ Resource ที่มีในเว็บพอ"). If LIMS then fails where it deliberately follows the workbook
  (ADR-018 D6), the app's calculation is fixed first (a new template version), then validated. Reverses R6 for future
  cases; case no. 1 and the signed v2 stay as they are. Not done: rewriting the 16 case notes; a `_c2` correction of v2.
- **R67** (owner agreed, 2026-11-12) Split: 80C part of work in the Builder -> 80D Platform Validation field -> 80E report
  content. Goal: an assessor who is not a programmer reads the report and knows at once which template version was
  checked, whether it passed, what was compared with what, and who signed. Acceptance: on the signed v2, PDF + HTML show
  the 10 sections in order, no bare code, × 10⁻ⁿ numbers, the conclusion, no Not-checked table, SHA-256 in section 10
  equal to the screen and Get-FileHash, calculated columns as "not split into parts", Platform "not stated"; a draft on
  a template with parts shows the 3 parts; a blank Platform field refuses signing. Not doing: Job / hand-calculation
  cases (R66), fixing the app's calculation, rewriting the 16 notes, `_c2` of v2, the certificate transfer check,
  the revalidation badge (81), Excel. The owner approves changing the existing 80A / 80B tests only where they lock the
  old report wording or structure; the 80E prompt names each one and its RESULT shows the diff.
- **R68** (owner, 2026-11-12) In the Verification Report PDF a Thai tone mark is drawn on top of an upper vowel instead of
  above it (e.g. "ที่": the mai ek overlaps sara ii). Seen in the Verification Report PDF only (not the HTML, other PDFs
  or the screen, as far as the owner has looked). Fixed inside 80E; its Done when includes the owner checking stacked
  marks by eye. This contradicts 80B RESULT §5 ("Thai shaped correctly (vowels and tone marks on their consonants)"):
  that check did not look at a tone mark over an upper vowel. Planner reading, unverified: jsPDF draws each mark at the
  font's default position (no OpenType mark-to-mark placement), so a tone mark after an upper vowel needs a raised glyph;
  80E must first confirm the cause and what the Sarabun file in `public/fonts/` offers before choosing a fix.

## Phase 80B — closed 2026-11-12 (planner VERIFY passed; owner closed; hand check a-d open)
RESULT: `docs/completed/PHASE_80B_RESULT.md`. Tests 290 / 5202 -> 293 / 5226 (+24 `it(`: 12 PDF content, 3 real PDF, 9 page), 0 failed in
the final full run; tsc exit 0 (as reported, not re-run by the planner). First full run had 3 failures, all in the new page
test (1 s `waitFor` too short under full-suite load); fixed in that new test file only (`SLOW = { timeout: 20000 }`, :136).
The 79D 3c flake did not appear.
Planner checks against the owner's PC:
- Pre-work reported: `feature/trace-ui` 4cf4cb4, two worktrees (phase-75 not touched), vite from the main folder (PID 34908),
  nothing from `LIMS-New-Backup`.
- Files newer than the prompt in src, docs, functions/src, public, scripts and the root: only the 5 new files, the page,
  `fullResultsHtml.ts` (R56) and the RESULT. Lines / bytes of all = RESULT §3 / §8; LF, no CR. `reportContent.ts` 407 / 14,750
  and `reportLabels.ts` 119 / 8,571 unchanged (= 80A). No existing test file newer than the prompt.
- `pdfLabels.ts`: the 8 texts equal the prompt's 1a character for character (script); footer text equal.
- `verificationReportPdf.ts`: no Date.now, argument-less new Date, toLocale*, Intl, Math.random, window.open, Firebase or
  storage; no `signedByUid` / `createdBy` / `updatedBy` (R51); imports only jspdf, jspdf-autotable, companyInfoService,
  thaiPdfFontService, the 80A modules and pdfLabels. Page: no window.open / upload / Firestore write added.
- No `.skip` / `.only` in the three new test files.
- Independent rebuild (own script, Linux VM, Node 22, esbuild 0.24, src copied outside the repo; record built by the planner,
  hash by node:crypto), same under TZ America/New_York and Asia/Bangkok:
  current code: draft 421,252 B 2496A4E8FE7380AFDA7C6A3482D659121BAE9FE00A951FC8DB94615E0F7BDEC3, signed 421,441 B
  7E6AA46CEF234A7DAF6D7E5EB87830C83CFC36EBA76B3DF3CF47B80B24F8F7A0 = RESULT §8; `buildFullResultsFile` gives the same.
  `fullResultsHtml.ts` with lines :103-123 removed = 424 lines / 17,074 B (= 80A RESULT §3) and gives A4CA95...458D and
  605CA2...43B9 (= 80A). The two HTML files differ only by 19 added CSS lines, none removed. So R56 is insertions only.
- Prompt errors (planner's own, found by Claude Code; none changed a result): status count 110 not 109 (the planner counted
  before writing the prompt file); `UsageLogHistoryPage.tsx` dynamic import :85, download :72-78; PNG/JPEG pattern
  `reportContent.ts:147` (used :401). `crypto.subtle` exists under jsdom.
- Claude Code choices accepted (RESULT §6): `PDF_LABELS` object; extra export `wrapPdfText`; SHA-256 on its own line;
  Supersedes omitted when null; case notes as one table; watermark over the content at 18 % opacity; logo format from its
  data URL; a failed company read stops the PDF with a toast; PDF uses the page's `working` flag; Thai line breaks between
  character clusters (a break can fall inside a Thai word, never inside a cluster); line height 1.3.
- Open / for the owner: hand check a-d (not possible for the planner: login + browser). `crypto.subtle` needs https or
  localhost: on a LAN http address the fingerprint shows an error and the buttons stay off. The mismatch guard is not
  tested (cannot be triggered by a stored record). Any HTML or PDF downloaded before R56 no longer matches the page.
- NOT done by the planner: vitest, tsc (Windows node_modules); rendering the PDF (Claude Code did, RESULT §5).

## Owner ruling inside the 80B session (2026-11-12, recorded by the planner from RESULT §8)
- **R56** The full-results HTML's line tables get fixed column widths (`fullResultsHtml.ts`, CSS only), because in the
  downloaded file the short columns broke letter by letter. The owner ordered it ("แก้เลย") after being told that every
  record's HTML bytes and SHA-256 change. Outside the 80B prompt's scope (it forbade editing 80A files); accepted by the
  planner after the rebuild above. Fixture SHA-256 now 2496A4E8...DEC3 (draft) and 7E6AA46C...F7A0 (signed); the old
  values in `docs/completed/PHASE_80A_RESULT.md` and the 80B prompt are history, not edited.

## Owner rulings for 80B (2026-11-12, planner INTERROGATE in the chat "เริ่ม 80B")
- 80A closed by the owner (answer 1). Planner moved the 80A prompt and RESULT to `docs/completed/` and renamed this file.
- **R51** (answers 80A RESULT §9 item 3) `signedByUid` is NOT printed in the PDF. Planner, same principle: the PDF prints no
  uid at all (no createdBy / updatedBy either); names, Position and dates only. The uids stay in the app and the HTML.
- **R52** Two buttons: "Download Verification Report (PDF)" and "Download full results (HTML)".
- **R53** While the page holds unsaved changes the download buttons are disabled with the reason (the files are made from the
  stored record only). Planner, same principle: an open, unsaved correction-reason edit counts too.
- **R54** The PDF prints when it was generated (PDF only; the HTML stays without any generation time, so its SHA-256 is stable).
- **R55** Wording approved, character for character (new file, because the 80A test locks `REPORT_LABELS` at 69 keys,
  `phase80aReportContentHtml.test.ts:96`):
  - `ไฟล์ผลการเปรียบเทียบฉบับเต็ม / Full-results file`
  - `ค่า SHA-256 ของไฟล์ผลการเปรียบเทียบฉบับเต็ม / SHA-256 of the full-results file`
  - `ตรวจไฟล์ได้ด้วย PowerShell: Get-FileHash <ชื่อไฟล์> ค่าที่ได้ต้องตรงกับค่าข้างต้นและค่าที่แสดงในแอปพลิเคชัน /
    Check the file with PowerShell: Get-FileHash <file name>; the value must equal the one above and the one shown in the application.`
  - `สร้าง PDF เมื่อ / PDF generated`
  - `หน้า {n} / {total}` · `Page {n} of {total}`
  - Screen (English, as the rest of the page): "Download Verification Report (PDF)", "Download full results (HTML)",
    "SHA-256 of the full-results file".
- Planner decisions (stated to the owner, not objected): PDF file name `<record id>_verification-report.pdf`; anyone who can
  open the page may download (read rule = any signed-in user, R15); jsPDF loaded by dynamic import on click; the 80B header
  is drawn by its own code (the helpers in `equipmentExportService.ts` :54, :116 are private and not edited); three new test
  files (PDF content with mocked jsPDF, PDF smoke with real jsPDF and the real Sarabun font, page).
- Planner facts for 80B (2026-11-12): page `Loaded` :58, `BUTTON` :68, `dossierVersion` :182, `deviationsChanged` :199,
  `reasonChanged` :200, `DossierSection` used :569-612 and defined :628; page tests 79B 37 / 79C 26 / 79D 25 `it(`, all jsdom;
  `buildFullResultsFile` `fullResultsHtml.ts:419-424`; jsPDF mock pattern `phase52aCompanyLogo.test.ts:28-57`; lazy PDF
  pattern `UsageLogHistoryPage.tsx:84-90`. Repo at INTERROGATE: `feature/trace-ui` 4cf4cb4, `git status` 109 entries,
  `git diff --stat` 30 files 996 / 466, same as the 80A VERIFY.

## Phase 80A — closed 2026-11-12 (planner VERIFY passed; owner closed)
RESULT: `docs/completed/PHASE_80A_RESULT.md`. Tests 289 / 5182 -> 290 / 5202 (+20, all in `phase80aReportContentHtml.test.ts`),
0 failed in the final full run; tsc exit 0 (as reported, not re-run by the planner). Baseline full run had 1 failure,
`phase79dCorrections.test.tsx` 3c (passed 25/25 alone; passed in the final full run): second full-suite timing flake
after 79C's. Hosting predeploy runs `npm test`: if it fails there, run it again.
Planner checks against the owner's PC:
- Files newer than the prompt: only the 4 named source/test files, the RESULT and this status file (planner's own
  edit). Lines / bytes of all 5 = RESULT section 3; LF, no CR. `git status` 106 -> 109 (the 3 new entries);
  `git diff --stat` unchanged (30 files, 996 / 466). HEAD 4cf4cb4.
- Source files: no toLocale*, Intl, Date.now, argument-less new Date, Math.random, script, URL, React, Firebase,
  jsPDF; imports only the allowed modules. One escape for all text (& < > " ' and CR); signature image only for a
  PNG/JPEG base64 data URL. No `.skip` / `.only`; 20 `it(`.
- Independent rebuild (own script, Linux VM, Node 22, esbuild, outside the repo; record built by the planner, hash by
  node:crypto, not by `sha256Hex`): draft 419,990 B, SHA-256
  A4CA953EBAC232CD72F8504314C8B7CFC68B43D12AF3B447531E124764B0458D under TZ America/New_York and Asia/Bangkok =
  RESULT; `buildFullResultsFile` gives the same bytes and value; signed copy 420,179 B,
  605CA22D03656654D7D5A23B189DC2A2AFE43692E35FD71F0B91E3F2AF3743B9 = RESULT. 1116 `data-line`; no script, URL,
  event attribute, CR or BOM; R6 in English and Thai; draft banner present (banner + watermark), absent when signed.
- Wording: all 69 labels, the title and the Thai R6 equal the prompt's 1a character for character, no key missing
  or extra. Labels absent from the draft fixture's HTML are only those for content it does not have (correction,
  signature, failed lines, other sources) and `whereEvidence` (RESULT §8 choice 11, accepted: the HTML holds every line).
- Claude Code choices accepted (RESULT §8): directions printed `Label (id)`; line values printed bilingual; failed-lines
  table without `data-line`; deviation ids not printed; `signedByUid` not printed.
- NOT done by the planner: vitest, tsc (Windows node_modules); opening the file in a browser (Thai shaping,
  `<details>`, printing) — that is the 80B hand check.
### Carried to 80B (RESULT §9)
- Download exactly `buildFullResultsFile(dossier).bytes` under `fileName`; print `sha256` in the PDF; show it on screen.
- PDF uses `whereEvidence`, `bilingual()`, `REPORT_LABELS`, `formatBangkok` and the same `ValidationReportContent`.
- Owner decision: print `signedByUid` in the PDF or not (no label; wording needed if yes).
- Hand check: the HTML opens offline in Chrome/Edge with Thai text, `<details>` and printing.

## Owner rulings for Phase 80 (2026-11-12, planner INTERROGATE in the chat "เริ่มเฟส 80 ในแชทนี้")
- **R41** (answers R27) The PDF is short: identity of the validation record, correction reason (R37), per-case summary
  per direction with the worst relative difference, every failed line ("ไม่มี / None" when none), the not-checked
  entries, the case's deviation notes, the record's deviations, the R6 statement, where the full evidence is (record id
  in the app), signature. The 1116 lines and the traces are NOT printed. No link in the PDF (owner withdrew it).
- **R42** (answers R29) One document; every heading, label and table header printed "ไทย / English". Numbers, ids and
  codes printed once.
- **R43** The R6 statement is printed in English (as stored, `LEGACY_WORKBOOK_STATEMENT`) and in Thai, approved wording:
  "กรณีนี้มาจาก workbook เดิม แสดงเพียงว่าแอปพลิเคชันคำนวณได้ผลตรงกับ workbook นั้น แต่ไม่ได้แสดงว่า workbook นั้นถูกต้อง
  (ADR-018 D6, ข้อวินิจฉัยของเจ้าของระบบ R6)". The Thai text lives in code. The case's deviation notes (16 per direction)
  are printed in English only, as stored.
- **R44** A PDF can be made from a draft and from a signed record. A draft carries the watermark "ร่าง / DRAFT" and
  "ยังไม่ได้ลงนาม / Not signed"; a signed one prints the stored signature, name and Position.
- **R45** Header: company logo, name and address from `getCompanyInfo()`; no form code, not tied to the document index.
- **R46** Download only; the PDF is not stored in the app (no Storage, rules or index change). The PDF prints the record
  id and a SHA-256 fingerprint of the stored record; the page shows the same fingerprint so anyone can compare.
- **R47** Title: "รายงานผลการตรวจสอบความใช้ได้ของเทมเพลต / Template Validation Record — Verification Report"
  (ISO/IEC 17025 Thai terms: validation = การตรวจสอบความใช้ได้, verification = การทวนสอบ).
- **R48** The app also downloads a "full results" HTML file next to the PDF: all 1116 lines, opens without logging in,
  tied to the PDF by the record id and the same fingerprint. The owner accepts that an HTML file can be edited, but an
  edit must be detectable from the PDF (R49).
- **R49** (owner agreed to the planner's design, 2026-11-12) The tie is the SHA-256 of the HTML file's exact bytes,
  printed in the PDF. Any edit, or a browser "Save as", changes it; checkable on Windows with `Get-FileHash <file>`.
  Planner proposal inside it, part of the 80A statements: the HTML is built the same byte for byte from the same
  record (no generation time, fixed date format), so the page can show the same value as the anchor; the PDF itself
  carries no digital signature and is checked against the screen only.
- **R50** Phase 80 is split: 80A = report content + full-results HTML + fingerprint (pure code, tests); 80B = PDF,
  buttons, fingerprint on screen, owner's check by eye.
- Project Sila-LIMS (owner, 2026-11-12): `PHASE_78_STATUS.md` and `PHASE_79_STATUS.md` deleted there; the 79A / 79B
  prompts moved there to `docs/completed/` (copied from the PC's `docs/completed/`). This file is uploaded there.
- Not doing in Phase 80: Platform Validation Report link; storing the PDF; opening older records on screen; the
  revalidation badge (81); translating the case notes; the certificate transfer check (R5).
- Planner facts (2026-11-12): `jspdf` 4.2.1 and `jspdf-autotable` 5.0.8 installed; `registerThaiFont`
  `src/services/thaiPdfFontService.ts:96` (Sarabun, `public/fonts/`); the pattern jsPDF + autoTable + Thai font +
  company header is `src/services/equipmentExportService.ts:204-240`; page route
  `recorder-templates/:templateId/validation` (`src/App.tsx:180`), page `src/pages/TemplateValidationPage.tsx` (1206 lines);
  stored shape `src/types/validationDossier.ts:56-78`; run shape `src/services/referenceCaseComparison.ts:104-135`.

## Owner rulings (2026-11-11)
- **R1** Approach: the in-app Validation Dossier of ADR-018. Not chosen: an independent recalculation outside the app;
  a per-record trace report.
- **R2** Force (ISO 7500-1) template first.
- **R3** The report is per template version only, not per Record.
- **R4** ADR-018 D7 (the dossier gates nothing) and D12 (one admin may author, validate and sign) stay.
- **R5** The Record -> certificate PDF transfer check is its own phase.
- **R6** Reference Case no. 1 for Force = the Phase 49I data (source `legacy-workbook`). The owner will NOT make a
  hand-calculation case. Consequence (ADR-018 D6): the evidence shows only that the app reproduces the fixed Excel
  `docs/reference/FORCE_RECORD_FINAL.xlsm`. The report must say so in writing.
- **R7** Printed text is checked, character for character, for the two certificate tables (12 columns x 10 points x 2
  directions = 240 strings, read from the workbook's Report sheet) and all 32 report text blocks x 2 directions (64).
- **R8** The 12 UncBudget columns added in Rev.3 are checked too (240 values from the workbook's UncBudget sheet).
  Reference Case no. 1 = the Phase 49I data + `docs/completed/PHASE_78_WORKBOOK_VALUES.md` (same workbook, same job).
- **R9** Phase 78 SCOPE adjusted (new files only, incl. the two data fixtures), and the known limit accepted: the engine
  repeats Commit's call sequence, because `evaluateDirectionsForCommit` is not exported and no existing file was edited.
- Not a ruling (planner fact): where LIMS deliberately differs from the workbook, the expected value is LIMS's own, by
  an earlier owner decision, and carries a `deviation` note. (The Phase 78 prompt wrongly called this R9.)

## Owner rulings for Phase 79 (2026-11-11, planner INTERROGATE in the chat "เริ่มเฟส 79")
- **R10** Phase 79 is split: 79A = storage, no screen; 79B = the screen and signing on screen.
- **R11** Dossier id: first dossier `${templateId}_v${version}` (ADR-018 D11); a correction of a signed dossier is a new
  dossier `${templateId}_v${version}_c${n}` (n = 2, 3, ...) with `supersedes` = the signed one. Resolves a conflict
  inside ADR-018 D11 (one id per version vs. "a correction produces a new dossier"). 79A appends an amendment note.
- **R12** Reference Case no. 1 becomes a built-in case in application code (not Firestore data).
- **R13** The Force template published today is named "Force ISO 7500-1 Rev.3". Its version number is NOT yet known
  to the planner; 79B needs it. **Resolved 2026-11-11: version 2** (owner; first said v3, corrected to v2 in the same chat).
- **R14** Signing uses the same signature capture as record sign-off (`DigitalSignature`, signer position frozen).
- **R15** Draft (admin may change or delete) -> signed (no update, no delete). The dossier keeps a copy of the
  snapshot it validated (because `resetTemplateVersion` deletes versions and the next publish re-creates `_v1`).
  Write admin only; read any signed-in user.
- **R16** Trace stored "one line per formula" (ADR-018 D3), one document per case per direction in a `traces`
  subcollection; documents over 900,000 bytes are refused.

## Phase 79D — closed 2026-11-12 (planner VERIFY passed; owner hand check passed)
RESULT: `docs/completed/PHASE_79D_RESULT.md`. Tests 288 / 5157 -> 289 / 5182 (+25, all in `phase79dCorrections.test.tsx`),
0 failed; tsc exit 0 (as reported, not re-run).
Planner checks against the owner's PC:
- Lines and bytes of all 8 changed files = RESULT §3. Files newer than the prompt in src, docs, scripts, functions and
  the root config: only those 8, the RESULT and this file.
- `firestore.rules` (CR removed) md5 d1f8ce8961f0cb3d5c877ef26fa271ab = live rules after 79C; rules and indexes last
  modified 2026-11-11 (before the prompt). No `.skip` / `.only` in the new test file.
- `startCorrection` read: blank reason refused, open correction draft refused, not-newest signed refused, before any
  write; deviations copied from the record read inside the transaction (`writeDraft`).
- The 79A test diff (RESULT §3.1) is exactly the three R40 changes.
- Prompt errors (found by Claude Code, none changed a result): the 79A test file and three source files are untracked
  (no `git diff`); `TemplateVersionResetBlockedError` is :66-78; `handleResetVersion` ends :1008.
- Process deviation: Task 2 was written before the Task 1 gate run (the gate run included it). Harmless.
- Claude Code choices accepted: Correct button only where a built-in case exists; Save reason disabled while
  deviations are unsaved; R39 asks before the 79B confirm (two dialogs).
- Open: R36 / R37 not in the rules (service and screen only, as R22); bundle size of the builder page not measured.
- Owner (2026-11-12): hosting deployed; Done-when a-g all passed; the `_c2` test draft deleted, not signed.

## Owner rulings for 79D (2026-11-12, planner INTERROGATE in the chat "เริ่ม 79D")
- **R35** No reset of a template that has a signed validation record (any version). Such a template is never reset
  again; a change is a new published version. (79A RESULT §8.2 item 7.)
- **R36** Only the newest signed record of a version is corrected, and only while no correction draft of that version
  is open: one line `_v2` -> `_c2` -> `_c3`. (Item 8.)
- **R37** A correction needs a written reason before it starts; editable while draft, frozen when signed, shown on
  screen, printed in the Phase 80 PDF.
- **R38** A correction draft starts with a copy of the corrected record's deviations.
- **R39** Warn before Run again / Delete draft throws away unsaved changes (79C RESULT §8 item 7).
- **R40** Owner approves changing only the three 79A tests that call `startCorrection` (:820, :854, :864); :854 now
  expects the R36 refusal.
- Planner decisions: rules not changed (R36/R37 enforced in the service and on screen, as R22; ADR-018 D7); the reset
  check is an optional injected 4th parameter (no circular import, existing reset tests unchanged);
  `correctionReason` optional in the type (existing test literals compile). Not in 79D: opening an older record on
  screen, deleting a single validated version, 79C RESULT §8 items 10-12.

## Phase 79R — closed 2026-11-12 (planner VERIFY passed; owner hand check passed)
RESULT: `docs/completed/PHASE_79R_RESULT.md`. Tests 288 / 5157 before and after, 0 failed; tsc exit 0 (as reported, not re-run).
Planner checks against the owner's PC:
- Lines and bytes of all 12 changed files = RESULT section 7. Files newer than the prompt across the project
  (node_modules, .git, test-results, LIMS-New-Backup, .claude excluded): only those 12, the RESULT and this file.
- `firestore.rules` md5 d1f8ce8961f0cb3d5c877ef26fa271ab = the live rules after 79C; rules and indexes not touched.
- No visible "dossier" left in the 6 named src files; the R31 "Dossier No." lines are unchanged; no `.skip` / `.only`
  in the three 79 test files; ADR-018 note at :234-236; the 3 documents hold no "dossier" outside the code path :231 and the note.
- Prompt error (found by Claude Code): `validationDossierService.ts:331` was missing from the planner's list; changed.
- Left as is (harmless): 79C test :968 still feeds the old wording to its mock service (test data).
- Owner (2026-11-12): hosting deployed; heading, no "dossier" on the page, signed v2 = 1116 / 0 / 10, customer
  "Dossier No." still shown — all passed.
- **R34** (owner, 2026-11-12): "Dossier No." is the manufacturer's own number for its instrument register, kept only
  to search the manufacturer's website for cases and spare parts. It is minor in LIMS and has nothing to do with
  validation: never mix it with the validation record or any other feature in future work.

## Owner rulings for 79R (2026-11-12, planner INTERROGATE in the chat for the R28 rename)
- **R30** Titles and headings say "Template Validation Record"; running text says "validation record". Never "Record"
  alone (it means the calibration record).
- **R31** The customer instrument field "Dossier No." is a different thing and is not changed.
- **R32** Owner approves changing only the expected text in the existing 79A / 79B / 79C tests to the new words.
- **R33** Documents changed: ADR-018, QMS procedure, glossary. `VALIDATION_EXECUTION_PLAN.md` is not changed.
- Planner decisions: the phase is named 79R (79D stays the corrections phase); code names, file names, the
  collection, ids, stored data, code comments and test names keep "dossier".

## Phase 79C — closed 2026-11-12 (planner VERIFY passed)
RESULT: `docs/completed/PHASE_79C_RESULT.md`. One stop ruled by the owner during EXECUTE: **Option A**
(`signatureDataRoom(dossier, uid, signature)`: the room depends on the signer name and Position).
Tests 287 / 5129 -> 288 / 5157 (+28, all in `phase79cDeviationsSigning.test.tsx`), 0 failed; tsc exit 0.
The first full run after Task 3 had 2 failures in `phase77WorkEntryPage.test.tsx` (untouched); it passed alone 3x and
the next full run passed: planner reading = timing flake under load (not proven). Hosting predeploy runs `npm test`:
if it fails there, run it again.

Planner VERIFY (2026-11-12), against the repo on the owner's PC:
- Only the 7 named files are newer than the prompt (find over the project, node_modules / .git / test-results
  excluded); lines, bytes and md5 of all 7 equal the RESULT §3 table.
- `firestore.rules`: undoing the 3 role lines and the 1 comment gives md5 c1db899caae7724f87d11c78aea20f2f (the
  baseline) exactly. `firestore.indexes.json`: removing the one `signature` override gives 241961b0... exactly.
- Live rules (pasted by the owner after his deploy, 2026-11-12): CR removed, md5 d1f8ce8961f0cb3d5c877ef26fa271ab =
  the repo file. Step B (paste BEFORE deploy) was skipped again; the live file equals baseline + the 79C lines only.
  The ruleset live just before this deploy was not seen; nothing records a deploy between 79B and 79C.
- Indexes deploy: not confirmed by the owner.
- NOT re-run by the planner: vitest, tsc (Windows node_modules); page code read only through the RESULT diff.
- Owner hand check D: all steps passed; dossier `QEib8ZCJMfvIcreCVYNJ_v2` is SIGNED (2026-11-12), no delete or
  cancel button shown.
- Planner errors in the 79C prompt (caught by Claude Code, none changed a result): baseline 5128 (is 5129, 79B RESULT
  §10); `signatureDataRoom(dossier, uid)` cannot know the room; the second Delete draft block is :255-261; the 79A
  fake lacks `auth` / `deleteField`.

### Owner rulings after 79C (2026-11-12)
- **R28** "Dossier" is renamed **"Validation Record"**: on screen and in the QMS documents (ADR-018, QMS procedure,
  glossary). Stored data and ids do not change. To INTERROGATE in a new chat. Planner note for that round: "Record"
  already means the calibration record in this app (records collection, Record sign-off); check the wording with the
  owner so an assessor cannot confuse the two.
- **R29** The Verification Report (Phase 80) is in two languages, Thai and English, for an assessor who does not read
  English well.

### Open from 79C (RESULT §8)
- Unsaved deviation changes are dropped without warning by Run again / Delete draft (item 7): offered for 79D.
- Upload limit shown only after Confirm; the modal would need a change (item 11). Deviation text stored untrimmed
  (item 12). Admin checks outside the dossier block still compare the role exactly (item 10).
- The shared `fakeFirestore.ts` `serverTimestamp()` moves on every read: tests comparing a stored `updatedAt` must
  freeze Date (item 5).

## Owner rulings for Phase 79C (2026-11-11, planner INTERROGATE in the chat "เริ่มเฟส 79 ในแชทนี้")
- **R21** The old 79C is split: 79C = deviations and signing on screen; 79D = corrections (79A RESULT §8.2 items 7, 8).
- **R22** A dossier with a case that did not pass may be signed only if at least one deviation names that case
  (planner rule: its "applies to" text contains the case id). Enforced in the service and on screen; not in the
  rules (they cannot loop over the cases), in line with ADR-018 D7.
- **R23** The R6 sentence is stored in the dossier (and later printed in Phase 80), wording unchanged:
  "This case comes from a legacy workbook. It shows only that the application reproduces that workbook; it does not
  show that the workbook is right (ADR-018 D6, owner ruling R6)." Stored as a new per-case field; `referenceCases/*`
  and the Phase 78 fixture are not touched.
- **R24** A deviation is free text plus a free-text "applies to" (empty = the whole dossier), as 79A stores it.
- **R25** The live signing of the Force v2 dossier is the real one and is done only when the owner is ready. A signed
  dossier can never be changed or deleted (no test deviations on the live draft before signing).
- **R26** Fix the role case in the dossier rules block only (accept `Admin` as the app does); owner redeploys rules.
- **R27** The screen keeps showing all 1116 lines. The owner wants the Phase 80 PDF not to be too long: the first
  Phase 80 question is how (e.g. summary + failed lines + deviations, full lines as an appendix or not at all).
- Planner decisions (technical, from R14 and Phase 50E): signing reuses `RecordSignOffModal` unchanged; a blank
  Position refuses signing, as on the record page; `signDossier` refuses a draft changed since it was viewed.
- Planner baseline before 79C (2026-11-11, owner's PC): `firestore.rules` 1234 lines, md5
  c1db899caae7724f87d11c78aea20f2f (= the rules live since the 79B deploy, per the 79B retroactive check);
  `firestore.indexes.json` md5 241961b0452ed573d8e9975dc2bf00f3.

## Owner rulings for Phase 79B (2026-11-11, planner INTERROGATE in the chat "เริ่ม 79B ในแชทนี้")
- 79A closed by the owner (he moves its prompt and RESULT to `docs/completed/` himself).
- **R17** The old 79B is split: 79B = run case, save / replace / delete draft, view results / not checked / trace, rules
  and index file ready; 79C = deviations, signing, corrections and the decisions in 79A RESULT §8.2 items 7-10.
- **R18** The owner deploys the Firestore rules and indexes himself; Claude Code deploys nothing. Before deploying, the
  owner pastes the live rules from the Firebase console into the planner chat for a diff against the repo file.
- **R19** Before the first deploy, the dossier rules also require `createdBy` (create) and `updatedBy` (create, update)
  to equal `request.auth.uid` (79A RESULT §8.2 item 12).
- **R20** The screen runs cases on the template's latest published version only.
- Planner facts found during INTERROGATE: `CalculationTraceModal.tsx:99` would throw on a stored trace leaf (computed,
  no `inputs`), so 79B gets its own viewer; `phase77WorkEntryPage.test.tsx:126` imports the real `App` without mocking
  `services/firebase`, so the new route is lazy-loaded; `firebase.ts` connects to no emulator, so the hand check writes
  to the live Firestore; catch-all deny `firestore.rules:1225-1226` blocks dossier writes until the block is deployed.
- Unknown until the owner's hand check: whether the live v2 snapshot's name is exactly "Force ISO 7500-1 Rev.3", and
  whether the live v2 computes exactly like the fixture case no. 1 was proven on.

## Planner measurement (2026-11-11, before writing the 79A prompt)
On a copy of the 33 source files in `runReferenceCase` / `traceRecord`'s import tree, outside the repo (Linux VM,
Node 22, esbuild; the repo was not touched), case no. 1 on `FORCE_REV3_TEMPLATE` (version 0):
- `runReferenceCase`: 1116 lines, all pass, 10 not checked (same as Phase 78). JSON sizes: case 45,427 B; run
  159,257 B; template 23,189 B. The case survives a JSON round trip deep-equal; 22 non-ASCII characters.
- `traceRecord` per direction, fully expanded: 9,168,162 B for both directions (one row up to 343,960 B; `LLV` alone
  581,539 B). Cut to one line per formula (computed inputs labelled with a formula-column key or `SUMMARY_<id>`
  reduced to leaves): Tension rows 408,044 B + summary 8,034 B; Compression similar. Measured without `names` and
  `formatDisplay`; 79A re-measures with them.
- ~~About 41 KB per row per direction in the cut form: a direction with more than about 22 rows would pass 900,000 B.~~
  **WRONG (planner error, found by 79A RESULT §8.1 item 3):** the estimate left out the `ref` field, `names` and
  `formatDisplay`. The stored trace document is 51,481 B per row (Tension): a direction of 18 or more rows is refused;
  the most is 17. Force has 10.

## Phase 79B — closed 2026-11-11 (planner VERIFY passed)
RESULT: `docs/completed/PHASE_79B_RESULT.md`. Two stops ruled by the owner during EXECUTE: **Option C** (the stored `sourceNote`
does not carry the R6 statement, so the page shows the constant `LEGACY_WORKBOOK_STATEMENT`,
`TemplateValidationPage.tsx:37-39`); **Option A** (`traceFor` gives null for lines on an entered column, e.g. `M_PT`).
Tests 286 / 5088 -> 287 / 5128, 0 failed; tsc exit 0. After RESULT §10 (names instead of uids in the header) only 57
tests were re-run (41 + phase59 6 + phase77 10) and tsc; the full suite was not (hosting predeploy runs `npm test`).

Planner VERIFY (2026-11-11), against the repo on the owner's PC:
- HEAD 4cf4cb4, `feature/trace-ui`, 2 worktrees (phase-75 untouched); `git status` 92 entries as the RESULT.
- New: `dossierView.ts` 140 lines, `DossierTraceViewer.tsx` 286, `TemplateValidationPage.tsx` 537 (after §10),
  `phase79bDossierScreen.test.tsx` 762 (after §10). `src/utils/flashMessage.ts` is untracked but dated 2026-11-10:
  not 79B. `git diff --numstat`: App.tsx 20/0 (the 79B lazy route + the earlier Phase 77 lines), list page 9/0,
  firestore.rules 86/0 (one hunk, the dossier block), firestore.indexes.json 17/1.
- `firestore.rules:360-444` md5 9481069457c3444d3607d67f2e8c9b23 = the block in RESULT §5.
- No 79A file modified after the 79B prompt was written (mtimes); record screen files have no diff; no production
  import from `__tests__`; no signing / deviation / correction call and no form element in the new screen files.
- NOT re-run by the planner: vitest, tsc (Windows node_modules).
- Owner live run (hand check D): draft `QEib8ZCJMfvIcreCVYNJ_v2`, **1116 pass / 0 fail / 10 not checked**; all D steps
  passed (owner). So the live v2 snapshot computes like the fixture and its name matches the built-in case.
- **Deviation from the prompt:** rules and indexes were deployed (owner, 2026-11-11 16:50) without step B. Retroactive
  check the same day: the owner gave the ruleset that was live before that deploy (console history, "Nov 5, 2026
  11:22 AM"). With CR removed and the missing final newline added, its md5 693705291d6751bcee2a15a9381dd97f equals
  `git show HEAD:firestore.rules` (1148 lines), and the working `firestore.rules` minus lines 360-445 (the dossier block
  and its blank line) is identical to HEAD (`diff`, no output). So the deploy added the dossier block and changed
  nothing else that was live. **79B closed on this check** (the criterion recorded before it: identical -> close).
- Planner errors in the 79B prompt, all caught by Claude Code, none changed code or a result: "the full sourceNote
  (R6: it states ...)" was never read and is wrong; "traceFor returns a node for every 'column' line" is wrong for
  entered columns; `window.confirm` is at `RecorderTemplatesListPage.tsx:122`, not :124.

### Carried to 79C (from 79B RESULT §9.2)
- R6 in the signed record: store the statement (in `sourceNote`, touching `referenceCases/*` and the Phase 78 fixture,
  or a new dossier field), or keep it screen text only? And the owner's wording (today Claude Code's example).
- Role case: dossier rules compare `role == 'admin'` exactly (`firestore.rules:387-390`); the app lower-cases it
  (`AuthContext.tsx:107`). A user stored as `Admin` sees the page and is refused on save (same as Phase 50G3).
- A field exemption for `signature` (data URL up to 632,222 characters) next to the three made in 79B.
- 79A RESULT §8.2 items 6-10 (signature size on screen; reset reuses version ids; correction forks; what you see is what
  you sign, the page already holds `updatedAt`; signing a failed case).
- The page lists all 1116 lines; consider collapsing directions or showing failed lines first.

## Phase 79A — closed 2026-11-11 (planner VERIFY passed)
RESULT: `docs/completed/PHASE_79A_RESULT.md` (Claude Opus 5.5, maximum). Outcome as reported: case no. 1 through
`buildDossierEvidence` = 1116 pass / 0 fail / 10 not checked, worst 8.928331263018902e-11 (C, row 8, M_U), as Phase 78;
tests 285 / 5040 -> 286 / 5088 (+48, all in `phase79aDossierStorage.test.ts`), 0 failed; tsc exit 0 before and after;
largest document 520,280 B (trace, Tension); main dossier 367,778 B with a 100,000-character signature.

Planner VERIFY (2026-11-11), against the repo from the Cowork mount:
- Pre-work: branch `feature/trace-ui` at 4cf4cb4; dev server PID 36060 serves `C:\Users\seela\Desktop\LIMS-New`
  (proved by fetching a main-folder-only module through port 5173); nothing from LIMS-New-Backup; worktree untouched.
- Scope: the 8 new files and the 7 changed files have the RESULT's line counts and sizes; `git diff --numstat` of the
  tracked ones = ADR-018 23/0, glossary 4/0, firestore.rules 81/0 (one insertion at :360), forceIso7500Excel.ts 1/1;
  the other tracked diffs are the pre-existing 19+2. No other new untracked file.
- Tests: `phase78ReferenceCaseComparison.test.ts` still 26,262 B / 553 lines (as Phase 78 RESULT §3); no `.skip` /
  `.only` in the new test file. Production imports from `__tests__`: 0. Case file bytes above 0x7F: 0.
- The rules block at `firestore.rules:360-439` is byte-identical to RESULT §7 (md5 1f23cee3...). Logic read and
  matches the prompt's 5a.
- Independent re-run by the planner (own script, Linux VM, esbuild, outside the repo; NOT the 79A tests): app case
  deep-equals the fixture; the empty-rows refusal fires; `buildDossierEvidence` on `{...FORCE_REV3_TEMPLATE, version: 3}`
  gives 1116 / 0 fail / 10 not checked, version 3, the same worst value; stored case and snapshot JSON equal their
  sources; sizes identical to the RESULT; each direction's stored trace compared with a freshly built full trace:
  447 cut references, 0 whose value differs from the entry it names, 0 value / expression / structure differences
  (the only differences are `displayValue`, because the planner's comparison trace had no `formatDisplay`).
- NOT re-run by the planner: vitest, tsc (Windows node_modules); the Task 4 service tests; the rules (no tool).
- Planner errors in the 79A prompt / this file, all reported by Claude Code, none changed code or a result:
  "Refusals :176-259" (they are :191-260); the 41 KB / 22-row estimate (above); "Task 1 measures them" (the size
  gate had been moved to 3d); `firestore.rules:322-341` cited for a fact that is right while that comment is outdated.

### Carried to 79B (from 79A RESULT §8.2; owner decisions marked *)
- Deploy the rules after hand checks with the owner; one real multi-document write (document-access calls per
  transaction, request size, index behaviour of the large JSON text fields; consider index exemptions in
  `firestore.indexes.json`).
- * A signed `_v1` dossier and a template reset: `startCorrection` would build `_v1_c2` from the NEW `_v1`.
  Options: refuse a correction whose snapshot differs; refuse a reset while a signed dossier exists; other ids.
- * Correction forks (`_v3` corrected again after `_c2`, `_c3` gives `_c4`): only the latest signed one correctable?
- * "What you see is what you sign": refuse signing if the draft changed since it was viewed (`updatedAt`).
- * Signing a dossier whose case failed: allowed today; require a deviation per failing case?
- Uploaded signature images over about 474 kB are refused at signing; the screen must say so first.
- Reference-standard trace nodes carry `standard: null`; the screen shows the case's standards from `referenceCaseJson`.
- Rules do not check `createdBy` / `updatedBy` against the caller.
- The published Force Rev.3 version number (R13) is still unknown. `BUILT_IN_REFERENCE_CASES` matches by template name.
- Stale comment paths left: `forceIso7500WorkbookPrinted.ts:8, :11`, `referenceCaseComparison.ts:197`; outdated
  comment `firestore.rules:322-341`.

## Phase 78 — closed 2026-11-11
Built (5 new files, nothing else changed): `src/services/referenceCaseComparison.ts` (`runReferenceCase`, the types),
`src/services/__tests__/fixtures/forceIso7500WorkbookPrinted.ts` (`FORCE_WORKBOOK_78`),
`src/services/__tests__/fixtures/forceIso7500Rev3ReferenceCase.ts` (`FORCE_REV3_REFERENCE_CASE_1`),
`src/services/__tests__/phase78ReferenceCaseComparison.test.ts` (27 tests), `docs/completed/PHASE_78_RESULT.md`.
Outcome (RESULT): case no. 1 on Force Rev.3 = 1116 / 1116 match (812 stored within relative 1e-9 / absolute 1e-12,
304 printed exact); 10 entries not checked (CLSN, B20, NA, PTNZ, summary CLSN, both directions); worst relative
difference 8.93e-11 (Compression 40 kN, M_U). B1-B10 each fail exactly the named values with the named class.
Tests 284 / 5013 -> 285 / 5040, 0 failed; tsc clean before and after.

Planner VERIFY (2026-11-11), against the repo from the Cowork mount:
- Checked: the 5 files exist with the RESULT's sizes and line counts; HEAD 4cf4cb4; the same 19 `M` files; the only
  tracked test with a diff is the earlier `referenceStandardVariables.test.ts`; the engine's own arithmetic is only the
  tolerance test (`referenceCaseComparison.ts:523-525`); it calls `enabledDirections`, `effectiveDirectionUuc`,
  `environmentToEnvMap`, `evaluateMockup`, `normaliseRemark` (:222, :270-286) and `formatColumnValueForDisplay` (:481).
  No test or source file reads a `docs/` file at runtime.
- NOT re-run by the planner: tests, tsc (the Cowork Linux mount cannot run the Windows node_modules).
- Planner errors in the Phase 78 prompt, both reported by Claude Code: R9 misdescribed (see above); glossary range
  :211-249 given, the section is :211-261. Neither changed code, a case value, a count or a test.

## Carried to Phase 79 or later (from the Phase 78 RESULT section 11 and planner VERIFY)
- (79A takes up the two stale-path items and the missing refusal. Everything else below stays open.)
- **Stale paths in evidence text:** `FORCE_REV3_REFERENCE_CASE_1.sourceNote` (`forceIso7500Rev3ReferenceCase.ts:181`)
  and the header of `forceIso7500WorkbookPrinted.ts` (:10) name `docs/PHASE_78_WORKBOOK_VALUES.md`, now
  `docs/completed/PHASE_78_WORKBOOK_VALUES.md`. The sourceNote becomes dossier evidence: fix it in the phase that first
  stores the case. Same kind of stale path, older: the header of `forceIso7500Excel.ts` names
  `docs/PHASE_49I_EXCEL_VALUES.md` (now in `docs/completed/`).
- **Refusal missing:** a direction whose input rows are an empty list is not refused (Commit would skip it with
  "no calibration point entered", `calibrationRecordService.ts:534-537`). Add the refusal.
- **Known limit (R9):** the engine repeats Commit's sequence. A phase allowed to edit `calibrationRecordService.ts` can
  export Commit's per-direction step and let the engine call it. Test A5 cannot see a change inside
  `evaluateDirectionsForCommit`.
- **Printed check vs. the certificate (for R5):** the record table on a PDF uses its own element number format first
  (`excelFixedText` / `excelSignificantText`, `pdf-renderers/renderRecordTable.ts:335-350`) and falls back to
  `formatColumnValueForDisplay` (:352) only without one. `scripts/createForceCertificatePdfTemplate.ts` sets none
  (planner grep 2026-11-11). Whether the LIVE certificate template in Firestore has element formats is unknown. So the
  240 printed strings prove the record screen's text, and the certificate's only where no element format is set.
- **Engine scope (planner choices kept):** templates with directions only; refuses `recordStandards` (Crosshead Speed,
  `fixtures/crossheadE2658Template.ts:257`) and report blocks of kind 'table'.
- Still unknown: which Force template version is published in Firestore today (the case ran on the fixture, version 0).
- `src/services/forceUnits.ts` (uncommitted change) is in the engine's import tree; the evidence ran on the working tree.

## Facts read by planner (2026-11-11) — re-check before relying on them
- Commit path for a template with directions: `evaluateDirectionsForCommit` `src/services/calibrationRecordService.ts:457`
  (not exported) — `effectiveDirectionUuc` :503, `environmentToEnvMap` :504-515, rows that hold data :529-531,
  `evaluateMockup` :541-553 with DIR_NAME / DIR_UNIT / UUC_UNIT / REMARK. The live screen (`recalculateRecord`
  `recordRecalculation.ts:52`) calls the same two functions (:84, :92).
- A text block is `evaluateMockup(...).texts[id].text`, frozen at commit (`calibrationRecordService.ts:438`). A summary
  field reaches a PDF only through a text block.
- Trace exists: `src/modules/recorder/formula/trace.ts` (`traceExpression` :888), `src/services/recordCalculationTrace.ts`
  (`traceRecord` :1161), `src/modules/recorder/components/CalculationTraceModal.tsx`. Not yet linked to a reference case.
- Tier 1 exists: `scripts/writePlatformValidationReport.ts`; latest report
  `docs/validation-reports/platform-validation-local-2026-11-09T10-23-06-202Z-4cf4cb45941e.md`.
- Types: `RecorderTemplate` `src/types/index.ts:1165`, `RecorderTemplateVersion` :1257, `CalibrationRecord` :1383.
- No `recorderTemplateValidations` collection or rule exists yet (search of 2026-11-11).

## Repo state (2026-11-11, after Phase 78)
- Branch `feature/trace-ui` at 4cf4cb4. 19 modified tracked files, 2 deleted (`docs/CROSSHEAD_E2658_SPEC.md`,
  `docs/SERIAL_BRACKET_FIX_GUIDE.md`: the owner moved them to `docs/completed/` himself, confirmed 2026-11-11), and many
  untracked files: Phases 71-78, not committed.
- Worktree `.claude/worktrees/phase-75-email-code-login-5aad3b` (branch `claude/phase-75-email-code-login-5aad3b`,
  0a77e73) exists, untouched. It shows "prunable" ONLY from the Cowork Linux mount; on Windows it is not
  (`docs/completed/PHASE_77_RESULT.md` section 6.1, and the Phase 78 pre-work). Do not prune.
- Phase 78 pre-work: no dev server was running (port 5173 empty); nothing runs from `LIMS-New-Backup`.
- Phase 77 (work entry page) closed 2026-11-11.
- Phase 73B prompt and RESULT are now in `docs/completed/` only (none left in `docs/`, checked 2026-11-11); moved by
  the owner. Their closure is recorded nowhere else in this file.
- `LIMS-Note.txt` at the project root is untracked and holds what look like passwords in plain text. Owner to decide.
