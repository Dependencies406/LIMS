# Phase 46B-1 — Customer portal code: the server lookup and the staff controls

## Model and effort
**Claude Opus 5.5 · Effort: Max**
This builds a public, unauthenticated server endpoint that returns one customer's
data. The failure mode is a confidentiality leak, so it gets the strongest settings.
STOP if anything would make the endpoint return data without an exact, active code
match.

## Context for a fresh session
Owner decisions, 2026-10-05:
- The public service-request form will stop reading the whole customer list
  (`firestore.rules` customers `allow read: if true` exposes every customer's name,
  contact, address, email and phone to anyone). Instead a customer types a
  **company code** (one per company). The form then fills in their company details
  and shows **their own instruments: name / model / S/N, last calibration date, due
  date**.
- Staff see the code on the customer page and send it themselves (email/LINE). It is
  not printed on any document.
- Staff can issue a new code (the old one stops working at once) or remove it.
- The remote customer-signing link feature is being dropped (Phase 46F). Not relevant here.

This phase (46B-1) builds the lookup and the staff controls ONLY. The public form and
the rules lock are Phase 46B-2. Nothing visible to customers changes yet, and the
customers rule stays as it is for now.

Design (the planner's decision):
- Code = 10 characters from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (no 0/O/1/I), shown as
  `XXXXX-XXXXX`, stored normalised (no dash, upper case) as `customers/{id}.portalCode`.
  32^10 ≈ 10^15 combinations, so guessing is not practical.
- A callable Cloud Function `lookupCustomerByPortalCode`, region `asia-southeast1`,
  `invoker: 'public'`, **no sign-in required**. It returns the customer's contact
  details and a trimmed list of that customer's jobs. The browser then builds the
  instrument list with the EXISTING pure `buildEquipmentRows`
  (`src/services/customerEquipmentHistory.ts:140`), so due-date logic stays in one
  place (Phase 44).

Verified facts (read 2026-10-05; locate by CONTENT, report actual lines):
1. Functions live in `functions/src/` (own tsconfig, `npm --prefix functions run build`),
   exported from `functions/src/index.ts:14-16`. `allocateCertificateNumber.ts:112-123`
   is the pattern: `onCall({ region: 'asia-southeast1', invoker: 'public' }, …)`,
   firebase-admin `getFirestore`, `HttpsError`, `firebase-functions/logger`.
2. The client calls functions through `functions` + `httpsCallable` from
   `src/services/firebase.ts:41,64` (region asia-southeast1). See
   `certificateNumberGeneratorService.ts:15,185` for usage.
3. `Customer` (`src/types/index.ts:137-148`) has id, customerCode, name, contact,
   address, email?, phone?, isActive?. `customerService` spreads `doc.data()`
   (`customerService.ts:48,76,102`), so a new field passes through. CSV export lists
   explicit columns (`exportService.ts:96-105`), so the code will NOT leak into
   exports. Keep it that way.
4. `buildEquipmentRows(jobs, today)` reads, per job: id, jobId, status, isDeleted,
   customerCode, customerName, customerContact/Phone/Email, certificateNumber,
   createdAt (must be a `Date`, `:125-127`), and per item: name, manufacturer, model,
   serialNumber, calibrationDate, certificateNumber.
5. `CustomerDetailPage.tsx` loads by `customerCode` (`:26-50`) and has an
   "Edit customer" button (`~:103`). Permission `customers.edit` exists
   (`roleService.ts:45`).
6. `vite.config.ts` runs tests only under `src/`. `tsc --noEmit` covers only `src/`.
   `functions/` must be checked with `npm --prefix functions run build`.
7. Lesson from Phase 35 (`blocker_allocate_function_403`): a new 2nd-gen callable may
   deploy WITHOUT the `allUsers → roles/run.invoker` binding and then return a 403 to
   every caller. The owner must check this after deploy (see Task 6).

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_46B1_PROMPT_CUSTOMER_PORTAL_CODE.md — this file
  - functions/src/allocateCertificateNumber.ts — the onCall pattern only
  - functions/src/index.ts
  - src/services/customerEquipmentHistory.ts — :120-200 (inputs of buildEquipmentRows)
  - src/pages/CustomerDetailPage.tsx — whole file

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    git log --oneline -3
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Expected branch: feature/trace-ui. Uncommitted earlier work is
expected. Do not commit, stash, restore or clean anything.

## Task 1 — Baseline
`npm test`, `npx tsc --noEmit`, `npm --prefix functions run build`. Expected 99 files /
2062 tests, tsc clean, functions build clean. If anything fails, STOP.

## Task 2 — The code rules, with proof (gate)
NEW src/utils/portalCode.ts (pure):
  PORTAL_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', PORTAL_CODE_LENGTH = 10
  generatePortalCode(randomBytes: (n: number) => Uint8Array): string
    – rejection sampling so every character is equally likely (bytes >= 224 are
      redrawn; 224 = 7×32)
  normalizePortalCode(input: string): string | null
    – upper-case, remove spaces and dashes; return null unless exactly 10 chars all in
      the alphabet
  formatPortalCode(code: string): string  -> 'XXXXX-XXXXX'
NEW src/utils/__tests__/portalCode.test.ts: length and alphabet; no 0/O/1/I ever;
rejection of bytes >= 224 (feed a scripted byte source); normalise accepts
'abcde-fghjk', ' ABCDE FGHJK ', rejects 9/11 chars, 'O', '0', '1', 'I'; format/normalise
round-trip.
The function needs the same normalisation. Write functions/src/portalCode.ts as an
exact TWIN of normalizePortalCode, with a header comment naming the twin (the same
convention as certificateNumberMath.ts). Do not import across src/ and functions/.

## Task 3 — The lookup function
NEW functions/src/customerPortal.ts, exported from index.ts:
  lookupCustomerByPortalCode = onCall({ region: 'asia-southeast1', invoker: 'public' },
  async (request) => { … })
  - No auth check (public by design). Input { code: string }.
  - normalize; invalid -> HttpsError('not-found', 'Company code not recognised.')
  - customers where portalCode == normalized, limit 2. Zero, two or more, or
    isActive === false -> the SAME not-found error (never reveal which case).
  - jobs where customerCode == customer.customerCode. Drop isDeleted and status
    Void/Superseded server-side.
  - Return ONLY:
      customer: { customerCode, name, address, contact, email, phone }
      jobs: [{ id, jobId, status, customerCode, customerName, certificateNumber,
               createdAtMs, equipment: [{ name, manufacturer, model, serialNumber,
               calibrationDate, certificateNumber }] }]
    Nothing else from the job (no prices, notes, signatures, attachments, staff,
    internal comments). Build each object field by field. Never spread a document.
  - logger.info a line per call with outcome found/not-found and the customerCode on
    success. NEVER log the code itself.

## Task 4 — Client side
NEW src/services/customerPortalService.ts:
  - lookupCustomerByPortalCode(input) -> { customer, rows } — calls the function and
    converts createdAtMs -> Date. Rows = buildEquipmentRows(jobs, new Date()) filtered
    to isLatest rows of this customerCode. (46B-2 will use it. Nothing calls it yet
    except the test.)
  - issuePortalCode(customerDocId): generate with crypto.getRandomValues; check that no
    other customer already has it (query portalCode ==; regenerate if taken); updateDoc
    { portalCode, portalCodeIssuedAt: serverTimestamp() }; return the code.
  - removePortalCode(customerDocId): updateDoc { portalCode: deleteField(),
    portalCodeIssuedAt: deleteField() }.
src/types/index.ts: Customer gets `portalCode?: string; portalCodeIssuedAt?: Date`. Nothing else.
CustomerDetailPage.tsx: a small "Customer portal code" card under the header.
  - Shown to everyone who can open the page. Buttons only for usePermission('customers.edit').
  - Code shown formatted, with a Copy button. With no code: "No code issued".
  - "Issue new code" — if a code exists, window.confirm("The current code will stop
    working immediately. Continue?"). "Remove code" — same kind of confirm.
  - Reload the customer after each action.
NEW src/services/__tests__/customerPortalService.test.ts (fake Firestore like
equipmentReject.test.ts, with httpsCallable mocked): issue writes a valid normalised
code; a taken code is regenerated; remove clears both fields; lookup maps createdAtMs
to Date and returns only this customer's latest rows.

## Task 5 — Checks
`npm test`, `npx tsc --noEmit`, `npm --prefix functions run build` — all clean.

## Task 6 — Report
docs/PHASE_46B1_RESULT.md: pre-work, test counts before/after, both builds, `git diff
--stat` + full diff of new/changed files, the exact JSON shape the function returns,
anything in this prompt that proved wrong, and **owner deploy steps**:
  1. firebase deploy --only functions:lookupCustomerByPortalCode
  2. gcloud run services get-iam-policy lookupcustomerbyportalcode --region=asia-southeast1
     — if there is no allUsers → roles/run.invoker binding:
     gcloud run services add-iam-policy-binding lookupcustomerbyportalcode
       --region=asia-southeast1 --member=allUsers --role=roles/run.invoker
  3. PowerShell check (expect the not-found message, NOT a 403 HTML page):
     try { Invoke-RestMethod -Uri "https://asia-southeast1-scs-lims.cloudfunctions.net/lookupCustomerByPortalCode" -Method Post -ContentType "application/json" -Body '{"data":{"code":"AAAAA-AAAAA"}}' }
     catch { $_.Exception.Response.StatusCode.value__; $_.ErrorDetails.Message }
  4. Issue a code for one real customer and call the same command with that code. Expect
     that customer's name and their jobs only.

## Constraints
  - Touch ONLY the files named in Tasks 2-4, functions/src/index.ts, and
    docs/PHASE_46B1_RESULT.md.
  - Do NOT change firestore.rules, ServiceRequestModal, PublicServiceRequestPage,
    CustomerModal or exportService. That is Phase 46B-2 or out of scope.
  - Do NOT add dependencies (functions or app). Do NOT modify existing tests.
  - Do NOT deploy, commit or push.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_46B1_RESULT.md` shows all tests passing (new ones added, none modified),
   tsc and the functions build clean, and only the listed files changed.
2. After deploy: the customer page shows the code card. Staff with customers.edit can
   issue, copy and remove a code. The PowerShell check with a wrong code returns the
   not-found message. With a real code it returns that customer and their jobs only.
