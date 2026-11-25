# Phase 71 — Result: one customer-number counter

Status: built 2026-11-05, **uncommitted**. Touched only `src/components/CustomerModal.tsx`, the new test
`src/components/__tests__/phase71CustomerModalNumbering.test.tsx`, and this file.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

- `git branch`: current branch `feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace,
  feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142).
- `git worktree list`: one worktree only — `C:/Users/seela/Desktop/LIMS-New  4cf4cb4 [feature/trace-ui]`.
- `git status` at start: untracked `docs/PHASE_71_PROMPT_CUSTOMER_NUMBER_COUNTER.md` and
  `serial-bracket-fix-backup-2026-11-04T02-15-56-880Z.json`; nothing modified.
- node processes: only the `@modelcontextprotocol/server-pdf` helper processes. **No dev server was
  running**, and nothing runs from LIMS-New-Backup. Edits went to `C:\Users\seela\Desktop\LIMS-New`.

## 2. Counts

| | Test files | Tests | `tsc --noEmit` |
|---|---|---|---|
| Before | 276 passed | 4911 passed | clean (exit 0) |
| After | 277 passed | 4916 passed | clean (exit 0) |

`CustomerModalDeleteGate.test.tsx` passes unmodified (4/4). No existing test was changed.

Mutation check: with the old `CustomerModal.tsx` temporarily restored, 4 of the 5 new tests fail (the 5th,
"edit still uses updateDoc", passes on both versions, as intended). The new version was put back and
`git diff --stat` shows it in place.

## 3. Diff of `src/components/CustomerModal.tsx`

```diff
-import { db, doc, setDoc, updateDoc, serverTimestamp, deleteDoc, getDoc } from '../services/firebase';
+import { db, doc, updateDoc, serverTimestamp, deleteDoc } from '../services/firebase';
+import { customerService } from '../services/customerService';
+import { getNextCustomerId, incrementCustomerIdSequence } from '../services/customerIdService';
 import { usePermission } from '../hooks/usePermission';
@@
-      // Generate Customer Code with CM-YYXXX format
+      // Offer the next number from the Settings counter (system/customerIdSettings),
+      // the same one the Job form uses.
       generateCustomerCode();
@@
   const generateCustomerCode = async () => {
-    try {
-      ... reads settings/customerCounter, hard-codes `CM-`, random fallback ...
-    }
+    const customerCode = await getNextCustomerId();
+    setForm(prev => ({ ...prev, customerCode }));
   };
@@ handleSubmit, create branch
-        await setDoc(doc(db, 'customers', form.customerCode), customerData);
-        ... write to settings/customerCounter ...
+        await customerService.createCustomer({
+          customerCode: form.customerCode,
+          name: form.name,
+          contact: form.contact,
+          address: form.address,
+          email: form.email,
+          phone: form.phone
+        });
+
+        // Move the Settings counter only after the customer was saved.
+        await incrementCustomerIdSequence();
@@ catch
-      setError('Failed to save customer. Please try again.');
+      setError((err as { message?: string } | null)?.message || 'Failed to save customer. Please try again.');
```

(Full unified diff: `git diff -- src/components/CustomerModal.tsx`; 21 insertions, 40 deletions.)

## 4. Context facts — lines actually found

| Fact in prompt | Found |
|---|---|
| CustomerModal.tsx is 12,786 bytes | 12,786 bytes before the edit (LF, no CR) |
| `generateCustomerCode` ~58-81 | 58-81 |
| create branch of `handleSubmit` ~113-127 | `setDoc` customers/* at 115; counter write 117-128 |
| catch ~139-143 | 139-143 |
| `JobModal.handleSaveCustomerToDb` ~955-976 | 955-977 (getNextCustomerId 960, createCustomer 961, increment 969) |
| `ServiceRequestModal` ~655-667 | 655-666 (dynamic import of customerIdService) |
| `customerIdService` getNextCustomerId ~88-128, increment ~135-144 | 88-128 and 135-144 |
| `customerService.createCustomer` ~119-143, guard ~121-125 | 119-143, guard 121-125 |
| rules `/customers` allow update permits any signed-in user unless portal-code fields change | `firestore.rules` 53-103; update at 95-98 |

All stated facts held. Nothing in the prompt was wrong in substance.

## 5. Things the owner should know (not errors in the prompt)

1. **Number prefix.** The prompt's "Done when" examples say `CM-26xxx`. `getNextCustomerId` uses the prefix
   stored in `system/customerIdSettings` (code default `CUS`). So the Customers page now offers whatever
   prefix Settings shows, not a hard-coded `CM-`. If Settings says `CM`, it is `CM-26xxx`; if it says `CUS`,
   new customers from the page become `CUS-26xxx`. Existing `CM-` customers are untouched.
2. **Old fallback removed.** The old page code fell back to a random `CM-YY???` code on a read error.
   `getNextCustomerId` has its own fallback (`CUS-YYYYMMDD-XXXX`), and does not throw, so the modal needs none.
3. **Saved but error shown.** Same as the Job form: if `createCustomer` succeeds and then
   `incrementCustomerIdSequence` fails (for example a network drop), the customer exists but the user sees an
   error; pressing Save again then reports "already exists". Not changed (matches the Job form; out of scope).
4. **Not a transaction.** `createCustomer` checks then writes. Two users saving the same number in the same
   instant could still race. This is existing behaviour of the shared service and is not changed here.
5. **Whitespace.** The page still passes name/contact/address as typed (the old page did not trim); the Job
   form trims. Left as it was.
6. **Left in place on purpose** (per Constraints): `customerService.generateCustomerCode`,
   `updateCustomerCounter` and the `settings/customerCounter` document. Nothing uses them from this modal now.
7. The Settings screen's "Next:" counter moving up by one is done by `incrementCustomerIdSequence` and is
   proved in the unit test with mocks only. The owner checks below confirm it against real Firestore.

## 6. Owner checks (browser, signed in)

1. Settings shows "Next: …". Add a customer on the Customers page: it gets exactly that number and Settings
   "Next" moves up by one.
2. Add a new customer from a Job: it gets the following number, no "already exists" error.
3. On the Customers page, type a customer number that already exists and Save: "Customer code … already
   exists" appears and that customer's name/address are unchanged. (If someone else took the number while the
   form was open, close and reopen the form.)
