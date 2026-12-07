# ADR-022: Template Verification — blind hand calculation on mock-up inputs, two people, formula confirmed against the CP

Date: 2026-11-25
Status: Accepted
**Supersedes: [ADR-018](ADR-018-recorder-template-validation.md) D2 (as Tier 2 evidence), D5, D6, D11, D12 for Tier 2, and D13 in part (the Force version in use is verified).**
Amended: 2026-11-26 (Phase 81C): D1, D12, Consequences, Open question 1, Revisit when.
Amended: 2026-11-27 (owner): D7, D8, Consequences — any holder of approve may confirm a formula; the approver no longer has to hold every latest confirmation.

## Context

ADR-018 (2026-08-25) set up two tiers of validation. Its Tier 2 gave each published
Recorder Template version a **Template Validation Record**, with the Calculation
Trace as the primary evidence (ADR-018 D1, D2). That feature was built in Phases
78-80E.

On 2026-11-16 the owner redesigned Tier 2 (rulings V1-V20) and parked the report of
the old feature. The redesign follows the laboratory's own procedure, LAB-QP-08
clause 3.5.2.2 — test data, software result, independent result, compare,
conclusion, sign (V2, V44) — and asks for a report built formula by formula (V1).
It treats two questions separately (V6):

- Does the application **execute** each formula correctly? Answered by a blind hand
  calculation on mock-up inputs (D2-D6).
- Is each formula the **right** one? Answered by a confirmation, formula by formula,
  against the laboratory's Calibration Procedure (CP) (D7).

The new process is called **Template Verification** and was built in the template
verification series (Phases 80F-80K).

The old feature was removed completely: its code and tests in Phase 80K1, its
`firestore.rules` block in Phase 80K2 (V126). Its Firestore data — collection
`recorderTemplateValidations`, which holds two signed development test records — and
its four index exemptions are kept, but the application no longer reads them (V125,
V128, V140). The removal takes effect on the live site at the final deploy of the
series, which has not happened yet (V139). The prompts and results of the old phases
stay in `docs/completed/` (V132).

What stays in ADR-018: Tier 1 Platform Validation (ADR-018 D1 Tier 1, D9); the
Calculation Trace as a feature of calibration records (ADR-018 D2, D3); no gate at the
template tier (ADR-018 D7: a template version may be used whether or not a Template
Verification exists); calibration records committed under the Force template before
this process stand (ADR-018 D13), but the Force version in use is verified (D12).

## Decision

### D1 — One Template Verification per published template version

Each published Recorder Template version has at most one Template Verification, in the
collection `templateVerifications`, with the id `${templateId}_v${version}`. A
correction of an approved record is a new record `${templateId}_v${version}_c${n}`,
n >= 2, which names the record it supersedes (D9).

The ranges from which mock-up inputs are generated are kept per template in the
collection `templateVerificationRanges`.

Source: V48, V50; `firestore.rules:360-386`;
`src/services/templateVerificationService.ts:134-135`.

### D2 — The process

The same process for every Recorder Template:

1. The program lists every value the template calculates, the order in which it is
   calculated, and its branches.
2. The program proposes the sample (D3) and the user confirms it. The acceptance
   criterion (D6) is fixed before any result is seen.
3. The program generates mock-up input sets. Everything is mock-up, including the
   reference standards' data (V30); readings from real Jobs are not used (V9). The
   user may edit the sets; then they are locked (V64). One verification may use
   several sets (V17).
4. Blind hand calculation by the user, with evidence (D4, D5).
5. The application compares (D6).
6. Mismatches (D6).
7. Report and signatures (D8-D10).

Source: V5, V9, V17, V30, V64.

### D3 — The sample: every formula, and both outcomes of every `if ... else`

The sample covers every formula at least once and both outcomes of every
`if ... else`. The sub-conditions of `and` / `or` are not counted.

The preparer cannot sign until every branch outcome is covered.

Source: V8, V18, V19.

### D4 — Blind hand calculation, step by step

The hand calculation is done one step at a time. Each step uses the application's
values of the earlier steps; the application's value of an earlier step is shown only
after the user has submitted the hand value of that step. The application's value of
a step is hidden until its hand value is submitted.

This blind entry is a **procedural** control: the screen hides the value, and each
submission is stored with the server time.

