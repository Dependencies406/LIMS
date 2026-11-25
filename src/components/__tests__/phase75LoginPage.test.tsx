/** @vitest-environment jsdom */
/**
 * Phase 75 — the login page: a code sent by email is the normal way in; the
 * password form is hidden and opens only with /login?mode=password or 5 quick
 * taps on the "LIMS" heading (owner decision D9), never on its own after an error.
 */

import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const mocks = vi.hoisted(() => ({
  login: vi.fn(),
  loginWithToken: vi.fn(),
  currentUser: null as null | { uid: string },
  requestLoginCode: vi.fn(),
  verifyLoginCode: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    login: mocks.login,
    loginWithToken: mocks.loginWithToken,
    currentUser: mocks.currentUser,
  }),
}));

vi.mock('../../services/loginCodeService', () => ({
  requestLoginCode: mocks.requestLoginCode,
  verifyLoginCode: mocks.verifyLoginCode,
}));

vi.mock('react-router-dom', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-router-dom')>()),
  useNavigate: () => mocks.navigate,
}));

import { LoginPage } from '../LoginPage';

const SENT_TEXT = 'If this email has an account, a 6-digit code has been sent. It is valid for 10 minutes.';

function renderAt(url = '/login') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <LoginPage />
    </MemoryRouter>
  );
}

const passwordField = () => document.querySelector('input[type="password"]');
const emailField = () => screen.getByLabelText('Email Address') as HTMLInputElement;
const codeField = () => screen.getByLabelText('Code') as HTMLInputElement;
const button = (name: string | RegExp) => screen.getByRole('button', { name }) as HTMLButtonElement;
const heading = () => screen.getByRole('heading', { name: 'LIMS' });
const clickHeading = (times: number) => {
  for (let i = 0; i < times; i++) fireEvent.click(heading());
};

function callableError(message: string, code: string) {
  return Object.assign(new Error(message), { code });
}

