/** @vitest-environment jsdom */
/**
 * Phase 86A — Backup & Export window: "Download Customers & Instruments", "Download Users & Roles",
 * "Download Service Requests" (V197, V198).
 * - the three rows render after the Template Verifications row, with their descriptions;
 * - each button calls its own download function once, with onProgress only (the tick box is not passed);
 * - a result with `files` shows "Files: <written> of <named> written" and a yellow list of failed paths;
 *   a result without `files` shows no Files line;
 * - while one export runs, all seven download buttons are disabled (as the existing rows do).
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
  downloadCustomersBackup: vi.fn(),
  downloadUsersRolesBackup: vi.fn(),
  downloadServiceRequestsBackup: vi.fn(),
}));

import { DriveBackupModal } from '../DriveBackupModal';
import * as drive from '../../services/driveBackupService';
import * as exportSvc from '../../services/backupExportService';
import type { BackupDownloadResult } from '../../services/backupExportService';

// This project has no global RTL setupFiles — cleanup is not automatic.
afterEach(cleanup);

const NEW_ROWS = [
  {
    label: 'Download Customers & Instruments',
    description: 'Customers, their instruments and instrument logs, with instrument photos and log attachments.',
    fn: 'downloadCustomersBackup',
  },
  {
    label: 'Download Users & Roles',
    description: 'User profiles and roles. Passwords are not included (they stay in Firebase Authentication).',
    fn: 'downloadUsersRolesBackup',
  },
  {
    label: 'Download Service Requests',
    description: 'Service requests.',
    fn: 'downloadServiceRequestsBackup',
  },
] as const;

const ALL_FNS = [
  'downloadTemplatesBackup',
  'downloadRecordsBackup',
  'downloadTemplateVerificationsBackup',
  'downloadCustomersBackup',
  'downloadUsersRolesBackup',
  'downloadServiceRequestsBackup',
] as const;

const customersWithFailure: BackupDownloadResult = {
  fileName: 'LIMS_CustomersInstruments_2026-11-27_10-00-00.zip',
  fileSizeKb: 512,
  manifest: {
    kind: 'customers',
    exportedAt: '2026-11-27T10:00:00.000Z',
    appVersion: 'LIMS',
    collections: { customers: 269, customerInstruments: 40, customerInstrumentLogs: 12 },
    files: {
      named: 5,
      written: 4,
      failed: [{
        collection: 'customerInstrumentLogs',
        docId: 'log1',
        path: 'customerInstrumentLogs/log1/4000_report.pdf',
        error: 'storage/object-not-found',
      }],
    },
  },
};

const usersRolesResult: BackupDownloadResult = {
  fileName: 'LIMS_UsersRoles_2026-11-27_10-00-00.zip',
  fileSizeKb: 4,
  manifest: {
    kind: 'usersRoles',
    exportedAt: '2026-11-27T10:00:00.000Z',
    appVersion: 'LIMS',
    collections: { users: 7, roles: 3 },
  },
};

const serviceRequestsResult: BackupDownloadResult = {
  fileName: 'LIMS_ServiceRequests_2026-11-27_10-00-00.zip',
  fileSizeKb: 3,
  manifest: {
    kind: 'serviceRequests',
    exportedAt: '2026-11-27T10:00:00.000Z',
    appVersion: 'LIMS',
    collections: { serviceRequests: 9 },
  },
};

const resultFor: Record<(typeof NEW_ROWS)[number]['fn'], BackupDownloadResult> = {
  downloadCustomersBackup: customersWithFailure,
  downloadUsersRolesBackup: usersRolesResult,
  downloadServiceRequestsBackup: serviceRequestsResult,
};

function button(name: string): HTMLButtonElement {
  return screen.getByRole('button', { name }) as HTMLButtonElement;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(drive.getBackupHistory).mockReturnValue([]);
});

describe('Phase 86A — DriveBackupModal: three new backup rows', () => {
  it('i. the three buttons and their descriptions render, after the Template Verifications row', () => {
    render(<DriveBackupModal isOpen onClose={() => {}} />);
    const order = [
      'Download Templates',
      'Download Calibration Records',
      'Download Template Verifications',
      ...NEW_ROWS.map((r) => r.label),
    ];
    const buttons = screen.getAllByRole('button').map((b) => b.textContent?.trim());
    const positions = order.map((name) => buttons.indexOf(name));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    for (const row of NEW_ROWS) {
      expect(screen.getByText(row.description)).toBeTruthy();
      // The description is in the same row as its button.
      expect(button(row.label).parentElement!.textContent).toContain(row.description);
    }
  });

  for (const row of NEW_ROWS) {
    it(`j. "${row.label}" calls ${row.fn} once with onProgress only (tick box ticked)`, async () => {
      vi.mocked(exportSvc[row.fn]).mockResolvedValue(resultFor[row.fn]);
      render(<DriveBackupModal isOpen onClose={() => {}} />);

      fireEvent.click(screen.getByRole('checkbox'));
      fireEvent.click(button(row.label));
      await screen.findByText(resultFor[row.fn].fileName);

      expect(exportSvc[row.fn]).toHaveBeenCalledTimes(1);
      const call = vi.mocked(exportSvc[row.fn]).mock.calls[0];
      expect(call).toHaveLength(1);
      expect(typeof call[0]).toBe('function');
      for (const other of ALL_FNS) {
        if (other !== row.fn) expect(exportSvc[other]).not.toHaveBeenCalled();
      }
      expect(drive.downloadBackup).not.toHaveBeenCalled();
      expect(drive.saveBackupHistory).not.toHaveBeenCalled();
      for (const [name, count] of Object.entries(resultFor[row.fn].manifest.collections)) {
        expect(screen.getByText(`${name}: ${count}`)).toBeTruthy();
      }
    });
  }

  it('k. a result with files shows "Files: 4 of 5 written" and the failed path in yellow', async () => {
    vi.mocked(exportSvc.downloadCustomersBackup).mockResolvedValue(customersWithFailure);
    render(<DriveBackupModal isOpen onClose={() => {}} />);

    fireEvent.click(button('Download Customers & Instruments'));
    await screen.findByText(customersWithFailure.fileName);

    expect(screen.getByText('Files: 4 of 5 written')).toBeTruthy();
    const failedLine = screen.getByText('Files that could not be downloaded: 1');
    expect(failedLine.closest('.text-yellow-700')).not.toBeNull();
    expect(screen.getByText('customerInstrumentLogs/log1/4000_report.pdf: storage/object-not-found')).toBeTruthy();
    expect(screen.queryByText(/^Photos:/)).toBeNull();
  });

  it('k. a result with files and no failures shows the Files line and no yellow list', async () => {
    vi.mocked(exportSvc.downloadCustomersBackup).mockResolvedValue({
      ...customersWithFailure,
      manifest: { ...customersWithFailure.manifest, files: { named: 5, written: 5, failed: [] } },
    });
    render(<DriveBackupModal isOpen onClose={() => {}} />);

    fireEvent.click(button('Download Customers & Instruments'));
    await screen.findByText(customersWithFailure.fileName);

    expect(screen.getByText('Files: 5 of 5 written')).toBeTruthy();
    expect(screen.queryByText(/Files that could not be downloaded/)).toBeNull();
  });

  it('k. a result without files shows no Files line', async () => {
    vi.mocked(exportSvc.downloadUsersRolesBackup).mockResolvedValue(usersRolesResult);
    render(<DriveBackupModal isOpen onClose={() => {}} />);

    fireEvent.click(button('Download Users & Roles'));
    await screen.findByText(usersRolesResult.fileName);

    expect(screen.queryByText(/^Files:/)).toBeNull();
    expect(screen.queryByText(/Files that could not be downloaded/)).toBeNull();
  });

  it('l. while one export runs, all seven download buttons are disabled', async () => {
    let resolve!: (v: BackupDownloadResult) => void;
    vi.mocked(exportSvc.downloadServiceRequestsBackup).mockReturnValue(
      new Promise((r) => { resolve = r; }),
    );
    render(<DriveBackupModal isOpen onClose={() => {}} />);

    fireEvent.click(button('Download Service Requests'));

    const seven = [
      'Download Backup',
      'Download Templates',
      'Download Calibration Records',
      'Download Template Verifications',
      ...NEW_ROWS.map((r) => r.label),
    ];
    for (const name of seven) {
      expect(button(name).disabled, name).toBe(true);
    }

    await act(async () => { resolve(serviceRequestsResult); });
    await screen.findByText(serviceRequestsResult.fileName);
    for (const name of seven) {
      expect(button(name).disabled, name).toBe(false);
    }
  });
});