A step that calls a custom function is hand calculated in one step, the function body
included.

Source: V7, V31, V52.

### D5 — Evidence; a hand value is never overwritten

One calculator photo per step. It is required for every numeric step before the
preparer signs, and optional for a text step. Photos are stored in Firebase Storage
under `templateVerifications/{verificationId}/evidence/{entryId}/{sha256}`.

A submitted hand value is never overwritten: a correction keeps the original and adds
the new value with a reason.

Source: V11, V57, V58, V62, V74; `storage.rules:113`.

### D6 — Acceptance criterion and conclusion

| Step | Agrees when |
|---|---|
| Numeric | \|app − hand\| / \|hand\| ≤ 1e-8 (about 8 significant digits) |
| Numeric, hand value 0 | \|app\| ≤ 1e-8 |
| Text | The text is identical |

The calculator must show at least 10 digits. Basis named by the planner: NIST StRD log
relative error; NPL Software Support for Metrology; GUM 7.2.6.

A verification may be signed and approved when some steps disagree. The system
computes and stores the conclusion: "all steps agree" or "do not agree".

Source: V12, V39, V46, V54; `src/types/templateVerification.ts:99-103`.

### D7 — Formula correctness is confirmed against the CP

The hand calculation proves that the application **executes** each formula correctly.
It does not prove that the formula is the **right** one. That is a separate check: a
holder of the approve permission confirms, formula by formula, that the application's
formula is the one the laboratory's Calibration Procedure (CP) requires, with the CP clause for every formula,
and who confirmed it and when are recorded.

The display decimals that the template itself sets are confirmed in the same step. Decimals
set on the PDF template are **not**: they belong to the record → certificate transfer
check, which is not built yet (Open questions).

The CP code and issue (for example "SCS-CP-01 ...") is typed once by the approver, and
approval needs it. The CPs: Force SCS-CP-01; Crosshead Displacement (E2309) SCS-CP-03;
Crosshead Speed (E2658) SCS-CP-04.

Source: V6, V15, V20, V38, V41, V111, V116, V117.

### D8 — Two people, two permissions

Two permissions: `templateVerification.prepare` and `templateVerification.approve`.

- The **preparer** (a Technician) does the hand calculation and the evidence and signs
  as preparer. The preparer needs a Position in User Management to sign.
- The **approver** (the laboratory manager) approves. The approver enters no hand value.
- **Formula confirmation (D7)** is done by any holder of `templateVerification.approve`,
  the preparer included when they hold it. Approval needs every formula to have a
  confirmation; it no longer needs the approver to hold the latest confirmation of
  every formula (owner, 2026-11-27; this narrows V43). Each confirmation keeps who
  confirmed it and when, and the approver's signature covers them.

The approver must not be the preparer. `firestore.rules` enforces this.

The Template Verification page is open to every signed-in user; each action needs its
permission. The side menu shows "Template Verification" to holders of prepare or
approve.

This supersedes ADR-018 D12 for Tier 2.

Source: V43, V49, V69, V71, V81; `src/types/index.ts:20`; `firestore.rules:370, 473`.

### D9 — Lifecycle and correction

**draft** → **prepared** (signed by the preparer) → **approved** (never changes).

A draft may be deleted until the preparer signs, together with its hand values,
confirmations and photos.

There is no "return to preparer". An approver who finds the work wrong approves it as
it is, and it is corrected.

A correction is started only by a holder of approve, with a written reason, only for
the newest approved record of a version, and only one correction is open at a time.
The earlier record stays in force until the correction is approved.

Source: V55, V60, V97, V99-V102, V104; `firestore.rules:366-372`.

### D10 — The Verification Report

An HTML file that the user opens in Chrome and prints or saves as PDF. It can be
produced at any status; a draft or prepared record is clearly marked as such. An
approved record that a later approved correction has replaced carries a line saying
so. Anyone who can open the page may produce it.

Its core is formula by formula: the formula, the values put in, the application's
result, the hand result, and whether they agree. It follows the steps of LAB-QP-08
clause 3.5.2.2: test data → software result → independent result → compare →
conclusion → sign.

Source: V1, V2, V44, V105-V108;
`src/services/templateVerification/verificationReportContent.ts`,
`src/services/templateVerification/verificationReportHtml.ts`,
`src/services/verificationReportDownload.ts`.

