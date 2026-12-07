# Pulse machines import series status — opened 2026-12-07

Series: bring customer machines from ZwickRoell Pulse (Dynamics 365, Active Machines) into the LIMS customer
instrument register. Source list read by the planner in the owner's Chrome 2026-12-07: 549 rows; owner cut 14
"Mould" rows and 20 non-machine rows -> docs/PHASE_90_PULSE_MACHINES.csv (515 rows, 232 accounts, 73 without serial).

Owner rulings so far (2026-12-07): read the whole Pulse list once, match by Technical Account name; existing LIMS
values never changed (fill empty only); report first, import after the owner confirms; machines without serial
listed and flagged incomplete; Location empty; mapping P1 (Pulse Machine Name -> Name, Machine Type -> Model) — BUT
see open question 1.

| Phase | Work | State |
|---|---|---|
| 90 | Read-only match report: docs/PHASE_90_PULSE_MATCH_REPORT.xlsx (Accounts 232 / Machines 515) | **CLOSED 2026-12-07** — RESULT verified by planner (counts re-read from the xlsx: A 18 / B 141 / C 73; classes 1:4, 2:19, 3:419, 4:73; flags 5:8, 6:2, 7:2; CSV md5 unchanged f16575b3...; read script .get() only) |
| 90A | Import into customerInstruments (production write) | **DONE 2026-12-07** (Claude Code) — 256 instruments written in one batch (commit 2026-12-07T06:48:20Z), 104 customers; read back 263 = 7 + 256, 0 field differences, old 7 unchanged (data + updateTime). createdBy/updatedBy = `pulse-import-phase-90a` (owner ruling C: the app stores a uid there). Plan with docIds: docs/PHASE_90A_IMPORT_PLAN.csv; RESULT: docs/PHASE_90A_RESULT.md. 4 Others UZ machines left for the owner to add by hand (RESULT 3.1). VERIFIED + CLOSED 2026-12-07 by planner (plan CSV 256 rows all OK, 256 distinct docIds, 104 customers; CSV md5 unchanged) and owner app check (CM-26034: 2 new + 2 old unchanged; CM-26202: 7 new). |

Open questions for the 90A chat (from PHASE_90_RESULT sections 5 and 7):
1. Mapping P1 does not match how the 7 existing instruments were entered: LIMS Name = generic ("Universal Testing
   Machine"), Model = short code (Z010, Z2.5, Z005, LTM10), Type = Pulse Machine Name ("10kN Allround table top",
   "TMZ005/TH2S"); Manufacturer "Zwick/Roell" vs Pulse "ZwickRoell GmbH & Co. KG".
   OWNER 2026-12-07: "ใช่" = imports must follow the existing instruments' pattern (P1 dropped). Still to settle in
   90A with real examples: where the generic Name comes from (Product Group?), Model short code (not in Pulse),
   Manufacturer wording.
2. 73 machines without serial: the app cannot show or edit an instrument with an empty Serial No. (empty key is skipped,
   route is by serialKey). OWNER 2026-12-07: use the Dossier No. as the Serial No. for these 73.
3. Location is empty for 511 rows -> every imported machine shows "Incomplete" (consistent with the Phase 68 ruling).
4. Customer number is the customers document id (customerCode field exists on 1 of 271 docs).
5. Group C (73 accounts, 127 machines) has no LIMS customer; creating customers is out of scope unless the owner says so.

Next step: Phase 90 CLOSED 2026-12-07 (prompt + RESULT moved to docs/completed/, md5 before = after). The xlsx and
CSV stay in docs/ (needed for 90A). Owner fills "Owner decision" in the xlsx, then opens a new chat in this Project and
types "เริ่ม 90A".


Series CLOSED 2026-12-07. Left for the owner by hand: 4 Others UZ machines (PHASE_90A_RESULT 3.1). Group C (73 Pulse accounts / 127 machines with no LIMS customer) not imported — open only if the owner raises it. All PHASE_90* files moved to docs/completed/.
