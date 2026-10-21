/** @vitest-environment jsdom */
/**
 * Phase 50G2 — the record print screen remembers the certificate layout.
 * - Approved/Superseded without a lock: picker; the chosen version is locked BEFORE the preview opens;
 * - with a lock: no picker, the locked version prints; no "Change Template";
 * - Draft/Committed/Reviewed: as before, never locked;
 * - Admin only: "Change layout" → picker (no Create New) → confirm → changeLayout.
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, act } from '@testing-library/react';
import { TemplateBasedRecordPdfGenerator } from '../TemplateBasedRecordPdfGenerator';
import type { CalibrationRecord } from '../../types';

const mocks = vi.hoisted(() => {
  const T1 = { id: 't1', name: 'Force cert', pageSize: 'A4', elements: [], metadata: { version: 2 } };
  const T2 = { id: 't2', name: 'Other cert', pageSize: 'A4', elements: [], metadata: { version: 5 } };
  return {
    T1,
    T2,
    auth: { currentUser: null as unknown, isAdmin: false },
    validateTemplate: vi.fn(),
    generatePdfBlob: vi.fn(),
    buildDraftPreview: vi.fn(),
    getLayout: vi.fn(),
    getLayoutEvents: vi.fn(),
    lockOnFirstFinalPrint: vi.fn(),
    changeLayout: vi.fn(),
    resolveLockedTemplate: vi.fn(),
  };
});

vi.mock('../../services/recordTemplatePrintService', () => ({
  recordTemplatePrintService: {
    validateTemplate: (...args: unknown[]) => mocks.validateTemplate(...args),
    generatePdfBlob: (...args: unknown[]) => mocks.generatePdfBlob(...args),
  },
}));

vi.mock('../../services/calibrationRecordService', () => ({
  calibrationRecordService: { buildDraftPreview: (...args: unknown[]) => mocks.buildDraftPreview(...args) },
}));

vi.mock('../../services/certificateLayoutService', () => ({
  certificateLayoutService: {
    getLayout: (...args: unknown[]) => mocks.getLayout(...args),
    getLayoutEvents: (...args: unknown[]) => mocks.getLayoutEvents(...args),
    lockOnFirstFinalPrint: (...args: unknown[]) => mocks.lockOnFirstFinalPrint(...args),
    changeLayout: (...args: unknown[]) => mocks.changeLayout(...args),
    resolveLockedTemplate: (...args: unknown[]) => mocks.resolveLockedTemplate(...args),
  },
}));

vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => mocks.auth }));

vi.mock('../PdfTemplateBuilderModal', () => ({ PdfTemplateBuilderModal: () => null }));

// The print picker is passed onCreateNew; the Admin "Change layout" picker is not.
vi.mock('../TemplateSelectorModal', () => ({
  TemplateSelectorModal: ({ isOpen, onSelect, onClose, onCreateNew, scope }: any) =>
    isOpen ? (
      <div data-testid={onCreateNew ? 'print-picker' : 'change-picker'} data-scope={scope}>
        {[mocks.T1, mocks.T2].map((t) => (
          <button key={t.id} onClick={() => onSelect(t)}>{`pick ${t.name}`}</button>
        ))}
        <button onClick={onClose}>close-picker</button>
      </div>
    ) : null,
}));

vi.mock('../MissingDataWarningModal', () => ({
  MissingDataWarningModal: ({ isOpen, onContinue, onCancel }: any) =>
    isOpen ? (
      <div data-testid="missing-data">
        <button onClick={onContinue}>continue-na</button>
        <button onClick={onCancel}>cancel-na</button>
      </div>
    ) : null,
}));

const SOMCHAI = { uid: 'u1', displayName: 'Somchai', role: 'technician' };
const ADMIN = { uid: 'a1', displayName: 'Admin Anan', role: 'admin' };

const recordOf = (status: CalibrationRecord['status']) =>
  ({ id: 'rec-1', recordNumber: 'R-001', status }) as CalibrationRecord;

/** ISO for a LOCAL time, so the DD/MM/YYYY HH:mm line does not depend on the machine's zone. */
const localIso = (y: number, mo: number, d: number, h: number, mi: number) => new Date(y, mo - 1, d, h, mi).toISOString();

