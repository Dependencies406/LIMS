# Phase 73A — RESULT: Express customers imported into LIMS (production write)

Date: 2026-11-06. Firestore project `scs-lims`. Nothing was committed. No file under src/, scripts/,
package.json or firestore.rules was touched; no dependency was added and no test was changed. The only
new repo file is this one. All scripts, the plan, the backup and the logs are in the session scratchpad.

**Outcome:** every Task 1 check passed (268 / 38 / 19). 268 customers were created (CM-26048 … CM-26315),
38 existing customers had empty Office Phone / Tax ID filled, and the read-back matched the plan exactly.

## Pre-work
- `git branch`: `feature/trace-ui` (as expected).
- `git worktree list`: one worktree, `C:/Users/seela/Desktop/LIMS-New`, at `4cf4cb4 [feature/trace-ui]`.
- `git status`: the 5 Phase 71/72 modified files (CustomerModal.tsx, CustomerCardView.tsx,
  CustomerDetailPage.tsx, customerService.ts, types/index.ts) and 13 untracked docs/tests/backup files —
  the same set as at the start of this phase. Nothing new under src/.
- node processes: only the PDF MCP server (PIDs 21872, 30748, 41088, all `@modelcontextprotocol/server-pdf`).
  **No dev server was running.** Nothing runs from `LIMS-New-Backup`.
- Key file `D:\key\scs-lims-firebase-adminsdk-fbsvc-9b6e71e247.json`: exists.
- Tools: Python 3.13.14 + openpyxl 3.1.5 (spreadsheets); firebase-admin 14.3.0 from the project's node_modules.

## Task 1 — Gate (no writes)
The read script (`read_firestore.cjs`) was grepped for
`\.(set|update|add|delete|create|batch|runTransaction|bulkWriter|recursiveDelete)\(` before each run: **no match**.
It makes two `.get()` calls: `customers` and `system/customerIdSettings`.

Normalisation of every written text: U+00A0 → space (227 Express cells contained it), runs of spaces/tabs
collapsed, trimmed. The col I placeholder `(blank)` was read as an empty value.

| Check | Result |
|---|---|
| a. Counts | **268 CREATE, 38 UPDATE, 19 Skip, total 325**; no other col K value — PASS |
| b. Every `CM-xxxxx` target exists | 38 / 38 exist, none repeated — PASS |
| c. Empty fields of UPDATE targets | 38 of 38 docs have ≥1 field to write; officePhone 38, taxId 36 (see list below) — PASS |
| d. CREATE names unique, none equals a LIMS name | 0 duplicates, 0 equal to LIMS, 0 empty (case-insensitive, normalised) — PASS |
| e. Every non-blank taxId is 13 digits | 0 bad — PASS |
| f. Settings | prefix `CM`, currentYear 2026, **currentSequence 48**; numbers CM-26048 … CM-26315, none taken — PASS |
| g. Email exception / no contact | email only on ส-0016, ส-0018; 0 contact values — PASS |

Before the write: 50 customers in `customers`.

