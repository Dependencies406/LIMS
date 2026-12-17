/** @vitest-environment jsdom */
/**
 * phase95d2ExcelImportModal.test.tsx
 *
 * Phase 95D2 Task 2: ExcelImportModal with prepareExcelImport / saveExcelImport
 * mocked (the rest of the service module is the real one, so the size limit is
 * compared with the real EXCEL_IMPORT_MAX_BYTES; Firebase is the fake).
 */

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';

vi.mock('../../../../services/firebase', async () => {
  const { createFakeFirestore } = await import('../../../../services/__tests__/fakeFirestore');
  const { sharedFakeStorage } = await import('../../../../services/__tests__/fakeStorage');
  const fakeStorage = sharedFakeStorage();
  return {
    ...createFakeFirestore(),
    storage: fakeStorage.storage,
    storageRef: fakeStorage.storageRef,
    uploadBytesResumable: fakeStorage.uploadBytesResumable,
  };
});

vi.mock('../../../../services/excelRecorder/excelRecorderImportService', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  prepareExcelImport: vi.fn(),
  saveExcelImport: vi.fn(),
}));

import * as service from '../../../../services/excelRecorder/excelRecorderImportService';
import { ExcelImportModal, EXCEL_IMPORT_MODAL_MAX_BYTES, THAI_HINTS, problemLine } from '../ExcelImportModal';
import type { ExcelImportInfo } from '../../../../types';

const prepare = vi.mocked(service.prepareExcelImport);
const save = vi.mocked(service.saveExcelImport);

const LISTS = {
  template: { id: 'TPL', version: 1 } as any,
  standardOptions: [{ key: 'STD-1' }] as any,
  temperatureInstruments: [{ id: 'CAL-TMP-001' }] as any,
  recordStandardEquipment: [] as any,
};
const USER = { uid: 'tech1', name: 'Tech One' };
const INFO = { exportId: 'EXPORT-1', fileName: 'filled.xlsx' } as unknown as ExcelImportInfo;

const DIFFERENCES = [
  { field: 'calibrationDate', label: 'Calibration date', sheet: 'Record', cell: 'C6', fileValue: '2026-12-08', jobItemValue: '2026-10-01' },
  { field: 'uucResolution', label: 'UUC resolution', sheet: 'Record', cell: 'C9', fileValue: '0.1', jobItemValue: '' },
] as const;

function checkResult(overrides: Record<string, unknown> = {}) {
  return {
    ok: true,
    file: {} as any,
    check: { refusals: [], differences: [], draftUpdate: {} as any, performedBy: 'Somchai', recordRemark: '', ...overrides },
  } as any;
}

let onCancel: ReturnType<typeof vi.fn>;
let onImported: ReturnType<typeof vi.fn>;

beforeEach(() => {
  prepare.mockReset();
  save.mockReset();
  onCancel = vi.fn();
  onImported = vi.fn();
});
afterEach(cleanup);

function renderModal() {
  render(<ExcelImportModal recordId="REC-1" lists={LISTS} user={USER} onCancel={onCancel} onImported={onImported} />);
}

