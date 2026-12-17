# Data & Information Management Module — Glossary (Ubiquitous Language)

Date: 2026-07-30
Status: agreed during design grilling session

These terms are binding. Code, UI labels, Firestore field names, and future docs
should use exactly these words. Where a term replaces sloppier language from the
original draft, the superseded phrasing is noted.

---

## Core entities

**Equipment Type**
A class of instrument (e.g. "Digital Caliper", "Pressure Gauge"). **This is the
same record as the certificate number configuration** — one instrument type, one
certificate series, one Recorder Template, strictly 1:1:1 (ADR-012).

Its Firestore **document id** is the stable key referenced by `Equipment` and
`RecorderTemplate`. Its `name` is a display label and may be renamed freely,
because nothing keys on it.

> **For developers:** the underlying collection is named
> `certificate_number_configs`, and fields called `equipmentTypeId` point at
> documents in it. The mismatch is deliberate — renaming the collection would mean
> copying live certificate counters. See ADR-012.

*Supersedes:* the separate `EquipmentType` entity created by ADR-003 and built in
Phase 1, now retired. *Replaces:* the dead free-text
`CertificateNumberConfig.equipmentType` string, which was never persisted.

**Certificate Number Category** — *do not use.* The old UI wording ("Add
category", "Edit category") for what is now called an Equipment Type. The
laboratory says "equipment type"; the interface should too.

**Recorder Template**
The authored definition of how one Equipment Type is recorded: its sections,
columns, custom functions, round count, and record-number format. Bound 1:1 to
an Equipment Type.
*Not to be confused with:* Spreadsheet Template (TREB document), PDF Report
Template, or the legacy column/formula Template. See ADR-007.

**Recorder Template Version**
An immutable published snapshot of a Recorder Template, including its custom
functions. Records pin to a version, never to a mutable template. This is what
makes a closed record reproducible.

**Record**
One filled-in instance of a Recorder Template, bound to exactly one Item on one
Job. Lives in its own top-level Firestore collection — **not** inline on the job
document. Carries a lifecycle state and a pinned template version.
*Replaces:* "Record Doc" from the draft.

**Item**
One piece of customer equipment on a job — an element of `Job.equipment`. Must
have a stable, non-optional `id` before it can be bound to a Record.
*Note:* the codebase type is named `Equipment`; "Item" is the domain word used
in the UI ("Items tab") and is preferred in conversation to avoid collision with
Equipment Type.

---

**Allocate (a certificate number)**
To consume the next number in an Equipment Type's certificate series and bind it
to a job item. Allocation is **clerical, not an act of authority** (ADR-019 D1):
any signed-in user may allocate. It is distinct from **configuring** a series
(prefix, padding, reset policy), which remains admin-only. Prefer "allocate" over
"generate" — "generate" suggests a number is computed and could be recomputed,
when in fact it is taken from a sequence and cannot be taken twice.

> **For developers:** the UI control is still labelled Generate. That is the
> superseded wording; new code, docs and labels should say Allocate.

**Burned number**
A certificate number that was allocated and will never appear on an issued
certificate — typically because the job was cancelled afterwards. Burned numbers
leave a **gap** in the certificate register. Gaps are accepted (ADR-019 D6) and
must be explainable: the system records which job consumed each number. Burned
numbers are never recycled, following ADR-008's reasoning for record numbers.

**Certificate register**
The ordered sequence of certificate numbers issued for an Equipment Type. An
assessor reads it for duplicates and unexplained gaps; those two failure modes are
what ADR-019's server-side allocation exists to prevent and to explain.

---

## Template structure

**Section**
A named **group of columns** within the single record table — analogous to a
merged header cell spanning several columns in Excel. A section is *not* a
separate table and does *not* have its own row axis.
Carries a `sectionId` used as the first half of a formula variable.

**Column**
One field within a section. Carries a `columnId` used as the second half of a
formula variable. Has a type: `text`, `number` (with decimal places),
`selection` (fixed choice list), or `formula` (computed, read-only).

**Row Axis**
The record has **one** row axis shared by all sections. One row = one
calibration point. Because sections are column groups rather than nested
tables, row-by-row formula evaluation is unambiguous.

**Round**
One repetition of a measurement across the same set of calibration points.
Rounds are represented as **ordinary additional columns**, not as repeated rows
and not as a special repeating-group construct. Three rounds over ten
calibration points is a ten-row table with three reading columns.
*Consequence:* the formula language needs no round syntax. A mean across rounds
is written by naming the three columns explicitly.

**Round Count**
A template-level integer declaring how many rounds the template expects. It
drives **only** the Environment Block. Reading columns remain free-form.
See ADR-006.

**Environment Block**
A built-in, fixed, non-deletable per-round structure holding temperature (deg C)
and relative humidity (%). Exactly `roundCount` entries. Cannot be renamed or
removed by the template author, satisfying the "every template shall have"
requirement.

**Custom Function**
A user-authored, named, single-expression function in Python-like syntax,
stored on the template and evaluated by the interpreter. Form:
`def name(params): return <expression>`. See ADR-001.

**Formula Variable**
A reference of the form `SECTIONID_COLUMNID` resolving to that column's value
**in the current row**. There is no row index and no round index in the syntax.

**Reserved Section**
A section id the template author may not use, because the system generates it:
`ENV` (environmental values, ADR-009) and `SUMMARY` (record-level fields,
ADR-010). These two are the only reserved ids.

**Row Context**
The evaluation context for formula columns. Runs once per row. Sees
`SECTIONID_COLUMNID` for the current row and `ENV_*` broadcast scalars. Cannot
see summary fields or use column aggregates.

**Summary Context**
The evaluation context for summary fields. Runs once per record, after all rows.
Sees `ENV_*`, other `SUMMARY_*` fields, and column aggregates.

**Summary Field**
A record-level computed value (maximum deviation, mean error, pass/fail verdict),
referenced as `SUMMARY_<id>` and bindable into the PDF. Introduced because row
formulas alone could not produce any record-level value. (ADR-010)

**Number Format**
A per-column display setting: `notation` (`fixed` or `scientific`) plus
`decimals`, which means decimal places in fixed mode and mantissa precision in
scientific mode. **Display only** — stored values are always full precision.
(ADR-011)

**Round-on-Display**
The precision policy: values are stored and computed at full precision, and
rounded only when rendered to the grid or the PDF. Formulas and aggregates always
consume unrounded values. (ADR-011)

**Column Aggregate**
A whitelisted function computing across all rows of one column —
`col_mean`, `col_max`, `col_min`, `col_sum`, `col_count`, `col_stdev`. Valid only
in the summary context; the argument must be a bare column reference. These
supply row-spanning computation without admitting loops into the language.

---

## Record lifecycle

**Draft**
Created, editable, carries **no record number**. Not yet part of the quality
record.

**Committed**
Explicitly saved by the technician. A record number is allocated atomically at
this moment. Data becomes immutable.

**Reviewed** / **Approved**
Successive sign-off states, aligning with the existing
`technicalReviewerSignature` on the job types.

**Superseded**
A committed record replaced by a Revision. Retained, never deleted, and linked
to its replacement.

**Revision**
A new Record created to correct a Committed (or later) record. Links back to the
record it supersedes. Corrections never mutate a committed record in place.
See ADR-005.

---

## PDF

**PDF Report Template**
The existing `ReportTemplate` in `src/types/pdfTemplate.ts` — sections of
absolutely-positioned elements. Reused as-is, not replaced.

**Record Table Band**
A new, flowing PDF element that renders a Record's row data as a table with a
dynamic row count, repeated column headers on continuation pages, and measured
height that displaces subsequent elements. The one genuinely new piece of PDF
machinery. See ADR-004.

---

## Validation (ADR-018, ADR-022)

**Calculation Trace**
The recursive record of how one value was produced: its formula, its substituted
expression, its raw result, its displayed result, and — for each input — either
that input's own trace or its provenance. Rendered one line per formula,
expandable. A feature of calibration records (ADR-018 D2, D3); since ADR-022 it is
no longer the Tier 2 evidence.
*Not to be confused with:* the legacy `formulaVerificationService`, which builds
the same shape for the old spreadsheet module against `SpreadsheetModel` and
cannot be pointed at a Record.

**Provenance**
The origin tag carried by every non-computed value in a trace: `entered`,
`reference-standard`, `template-constant`, `environment`, or `record-scalar`.
Provenance is what makes a calculation *checkable* rather than merely visible.

**Template Verification**
The Tier 2 check of one published Recorder Template Version (ADR-022): a blind hand
calculation on mock-up inputs by a Preparer, and a CP Confirmation of every formula
by a different person, the Approver. At most one per version, stored at
`templateVerifications/${templateId}_v${version}`; a Correction is
`templateVerifications/${templateId}_v${version}_c${n}` (n >= 2). Lifecycle: draft →
prepared (signed by the Preparer) → approved (never changes).
*Not to be confused with:* `verifyTemplate()`, a static check (see "Terms
deliberately avoided").

**Preparer**
The holder of the permission `templateVerification.prepare` (a Technician) who does
the hand calculation and the evidence and signs a Template Verification as preparer.
Needs a Position in User Management to sign.

**Approver**
The holder of the permission `templateVerification.approve` (the laboratory manager)
who makes the CP Confirmation and approves a Template Verification. Must not be its
Preparer (enforced by `firestore.rules`); enters no Hand Value.

**Mock-up Input Set**
A set of input values generated by the program for a Template Verification.
Everything in it is mock-up, including the reference standards' data; readings from
real Jobs are not used. The user may edit it; then it is locked. One verification may
use several sets. The ranges they are generated from are kept per template in
`templateVerificationRanges`.

**Step**
One value the template calculates, as the program lists it, in calculation order. A
Step is numeric or text. It is hand calculated one at a time; a Step that calls a
custom function is hand calculated in one Step, the function body included.

**Branch Outcome**
One of the two outcomes of an `if ... else`. The sample covers every formula at least
once and both Branch Outcomes of every `if ... else`; the sub-conditions of `and` /
`or` are not counted. The Preparer cannot sign until every Branch Outcome is covered.

**Hand Value**
The Preparer's own result for a Step. The application's value of the Step is hidden
until the Hand Value is submitted (a procedural control), and the submission is
stored with the server time. A numeric Step needs one calculator photo before the
Preparer signs. Never overwritten: a correction keeps the original and adds the new
value with a reason.

**Acceptance Criterion**
The rule a Template Verification applies to every Step, fixed before any result is
seen: a numeric Step agrees when |app − hand| / |hand| ≤ 1e-8 (about 8 significant
digits), or |app| ≤ 1e-8 when the Hand Value is 0; a text Step agrees when the text is
identical; the calculator shows at least 10 digits. The system stores the conclusion,
"all steps agree" or "do not agree" (ADR-022 D6).

**CP Confirmation**
The Approver's confirmation, formula by formula, that the application's formula is
the one the laboratory's Calibration Procedure (CP) requires, with the CP clause for
every formula and who / when. The display decimals that the template itself sets are confirmed
in the same step; decimals set on the PDF template are not.

**CP Code**
The code and issue of the Calibration Procedure (for example "SCS-CP-01 ..."), typed
once by the Approver; approval needs it. Force SCS-CP-01; Crosshead Displacement
(E2309) SCS-CP-03; Crosshead Speed (E2658) SCS-CP-04.

**Correction (of a Template Verification)**
A new Template Verification that names the approved one it supersedes. Started only by
a holder of `templateVerification.approve`, with a written reason, only for the newest
approved record of a version, and only one open at a time. The earlier record stays in
force until the Correction is approved.
*Not to be confused with:* the correction of a Hand Value, which keeps the original.

**Verification Report**
The report of a Template Verification: an HTML file opened in Chrome and printed or
saved as PDF. Produced at any status, a draft or prepared record clearly marked; an
approved record replaced by a later approved Correction carries a line saying so.
Formula by formula (formula, values put in, application's result, hand result, agree
or not), following LAB-QP-08 clause 3.5.2.2. Anyone who can open the page may produce
it.

**Impact Class**
The class of a difference between the newest published Recorder Template Version and the template copy held by the
newest approved Template Verification: **Cosmetic** (cannot change a calculated value; the earlier verification still
applies), **Structural** (the form of the record; a new verification is recommended and the Quality Manager decides),
or **Computational** (can change a calculated value; a new verification is required). The highest class of all
differences decides. Computed when the Template Verification list opens; not stored (ADR-018 D10 note dated
2026-11-26; ADR-022 D12).

**Re-verification**
The column of the Template Verification list that says whether the newest published version is covered by an approved
Template Verification: Never verified / Up to date / Covered by vN – no change / Covered by vN – cosmetic changes
only / New verification recommended – structural changes since vN / New verification required – calculation changes
since vN. "Show changes (n)" lists the differences. Shown nowhere else; nothing is marked Superseded.
*Not to be confused with:* **Superseded** (a committed calibration record replaced by a Revision).

**Platform Validation Report**
Tier 1 evidence: the retained result of the automated test suite for one deployed
commit — commit SHA, date, suite counts, tool versions, hosting release. Covers the
interpreter, formatting rules, unit conversion, PDF renderer and Firestore rules,
so that Template Verifications need not re-prove them. The Preparer types the
reference of the one that covers the shared formatting code.

**Reported Value**
Any value that appears on the generated certificate. Its exact printed text (number
format, "N/A", "-") is not checked by Template Verification (ADR-022 D11); the shared
formatting code is Tier 1. Branch Outcomes that give "-" or "N/A" are checked, as text
Steps.

**Retired terms (removed 2026-11-25, 80K1; see ADR-022)**

- **Reference Case** — a set of inputs with known-correct expected outputs, used by the Template Validation Record.
- **Template Validation Record** — the old Tier 2 record (Phases 78-80E), replaced by Template Verification; its collection `recorderTemplateValidations` is kept but no longer read by the application.
- **Superseded Template Validation Record** — a Template Validation Record whose template was republished past the version it validated (ADR-018 D8).

---

## Excel Recorder (ADR-023)

**Excel Recorder**
The back-up way of recording a calibration on site when the application cannot be
reached: an Excel file is exported from the record page of one item, filled in on
site, and imported back into the record's Draft. Recording directly in the
application stays the normal method. See ADR-023 and
`QMS_PROCEDURE_EXCEL_RECORDER.md`.

**Excel Recorder file**
The .xlsx file produced by Export Excel for one record (one item). Only its input
cells are unlocked; a hidden sheet carries the export id, the ids of the record,
Job, item and template, the template version, the Draft fingerprint and the cell
map. Not a Recorder Template.

**Export (Excel)** / **export record**
Export Excel saves the Draft, then builds the Excel Recorder file from what was
saved. The export record (`excelExport`) on the Draft holds the latest export only:
export id, time, user, template version, Draft fingerprint and format version.

**Export id**
The unique id of one export, written into the file and into the export record. Only
the file of the latest export can be imported, and an export can be imported only
once.

**Draft fingerprint**
A SHA-256 of the normalised Draft content, stored at export. If the Draft's
fingerprint at import differs, the Draft was changed in the application after the
export and the file is refused.

**Import (Excel)** / **import entry**
Bringing an Excel Recorder file back into the record: the file is checked, and when
accepted and saved it replaces the whole Draft content. Each saved import adds an
import entry (`excelImports`) to the record — export id, who and when, file name,
stored path, SHA-256, size, template version, Performed by, Record Remark and the
Job item changes. Every import is kept.

**Stored original**
The Excel file actually imported, kept in file storage at
`records/{recordId}/excelImports/{SHA-256}` as the laboratory's original
observations. It can never be overwritten or deleted, by anyone. Downloadable from
the record page (Excel imports list).

**Check file** / **Save import**
The two steps of the import screen. Check file reads and checks the file and saves
nothing. Save import stores the original, writes the Draft, the import entry and
the confirmed Job item differences in one transaction.

**Refusal**
The outcome of Check file when the file has any problem: the whole file is refused
and every problem is listed with its sheet, cell and reason. The two code lists —
reading the file and checking it against the application — are in ADR-023 D4.

**Job item difference**
A calibration date, or (template without directions) a UUC resolution or unit,
typed in the file that differs from the Job item. Every difference must be
confirmed, or the whole import is cancelled; a confirmed difference updates the
Job item and is recorded in the Job's log. A blank resolution or unit is "not
typed", not a difference.

**Spare rows**
The 20 blank rows added to each grid of a template that allows adding rows. Blank
rows are dropped at import.

**Performed by**
The input box in the file for the name(s) of who actually did the work, beside the
assigned staff printed from the Job. Required; kept on the import entry and shown on
the record page, not in the Draft content.

**Record Remark**
The single Remark box of a file whose template has no directions. Kept on the
import entry and shown on the record page; not printed on the certificate. A
template with directions uses each direction's own remark instead.

---

## Terms deliberately avoided

| Do not say | Say instead | Why |
|---|---|---|
| "Record Doc" | Record | "Doc" invites confusion with Document Index items and Firestore documents |
| "Template" unqualified | Recorder Template / PDF Report Template / Spreadsheet Template | Four template systems already exist; bare "template" is ambiguous |
| "reading round" as a set of rows | Round (a column) | Settled: rounds are columns, not row groups |
| `equipmentType` (string) | Equipment Type (entity) `equipmentTypeId` | The string field is dead code and always empty |
| "Formula Engine" for the whole stack | Expression Interpreter (evaluates) vs Custom Function (authored unit) | Separates the runtime from the authored artifact |
| "validation" for a syntax check | Static check (`verifyTemplate()`) vs Template Verification (the per-version hand-calculation verification, ADR-022) vs Validation (evidence of correct results) | `verifyTemplate()` proves the template parses; it proves nothing about correctness. A static check is not a Template Verification |
| "Template Validation Record" for the new record | Template Verification | The Template Validation Record was retired on 2026-11-25 (80K1); see ADR-022 |
| "the tool passed" | "All steps agree" (or "do not agree"), the stored conclusion of a Template Verification under its Acceptance Criterion | A pass is meaningless without naming what was checked and the criterion |
| "Excel template" | Excel Recorder file | Bare "template" is ambiguous; the Recorder Template is the LIMS definition the file is exported from |
| "upload" / "sync" for an import | Import | An import is checked and can be refused; nothing is synchronised |
