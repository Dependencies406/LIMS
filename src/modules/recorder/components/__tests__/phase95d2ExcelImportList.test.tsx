/** @vitest-environment jsdom */
/**
 * phase95d2ExcelImportList.test.tsx
 *
 * Phase 95D2 Task 3: ExcelImportList (Firebase mocked) — the fields of each
 * entry, oldest first, Download (getDownloadURL of the entry's storagePath,
 * opened in a new tab), a Download error beside the button, and nothing at all
 * when there is no import.
 */

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';

vi.mock('../../../../services/firebase', () => ({
  storage: { name: 'fake-storage' },
  storageRef: vi.fn((_storage: unknown, path: string) => ({ fullPath: path })),
  getDownloadURL: vi.fn(),
}));

import * as firebase from '../../../../services/firebase';
import { ExcelImportList } from '../ExcelImportList';
import type { ExcelImportInfo } from '../../../../types';

const getDownloadURL = vi.mocked(firebase.getDownloadURL);
const storageRef = vi.mocked(firebase.storageRef);

const SHA_1 = '0123456789ABCDEF'.repeat(4);
const SHA_2 = 'FEDCBA9876543210'.repeat(4);

const FIRST: ExcelImportInfo = {
  exportId: 'EXPORT-1',
  importedAt: '2026-12-08T03:04:00.000Z',
  importedBy: 'tech1',
  importedByName: 'Tech One',
  fileName: 'JOB1_SN-1_first.xlsx',
  storagePath: `records/REC-1/excelImports/${SHA_1}`,
  sha256: SHA_1,
  bytes: 1234,
  templateVersion: 1,
  performedBy: 'Somchai',
  recordRemark: 'Line 1\nLine 2',
  jobItemChanges: [
    { field: 'calibrationDate', label: 'Calibration date', from: '2026-10-01', to: '2026-12-08' },
    { field: 'uucResolution', label: 'UUC resolution', from: '', to: '0.1' },
  ],
};
const SECOND: ExcelImportInfo = {
  ...FIRST,
  exportId: 'EXPORT-2',
  importedAt: '2026-12-09T05:06:00.000Z',
  importedByName: 'Tech Two',
  fileName: 'JOB1_SN-1_second.xlsx',
  storagePath: `records/REC-1/excelImports/${SHA_2}`,
  sha256: SHA_2,
  performedBy: 'Somsri',
  recordRemark: '',
  jobItemChanges: [],
};

const enGB = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

let open: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  getDownloadURL.mockReset();
  storageRef.mockClear();
  open = vi.spyOn(window, 'open').mockReturnValue(null);
});
afterEach(() => {
  cleanup();
  open.mockRestore();
});

describe('ExcelImportList', () => {
  it('renders nothing when there is no import (undefined or [])', () => {
    const { container, rerender } = render(<ExcelImportList imports={undefined} />);
    expect(container.innerHTML).toBe('');
    rerender(<ExcelImportList imports={[]} />);
    expect(container.innerHTML).toBe('');
    expect(screen.queryByText('Excel imports')).toBeNull();
  });

  it('titled "Excel imports"; entries oldest first, as stored (D5)', () => {
    render(<ExcelImportList imports={[FIRST, SECOND]} />);
    expect(screen.getByText('Excel imports')).toBeTruthy();
    expect(screen.getAllByTestId('excel-import-file').map((el) => el.textContent)).toEqual([
      'File: JOB1_SN-1_first.xlsx',
      'File: JOB1_SN-1_second.xlsx',
    ]);
  });

  it('each entry: imported at (en-GB) and by, file, Performed by, Remark, Job item changes, SHA-256 (12 + full in title)', () => {
    render(<ExcelImportList imports={[FIRST, SECOND]} />);
    const [first, second] = screen.getAllByTestId('excel-import-entry');
    const one = within(first);
    expect(one.getByTestId('excel-import-when').textContent).toBe(`Imported ${enGB(FIRST.importedAt)} by Tech One`);
    expect(one.getByTestId('excel-import-performed-by').textContent).toBe('Performed by: Somchai');
    expect(one.getByTestId('excel-import-remark').textContent).toBe('Remark: Line 1\nLine 2');
    expect(Array.from(one.getByTestId('excel-import-changes').querySelectorAll('li')).map((li) => li.textContent)).toEqual([
      'Calibration date: 2026-10-01 -> 2026-12-08',
      'UUC resolution: (blank) -> 0.1',
    ]);
    const sha = one.getByTestId('excel-import-sha');
    expect(sha.textContent).toBe('0123456789AB');
    expect(sha.getAttribute('title')).toBe(SHA_1);

    const two = within(second);
    expect(two.getByTestId('excel-import-when').textContent).toBe(`Imported ${enGB(SECOND.importedAt)} by Tech Two`);
    expect(two.queryByTestId('excel-import-remark')).toBeNull(); // '' is not shown
    expect(two.queryByTestId('excel-import-changes')).toBeNull(); // none
    expect(two.getByTestId('excel-import-sha').textContent).toBe('FEDCBA987654');
  });

  it('Download opens getDownloadURL(storageRef(storage, storagePath)) in a new tab', async () => {
    getDownloadURL.mockResolvedValue('https://storage.example/file?token=t');
    render(<ExcelImportList imports={[FIRST, SECOND]} />);
    fireEvent.click(within(screen.getAllByTestId('excel-import-entry')[1]).getByText('Download'));
    await waitFor(() => expect(open).toHaveBeenCalledTimes(1));
    expect(storageRef).toHaveBeenCalledWith(firebase.storage, SECOND.storagePath);
    expect(getDownloadURL).toHaveBeenCalledWith({ fullPath: SECOND.storagePath });
    expect(open.mock.calls[0][0]).toBe('https://storage.example/file?token=t');
    expect(open.mock.calls[0][1]).toBe('_blank');
    expect(screen.queryByTestId('excel-import-download-error')).toBeNull();
  });

  it('a Download error is shown beside that entry\'s button; nothing is opened', async () => {
    getDownloadURL.mockRejectedValue(new Error('Firebase Storage: User does not have permission (storage/unauthorized)'));
    render(<ExcelImportList imports={[FIRST, SECOND]} />);
    const first = screen.getAllByTestId('excel-import-entry')[0];
    fireEvent.click(within(first).getByText('Download'));
    expect((await within(first).findByTestId('excel-import-download-error')).textContent).toBe(
      'Firebase Storage: User does not have permission (storage/unauthorized)',
    );
    expect(within(screen.getAllByTestId('excel-import-entry')[1]).queryByTestId('excel-import-download-error')).toBeNull();
    expect(open).not.toHaveBeenCalled();
  });
});
