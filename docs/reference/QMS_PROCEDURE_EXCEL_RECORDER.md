# Recording on site with the Excel Recorder

**Draft procedure for the quality manual — plain language**

Date drafted: 2026-12-09
Supporting technical decision: `docs/adr/ADR-023-excel-recorder.md` (Excel Recorder)

> This is a draft for the Quality Manager to adapt to the laboratory's own document
> numbering, revision control and approval format. The clause mapping and the method
> are the substance; the headings should be replaced with your QMS house style.

---

## 1. Purpose

To describe how a technician records calibration data on site in an Excel file
exported from the application when the application cannot be reached, how those
data are brought back into the calibration record, and which records are kept.

## 2. Scope

Applies only when the application cannot be reached at the site, for example when
there is no network connection. Recording directly in the application stays the
normal method; the Excel Recorder is a back-up for that case only.

- One Excel file is used for one item (one calibration record).
- The file is exported from, and imported back into, the record page of that item,
  while the record is still a Draft.
- The file is filled in with Excel on a Windows or Mac computer, a tablet or a
  phone. Google Sheets and recording on paper first are not part of this procedure.

## 3. Requirements addressed

| Clause | Requirement | How this procedure addresses it |
|---|---|---|
| 7.5 | Technical records shall contain sufficient information to enable the calibration to be repeated; original observations are kept | The Excel file actually imported is kept by the application with the record, with its SHA-256 fingerprint, as the original observations; refused files are kept by the laboratory (sections 5.4, 5.5 and 6) |
| 7.11.6 | Calculations and data transfers shall be checked in an appropriate and systematic manner | The transfer from the Excel file into the record is checked by the application's import checks; a file with any problem is refused as a whole and every bad cell is listed (sections 5.3 to 5.6) |
| 7.11.2 | The system shall be validated for functionality before introduction | The import is a function of the application and falls under the procedure "Validation of the Laboratory Information Management System"; its status there: section 8, item 12 |
| 8.4 | Control of records | Section 6 |

## 4. Responsibility

| Who | Does what |
|---|---|
| **Technician** — anyone who may edit the Draft of the record | Exports the file, records on site, imports the file, confirms the differences, keeps refused files (section 5) |
| **The person who commits the record** | Checks the calculated results in the application and commits as usual, in the same way as for a record entered directly |
| Quality Manager | Maintains this procedure |

## 5. Method

### 5.1 Before going to site

1. Open the record page of each item to be calibrated in the application.
2. Press **Export Excel**. The application saves the Draft first and then gives the
   file. Repeat for each item: one file per item.
3. Open each file on the device to be used on site and check that it opens.
4. After exporting, the record, the Job and the item should not be changed in the
   application until the file has been imported. A change to the record, and most
   changes to the Job or item data, make the application refuse the file (section
   5.4). If a change cannot wait, export a new file after it and use that file.

### 5.2 On site

1. Type only in the unlocked cells. All other cells are locked.
2. Type numbers as plain numbers: digits, a decimal point, and a minus sign in
   front of a negative value (`-0.5`). Do not use thousands separators, percent
   signs, currency signs or brackets, and do not join two numbers with a dash:
   `1000`, not `1,000`; not `1-2`.
3. Type dates as text in the form yyyy-mm-dd, for example `2026-12-08`. Do not use
   an Excel date format or a formula.
4. Pick the standards (reference standards, temperature instrument and others) from
   the dropdown lists in their cells.
5. Fill in **Performed by** with the name(s) of who actually did the work, and the
   calibration date. A file with either of them blank is refused.
6. Type the machine's resolution and unit as read on site, where the file asks for
   them.
7. Write any remark in the Remark box, where the file has one.
8. Save the file in the Excel (.xlsx) format.

### 5.3 Back in reach of the application

1. Open the record page of the item and press **Import Excel**. Unsaved typing on
   the record page is lost: the import replaces the whole Draft with the file's
   values. Nothing is saved before **Save import**.
2. Choose the file and press **Check file**.
3. If the file is refused, the screen lists every problem with its sheet, cell and
   reason. Go to section 5.4, 5.5 or 5.6.
