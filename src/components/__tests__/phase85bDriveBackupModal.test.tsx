/** @vitest-environment jsdom */
/**
 * Phase 85B — Backup & Export window: "Download Template Verifications" (V189-V193).
 * - the button calls downloadTemplateVerificationsBackup once; the success box shows the file name,
 *   the four collection counts and "Photos: <written> of <named> written";
 * - failed photos and SHA-256 mismatches each get a yellow line and one line per photo, only when present;
 * - while a download runs, all four download buttons are disabled; an error shows "Export failed";
 * - the button never saves backup history and never calls the Jobs download.
 */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';

vi.mock('../../services/driveBackupService', () => ({
  downloadBackup: vi.fn(),
  saveBackupHistory: vi.fn(),
  getBackupHistory: vi.fn(() => []),
  clearBackupHistory: vi.fn(),
}));

vi.mock('../../services/backupExportService', () => ({
  downloadTemplatesBackup: vi.fn(),
  downloadRecordsBackup: vi.fn(),
  downloadTemplateVerificationsBackup: vi.fn(),
}));

import { DriveBackupModal } from '../DriveBackupModal';
import * as drive from '../../services/driveBackupService';
import * as exportSvc from '../../services/backupExportService';
import type { BackupDownloadResult } from '../../services/backupExportService';

// This project has no global RTL setupFiles — cleanup is not automatic.
afterEach(cleanup);

function verificationsResult(photos: NonNullable<BackupDownloadResult['manifest']['photos']>): BackupDownloadResult {
  return {
    fileName: 'LIMS_TemplateVerifications_2026-11-27_10-00-00.zip',
    fileSizeKb: 2048,
    manifest: {
      kind: 'templateVerifications',
      exportedAt: '2026-11-27T10:00:00.000Z',
      appVersion: 'LIMS',
      collections: {
        templateVerifications: 3,
        'templateVerifications.entries': 41,
        'templateVerifications.cpConfirmations': 12,
        templateVerificationRanges: 2,
      },
      photos,
    },
  };
}

const okResult = verificationsResult({ named: 6, written: 5, failed: [], sha256Mismatch: [] });

const problemResult = verificationsResult({
  named: 6,
  written: 5,
  failed: [{
    verificationId: 'tv1',
    entryId: 's4_1',
    path: 'templateVerifications/tv1/evidence/s4_1/ABC',
    error: 'Firebase Storage: Object does not exist (storage/object-not-found)',
  }],
  sha256Mismatch: [{
    verificationId: 'tv2',
    entryId: 's7_2',
    path: 'templateVerifications/tv2/evidence/s7_2/DEF',
    expected: 'A'.repeat(64),
    actual: 'B'.repeat(64),
  }],
});

function button(name: string): HTMLButtonElement {
  return screen.getByRole('button', { name }) as HTMLButtonElement;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(drive.getBackupHistory).mockReturnValue([]);
});