/** Type an email and press "Send code"; waits for step 2. */
async function goToCodeStep(email = 'user@example.com') {
  fireEvent.change(emailField(), { target: { value: email } });
  fireEvent.click(button('Send code'));
  await screen.findByText(SENT_TEXT);
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.currentUser = null;
  mocks.requestLoginCode.mockResolvedValue({ ok: true });
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('LoginPage default view', () => {
  it('(a) /login shows the email field and "Send code", and no password field', () => {
    renderAt('/login');
    expect(emailField()).toBeTruthy();
    expect(button('Send code')).toBeTruthy();
    expect(passwordField()).toBeNull();
  });

  it('has no visible link, button or hint to the password form', () => {
    const { container } = renderAt('/login');
    expect(container.textContent).not.toMatch(/password/i);
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Send code']);
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('keeps the help line', () => {
    renderAt('/login');
    expect(screen.getByText('Need help? Contact your system administrator.')).toBeTruthy();
  });

  it('other values of mode do not open the password form', () => {
    renderAt('/login?mode=Password');
    expect(passwordField()).toBeNull();
  });

  it('redirects to /jobs when already signed in', () => {
    mocks.currentUser = { uid: 'u1' };
    renderAt('/login');
    expect(mocks.navigate).toHaveBeenCalledWith('/jobs');
  });
});

describe('LoginPage password form (hidden way in)', () => {
  it('(b) /login?mode=password shows the password form and submit calls login(email, password)', async () => {
    mocks.login.mockResolvedValue(undefined);
    renderAt('/login?mode=password');

    fireEvent.change(emailField(), { target: { value: 'user@example.com' } });
    fireEvent.change(passwordField() as Element, { target: { value: 'pw-1' } });
    fireEvent.click(button('Sign In'));

    await waitFor(() => expect(mocks.login).toHaveBeenCalledWith('user@example.com', 'pw-1'));
    await screen.findByText('Login successful!');
    await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith('/jobs'), { timeout: 3000 });
    expect(screen.queryByRole('button', { name: 'Send code' })).toBeNull();
  });

  it('a failed password sign-in shows the same message as before', async () => {
    mocks.login.mockRejectedValue(new Error('auth/wrong-password'));
    renderAt('/login?mode=password');

    fireEvent.change(emailField(), { target: { value: 'user@example.com' } });
    fireEvent.change(passwordField() as Element, { target: { value: 'wrong' } });
    fireEvent.click(button('Sign In'));

    await screen.findByText('The username or password is not correct.');
    expect(mocks.navigate).not.toHaveBeenCalled();
  });

  it('(c) 5 quick clicks on "LIMS" show the password field', () => {
    renderAt('/login');
    clickHeading(5);
    expect(passwordField()).not.toBeNull();
    expect(screen.queryByRole('button', { name: 'Send code' })).toBeNull();
  });

  it('(c) 4 clicks do not', () => {
    renderAt('/login');
    clickHeading(4);
    expect(passwordField()).toBeNull();
  });

  it('a gap longer than 1.5 s restarts the count', () => {
    const now = vi.spyOn(Date, 'now');
    renderAt('/login');
    for (const t of [10_000, 11_000, 12_000, 13_000]) {
      now.mockReturnValue(t);
      clickHeading(1);
    }
    now.mockReturnValue(14_501); // 1.501 s after the 4th click: this is click 1 again
    clickHeading(1);
    expect(passwordField()).toBeNull();
    for (const t of [15_000, 16_000, 17_000]) {
      now.mockReturnValue(t);
      clickHeading(1);
    }
    expect(passwordField()).toBeNull();
    now.mockReturnValue(18_500); // exactly 1.5 s after the previous click still counts
    clickHeading(1);
    expect(passwordField()).not.toBeNull();
  });

  it('once shown, the password form stays, even on the code step and after more clicks', async () => {
    renderAt('/login');
    await goToCodeStep();
    clickHeading(5);
    expect(passwordField()).not.toBeNull();
    expect(screen.queryByText(SENT_TEXT)).toBeNull();
    clickHeading(3);
    expect(passwordField()).not.toBeNull();
  });
});

describe('LoginPage code sign-in', () => {
  it('(d) send, step 2, sign in: verifyLoginCode, then loginWithToken(token), overlay and /jobs', async () => {
    mocks.verifyLoginCode.mockResolvedValue({ token: 'TOKEN-1' });
    mocks.loginWithToken.mockResolvedValue(undefined);
    renderAt('/login');

    await goToCodeStep('user@example.com');
    expect(mocks.requestLoginCode).toHaveBeenCalledWith('user@example.com');

    fireEvent.change(codeField(), { target: { value: '123456' } });
    fireEvent.click(button('Sign in'));

    await waitFor(() => expect(mocks.loginWithToken).toHaveBeenCalledWith('TOKEN-1'));
    expect(mocks.verifyLoginCode).toHaveBeenCalledWith('user@example.com', '123456');
    expect(mocks.verifyLoginCode.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.loginWithToken.mock.invocationCallOrder[0]
    );
    await screen.findByText('Login successful!');
    await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith('/jobs'), { timeout: 3000 });
    expect(mocks.login).not.toHaveBeenCalled();
  });

  it('(e) a rejected verify shows the message without the status, and still no password field', async () => {
    mocks.verifyLoginCode.mockRejectedValue(
      callableError('The code is wrong or has expired. Ask for a new code. [403]', 'functions/permission-denied')
    );
    renderAt('/login');
    await goToCodeStep();

    fireEvent.change(codeField(), { target: { value: '000000' } });
    fireEvent.click(button('Sign in'));

    await screen.findByText('The code is wrong or has expired. Ask for a new code.');
    expect(passwordField()).toBeNull();
    expect(mocks.loginWithToken).not.toHaveBeenCalled();
    expect(mocks.navigate).not.toHaveBeenCalled();
    expect(codeField()).toBeTruthy();
  });

  it('a rejected send shows the wait message, stays on step 1, and still no password field', async () => {
    mocks.requestLoginCode.mockRejectedValue(
      callableError('Please wait 42 seconds before asking for a new code. [429]', 'functions/resource-exhausted')
    );
    renderAt('/login');

    fireEvent.change(emailField(), { target: { value: 'user@example.com' } });
    fireEvent.click(button('Send code'));

    await screen.findByText('Please wait 42 seconds before asking for a new code.');
    expect(emailField()).toBeTruthy();
    expect(passwordField()).toBeNull();
  });

  it.each(['internal [0]', 'INTERNAL [500]'])(
    'a message that is only the code (%s) becomes a plain sentence, and still no password field',
    async (message) => {
      mocks.requestLoginCode.mockRejectedValue(callableError(message, 'functions/internal'));
      renderAt('/login');

      fireEvent.change(emailField(), { target: { value: 'user@example.com' } });
      fireEvent.click(button('Send code'));

      await screen.findByText('Something went wrong. Please try again.');
      expect(passwordField()).toBeNull();
    }
  );

  it('a failure of the token sign-in itself shows a plain sentence, not the raw Firebase text', async () => {
    mocks.verifyLoginCode.mockResolvedValue({ token: 'TOKEN-1' });
    mocks.loginWithToken.mockRejectedValue(
      callableError('Firebase: Error (auth/network-request-failed).', 'auth/network-request-failed')
    );
    renderAt('/login');
    await goToCodeStep();

    fireEvent.change(codeField(), { target: { value: '123456' } });
    fireEvent.click(button('Sign in'));

    await screen.findByText('Something went wrong. Please try again.');
    expect(passwordField()).toBeNull();
    expect(mocks.navigate).not.toHaveBeenCalled();
  });

  it('the code input is numeric, one-time-code, 6 long, and keeps digits only', async () => {
    renderAt('/login');
    await goToCodeStep();

    const input = codeField();
    expect(input.getAttribute('inputmode')).toBe('numeric');
    expect(input.getAttribute('autocomplete')).toBe('one-time-code');
    expect(input.maxLength).toBe(6);

    fireEvent.change(input, { target: { value: '12a3-4' } });
    expect(input.value).toBe('1234');
  });

  it('"Sign in" stays off until 6 digits are typed, so a short code cannot use up a try', async () => {
    renderAt('/login');
    await goToCodeStep();

    expect(button('Sign in').disabled).toBe(true);
    fireEvent.change(codeField(), { target: { value: '12345' } });
    expect(button('Sign in').disabled).toBe(true);
    fireEvent.change(codeField(), { target: { value: '123456' } });
    expect(button('Sign in').disabled).toBe(false);
  });

  it('"Use a different email" goes back to step 1 and clears the error and the code', async () => {
    mocks.verifyLoginCode.mockRejectedValue(
      callableError('The code is wrong or has expired. Ask for a new code. [403]', 'functions/permission-denied')
    );
    renderAt('/login');
    await goToCodeStep();
    fireEvent.change(codeField(), { target: { value: '000000' } });
    fireEvent.click(button('Sign in'));
    await screen.findByText('The code is wrong or has expired. Ask for a new code.');

    fireEvent.click(button('Use a different email'));

    expect(emailField()).toBeTruthy();
    expect(screen.queryByText('The code is wrong or has expired. Ask for a new code.')).toBeNull();
    await goToCodeStep('other@example.com');
    expect(codeField().value).toBe('');
    expect(mocks.requestLoginCode).toHaveBeenLastCalledWith('other@example.com');
  });

  it('"Send a new code" is off for 60 s after each send, and sends again after that', async () => {
    vi.useFakeTimers();
    try {
      const flush = () => act(async () => { await vi.advanceTimersByTimeAsync(0); });
      const advance = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

      renderAt('/login');
      fireEvent.change(emailField(), { target: { value: 'user@example.com' } });
      fireEvent.click(button('Send code'));
      await flush();

      expect(button(/Send a new code/).disabled).toBe(true);
      expect(button(/Send a new code/).textContent).toBe('Send a new code (60s)');

      await advance(59_000);
      expect(button(/Send a new code/).disabled).toBe(true);
      expect(button(/Send a new code/).textContent).toBe('Send a new code (1s)');

      await advance(1_000);
      expect(button('Send a new code').disabled).toBe(false);

      fireEvent.change(codeField(), { target: { value: '123' } });
      fireEvent.click(button('Send a new code'));
      await flush();

      expect(mocks.requestLoginCode).toHaveBeenCalledTimes(2);
      expect(codeField().value).toBe('');
      expect(button(/Send a new code/).disabled).toBe(true);
      expect(button(/Send a new code/).textContent).toBe('Send a new code (60s)');
    } finally {
      vi.useRealTimers();
    }
  });
});