4. If the file is accepted, the screen shows the name typed in Performed by and any
   difference between the file and the Job item (for example the calibration date,
   or the resolution or unit). Tick each difference to update the Job item. Every
   difference must be ticked; if one is not, the import cannot be saved and is
   cancelled as a whole. [To be decided by the laboratory: what the technician does
   when a difference should not be applied, for example correct the file under
   section 5.5.]
5. Press **Save import**. The application stores the file with its SHA-256
   fingerprint, writes the values into the Draft and the ticked changes into the
   Job item, and records those Job item changes in the Job's log. The import then
   appears in the **Excel imports** list on the record page.
6. Check the calculated results in the application and commit the record as usual.
   The record stays a Draft until it is committed.

### 5.4 File refused because the application changed after the export

This applies when the screen says that the record (Draft) was changed in the
application after the export, that the Job or the item was changed after the
export, that the file is not the latest export of this record, or that the file's
template version is not the record's.

1. Do not change the refused file.
2. On the record page, press **Export Excel** to get a new file.
3. Copy the values from the refused file into the new file, following section 5.2.
   [To be decided by the laboratory: whether a second person checks the copied
   values against the refused file.]
4. Import the new file (section 5.3).
5. Keep the refused file, unchanged, in the laboratory's quality records outside
   the application, as original observations. The application does not store a
   refused file.

When the screen says that the file belongs to a different record, stop. Do not
import the file on any record page and do not copy its values. Tell the Quality
Manager, who decides what is done. Keep the file unchanged until then.

### 5.5 File refused for a value that can be corrected in the same file

This applies when the listed problems can be corrected in the file itself, for
example `1,000` in a number cell, Performed by blank, or a date not typed as
yyyy-mm-dd.

1. Before changing anything, save a copy of the file exactly as it is (in Excel:
   Save As, under a new name, in the .xlsx format).
2. Keep that copy, unchanged, in the laboratory's quality records outside the
   application.
3. Correct the listed cells in the other file, following section 5.2.
4. Import the corrected file (section 5.3). The application stores only the file
   actually imported.

### 5.6 File refused because it was already imported or is not an Excel Recorder file

The same export cannot be imported twice, and a file that is not an Excel Recorder
file exported from the application is refused. Do not import such a file again.

[To be decided by the laboratory: what the technician does next, for example ask
the Quality Manager; and what is done when a file is refused because the record is
no longer a Draft (it was committed before the import) or because the Job or item
is no longer found.]

## 6. Records

| Record | Where held | Retained |
|---|---|---|
| The Excel file actually imported, with its SHA-256 fingerprint | In the application, with the calibration record; it cannot be overwritten or deleted, by anyone | Per the laboratory's retention period for quality records |
| The list of imports of the record, every import kept: Performed by, the remark, the SHA-256, and a download of the stored file | In the application, on the record page (**Excel imports**) | As above |
| Changes to the Job item made by an import | In the Job's log in the application | As above |
| Refused files, and copies saved before a correction | In the laboratory's quality records outside the application (sections 5.4 and 5.5) | As above |

## 7. Known limitations and accepted risks

Stated openly so they can be answered if raised, rather than discovered.

| # | Limitation | Status |
|---|---|---|
| 1 | The locked cells of the Excel file are protected without a password, so anyone can unlock them. The control is the application's import check, which refuses a file with any problem. | Accepted |
| 2 | The application does not store a refused file. Refused files and copies saved before a correction are kept by the laboratory outside the application (sections 5.4 and 5.5). | Accepted |
| 3 | Saving an import was not exercised on the live site before release: the live check stopped at Check file. The first real import on site is the first live save. | Open — watch the first real import |
| 4 | A stored Excel file cannot be deleted, even one imported by mistake. | Accepted |
| 5 | The Reporting unit of a record cannot be cleared by an import: a file whose Reporting unit is blank while the record has one is refused. | Accepted |
| 6 | As far as known, the stored Excel files are not in the application's in-app backup. | Open |

## 8. Revision

To be completed by the laboratory in its usual format.
