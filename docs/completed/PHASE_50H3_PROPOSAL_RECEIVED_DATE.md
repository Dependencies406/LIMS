# Phase 50H3 — Proposal: a "Received Date" on the Job form

Status: **proposal only, nothing built.** Written 2026-10-19 on `feature/trace-ui`. The owner decides the open questions in §6 before any code is written.

## 1. Why

- The Force certificate template (Phase 50H2) prints page 1 "Received Date:" from `record.contextSnapshot.job.receivedDate` (`scripts/createForceCertificatePdfTemplate.ts:356`).
- The owner ruled on 2026-10-19 to keep that key bound and accept the missing-data dialog until a Job form field exists (`docs/PHASE_50H2_RESULT.md:5, 243`).
- Today nothing in the app writes `job.receivedDate`, so every certificate shows the dialog and prints "-".

## 2. What the code does today (evidence)

### The field exists in the types, but nothing fills it
- `Job.receivedDate?: string` — `src/types/index.ts:239` (next to `startDate?` at :238).
- `JobInput.receivedDate?: string` — `src/services/jobService.ts:44`.
- The record snapshot type has `job.receivedDate: string` — `src/types/index.ts:1237`.

### The Job form saves only `startDate`
- Form state default `startDate: ''` — `src/components/JobModal.tsx:365`. There is no `receivedDate` in the form state.
- Fill from the saved job — `:475`. Reset for a new job — `:554`.
- `getJobForPreview()` (`:677`) returns `startDate: form.startDate` (`:714`). This object is also what the Phase 48C "unsaved changes" check compares (`:162`, `:736`, `:743`, `:749`).
- The input is labelled "Start Date", hint "When the job begins" — `:2401-2414`.
- Save: `handleSubmit` (`:1390`) takes everything in the form except the fields it lists (`:1438`), and spreads the rest into the Firestore write (`...restForm`, `:1472`). That write is a `transaction.update` for an existing job (`:1514`). So a new `receivedDate` key in the form state is saved without touching the save code.
- Jobs made from a service request set `startDate: ''` and no received date — `src/pages/PendingJobsPage.tsx:150`.

### Who reads `job.receivedDate`
| Reader | Where | What it does |
|---|---|---|
| Excel copy text, row "Received" | `JobModal.tsx:861` | `currentJob?.receivedDate \|\| form.startDate` — the saved job, not the form, then falls back to Start Date |
| Record snapshot, at draft creation | `calibrationRecordService.ts:1169` (in `buildContextSnapshot`, `:1158`; called at `:1384`) | `job.receivedDate \|\| ''` |
| Record snapshot, at revision | `calibrationRecordService.ts:1903` | same function, from the Job as it is when the revision is made |
| Job PDF templates, key `job.date` | `pdfTemplateRenderer.ts:3515` | "Job Date (Received)" (`dataSourceDiscoveryService.ts:154`, `JobInformationSection.tsx:111, 211`). Also always blank today. |

### Snapshot timing (important)
- `contextSnapshot.job` is captured **once, when the draft is created** (`:1384`).
- At commit, only item fields are re-read from the Job: resolution and unit (Phase 49B) and certificate number, calibration date and method (Phase 50C) — `calibrationRecordService.ts:690-715`, written back at `:1566-1580`. The draft preview does the same (`:1645-1656`).
- `contextSnapshot.job` is copied as stored (`:977-978`, `:1058-1059`). **So a draft made before the received date is entered will keep a blank received date, even after commit.** Only a new draft or a revision would see it.

### How the date prints
- An `<input type="date">` gives `yyyy-mm-dd`. The renderer reads a plain `yyyy-mm-dd` as that calendar day and prints DD/MM/YYYY (`pdfTemplateRenderer.ts:927-939`; `docs/PHASE_50H2_RESULT.md:41-45`). The Force template elements also carry `dateFormat: 'DD/MM/YYYY'`.
- The Excel row already converts `yyyy-mm-dd` to `d/m/yyyy` (`JobModal.tsx:797-809`).

### Firestore rules
- `jobs/{jobId}` update is gated only on `assignedStaff` and `expectedFinishDate` (`firestore.rules:734-743`). A new `receivedDate` key needs **no rules change and no rules deploy**.

## 3. Proposed change

1. **Job form** (`src/components/JobModal.tsx`)
   - Add `receivedDate: ''` to the form default (`:365`) and the new-job reset (`:554`).
   - Fill it from the saved job: `receivedDate: currentJob.receivedDate || ''` (`:475`), or with a fallback if the owner picks one (§4).
   - Return it from `getJobForPreview()`: `receivedDate: form.receivedDate || undefined` (next to `:714`), so the 48C unsaved-changes check and the PDF preview see it.
   - Add a "Received Date" row, `<input type="date">`, saved as `yyyy-mm-dd`. Proposed place: just above "Start Date" (`:2401`). Hint text, for example: "When the items arrived at the lab".
   - The save path needs no change (`...restForm`, `:1472`).
2. **Excel copy text** (`:861`): read the form first: `form.receivedDate || form.startDate` (keep the Start Date fallback only if the owner wants it, §4).
3. **Nothing else must change** for new drafts: `buildContextSnapshot` (`:1169`) already copies `job.receivedDate`. Job PDF templates bound to `job.date` start printing it too.
4. **Optional, owner decision (§6 Q3):** re-read `job.receivedDate` from the Job at commit and in the draft preview, the same way Phase 50C does for the calibration date. Without this, drafts that already exist stay blank.

