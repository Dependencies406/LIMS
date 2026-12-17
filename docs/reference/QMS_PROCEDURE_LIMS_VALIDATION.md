# Validation of the Laboratory Information Management System

**Draft procedure for the quality manual — plain language**

Date drafted: 2026-08-25
Supporting technical decisions: `docs/adr/ADR-018-recorder-template-validation.md` (Tier 1 and the Calculation Trace) and `docs/adr/ADR-022-template-verification.md` (Template Verification) Recording on site in an exported Excel file has its own procedure: `QMS_PROCEDURE_EXCEL_RECORDER.md` (ADR-023).

> This is a draft for the Quality Manager to adapt to the laboratory's own document
> numbering, revision control and approval format. The clause mapping and the method
> are the substance; the headings should be replaced with your QMS house style.

---

## 1. Purpose

To describe how the laboratory satisfies itself that its calibration software
produces correct results before that software is used to generate accredited
certificates, and how that satisfaction is recorded.

## 2. Scope

Applies to the laboratory's calibration web application, comprising:

- **The platform** — the calculation engine, number formatting rules, unit
  conversion, certificate rendering and access-control rules that are common to all
  calibrations.
- **Recorder Templates** — the definition of how one type of equipment is recorded:
  its columns, its formulas and its certificate layout. Each type of equipment has
  its own.

Does not apply to: general office software, or to the measurement methods
themselves, which are validated under the laboratory's method validation procedure.

## 3. Requirements addressed

| Clause | Requirement | How this procedure addresses it |
|---|---|---|
| 7.11.2 | The system shall be validated for functionality before introduction; changes shall be authorized, documented and validated before implementation | Sections 5 and 6 |
| 7.11.6 | Calculations and data transfers shall be checked in an appropriate and systematic manner | Sections 5.2 to 5.5 — Template Verification; the transfer to the printed certificate: section 8; the import of an Excel Recorder file: `QMS_PROCEDURE_EXCEL_RECORDER.md` |
| 7.5 | Technical records shall contain sufficient information to enable the calibration to be repeated | Records pin the exact template version used; the trace shows every input and its origin |
| 8.4 | Control of records | Section 7 |
| 8.5 | Risk and opportunity | Section 8 — accepted risks are stated, not hidden |

## 4. Responsibility

A Template Verification (section 5) is done by two people with different roles.

| Who | Does what |
|---|---|
| **Preparer** — a Technician who holds the permission "templateVerification.prepare" and has a Position in User Management | Confirms the sample, and may edit the test data before it is locked (section 5.2); calculates every step by hand, with a calculator photo as evidence (section 5.3); signs as preparer |
| **Approver** — the laboratory manager, who holds the permission "templateVerification.approve" | Confirms, formula by formula, that each formula is the one the Calibration Procedure requires (section 5.4); approves (section 5.5); starts a correction when one is needed (section 5.6). Enters no hand values |
| Quality Manager | Maintains this procedure |

The preparer and the approver may not be the same person. The application enforces
this: it refuses an approval by the person who signed as preparer. The laboratory
therefore needs two people who hold these permissions (section 8).

## 5. Method

### 5.1 Platform validation

Performed automatically whenever a change to the application is released.

The application's automated test suite is executed before any release is permitted
to reach the live system. A release whose tests do not pass **cannot be deployed** —
this is enforced by the system, not by procedure.

Each successful run produces a **Platform Validation Report** recording the date,
the exact version of the software released, the test results and the tool versions
used. This report is retained.

The Platform Validation Report covers the shared calculation and reporting
machinery. **It is not validation of any individual Recorder Template.**

### 5.2 Test data

Every published version of a Recorder Template gets its own **Template
Verification**. The same steps apply to every template:

1. The application lists every value the template calculates, the order in which
   they are calculated, and the branches (each "if ... else").
2. The application proposes a **sample** of steps and the preparer confirms it. The
   sample covers every formula at least once, and both outcomes of every
   "if ... else". The separate parts of an "and" / "or" condition are not counted.
   The preparer cannot sign until every branch outcome is covered.
3. The acceptance criterion (section 5.3) is fixed before any result is seen.
4. The application generates **mock-up input sets**: made-up input values. Everything
   is mock-up, including the data of the reference standards; readings from real
   Jobs are not used. The preparer may edit the sets; they are then locked and do
   not change. One verification may use several sets.

### 5.3 Hand calculation and evidence

The preparer calculates every step of the sample by hand, one step at a time, without
seeing the application's answer:

- The application's value of a step stays hidden until the preparer has submitted
  the hand value of that step. The time of each submission is stored.
- Each step uses the application's values of the earlier steps. Each of those is
  shown only after the preparer has submitted the hand value of that earlier step.
