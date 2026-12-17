/**
 * Phase 98A2 — emailService additions: getEmailSettings (reads
 * system/emailSettings), updateEmailSettings (the callable) and
 * callableErrorMessage (the same clean-up as SettingsPage's test-email button).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

const fb = vi.hoisted(() => ({
  snap: { exists: () => false, data: () => undefined as Record<string, unknown> | undefined },
  call: vi.fn(),
}));

vi.mock('../firebase', () => ({
  db: { name: 'db' },
  functions: { name: 'functions' },
  doc: vi.fn((_db: unknown, ...path: string[]) => ({ path: path.join('/') })),
  getDoc: vi.fn(async () => fb.snap),
  httpsCallable: vi.fn(() => fb.call),
}));

import { getEmailSettings, updateEmailSettings, callableErrorMessage } from '../emailService';
import { doc, getDoc, httpsCallable } from '../firebase';

const withData = (data: Record<string, unknown>) => {
  fb.snap = { exists: () => true, data: () => data };
};

beforeEach(() => {
  vi.clearAllMocks();
  fb.snap = { exists: () => false, data: () => undefined };
});

describe('getEmailSettings (Phase 98A2)', () => {
  it('reads system/emailSettings', async () => {
    await getEmailSettings();
    expect(doc).toHaveBeenCalledWith({ name: 'db' }, 'system', 'emailSettings');
    expect(getDoc).toHaveBeenCalledWith({ path: 'system/emailSettings' });
  });

  it('returns null for a missing document', async () => {
    expect(await getEmailSettings()).toBeNull();
  });

  it.each([
    [{ senderEmail: '', systemName: 'LIMS' }],
    [{ senderEmail: 'lab@example.com', systemName: '' }],
    [{ senderEmail: 'lab@example.com' }],
    [{ systemName: 'LIMS' }],
    [{ senderEmail: 42, systemName: 'LIMS' }],
  ])('returns null for a document with an empty or missing field: %j', async (data) => {
    withData(data);
    expect(await getEmailSettings()).toBeNull();
  });

  it('returns the pair otherwise (other fields left out)', async () => {
    withData({ senderEmail: 'lab@example.com', systemName: 'Acme LIMS', updatedBy: 'u1', lastTestedAt: 1 });
    expect(await getEmailSettings()).toEqual({ senderEmail: 'lab@example.com', systemName: 'Acme LIMS' });
  });
});

describe('updateEmailSettings (Phase 98A2)', () => {
  it('calls the updateEmailSettings function with the input and returns its data', async () => {
    fb.call.mockResolvedValueOnce({ data: { ok: true, tested: true, to: 'me@example.com' } });
    const result = await updateEmailSettings({ senderEmail: 'lab@example.com', systemName: 'Acme LIMS' });
    expect(httpsCallable).toHaveBeenCalledWith({ name: 'functions' }, 'updateEmailSettings');
    expect(fb.call).toHaveBeenCalledWith({ senderEmail: 'lab@example.com', systemName: 'Acme LIMS' });
    expect(result).toEqual({ ok: true, tested: true, to: 'me@example.com' });
  });

  it('lets an error through unchanged', async () => {
    const err = Object.assign(new Error('Nothing was saved. [400]'), { code: 'functions/failed-precondition' });
    fb.call.mockRejectedValueOnce(err);
    await expect(updateEmailSettings({ senderEmail: 'a@b.co', systemName: 'X' })).rejects.toBe(err);
  });
});

describe('callableErrorMessage (Phase 98A2)', () => {
  const FALLBACK = 'Could not save.';

  it('strips a trailing " [nnn]"', () => {
    expect(callableErrorMessage({ code: 'functions/failed-precondition', message: 'Nothing was saved. [400]' }, FALLBACK))
      .toBe('Nothing was saved.');
  });

  it('keeps a message without a status', () => {
    expect(callableErrorMessage(new Error('Only an admin can update the e-mail settings.'), FALLBACK))
      .toBe('Only an admin can update the e-mail settings.');
  });

  it('falls back when the message is only the bare code', () => {
    expect(callableErrorMessage({ code: 'functions/internal', message: 'internal [0]' }, FALLBACK)).toBe(FALLBACK);
    expect(callableErrorMessage({ code: 'internal', message: 'internal' }, FALLBACK)).toBe(FALLBACK);
  });

  it.each([[null], [undefined], ['text'], [{}], [{ message: '' }], [{ message: ' [500] ' }], [{ message: 7 }]])(
    'falls back for %j',
    (err) => {
      expect(callableErrorMessage(err, FALLBACK)).toBe(FALLBACK);
    }
  );
});