const LOCK_T1 = {
  recordId: 'rec-1', templateId: 't1', templateName: 'Force cert', version: 2,
  setAt: localIso(2026, 10, 16, 9, 5), setByUid: 'u1', setByName: 'Somchai',
};

const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

const PREVIEW = 'Record Certificate Preview';
// After a Cancel the hook keeps the chosen template, so the button reads "Print (<name>)" (unchanged behaviour).
const clickPrint = () =>
  fireEvent.click(screen.getByRole('button', { name: /^(Print Certificate|Print \(.+\)|Preview Certificate \(Draft\))$/ }));

beforeEach(() => {
  vi.stubGlobal('URL', { createObjectURL: vi.fn(() => 'blob:test'), revokeObjectURL: vi.fn() } as any);
  for (const fn of [
    mocks.validateTemplate, mocks.generatePdfBlob, mocks.buildDraftPreview, mocks.getLayout,
    mocks.getLayoutEvents, mocks.lockOnFirstFinalPrint, mocks.changeLayout, mocks.resolveLockedTemplate,
  ]) fn.mockReset();
  mocks.auth = { currentUser: SOMCHAI, isAdmin: false };
  mocks.validateTemplate.mockResolvedValue([]);
  mocks.generatePdfBlob.mockResolvedValue({ blob: new Blob(['x'], { type: 'application/pdf' }), missingData: [] });
  mocks.buildDraftPreview.mockImplementation(async (record: CalibrationRecord) => ({ record, issues: [] }));
  mocks.getLayout.mockResolvedValue(null);
  mocks.getLayoutEvents.mockResolvedValue([]);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Phase 50G2 — first final print locks the layout', () => {
  it('approved, no lock: picker; lock called once with the chosen template; preview only after the lock resolves', async () => {
    const lock = deferred<typeof LOCK_T1>();
    mocks.lockOnFirstFinalPrint.mockReturnValue(lock.promise);
    render(<TemplateBasedRecordPdfGenerator record={recordOf('approved')} />);
    await waitFor(() => expect(mocks.getLayout).toHaveBeenCalledWith('rec-1'));

    clickPrint();
    expect(await screen.findByTestId('print-picker')).toBeTruthy();
    fireEvent.click(screen.getByText('pick Force cert'));

    await waitFor(() => expect(mocks.lockOnFirstFinalPrint).toHaveBeenCalledTimes(1));
    expect(mocks.generatePdfBlob).toHaveBeenCalledTimes(1);
    const [lockedRecord, lockedTemplate, actor] = mocks.lockOnFirstFinalPrint.mock.calls[0];
    expect(lockedRecord).toMatchObject({ id: 'rec-1', status: 'approved' });
    expect(lockedTemplate).toBe(mocks.T1);
    expect(actor).toEqual({ uid: 'u1', name: 'Somchai' });
    // The PDF exists, but the preview stays closed while the lock is pending.
    expect(screen.queryByTitle(PREVIEW)).toBeNull();
    expect(screen.getByText('Locking certificate layout…')).toBeTruthy();

    mocks.getLayout.mockResolvedValue(LOCK_T1);
    await act(async () => lock.resolve(LOCK_T1));
    expect(await screen.findByTitle(PREVIEW)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Change Template' })).toBeNull();
    expect(mocks.lockOnFirstFinalPrint).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Certificate layout: Force cert · Version 2')).toBeTruthy();
  });

  it('the lock fails → no preview, red message, the PDF is discarded', async () => {
    mocks.lockOnFirstFinalPrint.mockRejectedValue(new Error('Missing or insufficient permissions.'));
    render(<TemplateBasedRecordPdfGenerator record={recordOf('approved')} />);
    clickPrint();
    fireEvent.click(await screen.findByText('pick Force cert'));

    const alert = await screen.findByText(
      'The certificate layout could not be locked, so the certificate is not shown: Missing or insufficient permissions.',
    );
    expect(alert.getAttribute('role')).toBe('alert');
    expect(mocks.generatePdfBlob).toHaveBeenCalledTimes(1);
    expect(screen.queryByTitle(PREVIEW)).toBeNull();
    expect(screen.getByRole('button', { name: 'Print Certificate' })).toBeTruthy();
  });

  it('someone else locked it first (another template) → no preview, red message naming that lock', async () => {
    mocks.lockOnFirstFinalPrint.mockResolvedValue({ ...LOCK_T1, templateId: 't2', templateName: 'Other cert', version: 3, setByName: 'Mali' });
    render(<TemplateBasedRecordPdfGenerator record={recordOf('approved')} />);
    clickPrint();
    fireEvent.click(await screen.findByText('pick Force cert'));

    expect(
      await screen.findByText('This certificate was just locked to "Other cert" Version 3 by Mali. Press Print Certificate again.'),
    ).toBeTruthy();
    expect(screen.queryByTitle(PREVIEW)).toBeNull();
  });

  it('missing-data warning: Cancel → no lock; Continue → lock, then preview', async () => {
    mocks.validateTemplate.mockResolvedValue([{ fieldPath: 'x', label: 'X' }]);
    mocks.lockOnFirstFinalPrint.mockResolvedValue(LOCK_T1);
    render(<TemplateBasedRecordPdfGenerator record={recordOf('approved')} />);

    clickPrint();
    fireEvent.click(await screen.findByText('pick Force cert'));
    fireEvent.click(await screen.findByText('cancel-na'));
    await waitFor(() => expect(screen.queryByTestId('missing-data')).toBeNull());
    expect(mocks.generatePdfBlob).not.toHaveBeenCalled();
    expect(mocks.lockOnFirstFinalPrint).not.toHaveBeenCalled();

    clickPrint();
    fireEvent.click(await screen.findByText('pick Force cert'));
    fireEvent.click(await screen.findByText('continue-na'));
    expect(await screen.findByTitle(PREVIEW)).toBeTruthy();
    expect(mocks.lockOnFirstFinalPrint).toHaveBeenCalledTimes(1);
  });

  it('superseded is final too: locked before the preview, no "Change Template"', async () => {
    mocks.lockOnFirstFinalPrint.mockResolvedValue(LOCK_T1);
    render(<TemplateBasedRecordPdfGenerator record={recordOf('superseded')} />);
    clickPrint();
    fireEvent.click(await screen.findByText('pick Force cert'));
    expect(await screen.findByTitle(PREVIEW)).toBeTruthy();
    expect(mocks.lockOnFirstFinalPrint).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Change Template' })).toBeNull();
  });
});

describe('Phase 50G2 — a locked certificate reprints its locked version', () => {
  it('approved with a lock: no picker; the resolved (locked) template prints; no lock call; no "Change Template"', async () => {
    const lockedContent = { ...mocks.T1, elements: [{ id: 'old' }] };
    mocks.getLayout.mockResolvedValue(LOCK_T1);
    mocks.resolveLockedTemplate.mockResolvedValue(lockedContent);
    render(<TemplateBasedRecordPdfGenerator record={recordOf('approved')} />);
    await screen.findByText('Certificate layout: Force cert · Version 2');

    clickPrint();
    expect(await screen.findByTitle(PREVIEW)).toBeTruthy();
    expect(screen.queryByTestId('print-picker')).toBeNull();
    expect(mocks.resolveLockedTemplate).toHaveBeenCalledWith(LOCK_T1);
    expect(mocks.generatePdfBlob).toHaveBeenCalledTimes(1);
    expect(mocks.generatePdfBlob.mock.calls[0][0]).toBe(lockedContent);
    expect(mocks.lockOnFirstFinalPrint).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Change Template' })).toBeNull();
  });

  it('the locked version cannot be found → red message, nothing printed, no picker', async () => {
    mocks.getLayout.mockResolvedValue(LOCK_T1);
    mocks.resolveLockedTemplate.mockRejectedValue(
      new Error('The layout locked to this certificate ("Force cert" Version 2) no longer exists — it cannot be printed.'),
    );
    render(<TemplateBasedRecordPdfGenerator record={recordOf('approved')} />);
    clickPrint();
    const alert = await screen.findByText(
      'The layout locked to this certificate ("Force cert" Version 2) no longer exists — it cannot be printed.',
    );
    expect(alert.getAttribute('role')).toBe('alert');
    expect(screen.queryByTestId('print-picker')).toBeNull();
    expect(mocks.generatePdfBlob).not.toHaveBeenCalled();
  });

  it('history lines, oldest first, under the trigger', async () => {
    mocks.getLayout.mockResolvedValue({ ...LOCK_T1, version: 3, setByName: 'Admin Anan' });
    mocks.getLayoutEvents.mockResolvedValue([
      { id: 'e1', recordId: 'rec-1', action: 'locked', templateId: 't1', templateName: 'Force cert', version: 2,
        at: localIso(2026, 10, 16, 9, 5), byUid: 'u1', byName: 'Somchai' },
      { id: 'e2', recordId: 'rec-1', action: 'changed', templateId: 't1', templateName: 'Force cert', version: 3,
        fromTemplateId: 't1', fromTemplateName: 'Force cert', fromVersion: 2,
        at: localIso(2026, 10, 17, 14, 30), byUid: 'a1', byName: 'Admin Anan' },
    ]);
    render(<TemplateBasedRecordPdfGenerator record={recordOf('approved')} />);
    const box = await screen.findByTestId('certificate-layout');
    await waitFor(() => expect(box.textContent).toContain('Changed from'));
    const lines = [...box.children].map((el) => el.textContent);
    expect(lines).toEqual([
      'Certificate layout: Force cert · Version 3',
      'Locked: Force cert v2 — 16/10/2026 09:05 by Somchai',
      'Changed from Force cert v2 to Force cert v3 — 17/10/2026 14:30 by Admin Anan',
    ]);
    expect(box.className).toContain('text-gray-500');
  });
});

describe('Phase 50G2 — records before Approved are not locked', () => {
  it('committed: picker; "Change Template" present; never reads or writes a lock', async () => {
    render(<TemplateBasedRecordPdfGenerator record={recordOf('committed')} />);
    clickPrint();
    fireEvent.click(await screen.findByText('pick Force cert'));
    expect(await screen.findByTitle(PREVIEW)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Change Template' })).toBeTruthy();
    expect(mocks.lockOnFirstFinalPrint).not.toHaveBeenCalled();
    expect(mocks.getLayout).not.toHaveBeenCalled();
    expect(screen.queryByTestId('certificate-layout')).toBeNull();
  });

  it.each<CalibrationRecord['status']>(['draft', 'reviewed'])('%s: preview opens with no lock call', async (status) => {
    render(<TemplateBasedRecordPdfGenerator record={recordOf(status)} />);
    clickPrint();
    fireEvent.click(await screen.findByText('pick Force cert'));
    expect(await screen.findByTitle(PREVIEW)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Change Template' })).toBeTruthy();
    expect(mocks.lockOnFirstFinalPrint).not.toHaveBeenCalled();
    expect(mocks.getLayout).not.toHaveBeenCalled();
  });
});

describe('Phase 50G2 — Admin changes the layout', () => {
  beforeEach(() => {
    mocks.getLayout.mockResolvedValue(LOCK_T1);
  });

  it('"Change layout" is shown to an Admin only', async () => {
    const { unmount } = render(<TemplateBasedRecordPdfGenerator record={recordOf('approved')} />);
    await screen.findByText('Certificate layout: Force cert · Version 2');
    expect(screen.queryByRole('button', { name: 'Change layout' })).toBeNull();
    unmount();

    mocks.auth = { currentUser: ADMIN, isAdmin: true };
    render(<TemplateBasedRecordPdfGenerator record={recordOf('approved')} />);
    expect(await screen.findByRole('button', { name: 'Change layout' })).toBeTruthy();
  });

  it('confirm OK → changeLayout with the chosen template and the admin → "Layout changed." and a reload', async () => {
    mocks.auth = { currentUser: ADMIN, isAdmin: true };
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    mocks.changeLayout.mockResolvedValue({ ...LOCK_T1, templateId: 't2', templateName: 'Other cert', version: 5 });
    render(<TemplateBasedRecordPdfGenerator record={recordOf('approved')} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Change layout' }));
    const picker = screen.getByTestId('change-picker');
    expect(picker.getAttribute('data-scope')).toBe('calibrationRecords');
    const loadsBefore = mocks.getLayout.mock.calls.length;
    fireEvent.click(screen.getByText('pick Other cert'));

    expect(confirm).toHaveBeenCalledWith(
      'Future prints of this certificate will use "Other cert" (Version 5) instead of "Force cert" (Version 2). Copies already printed are not changed. Continue?',
    );
    expect(await screen.findByText('Layout changed.')).toBeTruthy();
    expect(mocks.changeLayout).toHaveBeenCalledTimes(1);
    const [record, template, actor] = mocks.changeLayout.mock.calls[0];
    expect(record).toMatchObject({ id: 'rec-1' });
    expect(template).toBe(mocks.T2);
    expect(actor).toEqual({ uid: 'a1', name: 'Admin Anan' });
    await waitFor(() => expect(mocks.getLayout.mock.calls.length).toBeGreaterThan(loadsBefore));
    expect(screen.queryByTestId('print-picker')).toBeNull();
  });

  it('confirm Cancel → changeLayout is not called', async () => {
    mocks.auth = { currentUser: ADMIN, isAdmin: true };
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(<TemplateBasedRecordPdfGenerator record={recordOf('approved')} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Change layout' }));
    fireEvent.click(screen.getByText('pick Other cert'));
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(mocks.changeLayout).not.toHaveBeenCalled();
    expect(screen.queryByText('Layout changed.')).toBeNull();
  });

  it('a failed change shows red text', async () => {
    mocks.auth = { currentUser: ADMIN, isAdmin: true };
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    mocks.changeLayout.mockRejectedValue(new Error('Missing or insufficient permissions.'));
    render(<TemplateBasedRecordPdfGenerator record={recordOf('approved')} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Change layout' }));
    fireEvent.click(screen.getByText('pick Other cert'));
    const alert = await screen.findByText('Missing or insufficient permissions.');
    expect(alert.getAttribute('role')).toBe('alert');
    expect(screen.queryByText('Layout changed.')).toBeNull();
  });

  it('the same template at the same version → red text, no confirm, nothing written', async () => {
    mocks.auth = { currentUser: ADMIN, isAdmin: true };
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<TemplateBasedRecordPdfGenerator record={recordOf('approved')} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Change layout' }));
    fireEvent.click(screen.getByText('pick Force cert'));
    expect(await screen.findByText('This certificate already uses "Force cert" Version 2.')).toBeTruthy();
    expect(confirm).not.toHaveBeenCalled();
    expect(mocks.changeLayout).not.toHaveBeenCalled();
  });

  it('no signed-in user → red text, nothing written', async () => {
    mocks.auth = { currentUser: null, isAdmin: true };
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<TemplateBasedRecordPdfGenerator record={recordOf('approved')} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Change layout' }));
    fireEvent.click(screen.getByText('pick Other cert'));
    expect(
      await screen.findByText('You must be signed in to change the certificate layout. Nothing was changed.'),
    ).toBeTruthy();
    expect(confirm).not.toHaveBeenCalled();
    expect(mocks.changeLayout).not.toHaveBeenCalled();
  });
});
