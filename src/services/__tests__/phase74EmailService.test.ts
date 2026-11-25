/**
 * Phase 74 — client side of the test email: sendTestEmail() calls the
 * `sendTestEmail` Cloud Function and returns its data; errors are not swallowed.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';

const fb = vi.hoisted(() => ({
  functions: { __marker: 'functions' },
  call: vi.fn(),
  httpsCallable: vi.fn(),
}));

vi.mock('../firebase', () => ({
  functions: fb.functions,
  httpsCallable: fb.httpsCallable,
}));

import { sendTestEmail } from '../emailService';

beforeEach(() => {
  fb.call.mockReset();
  fb.httpsCallable.mockReset();
  fb.httpsCallable.mockReturnValue(fb.call);
});

describe('emailService.sendTestEmail — Phase 74', () => {
  it("calls httpsCallable with 'sendTestEmail' and returns result.data", async () => {
    const data = { ok: true, to: 'admin@example.com', messageId: '<id@x>', serverTime: '2026-11-09T07:00:00.000Z' };
    fb.call.mockResolvedValue({ data });

    const result = await sendTestEmail();

    expect(fb.httpsCallable).toHaveBeenCalledTimes(1);
    expect(fb.httpsCallable).toHaveBeenCalledWith(fb.functions, 'sendTestEmail');
    expect(fb.call).toHaveBeenCalledTimes(1);
    expect(result).toEqual(data);
  });

  it('rejects with the same error when the call fails', async () => {
    const error = Object.assign(new Error('Only an admin can send a test email. [403]'), {
      code: 'functions/permission-denied',
    });
    fb.call.mockRejectedValue(error);

    await expect(sendTestEmail()).rejects.toBe(error);
  });
});