- A step that calls a custom function is calculated by hand in one step, the body
  of the function included.

Keeping the application's value hidden is a procedural control: the screen hides
it (section 8).

**Evidence.** One photo of the calculator for each step. A photo is required for every
numeric step before the preparer can sign; it is optional for a text step. The
calculator must show at least 10 digits. The photos are stored in the application,
with the verification.

**No overwriting.** A submitted hand value is never overwritten. A correction keeps
the original value and adds the new value with a reason.

**Acceptance criterion.** The same for every template:

| Step | Agrees when |
|---|---|
| Number | The difference between the application's value and the hand value, divided by the hand value, is at most 1 × 10⁻⁸ (about 8 significant digits) |
| Number, where the hand value is 0 | The application's value is at most 1 × 10⁻⁸ (ignoring its sign) |
| Text | The two texts are identical |

Basis: NIST StRD log relative error; NPL Software Support for Metrology; GUM 7.2.6.

The application compares each hand value with its own value and shows whether they
agree. It works out and stores the conclusion: "all steps agree" or "do not agree".
A verification may be signed and approved when some steps do not agree; the stored
conclusion then says so.

[To be decided by the laboratory: what is done when a step does not agree — how the
cause is investigated and where that is recorded.]

### 5.4 Formula confirmation against the Calibration Procedure

The hand calculation shows that the application **calculates** each formula
correctly. It does not show that the formula is the **right** one. That is a separate
check, made by the approver:

- Formula by formula, the approver confirms that the application's formula is the
  one the laboratory's Calibration Procedure (CP) requires, and gives the CP clause
  for each formula. The application records who confirmed each one, and when.
- In the same step, the approver confirms the number of decimal places that the
  template itself sets. Decimal places set on the certificate's PDF template are
  **not** confirmed here (section 8).
- The approver types the CP code and issue once (for example "SCS-CP-01 ..."). The
  verification cannot be approved without it.

| Recorder Template | Calibration Procedure |
|---|---|
| Force | SCS-CP-01 |
| Crosshead Displacement (E2309) | SCS-CP-03 |
| Crosshead Speed (E2658) | SCS-CP-04 |

### 5.5 Signatures, approval and report

A Template Verification passes through three states:

| State | What it means |
|---|---|
| Draft | Being prepared. Until the preparer signs, it may be deleted, together with its hand values, confirmations and photos |
| Prepared | Signed by the preparer. The preparer also types the reference of the Platform Validation Report (section 5.1) that covers the shared formatting code |
| Approved | Approved by the approver, who must be a different person. It never changes |

There is no "return to preparer". An approver who finds the work wrong approves it
as it is, and it is then corrected (section 5.6).

**Report.** The application produces a report as an HTML file. The user opens it in
Chrome and prints it, or saves it as PDF. The report:

- can be produced at any state; a draft or prepared verification is clearly marked;
- carries a line saying so when an approved verification has been replaced by a
  later approved correction;
- may be produced by anyone who can open the Template Verification page;
- is set out formula by formula: the formula, the values put in, the application's
  result, the hand result, and whether they agree;
- follows the steps of the laboratory procedure LAB-QP-08 clause 3.5.2.2: test data →
  software result → independent result → comparison → conclusion → signature;
- states that the printed text of the certificate is not checked (section 8).

The **Calculation Trace** remains available on every calibration record, to show how
a number was worked out.

### 5.6 Correction

An approved Template Verification is never edited. When it is wrong, it is corrected:

- Only an approver starts a correction, and gives a written reason.
- Only the newest approved verification of a template version can be corrected, and
  only one correction can be open at a time.
- The correction is a new verification that names the one it supersedes. The earlier
  one stays in force until the correction is approved.

## 6. Changes to a template

A change to a Recorder Template is made by publishing a new version. The application compares the newest published
version with the copy of the template held by the newest approved Template Verification of that template, lists every
difference, and puts each one in a class:

- **Cosmetic** — a change that cannot alter a calculated value, for example names and labels, descriptions, decimal
  places shown, unit labels, and the wording of report text outside its calculations. The earlier approved Template
  Verification still applies; no new verification is needed.
- **Structural** — a change to the form of the record that is not a calculation, for example a data column (not a
  formula) added or removed, the number of rows or rounds, a choice list, or the order of sections, columns or items.
  A new Template Verification is recommended. The Quality Manager decides, case by case, whether a new Template
  Verification is made, and records the decision and its reason in the laboratory's quality records. The application
  does not record this decision.
- **Computational** — a change that can alter a calculated value, for example a formula, a custom function, a summary
  field, a unit conversion, a calculation inside report text, or a formula column added or removed. A new Template
  Verification is required.