function xlsx(name: string, content: number[]): File {
  return new File([new Uint8Array(content)], name, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

const fileInput = () => screen.getByLabelText('Excel file') as HTMLInputElement;
const pick = (file: File) => fireEvent.change(fileInput(), { target: { files: [file] } });
const button = (text: string) => screen.getByText(text) as HTMLButtonElement;
const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
};

describe('the file', () => {
  it('accepts .xlsx; Check file and Save import are disabled until a file is picked and checked', () => {
    renderModal();
    expect(fileInput().getAttribute('accept')).toBe('.xlsx');
    expect(button('Check file').disabled).toBe(true);
    expect(button('Save import').disabled).toBe(true);
    pick(xlsx('a.xlsx', [1, 2, 3]));
    expect(button('Check file').disabled).toBe(false);
    expect(button('Save import').disabled).toBe(true);
  });

  it('the size limit equals EXCEL_IMPORT_MAX_BYTES; a larger file is refused before reading, the largest allowed is taken', () => {
    expect(EXCEL_IMPORT_MODAL_MAX_BYTES).toBe(service.EXCEL_IMPORT_MAX_BYTES);
    expect(EXCEL_IMPORT_MODAL_MAX_BYTES).toBe(10 * 1024 * 1024);
    renderModal();
    const big = xlsx('big.xlsx', [1]);
    Object.defineProperty(big, 'size', { value: service.EXCEL_IMPORT_MAX_BYTES + 1 });
    const read = vi.spyOn(big, 'arrayBuffer');
    pick(big);
    expect(screen.getByTestId('import-file-refusal').textContent).toBe(
      `"big.xlsx" is ${service.EXCEL_IMPORT_MAX_BYTES + 1} bytes; the largest file that can be imported is ${service.EXCEL_IMPORT_MAX_BYTES} bytes (10 MiB). It was not read.`,
    );
    expect(button('Check file').disabled).toBe(true);
    expect(read).not.toHaveBeenCalled();
    expect(prepare).not.toHaveBeenCalled();

    const largest = xlsx('largest.xlsx', [1]);
    Object.defineProperty(largest, 'size', { value: service.EXCEL_IMPORT_MAX_BYTES });
    pick(largest);
    expect(screen.queryByTestId('import-file-refusal')).toBeNull();
    expect(button('Check file').disabled).toBe(false);
  });
});

describe('Check file', () => {
  it('calls prepareExcelImport with the record id, the file bytes and the lists', async () => {
    prepare.mockResolvedValue(checkResult());
    renderModal();
    pick(xlsx('a.xlsx', [80, 75, 3, 4]));
    fireEvent.click(button('Check file'));
    await screen.findByTestId('import-accepted');
    expect(prepare).toHaveBeenCalledTimes(1);
    const input = prepare.mock.calls[0][0];
    expect(Object.keys(input).sort()).toEqual(['bytes', 'recordId', 'recordStandardEquipment', 'standardOptions', 'temperatureInstruments', 'template']);
    expect(input.recordId).toBe('REC-1');
    expect(input.bytes).toBeInstanceOf(Uint8Array);
    expect(Array.from(input.bytes)).toEqual([80, 75, 3, 4]);
    expect(input.template).toBe(LISTS.template);
    expect(input.standardOptions).toBe(LISTS.standardOptions);
    expect(input.temperatureInstruments).toBe(LISTS.temperatureInstruments);
    expect(input.recordStandardEquipment).toBe(LISTS.recordStandardEquipment);
  });

  it('stage read: every problem as "<sheet>!<cell> — <message>", with the Thai hint of CELL_VALUE on its own line', async () => {
    prepare.mockResolvedValue({
      ok: false,
      stage: 'read',
      problems: [
        { code: 'CELL_VALUE', message: 'Record!C6 holds a date, not text.', sheet: 'Record', cell: 'C6' },
        { code: 'SHEET_MISSING', message: 'The sheet "Lists" is not in the file.', sheet: 'Lists' },
        { code: 'BAD_META_JSON', message: 'cellMap is not valid JSON.' },
      ],
    } as any);
    renderModal();
    pick(xlsx('a.xlsx', [1]));
    fireEvent.click(button('Check file'));
    const list = await screen.findByTestId('import-refusals');
    const items = list.querySelectorAll('[data-testid="import-problem"]');
    expect(items).toHaveLength(3);
    expect(items[0].querySelector('p')!.textContent).toBe('Record!C6 — Record!C6 holds a date, not text.');
    expect(items[0].querySelector('[data-testid="import-problem-hint"]')!.textContent).toBe(
      'พิมพ์วันที่เป็นข้อความแบบ yyyy-mm-dd เช่น 2026-12-08 (ห้ามใช้รูปแบบวันที่ของ Excel หรือสูตร)',
    );
    expect(items[1].querySelector('p')!.textContent).toBe('Lists — The sheet "Lists" is not in the file.');
    expect(items[1].querySelector('[data-testid="import-problem-hint"]')).toBeNull(); // not in the E2 table
    expect(items[2].querySelector('p')!.textContent).toBe('cellMap is not valid JSON.');
    expect(screen.queryByTestId('import-accepted')).toBeNull();
    expect(button('Save import').disabled).toBe(true);
  });

  it('check refusals: listed with the VALUE_UNCLEAR hint; Save import stays disabled', async () => {
    prepare.mockResolvedValue(
      checkResult({
        refusals: [
          { code: 'VALUE_UNCLEAR', message: 'Record!D14 "1,000" is not a plain number.', sheet: 'Record', cell: 'D14' },
          { code: 'TEMPLATE_VERSION_MISMATCH', message: 'The file is for template version 2; this record is pinned to 1.' },
        ],
        draftUpdate: undefined,
      }),
    );
    renderModal();
    pick(xlsx('a.xlsx', [1]));
    fireEvent.click(button('Check file'));
    const list = await screen.findByTestId('import-refusals');
    const items = list.querySelectorAll('[data-testid="import-problem"]');
    expect(items[0].querySelector('p')!.textContent).toBe('Record!D14 — Record!D14 "1,000" is not a plain number.');
    expect(items[0].querySelector('[data-testid="import-problem-hint"]')!.textContent).toBe(
      'พิมพ์ตัวเลขล้วน ไม่มีจุลภาค % เครื่องหมายเงิน หรือขีด เช่น 1000 ไม่ใช่ 1,000',
    );
    expect(items[1].querySelector('[data-testid="import-problem-hint"]')).toBeNull();
    expect(screen.queryByTestId('import-accepted')).toBeNull();
    expect(screen.queryByTestId('import-warning')).toBeNull();
    expect(button('Save import').disabled).toBe(true);
  });

  it('stage check RECORD_NOT_FOUND is shown', async () => {
    prepare.mockResolvedValue({
      ok: false,
      stage: 'check',
      problems: [{ code: 'RECORD_NOT_FOUND', message: 'The record "REC-1" is not found: nothing can be imported into it.' }],
    } as any);
    renderModal();
    pick(xlsx('a.xlsx', [1]));
    fireEvent.click(button('Check file'));
    expect((await screen.findByTestId('import-refusals')).textContent).toBe(
      'The record "REC-1" is not found: nothing can be imported into it.',
    );
    expect(button('Save import').disabled).toBe(true);
  });

  it('a thrown prepare shows its message and nothing else happens', async () => {
    prepare.mockRejectedValue(new Error('Failed to get job: network down'));
    renderModal();
    pick(xlsx('a.xlsx', [1]));
    fireEvent.click(button('Check file'));
    expect((await screen.findByTestId('import-check-error')).textContent).toBe('Failed to get job: network down');
    expect(screen.queryByTestId('import-refusals')).toBeNull();
    expect(screen.queryByTestId('import-accepted')).toBeNull();
    expect(button('Save import').disabled).toBe(true);
    expect(button('Check file').disabled).toBe(false);
    expect(save).not.toHaveBeenCalled();
    expect(onImported).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
  });
});

describe('no refusal: Performed by, Remark, differences, warning, Save import', () => {
  it('shows Performed by, the Remark, each difference with its tick box, and the warning', async () => {
    prepare.mockResolvedValue(checkResult({ differences: [...DIFFERENCES], recordRemark: 'Line 1\nLine 2' }));
    renderModal();
    pick(xlsx('a.xlsx', [1]));
    fireEvent.click(button('Check file'));
    await screen.findByTestId('import-accepted');
    expect(screen.getByTestId('import-performed-by').textContent).toBe('Performed by: Somchai');
    expect(screen.getByTestId('import-remark').textContent).toBe('Remark: Line 1\nLine 2');
    expect(screen.getAllByTestId('import-difference').map((el) => el.textContent)).toEqual([
      'Calibration date: Job item 2026-10-01 -> file 2026-12-08',
      'UUC resolution: Job item (blank) -> file 0.1',
    ]);
    expect(screen.getAllByLabelText('Update the Job item')).toHaveLength(2);
    expect(screen.getByTestId('import-warning').textContent).toBe(
      'Saving replaces everything in this Draft with the Excel values. Anything typed on this page and not saved is lost.',
    );
  });

  it('a blank Remark is not shown; with no difference Save import is enabled at once', async () => {
    prepare.mockResolvedValue(checkResult());
    renderModal();
    pick(xlsx('a.xlsx', [1]));
    fireEvent.click(button('Check file'));
    await screen.findByTestId('import-accepted');
    expect(screen.queryByTestId('import-remark')).toBeNull();
    expect(screen.queryByTestId('import-differences')).toBeNull();
    expect(button('Save import').disabled).toBe(false);
  });

  it('Save import is enabled only when every difference is ticked (D2)', async () => {
    prepare.mockResolvedValue(checkResult({ differences: [...DIFFERENCES] }));
    renderModal();
    pick(xlsx('a.xlsx', [1]));
    fireEvent.click(button('Check file'));
    await screen.findByTestId('import-accepted');
    const [first, second] = screen.getAllByLabelText('Update the Job item');
    expect(button('Save import').disabled).toBe(true);
    fireEvent.click(first);
    expect(button('Save import').disabled).toBe(true);
    fireEvent.click(second);
    expect(button('Save import').disabled).toBe(false);
    fireEvent.click(first);
    expect(button('Save import').disabled).toBe(true);
  });

  it('saves with exactly the checked bytes, the differences, the user and the lists, then calls onImported', async () => {
    prepare.mockResolvedValue(checkResult({ differences: [...DIFFERENCES] }));
    save.mockResolvedValue({ ok: true, info: INFO });
    renderModal();
    pick(xlsx('filled.xlsx', [9, 8, 7]));
    fireEvent.click(button('Check file'));
    await screen.findByTestId('import-accepted');
    for (const box of screen.getAllByLabelText('Update the Job item')) fireEvent.click(box);
    fireEvent.click(button('Save import'));
    await waitFor(() => expect(onImported).toHaveBeenCalledWith(INFO));

    expect(save).toHaveBeenCalledTimes(1);
    const input = save.mock.calls[0][0];
    expect(input).toEqual({
      recordId: 'REC-1',
      fileName: 'filled.xlsx',
      bytes: prepare.mock.calls[0][0].bytes,
      confirmedDifferences: [...DIFFERENCES],
      user: USER,
      template: LISTS.template,
      standardOptions: LISTS.standardOptions,
      temperatureInstruments: LISTS.temperatureInstruments,
      recordStandardEquipment: LISTS.recordStandardEquipment,
    });
    expect(input.bytes).toBe(prepare.mock.calls[0][0].bytes); // the SAME bytes that were checked
    expect(input.confirmedDifferences).toBe((await prepare.mock.results[0].value).check.differences);
    // Saved: nothing more can be done here; the page reloads and closes the overlay.
    expect(screen.getByText('Import saved. Reloading the Draft…')).toBeTruthy();
    expect(button('Cancel').disabled).toBe(true);
    expect(button('Save import').disabled).toBe(true);
    expect(button('Check file').disabled).toBe(true);
  });
});

describe('a failed save', () => {
  async function failWith(result: unknown) {
    prepare.mockResolvedValue(checkResult());
    save.mockResolvedValue(result as any);
    renderModal();
    pick(xlsx('a.xlsx', [1]));
    fireEvent.click(button('Check file'));
    await screen.findByTestId('import-accepted');
    fireEvent.click(button('Save import'));
    return screen.findByTestId('import-save-failure');
  }

  it('stage storage, STORED_FILE_MISMATCH: the stage, the problem and "Ask an admin"', async () => {
    const box = await failWith({
      ok: false,
      stage: 'storage',
      problems: [{ code: 'STORED_FILE_MISMATCH', message: "Storage already holds a different file at 'records/REC-1/excelImports/AB'." }],
    });
    expect(box.textContent).toContain('Stage: storage');
    expect(box.querySelector('[data-testid="import-problem"]')!.textContent).toBe(
      "Storage already holds a different file at 'records/REC-1/excelImports/AB'.",
    );
    expect(box.textContent).toContain('Ask an admin: the stored file can never be removed (D4).');
    expect(box.textContent).not.toContain('importing the same file again reuses it');
    expect(onImported).not.toHaveBeenCalled();
    expect(button('Save import').disabled).toBe(false); // may be tried again
    expect(button('Cancel').disabled).toBe(false);
  });

  it('stage storage, STORED_SIZE_MISMATCH: "Ask an admin" too', async () => {
    const box = await failWith({
      ok: false,
      stage: 'storage',
      problems: [{ code: 'STORED_SIZE_MISMATCH', message: 'The original file was stored with 10 bytes, not the 11 given.' }],
    });
    expect(box.textContent).toContain('Ask an admin: the stored file can never be removed (D4).');
  });

  it('stage storage, STORAGE_FAILED: no admin line', async () => {
    const box = await failWith({
      ok: false,
      stage: 'storage',
      problems: [{ code: 'STORAGE_FAILED', message: 'The original file could not be stored.' }],
    });
    expect(box.textContent).toContain('Stage: storage');
    expect(box.textContent).not.toContain('Ask an admin');
  });

  it('stage save: the problems with their Thai hint, and "the original file is kept in storage"', async () => {
    const box = await failWith({
      ok: false,
      stage: 'save',
      problems: [{ code: 'DRAFT_CHANGED', message: 'The Draft was changed in LIMS after this file was exported.' }],
    });
    expect(box.textContent).toContain('Stage: save');
    expect(box.querySelector('[data-testid="import-problem-hint"]')!.textContent).toBe(
      'Draft ถูกแก้ใน LIMS หลังจาก Export แล้ว ให้ Export ใหม่และกรอกในไฟล์ใหม่',
    );
    expect(box.textContent).toContain('The original file is kept in storage; importing the same file again reuses it.');
  });

  it('stage check, ALREADY_IMPORTED: listed with its hint', async () => {
    const box = await failWith({
      ok: false,
      stage: 'check',
      problems: [{ code: 'ALREADY_IMPORTED', message: 'This export was already imported.' }],
    });
    expect(box.textContent).toContain('Stage: check');
    expect(box.querySelector('[data-testid="import-problem-hint"]')!.textContent).toBe('ไฟล์นี้ถูก import ไปแล้ว');
  });
});

describe('while checking or saving', () => {
  it('checking: Check file and Save import disabled, Cancel enabled', async () => {
    const pending = deferred<any>();
    prepare.mockReturnValue(pending.promise);
    renderModal();
    pick(xlsx('a.xlsx', [1]));
    fireEvent.click(button('Check file'));
    await waitFor(() => expect(prepare).toHaveBeenCalled());
    expect(button('Checking…').disabled).toBe(true);
    expect(button('Save import').disabled).toBe(true);
    expect(fileInput().disabled).toBe(true);
    expect(button('Cancel').disabled).toBe(false);
    fireEvent.click(button('Cancel'));
    expect(onCancel).toHaveBeenCalledTimes(1);
    pending.resolve(checkResult());
    await screen.findByTestId('import-accepted');
    expect(button('Check file').disabled).toBe(false);
  });

  it('saving: every button disabled, Cancel included; a failure enables them again', async () => {
    prepare.mockResolvedValue(checkResult());
    const pending = deferred<any>();
    save.mockReturnValue(pending.promise);
    renderModal();
    pick(xlsx('a.xlsx', [1]));
    fireEvent.click(button('Check file'));
    await screen.findByTestId('import-accepted');
    fireEvent.click(button('Save import'));
    await waitFor(() => expect(save).toHaveBeenCalled());
    expect(button('Saving…').disabled).toBe(true);
    expect(button('Cancel').disabled).toBe(true);
    expect(button('Check file').disabled).toBe(true);
    expect(fileInput().disabled).toBe(true);
    pending.resolve({ ok: false, stage: 'storage', problems: [{ code: 'STORAGE_FAILED', message: 'x' }] });
    await screen.findByTestId('import-save-failure');
    expect(button('Cancel').disabled).toBe(false);
    expect(button('Save import').disabled).toBe(false);
  });

  it('a thrown save shows its message; onImported is not called', async () => {
    prepare.mockResolvedValue(checkResult());
    save.mockRejectedValue(new Error('boom'));
    renderModal();
    pick(xlsx('a.xlsx', [1]));
    fireEvent.click(button('Check file'));
    await screen.findByTestId('import-accepted');
    fireEvent.click(button('Save import'));
    expect((await screen.findByTestId('import-save-error')).textContent).toBe('boom');
    expect(onImported).not.toHaveBeenCalled();
  });
});

describe('picking another file', () => {
  it('resets the panel; the next save sends the bytes of the file checked last', async () => {
    prepare.mockResolvedValueOnce(checkResult({ differences: [...DIFFERENCES] }));
    renderModal();
    pick(xlsx('first.xlsx', [1, 1]));
    fireEvent.click(button('Check file'));
    await screen.findByTestId('import-accepted');
    for (const box of screen.getAllByLabelText('Update the Job item')) fireEvent.click(box);
    expect(button('Save import').disabled).toBe(false);

    pick(xlsx('second.xlsx', [2, 2, 2]));
    expect(screen.queryByTestId('import-accepted')).toBeNull();
    expect(screen.queryByTestId('import-differences')).toBeNull();
    expect(button('Save import').disabled).toBe(true);

    prepare.mockResolvedValueOnce(checkResult({ differences: [...DIFFERENCES] }));
    save.mockResolvedValue({ ok: true, info: INFO });
    fireEvent.click(button('Check file'));
    await screen.findByTestId('import-accepted');
    const boxes = screen.getAllByLabelText('Update the Job item') as HTMLInputElement[];
    expect(boxes.map((box) => box.checked)).toEqual([false, false]); // ticks reset
    for (const box of boxes) fireEvent.click(box);
    fireEvent.click(button('Save import'));
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0].fileName).toBe('second.xlsx');
    expect(Array.from(save.mock.calls[0][0].bytes)).toEqual([2, 2, 2]);
    expect(save.mock.calls[0][0].bytes).toBe(prepare.mock.calls[1][0].bytes);
  });

  it('a refused (too large) pick also clears an earlier result', async () => {
    prepare.mockResolvedValue(checkResult());
    renderModal();
    pick(xlsx('a.xlsx', [1]));
    fireEvent.click(button('Check file'));
    await screen.findByTestId('import-accepted');
    const big = xlsx('big.xlsx', [1]);
    Object.defineProperty(big, 'size', { value: EXCEL_IMPORT_MODAL_MAX_BYTES + 1 });
    pick(big);
    expect(screen.queryByTestId('import-accepted')).toBeNull();
    expect(button('Save import').disabled).toBe(true);
    expect(button('Check file').disabled).toBe(true);
  });
});