Not proposed: renaming or removing "Start Date"; any script that writes received dates into old Job documents (a data repair).

## 4. Old jobs: fall back to Start Date? (owner decision)

| Option | Where | Effect | Risk |
|---|---|---|---|
| **A. No fallback** | — | Old jobs print "-" (missing-data dialog) until someone enters the date on the Job | Most honest; more clicks |
| **B. Fallback when the snapshot is taken** | `buildContextSnapshot` `:1169`: `job.receivedDate \|\| job.startDate \|\| ''` | Certificates for old jobs print the start date as "Received Date". Job document unchanged | The certificate states a date nobody entered as the received date; Start Date may not be the arrival day |
| **C. Fallback in the form fill** | `:475`: `currentJob.receivedDate \|\| currentJob.startDate \|\| ''` | The input shows the start date; the next Save writes it as `receivedDate` | Silently writes data on old jobs; also makes every old job open as "unsaved" if the fill and the snapshot disagree (needs care with the 48C snapshot) |

My recommendation is **A**. The date is printed on an ISO/IEC 17025 certificate, so it should be a date someone entered as the received date. The Excel row already has a Start Date fallback; the owner may keep or drop it separately (Q2).

## 5. Tests that would be added (no existing test edited)

New file, for example `src/components/__tests__/JobModal.phase50h3.test.tsx`, built like `JobModal.phase48c.test.tsx` (same mocks):
1. A saved job with `receivedDate: '2026-10-01'` → the "Received Date" input shows `2026-10-01`.
2. A saved job without `receivedDate` → the input is empty (or shows `startDate`, if Option C).
3. Changing the received date → the PDF button says "Save the job first" (48C check sees the field); changing it back → the preview opens.
4. The save writes `receivedDate` as `yyyy-mm-dd` (spy on the mocked `runTransaction` / `transaction.update`, or on `getJobForPreview` through the preview mock — whichever the 48C mocks support without changing them).
5. Excel copy text: the "Received" row uses the form's received date, `d/m/yyyy`.

New service test, for example `src/services/__tests__/phase50h3ReceivedDate.test.ts`:
6. A draft made from a Job with `receivedDate` carries it in `contextSnapshot.job.receivedDate`. (Already covered for a fixture value by `calibrationRecordService.test.ts:158-167`; the new test pins the `yyyy-mm-dd` from the form.)
7. Only with Option B: a Job with `startDate` and no `receivedDate` → the snapshot holds the start date; a Job with both → the received date wins.
8. Only with Q3 = yes: a draft made before the date was entered, then the date entered on the Job, then commit → the committed record holds the date; the draft preview shows the same date.
9. A Force certificate print (as in `phase50h2ForceCertificatePdfTemplate.test.ts`) with `receivedDate: '2026-09-11'` prints `11/09/2026` and `missingData` no longer lists the received date. The 50H2 test that blanks the date (`:751-754`) stays as it is and still passes.

Existing tests checked for clashes (reading only):
- `JobModal.phase48c.test.tsx:182` and `JobModal.phase49c.test.tsx:150` already put `receivedDate: '2026-10-01'` on the saved job. With the new input, that value appears in a date box. No assertion there looks up `2026-10-01` by display value, so I expect no break, but the run must confirm it.
- `calibrationRecordService.test.ts:158-167` expects the snapshot job to equal the fixture's `receivedDate: '2026-01-01'`. Options A and B keep it green; Q3 = yes must not change draft creation.

Checks: `npm.cmd run test`, `npx.cmd tsc --noEmit`. Owner browser check: open a job, enter a Received Date, Save, reopen (value kept); create a Force draft for that job and open Draft preview (page 1 shows the date, no missing-data line for it).

## 6. Open questions for the owner

1. **Fallback for old jobs:** A (none, recommended), B (snapshot falls back to Start Date), or C (form fill falls back and writes it on Save)?
2. **Excel "Received" row:** keep the Start Date fallback, or show only the Received Date?
3. **Existing drafts:** should commit (and Draft preview) re-read `job.receivedDate` from the Job, like the Phase 50C calibration date? If no, drafts made before the date is entered keep a blank received date; a new draft or a revision would pick it up.
4. **Required or optional?** Should Save block a job with no Received Date (for example, only when status is past "Pending"), or stay optional? Proposed: optional.
5. **Default for new jobs:** leave blank (proposed), or default to today? And for jobs made from a service request (`PendingJobsPage.tsx:150`): blank (proposed)?
6. **Place and wording:** row above "Start Date", label "Received Date", hint "When the items arrived at the lab" — OK? Should the Thai label be added anywhere?
7. **Old Job documents:** I did not read the database. Some old jobs might already hold `receivedDate` from an earlier import; the field would then simply appear in the form. Do you want me to check, read-only, before building?

## 7. Size and rollout

- About 15 lines in `JobModal.tsx` (plus about 1 line in `calibrationRecordService.ts` for Option B, or about 15 lines for Q3), two new test files.
- No rules change, no Cloud Function change. Hosting deploy only. No new key for the certificate template: it is already bound.
