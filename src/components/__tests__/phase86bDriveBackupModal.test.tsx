/** @vitest-environment jsdom */
/**
 * Phase 86B — Backup & Export window: "Download Equipment Control" (V198-V201).
 * - the row renders after "Download Service Requests", with its description;
 * - the button calls downloadEquipmentControlBackup once, with onProgress only (the tick box is not passed);
 * - a result whose files.noPath has entries shows "Documents with no file path (not downloaded): <n>" and the
 *   entries in yellow; a result with noPath [] shows the Files line and no such block;
 * - while the export runs, all eight download buttons are disabled.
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
  downloadEquipmentControlBackup: vi.fn(),
}));

import { DriveBackupModal } from '../DriveBackupModal';
import * as drive from '../../services/driveBackupService';
import * as exportSvc from '../../services/backupExportService';
import type { BackupDownloadResult } from '../../services/backupExportService';

// This project has no global RTL setupFiles — cleanup is not automatic.
afterEach(cleanup);

const LABEL = 'Download Equipment Control';
const DESCRIPTION =
  'Lab equipment with usage logs, calibration events, documents, conversion equations, constants and the calibration plan, with their attached files.';

const OTHER_FNS = [
  'downloadTemplatesBackup',
  'downloadRecordsBackup',
  'downloadTemplateVerificationsBackup',
  'downloadCustomersBackup',
  'downloadUsersRolesBackup',
  'downloadServiceRequestsBackup',
] as const;

const EIGHT = [
  'Download Backup',
  'Download Templates',
  'Download Calibration Records',
  'Download Template Verifications',
  'Download Customers & Instruments',
  'Download Users & Roles',
  'Download Service Requests',
  LABEL,
];

const collections = {
  equipmentControl: 12,
  'equipmentControl.usageLogs': 30,
  'equipmentControl.calibrationEvents': 8,
  'equipmentControl.documents': 6,
  'equipmentControl.conversionEquations': 2,
  'equipmentControl.constants': 4,
  calPlanDocuments: 1,
};

const withNoPath: BackupDownloadResult = {
  fileName: 'LIMS_EquipmentControl_2026-11-27_10-00-00.zip',
  fileSizeKb: 900,
  manifest: {
    kind: 'equipmentControl',
    exportedAt: '2026-11-27T10:00:00.000Z',
    appVersion: 'LIMS',
    collections,
    files: {
      named: 6,
      written: 6,
      failed: [],
      noPath: [{ collection: 'equipmentControl.documents', docId: 'CAL-AAA-001/d9', name: 'old certificate.pdf' }],
    },
  },
};

const withoutNoPath: BackupDownloadResult = {
  ...withNoPath,
  manifest: { ...withNoPath.manifest, files: { named: 7, written: 7, failed: [], noPath: [] } },
};

function button(name: string): HTMLButtonElement {
  return screen.getByRole('button', { name }) as HTMLButtonElement;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(drive.getBackupHistory).mockReturnValue([]);
});

describe('Phase 86B — DriveBackupModal: Download Equipment Control', () => {
  it('i. the button and its description render, after "Download Service Requests"', () => {
    render(<DriveBackupModal isOpen onClose={() => {}} />);
    const buttons = screen.getAllByRole('button').map((b) => b.textContent?.trim());
    const service = buttons.indexOf('Download Service Requests');
    const equipment = buttons.indexOf(LABEL);
    expect(service).toBeGreaterThanOrEqual(0);
    expect(equipment).toBe(service + 1);
    expect(screen.getByText(DESCRIPTION)).toBeTruthy();
    // The description is in the same row as its button.
    expect(button(LABEL).parentElement!.textContent).toContain(DESCRIPTION);
  });

  it('j. the button calls downloadEquipmentControlBackup once with onProgress only (tick box ticked)', async () => {
    vi.mocked(exportSvc.downloadEquipmentControlBackup).mockResolvedValue(withoutNoPath);
    render(<DriveBackupModal isOpen onClose={() => {}} />);

    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(button(LABEL));
    await screen.findByText(withoutNoPath.fileName);

    expect(exportSvc.downloadEquipmentControlBackup).toHaveBeenCalledTimes(1);
    const call = vi.mocked(exportSvc.downloadEquipmentControlBackup).mock.calls[0];
    expect(call).toHaveLength(1);
    expect(typeof call[0]).toBe('function');
    for (const other of OTHER_FNS) {
      expect(exportSvc[other]).not.toHaveBeenCalled();
    }
    expect(drive.downloadBackup).not.toHaveBeenCalled();
    expect(drive.saveBackupHistory).not.toHaveBeenCalled();
    for (const [name, count] of Object.entries(collections)) {
      expect(screen.getByText(`${name}: ${count}`)).toBeTruthy();
    }
  });

  it('k. a result with one noPath entry shows the yellow block and the entry', async () => {
    vi.mocked(exportSvc.downloadEquipmentControlBackup).mockResolvedValue(withNoPath);
    render(<DriveBackupModal isOpen onClose={() => {}} />);

    fireEvent.click(button(LABEL));
    await screen.findByText(withNoPath.fileName);

    expect(screen.getByText('Files: 6 of 6 written')).toBeTruthy();
    const line = screen.getByText('Documents with no file path (not downloaded): 1');
    expect(line.closest('.text-yellow-700')).not.toBeNull();
    expect(screen.getByText('equipmentControl.documents CAL-AAA-001/d9: old certificate.pdf')).toBeTruthy();
    expect(screen.queryByText(/Files that could not be downloaded/)).toBeNull();
  });

  it('k. a result with noPath [] shows the Files line and no such block', async () => {
    vi.mocked(exportSvc.downloadEquipmentControlBackup).mockResolvedValue(withoutNoPath);
    render(<DriveBackupModal isOpen onClose={() => {}} />);

    fireEvent.click(button(LABEL));
    await screen.findByText(withoutNoPath.fileName);

    expect(screen.getByText('Files: 7 of 7 written')).toBeTruthy();
    expect(screen.queryByText(/Documents with no file path/)).toBeNull();
  });

  it('l. while the export runs, all eight download buttons are disabled', async () => {
    let resolve!: (v: BackupDownloadResult) => void;
    vi.mocked(exportSvc.downloadEquipmentControlBackup).mockReturnValue(
      new Promise((r) => { resolve = r; }),
    );
    render(<DriveBackupModal isOpen onClose={() => {}} />);

    fireEvent.click(button(LABEL));

    for (const name of EIGHT) {
      expect(button(name).disabled, name).toBe(true);
    }

    await act(async () => { resolve(withoutNoPath); });
    await screen.findByText(withoutNoPath.fileName);
    for (const name of EIGHT) {
      expect(button(name).disabled, name).toBe(false);
    }
  });
});