describe('the Thai hints (E2) and the problem line', () => {
  it('exactly these codes have a hint', () => {
    const date = 'พิมพ์วันที่เป็นข้อความแบบ yyyy-mm-dd เช่น 2026-12-08 (ห้ามใช้รูปแบบวันที่ของ Excel หรือสูตร)';
    const pickHint = 'เลือกจากรายการในช่องนั้น ค่านี้อาจถูกยกเลิกใน LIMS แล้ว';
    const xlsxHint = 'ใช้ไฟล์ .xlsx ที่ Export จาก LIMS และบันทึกเป็น .xlsx เท่านั้น';
    expect(THAI_HINTS).toEqual({
      CELL_VALUE: date,
      VALUE_BAD_DATE: date,
      CALIBRATION_DATE_BLANK: date,
      VALUE_UNCLEAR: 'พิมพ์ตัวเลขล้วน ไม่มีจุลภาค % เครื่องหมายเงิน หรือขีด เช่น 1000 ไม่ใช่ 1,000',
      VALUE_NOT_NUMBER: 'ช่องนี้ต้องเป็นตัวเลข',
      VALUE_NOT_ALLOWED: pickHint,
      LABEL_NOT_IN_LIST: pickHint,
      DRAFT_CHANGED: 'Draft ถูกแก้ใน LIMS หลังจาก Export แล้ว ให้ Export ใหม่และกรอกในไฟล์ใหม่',
      NOT_LATEST_EXPORT: 'ไฟล์นี้ไม่ใช่ไฟล์ที่ Export ล่าสุดของ record นี้',
      ALREADY_IMPORTED: 'ไฟล์นี้ถูก import ไปแล้ว',
      JOB_ITEM_CHANGED: 'ข้อมูล Job หรือ item ถูกแก้ใน LIMS หลังจาก Export แล้ว ให้ Export ใหม่',
      PERFORMED_BY_BLANK: 'กรอกชื่อผู้ปฏิบัติงานจริงในช่อง Performed by',
      NOT_XLSX: xlsxHint,
      NO_META_SHEET: xlsxHint,
      WRONG_FORMAT: xlsxHint,
    });
  });

  it('problemLine names sheet!cell only when given', () => {
    expect(problemLine({ code: 'X', message: 'm', sheet: 'S', cell: 'A1' })).toBe('S!A1 — m');
    expect(problemLine({ code: 'X', message: 'm', sheet: 'S' })).toBe('S — m');
    expect(problemLine({ code: 'X', message: 'm', cell: 'A1' })).toBe('A1 — m');
    expect(problemLine({ code: 'X', message: 'm' })).toBe('m');
  });
});
