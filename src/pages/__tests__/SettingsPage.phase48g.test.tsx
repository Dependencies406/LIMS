/** @vitest-environment jsdom */
/**
 * Phase 48G — Settings shows the "PDF Templates" card only with pdfTemplates.view.
 * View gates only this management screen; printing paths are not touched (P1).
 */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';

const perms = vi.hoisted(() => ({ granted: new Set<string>() }));

vi.mock('../../contexts/PermissionContext', () => ({
  usePermissions: () => ({
    permissions: perms.granted,
    loading: false,
    can: (p: string) => perms.granted.has(p),
  }),
}));

vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn() }));
vi.mock('../../hooks/useToast', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }));
vi.mock('../../hooks/useJobIdSettings', () => ({
  useJobIdSettings: () => ({ settings: {}, updateSettings: vi.fn(), refreshSettings: vi.fn() }),
}));
vi.mock('../../hooks/useCustomerIdSettings', () => ({
  useCustomerIdSettings: () => ({ settings: {}, updateSettings: vi.fn(), refreshSettings: vi.fn() }),
}));
vi.mock('../../contexts/CompanyInfoContext', () => ({
  useCompanyInfo: () => ({ companyInfo: null, updateCompanyInfo: vi.fn(), refreshCompanyInfo: vi.fn() }),
}));
vi.mock('../../services/jobIdService', () => ({ previewJobId: () => 'J-1' }));
vi.mock('../../services/customerIdService', () => ({ previewCustomerId: () => 'C-1' }));
vi.mock('../../services/emailService', () => ({ getEmailSettings: vi.fn(async () => null) }));

// The modals are closed and not under test.
vi.mock('../../components/JobIdSettingsModal', () => ({ JobIdSettingsModal: () => null }));
vi.mock('../../components/CompanyInfoSettingsModal', () => ({ CompanyInfoSettingsModal: () => null }));
vi.mock('../../components/UsersAndRolesManagementModal', () => ({ UsersAndRolesManagementModal: () => null }));
vi.mock('../../components/CustomerIdSettingsModal', () => ({ CustomerIdSettingsModal: () => null }));
vi.mock('../../components/PdfTemplateManagerModal', () => ({ PdfTemplateManagerModal: () => null }));
vi.mock('../../components/CertificateNumberManagerModal', () => ({ CertificateNumberManagerModal: () => null }));
vi.mock('../../components/MasterListsManagementModal', () => ({ MasterListsManagementModal: () => null }));
vi.mock('../../components/DriveBackupModal', () => ({ DriveBackupModal: () => null }));
vi.mock('../../components/UnitConversionRulesManagerModal', () => ({ UnitConversionRulesManagerModal: () => null }));

import { SettingsPage } from '../SettingsPage';

beforeEach(() => {
  perms.granted = new Set();
});

afterEach(() => {
  cleanup();
});

describe('SettingsPage — Phase 48G "PDF Templates" card', () => {
  it('is hidden without pdfTemplates.view', () => {
    perms.granted = new Set(['pdfTemplates.create', 'pdfTemplates.edit', 'pdfTemplates.delete', 'pdfTemplates.duplicate']);
    render(<SettingsPage />);
    expect(screen.queryByText('PDF Templates')).toBeNull();
    // The rest of the section is still there.
    expect(screen.getByText('Equipment Types')).toBeTruthy();
  });

  it('is shown with pdfTemplates.view', () => {
    perms.granted = new Set(['pdfTemplates.view']);
    render(<SettingsPage />);
    expect(screen.getByText('PDF Templates')).toBeTruthy();
  });
});
