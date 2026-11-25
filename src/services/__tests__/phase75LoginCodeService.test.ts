/**
 * Phase 75 — client side of signing in with an emailed code: each function
 * calls the right Cloud Function with the right payload, returns its data, and
 * does not swallow errors.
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

import { requestLoginCode, verifyLoginCode } from '../loginCodeService';

beforeEach(() => {
  fb.call.mockReset();
  fb.httpsCallable.mockReset();
  fb.httpsCallable.mockReturnValue(fb.call);
});

describe('loginCodeService.requestLoginCode — Phase 75', () => {
  it("calls 'requestLoginCode' with { email } and returns result.data", async () => {
    fb.call.mockResolvedValue({ data: { ok: true } });

    const result = await requestLoginCode('user@example.com');

    expect(fb.httpsCallable).toHaveBeenCalledTimes(1);
    expect(fb.httpsCallable).toHaveBeenCalledWith(fb.functions, 'requestLoginCode');
    expect(fb.call).toHaveBeenCalledTimes(1);
    expect(fb.call).toHaveBeenCalledWith({ email: 'user@example.com' });
    expect(result).toEqual({ ok: true });
  });

  it('rejects with the same error when the call fails', async () => {
    const error = Object.assign(new Error('Please wait 42 seconds before asking for a new code. [429]'), {
      code: 'functions/resource-exhausted',
    });
    fb.call.mockRejectedValue(error);

    await expect(requestLoginCode('user@example.com')).rejects.toBe(error);
  });
});

describe('loginCodeService.verifyLoginCode — Phase 75', () => {
  it("calls 'verifyLoginCode' with { email, code } and returns result.data", async () => {
    fb.call.mockResolvedValue({ data: { token: 'custom-token' } });

    const result = await verifyLoginCode('user@example.com', '123456');

    expect(fb.httpsCallable).toHaveBeenCalledTimes(1);
    expect(fb.httpsCallable).toHaveBeenCalledWith(fb.functions, 'verifyLoginCode');
    expect(fb.call).toHaveBeenCalledTimes(1);
    expect(fb.call).toHaveBeenCalledWith({ email: 'user@example.com', code: '123456' });
    expect(result).toEqual({ token: 'custom-token' });
  });

  it('rejects with the same error when the call fails', async () => {
    const error = Object.assign(new Error('The code is wrong or has expired. Ask for a new code. [403]'), {
      code: 'functions/permission-denied',
    });
    fb.call.mockRejectedValue(error);

    await expect(verifyLoginCode('user@example.com', '000000')).rejects.toBe(error);
  });
});
