/** @vitest-environment jsdom */
/**
 * Phase 85A — Backup & Export window: "Download Templates" and "Download Calibration Records".
 * - each new button calls its own download once and shows its own success box (file name + counts);
 * - the Records button passes includeVoided from the shared tick box;
 * - the Jobs button still calls downloadBackup + saveBackupHistory; the new buttons never save history;
 * - while any download runs, every download button is disabled; an error shows "Export failed".
 */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, act } from '@testing-library/react';

vi.mock('../../services/driveBackupService', () => ({
  downloadBackup: vi.fn(),
  saveBackupHistory: vi.fn(),
  getBackupHistory: vi.fn(() => []),
  clearBackupHistory: vi.fn(),
}));

vi.mock('../../services/backupExportService', () => ({
  downloadTemplatesBackup: vi.fn(),
  downloadRecordsBackup: vi.fn(),
}));

import { DriveBackupModal } from '../DriveBackupModal';
import * as drive from '../../services/driveBackupService';
import * as exportSvc from '../../services/backupExportService';

// This project has no global RTL setupFiles — cleanup is not automatic.
afterEach(cleanup);

const templatesResult = {
  fileName: 'LIMS_Templates_2026-11-26_10-00-00.zip',
  fileSizeKb: 12,
  manifest: {
    kind: 'templates' as const,
    exportedAt: '2026-11-26T10:00:00.000Z',
    appVersion: 'LIMS' as const,
    collections: {
      recorderTemplates: 3,
      recorderTemplateVersions: 7,
      recorderTemplateActiveLocks: 3,
      pdf_templates: 4,
      pdfTemplateVersions: 9,
      pdfTemplateArchive: 0,
    },
  },
};

const recordsResult = {
  fileName: 'LIMS_Records_2026-11-26_10-00-00.zip',
  fileSizeKb: 30,
  manifest: {
    kind: 'records' as const,
    exportedAt: '2026-11-26T10:00:00.000Z',
    appVersion: 'LIMS' as const,
    collections: { records: 5, recordNumberCounters: 2 },
    includeVoided: false,
    voidedLeftOut: 1,
  },
};

const jobsResult = {
  fileName: 'LIMS_Backup_2026-11-26_10-00-00.zip',
  totalJobs: 2,
  totalAttachments: 0,
  failedAttachments: 0,
  exportedAt: '2026-11-26T10:00:00.000Z',
  fileSizeKb: 5,
};

function button(name: string): HTMLButtonElement {
  return screen.getByRole('button', { name }) as HTMLButtonElement;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(drive.getBackupHistory).mockReturnValue([]);
});