When the changes are of several classes, the highest class decides. A change the application cannot place in a class
is treated as Computational.

The result is shown in the column "Re-verification" of the Template Verification list (side menu → Template
Verification): "Never verified", "Up to date", "Covered by vN – no change", "Covered by vN – cosmetic changes only",
"New verification recommended – structural changes since vN" or "New verification required – calculation changes
since vN". The button "Show changes" lists each difference: where it is, what changed, its class, and the value before
and after. The class is worked out each time the list is opened, from two copies that cannot be edited: the published
version and the copy held by the approved Template Verification. It is not stored as a separate record.

**Reset is refused.** The application refuses to reset a template's version while the
template has an approved Template Verification, and also while any calibration record
refers to the template. The Force template is not reset; a change to it is a new
published version.

> **Important limitation.** The application does **not** prevent a template version
> without an approved Template Verification from being used to record real
> calibrations. Ensuring verification happens before use is a responsibility under
> this procedure, not a control enforced by the software. See section 8.

## 7. Records

| Record | Where held | Retained |
|---|---|---|
| Platform Validation Report | Generated by the release pipeline, retained with the release | Per the laboratory's retention period for quality records |
| Template Verification — sample, test data, hand values and their corrections, formula confirmations, signatures, conclusion | In the application | As above |
| Calculator photos | In the application's file storage (Firebase Storage), with the Template Verification | As above |
| Verification Report | Produced by the application as an HTML file; printed or saved as PDF for the audit file | As above |
| Calculation Trace | Reproducible on demand from any calibration record | As above |

An approved Template Verification is not editable, in the same way that committed
calibration records are not editable; a correction is a new verification (section
5.6).

Templates, calibration records and Template Verifications are not yet included in
the application's in-app backup (ZIP file). [To be decided by the laboratory: how they
are backed up until then.]

History: the first draft of this procedure (2026-08-25) used a
Template Validation Record built on reference cases; that feature has been replaced
by Template Verification and removed from the application (on the live site from
the release that completes this change), and its stored data (two signed development
test records) is kept but can no longer be opened in the application.

## 8. Known limitations and accepted risks

Stated openly so they can be answered if raised, rather than discovered.

| # | Limitation | Status |
|---|---|---|
| 1 | A Template Verification needs two different people: a preparer and an approver. The application refuses an approval by the preparer. The laboratory therefore needs two people who hold these permissions; with only one, no Template Verification can be approved. | Accepted |
| 2 | The application does not prevent use of a template version that has no approved Template Verification. Compliance with "validated before introduction" rests on this procedure. | Accepted |
| 3 | The Recorder Template version currently in use for force calibration (ISO 7500-1) was introduced before this procedure existed. Calibration records already committed under it stand. That version itself is to be verified by a Template Verification; it has no approved Template Verification yet [as of 2026-11-25 — laboratory to confirm]. It is not reset, because calibration records refer to it. | Open — verification of the version in use |
| 4 | Certain calculations deliberately reproduce the behaviour of the laboratory's earlier spreadsheet, including in the uncertainty budget. These have not been reconciled against the GUM or ISO 7500-1. | Open — separate technical review, outside this procedure |
| 5 | There is no log of system failures and the actions taken on them, as required by clause 7.11.3 e). | Open — not yet addressed |
| 6 | Assurance over external providers of the information system (Firebase, Google Cloud, GitHub) required by clause 7.11.4 is not addressed by this procedure. | Open — separate document |
| 7 | Hiding the application's value during the hand calculation is a procedural control: the screen hides the value, and the time of each hand value is stored. | Accepted |
| 8 | The exact printed text of the certificate (number format, "N/A", "-") is not checked by Template Verification, and neither are decimal places set on the certificate's PDF template. The shared formatting code is covered by the Platform Validation Report that the preparer names. Branch outcomes that give "-" or "N/A" are checked. | Open — the check of the transfer from record to certificate is not built yet |
| 9 | The class of a template change is worked out each time the Template Verification list is opened; it is not stored as a separate record. A Structural change only recommends a new Template Verification; the decision is the Quality Manager's and is recorded outside the application (section 6). The application does not prevent use of a version for which a new verification is required (see item 2). | Accepted |
| 10 | Calculator photos of an approved Template Verification can be deleted by an Admin. | Accepted |
| 11 | Templates, calibration records and Template Verifications are not in the application's in-app backup (ZIP file). | Open — not built yet |
| 12 | The Excel Recorder import (a data transfer into calibration records, `QMS_PROCEDURE_EXCEL_RECORDER.md`) is checked by the application's automated tests, and was exercised on the live site only up to Check file. The first real Save import is its first live use. | Open — watch the first real import |

## 9. Revision

To be completed by the laboratory in its usual format.