describe('Phase 85B — DriveBackupModal: Download Template Verifications', () => {
  it('shows the third row of "Other backups" with its description', () => {
    render(<DriveBackupModal isOpen onClose={() => {}} />);
    expect(button('Download Template Verifications')).toBeTruthy();
    expect(screen.getByText(
      'Template verifications with hand values, CP confirmations, ranges and calculator photos.',
    )).toBeTruthy();
  });

  it('a. calls downloadTemplateVerificationsBackup once; success box shows file name, four counts, "Photos: 5 of 6 written"', async () => {
    vi.mocked(exportSvc.downloadTemplateVerificationsBackup).mockResolvedValue(okResult);
    render(<DriveBackupModal isOpen onClose={() => {}} />);

    fireEvent.click(button('Download Template Verifications'));

    await screen.findByText(okResult.fileName);
    expect(exportSvc.downloadTemplateVerificationsBackup).toHaveBeenCalledTimes(1);
    expect(typeof vi.mocked(exportSvc.downloadTemplateVerificationsBackup).mock.calls[0][0]).toBe('function');
    expect(exportSvc.downloadTemplatesBackup).not.toHaveBeenCalled();
    expect(exportSvc.downloadRecordsBackup).not.toHaveBeenCalled();
    expect(screen.getByText('Backup downloaded successfully')).toBeTruthy();
    expect(screen.getByText('2.0 MB')).toBeTruthy();
    for (const [name, count] of Object.entries(okResult.manifest.collections)) {
      expect(screen.getByText(`${name}: ${count}`)).toBeTruthy();
    }
    expect(screen.getByText('Photos: 5 of 6 written')).toBeTruthy();
  });

  it('b. one failed photo and one mismatch: both yellow lines and their item lines show', async () => {
    vi.mocked(exportSvc.downloadTemplateVerificationsBackup).mockResolvedValue(problemResult);
    render(<DriveBackupModal isOpen onClose={() => {}} />);

    fireEvent.click(button('Download Template Verifications'));
    await screen.findByText(problemResult.fileName);

    const failedLine = screen.getByText('Photos that could not be downloaded: 1');
    const mismatchLine = screen.getByText('Photos whose SHA-256 does not match: 1');
    expect(failedLine.closest('.text-yellow-700')).not.toBeNull();
    expect(mismatchLine.closest('.text-yellow-700')).not.toBeNull();
    expect(screen.getByText('tv1/s4_1: Firebase Storage: Object does not exist (storage/object-not-found)')).toBeTruthy();
    expect(screen.getByText('tv2/s7_2')).toBeTruthy();
  });

  it('c. with failed [] and sha256Mismatch [] neither yellow line shows', async () => {
    vi.mocked(exportSvc.downloadTemplateVerificationsBackup).mockResolvedValue(okResult);
    render(<DriveBackupModal isOpen onClose={() => {}} />);

    fireEvent.click(button('Download Template Verifications'));
    await screen.findByText(okResult.fileName);

    expect(screen.queryByText(/Photos that could not be downloaded/)).toBeNull();
    expect(screen.queryByText(/Photos whose SHA-256 does not match/)).toBeNull();
    expect(screen.queryByText(/Voided records left out/)).toBeNull();
  });

  it('d. while the download is pending, all four download buttons are disabled', async () => {
    let resolve!: (v: BackupDownloadResult) => void;
    vi.mocked(exportSvc.downloadTemplateVerificationsBackup).mockReturnValue(
      new Promise((r) => { resolve = r; }),
    );
    render(<DriveBackupModal isOpen onClose={() => {}} />);

    fireEvent.click(button('Download Template Verifications'));

    for (const name of [
      'Download Template Verifications',
      'Download Templates',
      'Download Calibration Records',
      'Download Backup',
    ]) {
      expect(button(name).disabled).toBe(true);
    }

    await act(async () => { resolve(okResult); });
    await screen.findByText(okResult.fileName);
    expect(button('Download Template Verifications').disabled).toBe(false);
  });

  it('e. an error shows "Export failed" with its message', async () => {
    vi.mocked(exportSvc.downloadTemplateVerificationsBackup).mockRejectedValue(
      new Error('Missing or insufficient permissions.'),
    );
    render(<DriveBackupModal isOpen onClose={() => {}} />);

    fireEvent.click(button('Download Template Verifications'));

    await screen.findByText('Export failed');
    expect(screen.getByText('Missing or insufficient permissions.')).toBeTruthy();
    expect(screen.queryByText('Backup downloaded successfully')).toBeNull();
  });

  it('f. the button never calls saveBackupHistory or downloadBackup (tick box ticked or not)', async () => {
    vi.mocked(exportSvc.downloadTemplateVerificationsBackup).mockResolvedValue(okResult);
    render(<DriveBackupModal isOpen onClose={() => {}} />);

    fireEvent.click(button('Download Template Verifications'));
    await screen.findByText(okResult.fileName);
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(button('Download Template Verifications'));
    await screen.findByText(okResult.fileName);

    expect(exportSvc.downloadTemplateVerificationsBackup).toHaveBeenCalledTimes(2);
    // The tick box does not reach this download: it is called with onProgress only.
    for (const call of vi.mocked(exportSvc.downloadTemplateVerificationsBackup).mock.calls) {
      expect(call).toHaveLength(1);
      expect(typeof call[0]).toBe('function');
    }
    expect(drive.saveBackupHistory).not.toHaveBeenCalled();
    expect(drive.downloadBackup).not.toHaveBeenCalled();
  });
});