### D11 — What Template Verification does not cover

The exact printed text of the certificate — number format, "N/A", "-" — is not checked
by this process, and the report says so. The shared formatting code is Tier 1: the
preparer types the reference of the Platform Validation Report that covers it.

Branch outcomes that give "-" or "N/A" **are** checked, as text steps.

Source: V10, V15, V40, V42, V78.

### D12 — A change to a template is a new published version; reset is refused

A change to a template is a new published version. Whether the new version needs a Template Verification of its own
depends on the impact class of the changes since the newest approved Template Verification of the template (ADR-018
D10 and its note dated 2026-11-26): Cosmetic — the earlier approved Template Verification still applies, no new
verification is needed; Structural — a new Template Verification is recommended, and the Quality Manager decides case
by case and records the decision and its reason outside the application; Computational — a new Template Verification
is required. The application shows this in the column "Re-verification" of the Template Verification list and blocks
nothing (ADR-018 D7). A version covered in this way has no Template Verification record of its own (D1).

Reset version is refused while the template has an approved Template Verification,
and also while any calibration record references the template. Force is not reset: a
reset of Force was refused with "21 record(s) reference this template".

This replaces the reset guard of ADR-018 D11 (Phase 79D, a signed Template Validation
Record).

Force: the template version in use is verified by a Template Verification now, not
from its next version as ADR-018 D13 first said. Calibration records committed under
it before stand.

Source: V129, V136, V141, V149, V153, V167; `src/services/recorderTemplateService.ts:85-99`;
`src/pages/RecorderTemplateBuilderPage.tsx:1011`;
`docs/completed/PHASE_80K1_CLOSEOUT.md` item 4; `src/services/templateVerification/templateImpact.ts:637-674`;
`src/pages/TemplateVerificationListPage.tsx:92-105`.

## Consequences

Positive:

- Every calculated value in the sample is checked against an independent hand value
  on the same inputs, with a calculator photo, and the system computes the conclusion
  (D4-D6).
- Whether a formula is the right one is checked on its own, against the CP clause, by
  a holder of approve, and every formula must be confirmed before approval (D7, D8).
- The template tier has an independent check: approver ≠ preparer, enforced by
  `firestore.rules` (D8). This answers ADR-018 open question 1 for Tier 2.
- The report follows the laboratory's own procedure, LAB-QP-08 clause 3.5.2.2 (D10).

Negative and accepted:

- The laboratory needs two people holding these permissions (D8).
- The blind entry is a procedural control: the screen hides the application's value
  (D4).
- The exact printed text of the certificate is not checked by Template Verification
  (D11).
- An approved verification can contain steps that do not agree; only its stored
  conclusion says whether all steps agree (D6).
- Evidence photos of an approved record can be deleted by an Admin (V16).
- Templates, records and verifications are not in the in-app ZIP backup (V53).
- No gate: a template version may be used whether or not a Template Verification
  exists (ADR-018 D7, which stands).
- The impact class is computed when the Template Verification list opens and is not stored; the Quality
  Manager's decision on a Structural change is recorded outside the application (D12).

## Open questions

1. **Revalidation due badge and impact class** (ADR-018 D8, D10). Answered 2026-11-26: built in Phases 81A and
   81B (D12; ADR-018 D8 and D10 notes dated 2026-11-26).
2. **Record → certificate transfer check** (ADR-018 D4). Not built yet. Until it is,
   the printed text (D11) and the decimals set on the PDF template (D7) are not
   checked by Template Verification.
3. **Backup.** Templates, records and verifications in the in-app ZIP backup (V53).
   Not built yet.
4. ADR-018 open questions 2-5 stay open there. ADR-018 open question 1
   (independence) is answered for Tier 2 by D8.

## Revisit when

- A property is added to the Recorder Template types → give it a class in the rule table of
  `src/services/templateVerification/templateImpact.ts` (the code does not compile until it has one) and in the
  ADR-018 D10 note.
- The record → certificate transfer check is built → revisit D7 (PDF-template
  decimals) and D11.
- The laboratory no longer has two people holding prepare and approve → revisit D8.
- An assessment questions the procedural blind entry → revisit D4.
- Templates, records and verifications are added to the in-app backup → close open
  question 3.