describe('Phase 85A — DriveBackupModal', () => {
  it('shows the new tick box label and the "Other backups" section', () => {
    render(<DriveBackupModal isOpen onClose={() => {}} />);
    expect(screen.getByText('Include deleted jobs and voided calibration records')).toBeTruthy();
    expect(screen.getByText('Jobs moved to the Recycle Bin; records voided into the Recycle Bin')).toBeTruthy();
    expect(screen.getByText('Other backups (separate ZIP files)')).toBeTruthy();
    expect(screen.getByText('Recorder Templates and PDF templates, with every version.')).toBeTruthy();
  });

  it('a. "Download Templates" calls downloadTemplatesBackup once; success box shows file name and counts', async () => {
    vi.mocked(exportSvc.downloadTemplatesBackup).mockResolvedValue(templatesResult);
    render(<DriveBackupModal isOpen onClose={() => {}} />);

    fireEvent.click(button('Download Templates'));

    await screen.findByText(templatesResult.fileName);
    expect(exportSvc.downloadTemplatesBackup).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Backup downloaded successfully')).toBeTruthy();
    for (const [name, count] of Object.entries(templatesResult.manifest.collections)) {
      expect(screen.getByText(`${name}: ${count}`)).toBeTruthy();
    }
    expect(screen.queryByText(/Voided records left out/)).toBeNull();
  });

  it('b. "Download Calibration Records" passes includeVoided false, then true after ticking the box', async () => {
    vi.mocked(exportSvc.downloadRecordsBackup).mockResolvedValue(recordsResult);
    render(<DriveBackupModal isOpen onClose={() => {}} />);

    fireEvent.click(button('Download Calibration Records'));
    await screen.findByText(recordsResult.fileName);
    expect(vi.mocked(exportSvc.downloadRecordsBackup).mock.calls[0][0]).toMatchObject({ includeVoided: false });
    expect(screen.getByText('Voided records left out: 1')).toBeTruthy();

    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(button('Download Calibration Records'));
    await waitFor(() => expect(exportSvc.downloadRecordsBackup).toHaveBeenCalledTimes(2));
    expect(vi.mocked(exportSvc.downloadRecordsBackup).mock.calls[1][0]).toMatchObject({ includeVoided: true });
  });

  it('c. "Download Backup" still calls downloadBackup and saves history; the new buttons never save history', async () => {
    vi.mocked(drive.downloadBackup).mockResolvedValue(jobsResult);
    vi.mocked(exportSvc.downloadTemplatesBackup).mockResolvedValue(templatesResult);
    vi.mocked(exportSvc.downloadRecordsBackup).mockResolvedValue(recordsResult);
    render(<DriveBackupModal isOpen onClose={() => {}} />);

    fireEvent.click(button('Download Templates'));
    await screen.findByText(templatesResult.fileName);
    fireEvent.click(button('Download Calibration Records'));
    await screen.findByText(recordsResult.fileName);
    expect(drive.saveBackupHistory).not.toHaveBeenCalled();
    expect(drive.downloadBackup).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(button('Download Backup'));
    await screen.findByText(jobsResult.fileName);
    expect(drive.downloadBackup).toHaveBeenCalledTimes(1);
    expect(vi.mocked(drive.downloadBackup).mock.calls[0][0]).toMatchObject({ includeDeleted: true });
    expect(drive.saveBackupHistory).toHaveBeenCalledTimes(1);
    expect(drive.saveBackupHistory).toHaveBeenCalledWith(jobsResult);
    // The Jobs success box, not the Templates/Records one.
    expect(screen.getByText(/2 job\(s\)/)).toBeTruthy();
    expect(screen.queryByText('records: 5')).toBeNull();
  });

  it('d. while a download is pending, all three download buttons (and tick box, Close buttons) are disabled', async () => {
    let resolve!: (v: typeof templatesResult) => void;
    vi.mocked(exportSvc.downloadTemplatesBackup).mockReturnValue(
      new Promise((r) => { resolve = r; }),
    );
    render(<DriveBackupModal isOpen onClose={() => {}} />);

    fireEvent.click(button('Download Templates'));

    expect(button('Download Templates').disabled).toBe(true);
    expect(button('Download Calibration Records').disabled).toBe(true);
    expect(button('Download Backup').disabled).toBe(true);
    expect((screen.getByRole('checkbox') as HTMLInputElement).disabled).toBe(true);
    const closes = screen.getAllByRole('button', { name: 'Close' }) as HTMLButtonElement[];
    expect(closes).toHaveLength(2);
    for (const c of closes) expect(c.disabled).toBe(true);

    await act(async () => { resolve(templatesResult); });
    await screen.findByText(templatesResult.fileName);
    expect(button('Download Backup').disabled).toBe(false);
  });

  it('e. an error from downloadRecordsBackup shows "Export failed" with its message', async () => {
    vi.mocked(exportSvc.downloadRecordsBackup).mockRejectedValue(new Error('Missing or insufficient permissions.'));
    render(<DriveBackupModal isOpen onClose={() => {}} />);

    fireEvent.click(button('Download Calibration Records'));

    await screen.findByText('Export failed');
    expect(screen.getByText('Missing or insufficient permissions.')).toBeTruthy();
    expect(screen.queryByText('Backup downloaded successfully')).toBeNull();
  });
});
