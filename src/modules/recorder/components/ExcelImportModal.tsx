/**
 * ExcelImportModal.tsx
 *
 * Phase 95D2 Task 2: the Import Excel overlay on the record page (Draft only).
 * Pick the filled .xlsx exported from this record -> "Check file"
 * (prepareExcelImport: reads and checks, writes nothing) -> tick every Job item
 * difference (D2) -> "Save import" (saveExcelImport, with the SAME bytes that
 * were checked). On success it calls onImported; the page then reloads the
 * Draft and closes this overlay. The page holds autosave off while it is open.
 *
 * The import service (and exceljs with it) is loaded only on click, with a
 * dynamic import, so it is not part of the record page's own load; its types
 * come in with `import type` only. Messages are the service's English ones,
 * plus a Thai hint line for the codes in THAI_HINTS (owner ruling E2).
 */

import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ExcelImportInfo } from '../../../types';
import type {
  ExcelImportListsInput,
  prepareExcelImport,
  saveExcelImport,
} from '../../../services/excelRecorder/excelRecorderImportService';

export interface ExcelImportModalProps {
  recordId: string;
  lists: ExcelImportListsInput;
  user: { uid: string; name: string };
  onCancel: () => void;
  onImported: (info: ExcelImportInfo) => void;
}

/**
 * The largest file this screen reads: 10 MiB. Kept equal to the service's
 * EXCEL_IMPORT_MAX_BYTES (tested) — written out here so the page does not
 * load the service, and exceljs with it, just to read one number.
 */
export const EXCEL_IMPORT_MODAL_MAX_BYTES = 10 * 1024 * 1024;

/** Owner ruling E2: a Thai hint line for these codes only. */
export const THAI_HINTS: Readonly<Record<string, string>> = (() => {
  const date = 'พิมพ์วันที่เป็นข้อความแบบ yyyy-mm-dd เช่น 2026-12-08 (ห้ามใช้รูปแบบวันที่ของ Excel หรือสูตร)';
  const pick = 'เลือกจากรายการในช่องนั้น ค่านี้อาจถูกยกเลิกใน LIMS แล้ว';
  const xlsx = 'ใช้ไฟล์ .xlsx ที่ Export จาก LIMS และบันทึกเป็น .xlsx เท่านั้น';
  return {
    CELL_VALUE: date,
    VALUE_BAD_DATE: date,
    CALIBRATION_DATE_BLANK: date,
    VALUE_UNCLEAR: 'พิมพ์ตัวเลขล้วน ไม่มีจุลภาค % เครื่องหมายเงิน หรือขีด เช่น 1000 ไม่ใช่ 1,000',
    VALUE_NOT_NUMBER: 'ช่องนี้ต้องเป็นตัวเลข',
    VALUE_NOT_ALLOWED: pick,
    LABEL_NOT_IN_LIST: pick,
    DRAFT_CHANGED: 'Draft ถูกแก้ใน LIMS หลังจาก Export แล้ว ให้ Export ใหม่และกรอกในไฟล์ใหม่',
    NOT_LATEST_EXPORT: 'ไฟล์นี้ไม่ใช่ไฟล์ที่ Export ล่าสุดของ record นี้',
    ALREADY_IMPORTED: 'ไฟล์นี้ถูก import ไปแล้ว',
    JOB_ITEM_CHANGED: 'ข้อมูล Job หรือ item ถูกแก้ใน LIMS หลังจาก Export แล้ว ให้ Export ใหม่',
    PERFORMED_BY_BLANK: 'กรอกชื่อผู้ปฏิบัติงานจริงในช่อง Performed by',
    NOT_XLSX: xlsx,
    NO_META_SHEET: xlsx,
    WRONG_FORMAT: xlsx,
  };
})();

type Prepared = Awaited<ReturnType<typeof prepareExcelImport>>;
type Saved = Awaited<ReturnType<typeof saveExcelImport>>;
type SaveFailure = Extract<Saved, { ok: false }>;
type Problem = { code: string; message: string; sheet?: string; cell?: string };

const reasonOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** "<sheet>!<cell> — <message>", the sheet and cell only when given. */
export function problemLine(problem: Problem): string {
  const where =
    problem.sheet && problem.cell ? `${problem.sheet}!${problem.cell}` : problem.sheet || problem.cell || '';
  return where ? `${where} — ${problem.message}` : problem.message;
}

function ProblemList({ problems, testId }: { problems: Problem[]; testId: string }) {
  return (
    <ul className="space-y-2" data-testid={testId}>
      {problems.map((problem, i) => (
        <li key={i} className="text-sm text-red-800" data-testid="import-problem">
          <p>{problemLine(problem)}</p>
          {THAI_HINTS[problem.code] && (
            <p className="text-red-700" data-testid="import-problem-hint">
              {THAI_HINTS[problem.code]}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

export const ExcelImportModal: React.FC<ExcelImportModalProps> = ({ recordId, lists, user, onCancel, onImported }) => {
  const [file, setFile] = useState<File | null>(null);
  const [fileRefusal, setFileRefusal] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  // What was checked: the bytes and the result, kept together so Save sends exactly these bytes.
  const [checked, setChecked] = useState<{ bytes: Uint8Array; prepared: Prepared } | null>(null);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [ticks, setTicks] = useState<boolean[]>([]);
  const [saveFailure, setSaveFailure] = useState<SaveFailure | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  // Bumped on each pick, so a check still running for an earlier file is ignored.
  const pickRef = useRef(0);

  const busy = checking || saving || saved;

  const handlePick = (event: React.ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0] ?? null;
    pickRef.current += 1;
    setChecked(null);
    setCheckError(null);
    setTicks([]);
    setSaveFailure(null);
    setSaveError(null);
    setFileRefusal(null);
    setFile(null);
    if (!picked) return;
    if (picked.size > EXCEL_IMPORT_MODAL_MAX_BYTES) {
      setFileRefusal(
        `"${picked.name}" is ${picked.size} bytes; the largest file that can be imported is ${EXCEL_IMPORT_MODAL_MAX_BYTES} bytes (10 MiB). It was not read.`,
      );
      return;
    }
    setFile(picked);
  };

  const handleCheck = async () => {
    if (!file) return;
    const pick = pickRef.current;
    setChecking(true);
    setChecked(null);
    setCheckError(null);
    setTicks([]);
    setSaveFailure(null);
    setSaveError(null);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const service = await import('../../../services/excelRecorder/excelRecorderImportService');
      const prepared = await service.prepareExcelImport({ recordId, bytes, ...lists });
      if (pick !== pickRef.current) return;
      setChecked({ bytes, prepared });
      setTicks(prepared.ok ? prepared.check.differences.map(() => false) : []);
    } catch (error) {
      if (pick !== pickRef.current) return;
      setCheckError(reasonOf(error));
    } finally {
      if (pick === pickRef.current) setChecking(false);
    }
  };

  const prepared = checked?.prepared ?? null;
  const refusals: Problem[] | null = !prepared
    ? null
    : !prepared.ok
      ? prepared.problems
      : prepared.check.refusals.length > 0
        ? prepared.check.refusals
        : null;
  const accepted = prepared && prepared.ok && prepared.check.refusals.length === 0 ? prepared : null;
  const allTicked = accepted !== null && ticks.length === accepted.check.differences.length && ticks.every(Boolean);

  const handleSave = async () => {
    if (!file || !checked || !accepted || !allTicked) return;
    setSaving(true);
    setSaveFailure(null);
    setSaveError(null);
    try {
      const service = await import('../../../services/excelRecorder/excelRecorderImportService');
      const result = await service.saveExcelImport({
        recordId,
        fileName: file.name,
        bytes: checked.bytes,
        confirmedDifferences: accepted.check.differences,
        user,
        ...lists,
      });
      if (result.ok) {
        setSaved(true);
        onImported(result.info);
        return;
      }
      setSaveFailure(result);
    } catch (error) {
      setSaveError(reasonOf(error));
    } finally {
      setSaving(false);
    }
  };

  const storedFileProblem = saveFailure?.problems.some(
    (problem) => problem.code === 'STORED_FILE_MISMATCH' || problem.code === 'STORED_SIZE_MISMATCH',
  );

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-xl shadow-xl p-6 space-y-4"
        role="dialog"
        aria-label="Import Excel"
      >
        <h2 className="text-lg font-semibold text-gray-900">Import Excel</h2>
        <p className="text-sm text-gray-600">
          Pick the filled .xlsx file exported from this record, then Check file. Nothing is saved before Save import.
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <label className="text-sm font-medium text-gray-700" htmlFor="excel-import-file">
            Excel file
          </label>
          <input
            id="excel-import-file"
            type="file"
            accept=".xlsx"
            disabled={busy}
            onChange={handlePick}
            className="text-sm"
          />
          <button
            type="button"
            disabled={!file || busy}
            onClick={() => void handleCheck()}
            className="px-3 py-1.5 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {checking ? 'Checking…' : 'Check file'}
          </button>
        </div>

        {fileRefusal && (
          <p className="text-sm text-red-800" data-testid="import-file-refusal">{fileRefusal}</p>
        )}

        {checkError && (
          <p className="text-sm text-red-800" data-testid="import-check-error">{checkError}</p>
        )}

        {refusals && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg space-y-2">
            <p className="text-sm font-semibold text-red-800">This file cannot be imported:</p>
            <ProblemList problems={refusals} testId="import-refusals" />
          </div>
        )}

        {accepted && (
          <div className="space-y-3" data-testid="import-accepted">
            <div className="text-sm text-gray-800 space-y-1">
              <p data-testid="import-performed-by">
                <span className="font-medium">Performed by:</span> {accepted.check.performedBy}
              </p>
              {accepted.check.recordRemark !== '' && (
                <p className="whitespace-pre-line" data-testid="import-remark">
                  <span className="font-medium">Remark:</span> {accepted.check.recordRemark}
                </p>
              )}
            </div>
            {accepted.check.differences.length > 0 && (
              <div className="space-y-1.5" data-testid="import-differences">
                <p className="text-sm font-semibold text-gray-900">
                  The file differs from the Job item. Tick each one to update the Job item:
                </p>
                {accepted.check.differences.map((difference, i) => (
                  <div key={`${difference.field}-${i}`} className="flex flex-wrap items-center gap-3 text-sm">
                    <span data-testid="import-difference">
                      {`${difference.label}: Job item ${difference.jobItemValue || '(blank)'} -> file ${difference.fileValue}`}
                    </span>
                    <label className="flex items-center gap-1 text-gray-700">
                      <input
                        type="checkbox"
                        checked={ticks[i] ?? false}
                        disabled={busy}
                        onChange={(event) => {
                          const checkedNow = event.target.checked;
                          setTicks((current) => current.map((tick, j) => (j === i ? checkedNow : tick)));
                        }}
                      />
                      Update the Job item
                    </label>
                  </div>
                ))}
              </div>
            )}
            <p className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800" data-testid="import-warning">
              Saving replaces everything in this Draft with the Excel values. Anything typed on this page and not saved is lost.
            </p>
          </div>
        )}

        {saveFailure && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg space-y-2" data-testid="import-save-failure">
            <p className="text-sm font-semibold text-red-800">The import was not saved.</p>
            <p className="text-sm text-red-800">Stage: {saveFailure.stage}</p>
            <ProblemList problems={saveFailure.problems} testId="import-save-problems" />
            {storedFileProblem && (
              <p className="text-sm text-red-800">Ask an admin: the stored file can never be removed (D4).</p>
            )}
            {saveFailure.stage === 'save' && (
              <p className="text-sm text-red-800">The original file is kept in storage; importing the same file again reuses it.</p>
            )}
          </div>
        )}

        {saveError && (
          <p className="text-sm text-red-800" data-testid="import-save-error">{saveError}</p>
        )}

        {saved && <p className="text-sm text-green-800">Import saved. Reloading the Draft…</p>}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving || saved}
            className="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!allTicked || busy}
            onClick={() => void handleSave()}
            className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? 'Saving…' : 'Save import'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default ExcelImportModal;
