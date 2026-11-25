# Remove "(...)" after job items' Serial No. — how to run (2026-11-04)

Script: `scripts/fixSerialBrackets.ts` (logic in `src/utils/serialBracketFix.ts`, tested in
`src/utils/__tests__/serialBracketFix.test.ts`).

## What it changes
- **Only** `jobs/{id}.equipment[i].serialNumber`. Every other field of the item, and every other item, stays as it is.
- Removes a `(...)` group at the END, with the text inside: `UTM-1 (Force)` → `UTM-1`, `UTM-1(Force)` → `UTM-1`,
  `UTM-1 (A) (B)` → `UTM-1`.
- It does **not** guess. These are listed under "NOT CHANGED — please look at these yourself":
  - brackets in the middle, e.g. `12(3)4`;
  - a bracket that is never closed, e.g. `UTM-1 (Force`;
  - a Serial No. that would end up empty, e.g. `(Force)`.

## What it does NOT change (it lists them for information only)
- **Calibration records** keep their own frozen copy of the Serial No. (`contextSnapshot.item.serialNumber`). A committed
  record and its certificate keep the old text with brackets.
- **Saved register instruments** (`customerInstruments`, Phase 68). If one was saved with brackets in its Serial No., then after
  the fix the register shows it as a separate instrument from the cleaned job items. Tell me if the list shows any.

## Steps (PowerShell, in the project folder)
1. Point to your key file (the same one you use for `import:template`):

```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\YOUR-KEY-FILE.json"
```

2. Report only. Nothing is written:

```powershell
npm.cmd run fix:serial-brackets
```

   Read the "WILL CHANGE" list. If every line is right, go on. If not, stop and send me the lines that are wrong.

3. Write the changes:

```powershell
npm.cmd run fix:serial-brackets -- --apply
```

   Before it writes anything, it saves `serial-bracket-fix-backup-<time>.json` in the project folder. That file lists every
   change (job, item, old and new Serial No.). Keep it outside the project afterwards and do not commit it. Each job is
   changed in its own transaction. If someone edited an item after the list was made, that job is skipped and named at the end.

4. Run step 2 again: "WILL CHANGE (0)" means it is finished.