Notes found while building the plan (all inside the prompt's rules; nothing was changed to work around them):
- **Blank address (2 rows):** ว-0005 and ส-0019 have an empty Express address and `address → (blank)` in col I,
  so they were created with address `''`. Before this import every LIMS customer had an address.
- **Blank Office Phone (36 rows)** and **blank Tax ID (19 rows, incl. ม-0004 and ส-0009 by ruling)** among the creates.
- **C-0009:** Express โทร. holds `Samutprakarn Thailand` (an address fragment). Imported as written, per the
  no-clean-up rule.
- **Group 4, 4 rows (ค-0004, จ-0003, ม-0012, ศ-0005):** col I starts with an `If CM-xxxxx:` line and then the
  `If kept as new:` line. The record lines still follow `If kept as new:`, so the plan is unaffected.
- **Same Tax ID in a new and an updated customer:** e.g. ม-0012 (created) and CM-25009 (filled from ส-0004) both
  carry 0994000580860. This follows the owner's col K decisions.

Five sample CREATE records:

| Express | LIMS no. | name | address | officePhone | email | taxId |
|---|---|---|---|---|---|---|
| P-0001 | CM-26048 | PTT Global Chemical Public Company Limited | 555/1 Energy Complex,Building A,14th-18th Floor Vibhavadi Rangsit Rd,Chatuchak,Chatuchak, Bangkok Thailand 10900 | 02-265-8400,Fax: 02-265-8500 |  | 0107554000267 |
| ก-0002 | CM-26049 | GRAND SIAM COMPOSITES CO., LTD. (Branch 00002) | 88/7 ถนนทางหลวงระยอง-3191 ต.มาบตาพุด อ.เมืองระยอง จ.ระยอง 21150 | 038-684-241 ต่อ213,โทรสาร 038-684-255 |  | 0105539025015 |
| ส-0018 | CM-26256 | Office of the Cane and Sugar Board | 75/6 ถ. พระรามที่ ๖ แขวงทุ่งพญาไท เขตราชเทวี กรุงเทพมหานคร 10400 | โทรศัพท์: 0 2430 6810 แฟกส์: 0 2354 3445 | webmaster@ocsb.go.th | 0994000132115 |
| ม-0004 | CM-26216 | Suranaree University of Technology | 111 University Avenue, Muang District Nakhon Ratchasima Thailand 30000 | 044-224-107-12 แฟกซ์ 044-224-105 |  | (blank) |
| B-0002 | CM-26059 | BASF (Thai) Limited | 23rd Floor Emporium Tower 622 Sukhumvit24 Road Klongton, Klongtoey Bangkok Thailand 10110 | 02-624-1999 Acc, 02-624-1823 Fax:02-664-9266 |  | 0105509004737 |

All five have contact `''` and phone `''`. The full plan is `plan.json` in the scratchpad.

## Task 2 — Backup and write
- **Backup of the 38 UPDATE targets (and the settings doc):** `C:\Users\seela\AppData\Local\Temp\claude\d957671e014b068b\0a9821fe-a0d8-49d2-bd07-213af0bdc960\scratchpad\backup_update_targets_2026-11-06T02-29-40-803Z.json`
- Pre-flight inside the write script: currentSequence 48 and 50 customers — same as the plan.
- CREATE: one transaction per customer (`maxAttempts: 1`, no retries): read settings, id = `CM-26` + sequence,
  checked equal to the planned number, read `customers/<id>` (must not exist), `create` with
  name, contact, address, email, phone, officePhone, taxId, createdAt/updatedAt = serverTimestamp,
  then `currentSequence + 1`. **268 created, 0 failed.** First **CM-26048**, last **CM-26315**.
- UPDATE: one transaction per target, emptiness re-checked inside. **38 updated, 0 failed.**
- **Fields skipped in Task 2.3: none.**
- Run: 2026-11-06 02:29:40Z (pre-flight) → 02:40:13Z (done). Log: `write_log.jsonl` in the scratchpad.

## Task 3 — Read-back (`.get()` only)
| Check | Result |
|---|---|
| customers count = before + 268 | 50 → **318** — PASS |
| Each created doc equals its plan record | **268 / 268** (exact field set + values, timestamps present) — PASS |
| Each updated doc differs from backup only in planned fields + updatedAt | **38 / 38** — PASS |
| Settings currentSequence = before + 268 | 48 → **316**; other settings fields unchanged — PASS |
| The other 12 pre-existing customers | unchanged — PASS |

Spot checks from "Done when" (from the read-back data):
- B-0002 → CM-26059: Office Phone `02-624-1999 Acc, 02-624-1823 Fax:02-664-9266`, Contact blank.
- ม-0004 → CM-26216: Tax ID blank.
- ส-0018 → CM-26256: Email `webmaster@ocsb.go.th`.
- CM-25002 (from A-0001): Office Phone `038-927-700`, Tax ID `0205542003654`; name unchanged
  (`ADIENT & SUMMIT CORPORATION COMPANY LIMITED`).

The app itself was not opened; the owner's screen check (Customers page +268, Settings "Next" CM-26316) is pending.

## UPDATE docs and fields written
| Express | LIMS no. | LIMS name | officePhone written | taxId written |
|---|---|---|---|---|
| A-0001 | CM-25002 | ADIENT & SUMMIT CORPORATION COMPANY LIMITED | 038-927-700 | 0205542003654 |
| A-0003 | CM-26042 | A TECH TEXTILE COMPANY LIMITED | 061-165-6963,02-291-2806 | 0105559008167 |
| A-0006 | CM-26045 | Avient Colorants(Thailand) Ltd | 02-109-8400 ,Fax : 038-939-500 | 0105529041972 |
| B-0003 | CM-26023 | BADER (ASIA) COMPANY LIMITED | 038-682-901,Fax.038-682-910 | 0105537082160 |
| B-0004 | CM-26029 | BST Specialty Company Limited | 038-698-698, Fax 038-698-689 | 0105553153874 |
| B-0005 | CM-26032 | Bader International GmbH | 02-701-4194 Fax.02-701-4194 | 0993000052951 |
| B-0010 | CM-26046 | BMW MANUFACTURING (THAILAND) COMPANY LIMITED | 038-640000 | 0105541066033 |
| C-0001 | CM-25003 | COVESTRO (THAILAND) COMPANY LIMITED (MAP TA PHUT SITE) | 02-029-9000,02-029-9227 | 0105558010036 |
| C-0003 | CM-26012 | CARDINAL HEALTH 222 (THAILAND) LIMITED | 038-640-100,Fax: 038-650-004 | 0105541063310 |
| C-0004 | CM-26034 | Continental Tyres (Thailand) Company Limited (730720) | 033-103-017,033-103-054 | 0105552039776 |
| C-0006 | CM-26028 | CCL Lable (Thai) Ltd. (Branch No.0003) | 038-571-381, Fax:038-571-384 | 0245579000498 |
| C-0008 | CM-26039 | Cyklop Strap Company Limited | 02-709-3800,แฟกซ์02-709-3815 | 0115554010341 |
| H-0002 | CM-26002 | Huhtamaki (Thailand) Limited | 034-430-000 Fax : 034-403-084 | 0745540000840 |
| I-0001 | CM-26015 | Interhides Public Company Limited | 02-028-9728-37 ต่อ 321 | 0107548000595 |
| N-0001 | CM-26001 | NIPRO (THAILAND) CORPORATION LIMITED | 035-201618-20,Fax: 035-201627 | 0105531023544 |
| P-0002 | CM-26026 | PANDORA PRODUCTION COMPANY LIMITED | 02-728-7200 Fax.02-728-7272 | 0105546056991 |
| S-0006 | CM-26035 | SHPP (THAILAND) COMPANY LIMITED | 038-673-700,038-673-731 แฟกซ์-038-955-244 | 0105542010830 |
| T-0012 | CM-26021 | Thaimed Hightech Co.,LTD | 037-625-300-3 EXT 2007 FAX.:037-625-304 | 0105555144821 |
| ก-0001 | CM-26043 | Department of Science Service | 02-201-7000 Fax:02-201-7384 | — (Express blank) |
| ก-0007 | CM-25005 | GRAND SIAM COMPOSITES COMPANY LIMITED | 038-684-241-5 | 0105539025015 |
| ซ-0005 | CM-26040 | Sika (Thailand) Limited | 038-109-500 แฟกซ์ 038-214-286 | 0205562046944 |
| ท-0002 | CM-26022 | TPI POLENE PUBLIC COMPANY LIMITED | 02-213-1039 Fax:02-213-1038 | 0107537000564 |
| ท-0005 | CM-26033 | THAI POLYCARBONATE COMPANY LIMITED | 02-261-9260 FAX: 02-261-9274 | 0105539051679 |
| ท-0018 | CM-26020 | Thai Rubber Latex Group Public Company Limited | 02-033-2333,038-168-529-34 | 0107536000137 |
| ม-0003 | CM-26018 | King Mongkut’s University of Technology Thonburi | 02-470-9023 แฟกซ์ 02-427-8787 การเงิน โทร 02-470-8130 | 0994000160097 |
| ม-0009 | CM-26010 | Mae Fah Luang University | 053-916-043 ,053-916-000 | — (Express blank) |
| ย-0002 | CM-26003 | UNITED FABRIC COMPANY LIMITED | 02-9226611 Fax: 02-5713133 | 0105531023561 |
| ย-0003 | CM-26031 | Union Pionner Public Company Limited | 02-517-0105-8 Fax: 02-517-9056 | 0107537001013 |
| ว-0001 | CM-26013 | WHITE CLOUD COMPANY LIMITED | 032-240-315 Fax.032-240-312 แฟกซ์ 032-206-180 | 0105539046594 |
| ส-0001 | CM-26041 | SIAM FIBRE CEMENT GROUP COMPANY LIMITED | 065-940-8496,083-615-2373 | 0105540018426 |
| ส-0002 | CM-26037 | MATERIAL PROPERTIES ANALYSIS AND EVELOPMENT CENTRE (MPAD) | 02-577-9000 ต่อ9312 02-577-9312 Fax:02-577-9324 | 0994000165617 |
| ส-0010 | CM-26011 | METALLURGY AND MATERIALS SCIENCE RESEARCH INSTITUTE | 02-218-4211 แฟกซ์ 02-611-7586 | 0994000165048 |
| อ-0006 | CM-26016 | ECCO (Thailand) Company Limited | 035-958560 Fax.035-958561 | 0105536121293 |
| อ-0013 | CM-25001 | IRPC PUBLIC COMPANY LIMITED (QC 1) | 038- 611-333,038- 612812-3 | 0107537002567 |
| I-0004 | CM-25004 | INEOS STYROLUTION (THAILAND) COMPANY LIMITED | 038-910-933,Fax038-910-984 | 0215547000670 |
| S-0004 | CM-26019 | SGF(Thailand) Co.,Ltd | 063-393-0664 | 0105560000042 |
| ศ-0001 | CM-26024 | Rubber Technology Research Centre (RTEC) | 02 441-0511, แฟกซ์ 02-441-9378 | 0994000158378 |
| ส-0004 | CM-25009 | Scientific Instrument Center - Prince of Songkla University | 084-407-1732,074-286-905-7 แฟกซ์ 074-212-813 | 0994000580860 |

## CREATE rows: Express code → LIMS number → name (268)
| # | Express | LIMS no. | Name |
|---|---|---|---|
| 1 | P-0001 | CM-26048 | PTT Global Chemical Public Company Limited |
| 2 | ก-0002 | CM-26049 | GRAND SIAM COMPOSITES CO., LTD. (Branch 00002) |
| 3 | ค-0006 | CM-26050 | โครงการวิจัยเพื่อการพัฒนามาตรฐานผลิตภัณฑ์ยางไทยปี2 |
| 4 | A-0002 | CM-26051 | Ampacet (Thailand) Co.,Ltd |
| 5 | A-0004 | CM-26052 | Abatek(Asia)Public Company |
| 6 | A-0005 | CM-26053 | ANITA(THAILAND)CO.,LTD. |
| 7 | A-0007 | CM-26054 | Asia Naing Enterprise Ltd. |
| 8 | A-0009 | CM-26055 | บริษัท ASIA DRINK CO.,LTD |
| 9 | A-0011 | CM-26056 | ASAHIKASEI PLASTICS (THAILAND) CO.,LTD |
| 10 | A-A001 | CM-26057 | ATOS Engineering |
| 11 | B-0001 | CM-26058 | Bangkok Synthetics Co.,Ltd |
| 12 | B-0002 | CM-26059 | BASF (Thai) Limited |
| 13 | B-0006 | CM-26060 | BRILLANT ALLIANCE THAI GLOBAL LIMITED |
| 14 | B-0007 | CM-26061 | BODY FASHION(THAILAND)LTD. |
| 15 | B-0008 | CM-26062 | Bangkok Mitsubishi UFJ Lease Co.,Ltd. |
| 16 | B-0009 | CM-26063 | Bosch Automotive (Thailand) Co.,Ltd |
| 17 | B-0011 | CM-26064 | BOSTIK (THAILAND) CO.,LTD |
| 18 | B-0012 | CM-26065 | Basell Advanced Polyolefins (Thailand) Co.,Ltd. |
| 19 | C-0005 | CM-26066 | Celestica (Thailand) Limited |
| 20 | C-0007 | CM-26067 | Clariant (Thailand) Ltd. |
| 21 | C-0009 | CM-26068 | CHIAO PAO METAL CO.,LTD |
| 22 | C-0010 | CM-26069 | CALIBRATION LABORATORY CO.,LTD |
| 23 | C-0011 | CM-26070 | CHROMALLY(THAILAND)LTD |
| 24 | C-0012 | CM-26071 | Chip Mong Insee Cement Corporation |
| 25 | C-0014 | CM-26072 | Chemscience Solutions Co.,Ltd. |
| 26 | D-0001 | CM-26073 | DTS Draexlmaier Automotive Systems (Thailand) Co.,Ltd |
| 27 | D-0002 | CM-26074 | DOW CHEMICAL THAILAND LIMITED |
| 28 | D-0003 | CM-26075 | DEALS GROUP 2014 Ltd.Part. |
| 29 | D-0005 | CM-26076 | DELTA UPSILON LABORATORY COMPANY LIMITED |
| 30 | E-0001 | CM-26077 | EPES CARBIDE (THAILAND) CO.,LTD |
| 31 | E-0002 | CM-26078 | ELECTROVAC (THAILAND) CO.,LTD |
| 32 | E-0003 | CM-26079 | EMERSON ELECTRIC(THAILAND)LTD. |
| 33 | G-0001 | CM-26080 | GJ Steel Public Company Limited |
| 34 | G-0003 | CM-26081 | Greiner Bio-One (Thailand) Limited |
| 35 | G-0004 | CM-26082 | GC Polyols Company Limited |
| 36 | G-0005 | CM-26083 | GOODYEAR (THAILAND) PUBLIC COMPANY LIMITED |
| 37 | G-0006 | CM-26084 | GKN DRIVELINE(THAILAND)LTD |
| 38 | G-0007 | CM-26085 | Geoplast Co.,Ltd |
| 39 | H-0003 | CM-26086 | HBI MANUFACTURING(THAILAND)LTD. |
| 40 | H-0004 | CM-26087 | HENG RUAY DEE MACHINERY COMPANY LIMITED |
| 41 | H-0005 | CM-26088 | Heidelberg Graphics (Thailand) Limited |
| 42 | H-0006 | CM-26089 | HANON SYSTEMS(THAILAND) CO.,LTD. |
| 43 | I-0002 | CM-26090 | INSPIRE SCIENTIFIC CO.,LTD |
| 44 | I-0003 | CM-26091 | INTERNATIONAL RUBBER PARTS COMPANY LIMITED |
| 45 | I-0005 | CM-26092 | IWCT CO.,LTD |
| 46 | I-0006 | CM-26093 | INOUE RUBBER(THAILAND)PUBLICCOMPANYLIMITED |
| 47 | I-0007 | CM-26094 | INOAC(THAILAND)CO.,LTD |
| 48 | I-0008 | CM-26095 | Infineon Tachnologies Manufacturing(Thailand) Ltd. |
| 49 | J-0001 | CM-26096 | JINPAO PRECISION INDUSTRY CO.,LTD. |
| 50 | K-0001 | CM-26097 | Kloeckner Pentaplast (Thailand) Ltd. |
| 51 | K-0002 | CM-26098 | Knauf Gypsum(Thailand)Limited. |
| 52 | K-0003 | CM-26099 | KHAMMOUANE CEMENT CO.,LTD |
| 53 | L-0001 | CM-26100 | Leistritz (Thailand) Ltd. |
| 54 | L-0002 | CM-26101 | LONG SON PETROCHEMICALS CO.,LTD |
| 55 | L-0004 | CM-26102 | Lenzing (Thailand) co.,Ltd. |
| 56 | M-0001 | CM-26103 | MONDI BANGKOK CO.,LTD |
| 57 | M-0003 | CM-26104 | MUBEA SOMBOON AUTOMOTIVE CO.,LTD |
| 58 | M-0004 | CM-26105 | Michelin Siam Co.,Ltd |
| 59 | M-0005 | CM-26106 | MATRIX POLYMERS THAI CO.,LTD. |
| 60 | M-0006 | CM-26107 | MAGOTTEAUX CO.,LTD |
| 61 | M-0007 | CM-26108 | Mitoyo Rubber(Thailand)Co.,Ltd |
| 62 | M-0008 | CM-26109 | Mondi TSP Co.,Ltd |
| 63 | M-0009 | CM-26110 | M & K BANGKOK CO.,LTD |
| 64 | M-0011 | CM-26111 | MAXI POWER PLUS COMPANY LIMITED |
| 65 | M-0012 | CM-26112 | MIEN TRUNG CEMENT ONE MEMBER COMPANY LIMITED |
| 66 | M-0013 | CM-26113 | Meyer Seals Asia Ltd. |
| 67 | P-0003 | CM-26114 | PERFECT DIDACTIC CO.,LTD |
| 68 | P-0004 | CM-26115 | Pioneer Elastic(Thailand)Co.,Ltd. |
| 69 | P-0005 | CM-26116 | ParexGroup Company Limited |
| 70 | P-0007 | CM-26117 | POSCO-THAINOX PUBLIC COMPANY LIMITED |
| 71 | P-0008 | CM-26118 | POWERTECH ENERGY SOLUTIONS COMPANY LIMITED |
| 72 | R-0001 | CM-26119 | Robert Bosch Automotive Technologies(Thailand)Co.,Ltd. |
| 73 | R-0002 | CM-26120 | RIKEN(THAILAND)CO.,LTD |
| 74 | R-0003 | CM-26121 | Rothenburg Co.,Ltd |
| 75 | R-0004 | CM-26122 | REHAU LTD. |
| 76 | S-0002 | CM-26123 | STP Advance Products Co.,Ltd |
| 77 | S-0003 | CM-26124 | Salee Colour Public Company Limited |
| 78 | S-0005 | CM-26125 | SEFAR (THAILAND) CO.,LTD |
| 79 | S-0007 | CM-26126 | SCG (Thailand)Co.,Ltd |
| 80 | S-0008 | CM-26127 | SHIBAURA MACHINE(THAILAND)CO.,LTD |
| 81 | S-0009 | CM-26128 | SIAM KEEPER MANUFACTURING CO.,LTD |
| 82 | S-0010 | CM-26129 | Shin-Etsu Silicones(Thailand)Ltd |
| 83 | S-0014 | CM-26130 | SCHNEIDER (THAILAND) LIMITED |
| 84 | S-0017 | CM-26131 | Song Gianh Cement Joint Stock Company |
| 85 | T-0001 | CM-26132 | THAI SUMMIT MITSUBA ELECTRIC MANUFACTURING CO.,LTD |
| 86 | T-0002 | CM-26133 | TOTAL INNOLOGY CO.,LTD |
| 87 | T-0003 | CM-26134 | THAI TAKEDA LACE CO.,LTD |
| 88 | T-0004 | CM-26135 | THAIMED BABY PRODUCTS CO.,LTD |
| 89 | T-0005 | CM-26136 | TPN FlexPak Co.,Ltd |
| 90 | T-0007 | CM-26137 | Tetra Pak(Thailand)Limited |
| 91 | T-0008 | CM-26138 | THE SIAM INDUSTRIAL WIRE COMPANY LIMITED |
| 92 | T-0010 | CM-26139 | TAE YOUNG POLY TECH CO.,LTD |
| 93 | T-0011 | CM-26140 | TRW Steering and Suspension Co.,Ltd. |
| 94 | T-0013 | CM-26141 | THAI BENKAN COMPANY LIMITED |
| 95 | T-0014 | CM-26142 | THAI SUMMIT HARNESS PUBLIC COMPANY LIMITED |
| 96 | T-0015 | CM-26143 | TOYOTA GOSEI RUBBER (THAILAND) CO., LTD. |
| 97 | T-0016 | CM-26144 | Thai Toray Synthetics Co.,Ltd |
| 98 | U-0001 | CM-26145 | UBE TECHNICAL CENTER (ASIA) LIMITED |
| 99 | U-0002 | CM-26146 | UNIQUE POLYMER COMPANY LIMITED |
| 100 | U-0003 | CM-26147 | UNIPRO MANUFACTURING CO.,LTD. |
| 101 | U-0004 | CM-26148 | UBE Chemicals (Asia) Public Company Limited |
| 102 | V-0001 | CM-26149 | Vitesco Technologies (Thailand) Co.,Ltd |
| 103 | V-0002 | CM-26150 | Vibracoustic (Thailand) Limited |
| 104 | V-0003 | CM-26151 | Valmet Co.,Ltd(Head Office) |
| 105 | V-0006 | CM-26152 | Visy Packaging (Thailand) Limited |
| 106 | V-0007 | CM-26153 | VSL (THAILAND) CO.,LTD |
| 107 | W-0001 | CM-26154 | WALTON HI-TECH INDUSTRIES LTD |
| 108 | X-0001 | CM-26155 | Xaloy Asia(Thailand)Limited |
| 109 | X-0002 | CM-26156 | XING DA STEEL CORD (THAILAND) CO.,LTD. |
| 110 | Y-0001 | CM-26157 | Yanfeng (Thailand) Co.,Ltd. |
| 111 | Y-0002 | CM-26158 | YETI PRODUCTS (THAILAND) LIMITED |
| 112 | Z-0001 | CM-26159 | ZF Lemforder(Thailand)Co.,Ltd. |
| 113 | Z-Z001 | CM-26160 | ZWICKROELL PTE LTD. |
| 114 | ก-0004 | CM-26161 | GAMMACO (THAILAND) CO., LTD. |
| 115 | ก-0005 | CM-26162 | Electricity Generating Authority of Thailand |
| 116 | ก-0006 | CM-26163 | กรมพลาธิการทหารอากาศ |
| 117 | ค-0001 | CM-26164 | บริษัท แค็ปปิตอล ทรีคอท จำกัด |
| 118 | ค-00015 | CM-26165 | Faculty of Science and Technology, Thammasat University |
| 119 | ค-0002 | CM-26166 | K N D COMPANY LIMITED |
| 120 | ค-0003 | CM-26167 | CHEMICAL INNOVATION COMPANY LIMITED |
| 121 | ค-0005 | CM-26168 | Faculty of Pharmacy, Silpakorn University (Sanam Chandra Palace Campus) |
| 122 | ค-0010 | CM-26169 | Faculty of Science and Technology Prince of Songkla University, Pattani Campus |
| 123 | ค-0011 | CM-26170 | Faculty of Science, Naresuan University |
| 124 | ค-0013 | CM-26171 | Faculty of Dentistry, Chulalongkorn University |
| 125 | จ-0001 | CM-26172 | JORAKAY CORPORATION CO., LTD. |
| 126 | จ-0002 | CM-26173 | CHANKASEM INTERNATIONAL CO., LTD. |
| 127 | จ-0004 | CM-26174 | GEEFIN RUBBER TECH CO., LTD. |
| 128 | ช-0002 | CM-26175 | JALAPRATHAN CEMENT PUBLIC COMPANY LIMITED |
| 129 | ช-0003 | CM-26176 | SCHUNK CARBON TECHNOLOGY COMPANY LIMITED |
| 130 | ซ-0001 | CM-26177 | SEKAI COLOR COMPANY LIMITED. |
| 131 | ซ-0002 | CM-26178 | CS RUBBER INDUSTRY COMPANY LIMITED |
| 132 | ซ-0003 | CM-26179 | SABINA FAREAST COMPANY LIMITED |
| 133 | ซ-0004 | CM-26180 | SEJIN TUBE TECH (THAILAND) COMPANY LIMITED |
| 134 | ซ-0007 | CM-26181 | CPPC POLY MATERIAL CO., LTD. |
| 135 | ซ-0008 | CM-26182 | SABINA PUBLIC COMPANY LIMITED |
| 136 | ซ-0009 | CM-26183 | CNP PLASTIC INDUSTRIES CO.,LTD. |
| 137 | ณ-0001 | CM-26184 | NA. WANGKAEW COMPANY LIMITED |
| 138 | ท-0001 | CM-26185 | THAI POLYACETAL CO., LTD. |
| 139 | ท-0003 | CM-26186 | THAI TAFFETA COMPANY LIMITED |
| 140 | ท-0004 | CM-26187 | THAI POLYETHYLENE COMPANY LIMITED |
| 141 | ท-0006 | CM-26188 | THAI POLYAMIDE CO.,LTD. |
| 142 | ท-0008 | CM-26189 | TIPCO ASPHALT PUBLIC COMPANY LIMITED |
| 143 | ท-0009 | CM-26190 | THAI GOWGAI GROUP |
| 144 | ท-0010 | CM-26191 | THAI BITUMEN COMPANY LIMITED |
| 145 | ท-0012 | CM-26192 | บริษัท โทเทิ่ล อินโนโลยี จำกัด |
| 146 | ท-0013 | CM-26193 | THAI CANE PAPER PUBLIC COMPANY LIMITED |
| 147 | ท-0014 | CM-26194 | THAI WACOAL PUBLIC COMPANY LIMITED |
| 148 | ท-0015 | CM-26195 | THAI SUMMIT AUTOMOTIVE COMPANY LIMITED |
| 149 | ท-0020 | CM-26196 | TENSON CO., LTD. |
| 150 | ท-0021 | CM-26197 | THAI INTERNATIONAL B AND B COMPANY LIMITED |
| 151 | ท-0022 | CM-26198 | TOA MORTAR CO., LTD. |
| 152 | น-0001 | CM-26199 | NEW THAI WHEEL MANUFACTURING COMPANY LIMITED |
| 153 | บ-0001 | CM-26200 | BONA FIDE TRADING COMPANY LIMITED |
| 154 | บ-0002 | CM-26201 | BOUN WNGINEERING CO.,LTD. |
| 155 | ป-0001 | CM-26202 | SIAM CITY CEMENT PUBLIC COMPANY LIMITED |
| 156 | ป-0002 | CM-26203 | THE SIAM CEMENT (TA LUANG) COMPANY LIMITED |
| 157 | ป-0005 | CM-26204 | PACIFIC RUBBER WORKS COMPANY LIMITED |
| 158 | ป-0006 | CM-26205 | THE SIAM CEMENT (LAMPANG) CO., LTD. |
| 159 | ป-0008 | CM-26206 | THE SIAM CEMENT (THUNG SONG) COMPANY LIMITED |
| 160 | พ-0001 | CM-26207 | PENN ASIA COMPANY LIMITED |
| 161 | พ-0002 | CM-26208 | PANASONIC SPT (THAILAND) CO., LTD. |
| 162 | พ-0003 | CM-26209 | POLYMER ASIA ADDITIVE TECHNOLOGY(THAILAND) COMPANY LIMITED |
| 163 | พ-0004 | CM-26210 | P A C CONSTRUCTION COMPANY LIMITED |
| 164 | ฟ-0001 | CM-26211 | FREETEX ELASTIC FABRIC FACTORY CO., LTD. |
| 165 | ฟ-0004 | CM-26212 | THAIPHATANASIN PIPE & FITTING CO.,LTD. |
| 166 | ฟ-0005 | CM-26213 | FAMELINE PRODUCTS CO., LTD. |
| 167 | ภ-0002 | CM-26214 | Department of Materials Science and Engineering Faculty of Engineering and Industrial Technology Silpakorn University |
| 168 | ม-0002 | CM-26215 | MARUAY S T R COMPANY LIMITED |
| 169 | ม-0004 | CM-26216 | Suranaree University of Technology |
| 170 | ม-0005 | CM-26217 | MERICK POLYMERS COMPANY LIMITED |
| 171 | ม-0006 | CM-26218 | MICAP MACHINERIES COMPANY LIMITED |
| 172 | ม-0007 | CM-26219 | Walailak University |
| 173 | ม-0008 | CM-26220 | Rajamangala University of Technology Lanna |
| 174 | ม-0010 | CM-26221 | Thaksin University, Phatthalung Campus |
| 175 | ม-0014 | CM-26222 | MENTEL CO., LTD. |
| 176 | ม-0015 | CM-26223 | King Mongkut's University of Technology North Bangkok |
| 177 | ม-0016 | CM-26224 | MAHLE SERVICES (THAILAND) CO.,LTD. |
| 178 | ม-0017 | CM-26225 | MAHACHAI KRAFT PAPER COMPANY LIMITED |
| 179 | ม-0018 | CM-26226 | Songkhla Rajabhat University |
| 180 | ย-0001 | CM-26227 | UNIQUE PLASTIC INDUSTRY CO., LTD. |
| 181 | ย-0004 | CM-26228 | KNAUF R&D CENTER CO., LTD. |
| 182 | ย-0006 | CM-26229 | UCI FOAMER (THAILAND) COMPANY LIMITED |
| 183 | ย-0008 | CM-26230 | EURO RUBBER CO., LTD. |
| 184 | ร-0001 | CM-26231 | Navaminda Kasatriyadhiraj Royal Thai Air Force Academy |
| 185 | ร-0002 | CM-26232 | RAYCOL ASPHALT CO., LTD. |
| 186 | ร-0003 | CM-26233 | RUEY TAY FIBRE INDUSTRY (THAILAND) CO., LTD. |
| 187 | ล-0001 | CM-26234 | LUCKY STAR WEAVING PLUS COMPANY LIMITED |
| 188 | ล-0002 | CM-26235 | THAI HANSA WELDING ELECTRODES COMPANY LIMITED |
| 189 | ล-0003 | CM-26236 | LUCKY STAR WEAVING CO., LTD. |
| 190 | ล-0004 | CM-26237 | LABOTECH COMPANY LIMITED |
| 191 | ว-0002 | CM-26238 | WATANA BHAND INDUSTRIAL CO., LTD. |
| 192 | ว-0004 | CM-26239 | POLYMER RESEARCH AND DEVELOPMENT COMPANY LIMITED |
| 193 | ว-0005 | CM-26240 | บริษัท วิริยะประกันภัย จำกัด |
| 194 | ว-0006 | CM-26241 | WIIK PUBLIC COMPANY LIMITED |
| 195 | ศ-0002 | CM-26242 | ศูนย์ควบคุมยางฉะเชิงเทรา |
| 196 | ศ-0003 | CM-26243 | ศูนย์ควบคุมยางหนองคาย |
| 197 | ศ-0004 | CM-26244 | MATERIALS RESEARCH CENTER(MILD) CO., LTD. |
| 198 | ศ-0006 | CM-26245 | LPN METALLURGICAL RESEARCH CENTER (THAILAND) CO., LTD. |
| 199 | ส-0003 | CM-26246 | National Institute of Metrology (Thailand) |
| 200 | ส-0005 | CM-26247 | National Science and Technology Development Agency (NSTDA) |
| 201 | ส-0007 | CM-26248 | SAHAVIRIYA STEEL INDUSTRIES PUBLIC COMPANY LIMITED |
| 202 | ส-0008 | CM-26249 | SIAM RESEARCH AND INNOVATION COMPANY LIMITED |
| 203 | ส-0009 | CM-26250 | Pathumwan Institute of Technology |
| 204 | ส-0011 | CM-26251 | SUBSINEE INDUSTRY COMPANY LIMITED |
| 205 | ส-0012 | CM-26252 | SIAM NAVAKAM COMPANY LIMITED |
| 206 | ส-0013 | CM-26253 | Thai Industrial Standards Institute (TISI) |
| 207 | ส-0014 | CM-26254 | สถาบันวิจัยยางหนองคาย |
| 208 | ส-0015 | CM-26255 | STANDARD CABLE COMPANY LIMITED |
| 209 | ส-0018 | CM-26256 | Office of the Cane and Sugar Board |
| 210 | ส-0019 | CM-26257 | สหกรณ์ จ.ตรัง |
| 211 | ส-0020 | CM-26258 | SIAM KRAFT INDUSTRY COMPANY LIMITED |
| 212 | ส-0021 | CM-26259 | สำนักงานทรัพยากรน้ำที่ 10 |
| 213 | ส-0024 | CM-26260 | Geo-Informatics and Space Technology Development Agency |
| 214 | ส-0025 | CM-26261 | Bureau of Radiation and Medical Devices |
| 215 | อ-0001 | CM-26262 | ILIOS COMPANY LIMITED |
| 216 | อ-0002 | CM-26263 | Thailand Automotive Institute |
| 217 | อ-0003 | CM-26264 | Plastics Institute of Thailand |
| 218 | อ-0004 | CM-26265 | AEC INDUSTRIAL SERVICES COMPANY LIMITED |
| 219 | อ-0005 | CM-26266 | INSEE SUPER BLOCK COMPANY LIMITED |
| 220 | อ-0007 | CM-26267 | INDEPENDENT SPEED COMPANY LIMITED |
| 221 | อ-0008 | CM-26268 | IRC(ASIA)RESEARCH COMPANY LIMITED |
| 222 | อ-0009 | CM-26269 | Iron and Steel Institute of Thailand |
| 223 | อ-0010 | CM-26270 | OILES (THAILAND) CO.,LTD. |
| 224 | อ-0011 | CM-26271 | A & P ENGINEERING SOLUTION COMPANY LIMITED |
| 225 | อ-0012 | CM-26272 | S.Y.K. AUTOPART IMPORT-EXPORT CO.,LTD. |
| 226 | อ-0015 | CM-26273 | NS-SIAM UNITED STEEL CO., LTD. |
| 227 | อ-0016 | CM-26274 | S C I ECO SERVICES COMPANY LIMITED |
| 228 | อ-0017 | CM-26275 | ENVIRONMENTAL SYSTEM INTEGRATOR COMPANY LIMITED |
| 229 | อ-0018 | CM-26276 | M.B.J. ENTERPRISE CO., LTD. |
| 230 | อ-0019 | CM-26277 | ALPLA PACKAGING (THAILAND) CO.,LTD. |
| 231 | อ-0020 | CM-26278 | SCG CEMENT COMPANY LIMITED |
| 232 | อ-0021 | CM-26279 | INNO LATEX (THAILAND) LIMITED |
| 233 | อ-0022 | CM-26280 | RPS TECHNOLOGIES COMPANY LIMITED |
| 234 | อ-0023 | CM-26281 | INTRO ENTERPRISE CO., LTD. |
| 235 | อ-0024 | CM-26282 | ASIA TESTING EQUIPMENT CO.,LTD. |
| 236 | อ-0025 | CM-26283 | ACCURATE ASIA CO., LTD. |
| 237 | อ-0026 | CM-26284 | ASIA POLY SACKS CO., LTD. |
| 238 | อ-0027 | CM-26285 | AMPHENOL PHOENIX (THAILAND) CO., LTD. |
| 239 | อ-0028 | CM-26286 | S I K (THAILAND) LTD. |
| 240 | C-0013 | CM-26287 | CARRIER AIR CONDITIONING (THAILAND) CO., LTD. |
| 241 | M-0010 | CM-26288 | Minebea AccessSolutions Thai Ltd. |
| 242 | S-0001 | CM-26289 | Schaeffler Manufacturing (Thailand) Co.,Ltd |
| 243 | S-0011 | CM-26290 | Swarovski Manufacturing(Thailand)Co.,Ltd. |
| 244 | V-0004 | CM-26291 | Vittoria Tyres(Thailand) Co.,Ltd |
| 245 | ก-0003 | CM-26292 | การวิจัยและนวัตกรรมสำหรับผลิตภัณฑ์ เครื่องมือทดสอบคุณภาพ |
| 246 | ค-0004 | CM-26293 | Faculty of Science, Mahidol University |
| 247 | ค-0008 | CM-26294 | Faculty of Engineering and Agro-Industry, Maejo University |
| 248 | ค-0009 | CM-26295 | โครงการพัฒนาวิชาการด้านพอลิเมอร์และวัสดุที่เกี่ยวข้อง |
| 249 | ค-0012 | CM-26296 | Faculty of Sciences and Industrial Technology |
| 250 | ค-0014 | CM-26297 | School of Engineering, King Mongkut's Institute of Technology Ladkrabang |
| 251 | จ-0003 | CM-26298 | Faculty of Engineering, Chulalongkorn University |
| 252 | ช-0001 | CM-26299 | SHIN-ETSU SILICONES (THAILAND) LIMITED |
| 253 | ท-0016 | CM-26300 | TI AUTOMOTIVE (THAILAND) LTD. |
| 254 | ท-0019 | CM-26301 | TESA TAPE (THAILAND) COMPANY LIMITED |
| 255 | ป-0003 | CM-26302 | THE SIAM CEMENT (KAENG KHOI) COMPANY LIMITED (Branch 00001) |
| 256 | ป-0009 | CM-26303 | THE SIAM CEMENT (KAENG KHOI) COMPANY LIMITED (Branch 00003) |
| 257 | ฝ-0001 | CM-26304 | ฝ่ายอุตสาหกรรมยาง การยางแห่งประเทศไทย |
| 258 | ฝ-0002 | CM-26305 | ฝ่ายวิจัยและอุตสาหกรรมยาง การยางแห่งประเทศไทย |
| 259 | พ-0005 | CM-26306 | POLYLAB ENGINEERING COMPANY LIMITED |
| 260 | ฟ-0002 | CM-26307 | FITESACNC COMPANY LIMITED |
| 261 | ภ-0001 | CM-26308 | Department of Materials Science, Faculty of Science, Kasetsart University |
| 262 | ม-0001 | CM-26309 | Maejo University |
| 263 | ม-0012 | CM-26310 | Prince of Songkla University |
| 264 | ม-0013 | CM-26311 | Kasetsart University |
| 265 | ศ-0005 | CM-26312 | Scientific and Technological Research Equipment Centre |
| 266 | ส-0016 | CM-26313 | SAHAVIRIYA PLATE MILL PUBLIC COMPANY LIMITED |
| 267 | ส-0022 | CM-26314 | King Mongkut's Institute of Technology Ladkrabang |
| 268 | อ-0014 | CM-26315 | AGC VINYTHAI PUBLIC COMPANY LIMITED |

## Skipped (19)
J-0002, ค-0007, ส-0017, A-0008, E-0004, H-0001, L-0003, M-0002, P-0006, S-0012, S-0013, S-0015, S-0016, T-0006, T-0009, V-0005, ซ-0006, ท-0017, ว-0003

## Facts in the prompt found wrong
No stated fact was found wrong. Checked: the 325/325 rows and headers of both files; col K counts
(38 / 264 / 4 / 19, targets all different); the 3 rows without a col I record; the two mistyped Tax IDs;
exactly 2 Express rows with an e-mail; 50 customers before; legacy fields on CM-25009/CM-25010;
`createCustomer` at customerService.ts:121 (guard 123-126, fields 129-141); customerIdService.ts:4,
135-144, 151-156; `Customer` at types/index.ts:137. Two wording points, neither changing the plan:
- "In group 4 those lines follow an `If kept as new:` line": true, but in 4 rows an `If CM-xxxxx:` line comes first.
- "For `CM-xxxxx` rows it holds a line `If CM-xxxxx: officePhone → …; taxId → …`": when an Express value is
  blank the line holds only the other field (e.g. ก-0001, ม-0009 have no taxId).
- Not stated in the prompt: col I writes an empty value as `(blank)`; it was imported as `''`.
