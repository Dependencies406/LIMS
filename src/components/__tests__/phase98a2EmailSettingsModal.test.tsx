/** @vitest-environment jsdom */
/**
 * Phase 98A2 — EmailSettingsModal (Settings → Email → Sender E-mail).
 * emailService is mocked; the modal loads it with a dynamic import on Save.
 */
import { describe, it, expect, afterEach, vi, beforeEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';

const svc = vi.hoisted(() => ({
  updateEmailSettings: vi.fn(),
}));

vi.mock('../../services/emailService', async () => {
  // The real callableErrorMessage: it is pure, and the modal must show its result.
  const { callableErrorMessage } = await vi.importActual<typeof import('../../services/emailService')>(
    '../../services/emailService'
  );
  return { updateEmailSettings: svc.updateEmailSettings, callableErrorMessage };
});
// The real emailService (read above for callableErrorMessage) imports ./firebase.
vi.mock('../../services/firebase', () => ({
  db: {},
  functions: {},
  doc: vi.fn(),
  getDoc: vi.fn(),
  httpsCallable: vi.fn(),
}));

import { EmailSettingsModal } from '../EmailSettingsModal';

afterEach(cleanup);
beforeEach(() => vi.clearAllMocks());

const CURRENT = { senderEmail: 'old@example.com', systemName: 'Old LIMS' };

const renderModal = (current: { senderEmail: string; systemName: string } | null = CURRENT) => {
  const onSaved = vi.fn();
  const onClose = vi.fn();
  render(<EmailSettingsModal isOpen onClose={onClose} current={current} onSaved={onSaved} />);
  return { onSaved, onClose };
};

const sender = () => screen.getByLabelText('Sender e-mail') as HTMLInputElement;
const systemName = () => screen.getByLabelText('System name') as HTMLInputElement;
const saveButton = () => screen.getByRole('button', { name: /^(Save|Testing and saving…)$/ }) as HTMLButtonElement;

describe('EmailSettingsModal (Phase 98A2)', () => {
  it('prefills from current; empty fields when current is null', () => {
    renderModal();
    expect(sender().value).toBe('old@example.com');
    expect(systemName().value).toBe('Old LIMS');
    cleanup();
    renderModal(null);
    expect(sender().value).toBe('');
    expect(systemName().value).toBe('');
  });

  it('Save sends the trimmed values to updateEmailSettings and calls onSaved with the result', async () => {
    const result = { ok: true, tested: true, to: 'me@example.com' };
    let resolve!: (v: unknown) => void;
    svc.updateEmailSettings.mockReturnValueOnce(new Promise((r) => { resolve = r; }));
    const { onSaved } = renderModal();
    fireEvent.change(sender(), { target: { value: '  new@example.com  ' } });
    fireEvent.change(systemName(), { target: { value: '  Acme LIMS ' } });
    fireEvent.click(saveButton());

    await waitFor(() => expect(svc.updateEmailSettings).toHaveBeenCalledTimes(1));
    expect(svc.updateEmailSettings).toHaveBeenCalledWith({ senderEmail: 'new@example.com', systemName: 'Acme LIMS' });
    // Busy while the function tests and saves.
    expect(saveButton().textContent).toContain('Testing and saving…');
    expect(saveButton().disabled).toBe(true);

    resolve(result);
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(onSaved).toHaveBeenCalledWith(result);
  });

  it('a rejected call keeps the modal open, shows the message without " [400]", and does not call onSaved', async () => {
    svc.updateEmailSettings.mockRejectedValueOnce(
      Object.assign(new Error('The test e-mail from new@example.com could not be sent. Nothing was saved. [400]'), {
        code: 'functions/failed-precondition',
      })
    );
    const { onSaved, onClose } = renderModal();
    fireEvent.change(sender(), { target: { value: 'new@example.com' } });
    fireEvent.click(saveButton());

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe('The test e-mail from new@example.com could not be sent. Nothing was saved.');
    expect(alert.textContent).not.toContain('[400]');
    expect(onSaved).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(sender().value).toBe('new@example.com');
    expect(saveButton().textContent).toContain('Save');
    expect(saveButton().disabled).toBe(false);
  });

  it('a rejection with only the bare code shows the fallback sentence', async () => {
    svc.updateEmailSettings.mockRejectedValueOnce({ code: 'functions/internal', message: 'internal [0]' });
    renderModal();
    fireEvent.click(saveButton());
    expect((await screen.findByRole('alert')).textContent).toBe(
      'The e-mail settings could not be saved. Please try again.'
    );
  });

  it.each([
    ['sender', () => sender()],
    ['system name', () => systemName()],
  ])('Save is disabled with an empty %s (whitespace counts as empty)', (_label, field) => {
    renderModal();
    expect(saveButton().disabled).toBe(false);
    fireEvent.change(field(), { target: { value: '' } });
    expect(saveButton().disabled).toBe(true);
    fireEvent.change(field(), { target: { value: '   ' } });
    expect(saveButton().disabled).toBe(true);
    fireEvent.click(saveButton());
    expect(svc.updateEmailSettings).not.toHaveBeenCalled();
  });

  it('Save is disabled when opened with no settings (both fields empty)', () => {
    renderModal(null);
    expect(saveButton().disabled).toBe(true);
  });

  it('Cancel calls onClose', () => {
    const { onClose, onSaved } = renderModal();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('renders nothing when closed', () => {
    render(<EmailSettingsModal isOpen={false} onClose={vi.fn()} current={null} onSaved={vi.fn()} />);
    expect(screen.queryByText('Sender E-mail')).toBeNull();
  });
});
