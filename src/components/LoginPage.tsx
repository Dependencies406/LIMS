import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { requestLoginCode, verifyLoginCode } from '../services/loginCodeService';

const RESEND_WAIT_MS = 60 * 1000;
const HEADING_TAPS_TO_OPEN_PASSWORD = 5;
const HEADING_TAP_MAX_GAP_MS = 1500;

/**
 * Text for an error during code sign-in: the Cloud Function's own message
 * without the " [403]"-style status the SDK appends (same rule as
 * handleSendTestEmail in SettingsPage). A message that is only the code
 * (network failure: "internal [0]"; a crash inside the function:
 * "INTERNAL [500]") or an error that did not come from a Cloud Function gets a
 * plain sentence.
 */
function codeSignInErrorMessage(err: unknown): string {
  const fallback = 'Something went wrong. Please try again.';
  const e = err as { code?: unknown; message?: unknown } | null;
  if (typeof e?.code !== 'string' || !e.code.startsWith('functions/')) return fallback;
  const message = typeof e.message === 'string' ? e.message.replace(/\s*\[\d+\]\s*$/, '').trim() : '';
  const bareCode = e.code.replace(/^functions\//, '');
  return !message || message.toLowerCase() === bareCode ? fallback : message;
}

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const navigate = useNavigate();
  const { login, loginWithToken, currentUser } = useAuth();

  // Password sign-in is hidden (owner decision D9). It opens only with
  // /login?mode=password or 5 quick taps on the "LIMS" heading, and then stays
  // for this visit. Do not add a link or a hint, and do not open it on errors.
  const [searchParams] = useSearchParams();
  const [passwordOpened, setPasswordOpened] = useState(false);
  const showPasswordForm = passwordOpened || searchParams.get('mode') === 'password';
  const headingTaps = useRef({ count: 0, lastAt: 0 });

  // Sign-in with a code sent by email: the normal way in.
  const [codeStep, setCodeStep] = useState<'email' | 'code'>('email');
  const [code, setCode] = useState('');
  const [sending, setSending] = useState(false);
  const [resendReadyAt, setResendReadyAt] = useState(0);
  const [resendSecondsLeft, setResendSecondsLeft] = useState(0);

  // Redirect if already logged in
  useEffect(() => {
    if (currentUser) {
      navigate('/jobs');
    }
  }, [currentUser, navigate]);

  // Countdown on "Send a new code". Worked out from the clock, so it is still
  // right after the user comes back from reading the email.
  useEffect(() => {
    if (resendReadyAt === 0) return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((resendReadyAt - Date.now()) / 1000));
      setResendSecondsLeft(left);
      if (left === 0) window.clearInterval(timer);
    };
    const timer = window.setInterval(tick, 250);
    tick();
    return () => window.clearInterval(timer);
  }, [resendReadyAt]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
      
      // Show success message
      setShowSuccess(true);
      
      // Redirect after showing success for 1 second
      setTimeout(() => {
        navigate('/jobs');
      }, 1000);
    } catch (err) {
      setError('The username or password is not correct.');
      console.error(err);
      setLoading(false);
    }
  };

  const sendCode = async () => {
    setError('');
    setSending(true);
    try {
      await requestLoginCode(email);
      setCode('');
      setCodeStep('code');
      setResendReadyAt(Date.now() + RESEND_WAIT_MS);
    } catch (err) {
      setError(codeSignInErrorMessage(err));
      console.error(err);
    } finally {
      setSending(false);
    }
  };

  const handleSendCode = (e: React.FormEvent) => {
    e.preventDefault();
    void sendCode();
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { token } = await verifyLoginCode(email, code);
      await loginWithToken(token);

      setShowSuccess(true);

      setTimeout(() => {
        navigate('/jobs');
      }, 1000);
    } catch (err) {
      setError(codeSignInErrorMessage(err));
      console.error(err);
      setLoading(false);
    }
  };

  const backToEmailStep = () => {
    setError('');
    setCode('');
    setCodeStep('email');
  };

  const handleHeadingClick = () => {
    const now = Date.now();
    const taps = headingTaps.current;
    taps.count = now - taps.lastAt <= HEADING_TAP_MAX_GAP_MS ? taps.count + 1 : 1;
    taps.lastAt = now;
    if (taps.count >= HEADING_TAPS_TO_OPEN_PASSWORD) {
      setError('');
      setPasswordOpened(true);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-500 to-primary-700">
      {/* Loading/Success Overlay */}
      {(loading || showSuccess) && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full mx-4">
            <div className="text-center">
              {showSuccess ? (
                <>
                  {/* Success Checkmark */}
                  <div className="mx-auto mb-4 h-16 w-16 rounded-full bg-green-100 flex items-center justify-center">
                    <svg className="h-10 w-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-semibold text-green-600 mb-2">Login successful!</h3>
                  <p className="text-gray-600 text-sm">Redirecting to dashboard...</p>
                </>
              ) : (
                <>
                  {/* Loading Spinner */}
                  <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-primary-600 mx-auto mb-4"></div>
                  <h3 className="text-xl font-semibold text-gray-800 mb-2">Logging in...</h3>
                  <p className="text-gray-600 text-sm">Please wait while we authenticate your account</p>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <h1
            className="text-3xl font-bold text-gray-800 mb-2 select-none touch-manipulation"
            onClick={handleHeadingClick}
          >
            LIMS
          </h1>
          <p className="text-gray-600">Laboratory Information Management System</p>
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        {showPasswordForm && (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input"
                placeholder="Enter your email"
                required
                disabled={loading}
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input"
                placeholder="Enter your password"
                required
                disabled={loading}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full btn btn-primary py-3 text-lg"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        )}

        {!showPasswordForm && codeStep === 'email' && (
          <form onSubmit={handleSendCode} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input"
                placeholder="Enter your email"
                required
                disabled={sending}
              />
            </div>

            <button
              type="submit"
              disabled={sending}
              className="w-full btn btn-primary py-3 text-lg"
            >
              {sending ? 'Sending...' : 'Send code'}
            </button>
          </form>
        )}

        {!showPasswordForm && codeStep === 'code' && (
          <div className="space-y-6">
            <p className="text-sm text-gray-600">
              If this email has an account, a 6-digit code has been sent. It is valid for 10 minutes.
            </p>

            <form onSubmit={handleVerifyCode} className="space-y-6">
              <div>
                <label htmlFor="code" className="block text-sm font-medium text-gray-700 mb-2">
                  Code
                </label>
                <input
                  id="code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  className="input"
                  placeholder="Enter the 6-digit code"
                  required
                  disabled={loading}
                />
              </div>

              <button
                type="submit"
                disabled={loading || sending || code.length !== 6}
                className="w-full btn btn-primary py-3 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Sign in
              </button>
            </form>

            <div className="flex flex-wrap justify-between gap-2 text-sm">
              <button
                type="button"
                onClick={() => void sendCode()}
                disabled={sending || resendSecondsLeft > 0}
                className="text-primary-600 hover:underline disabled:text-gray-400 disabled:no-underline disabled:cursor-not-allowed"
              >
                {resendSecondsLeft > 0 ? `Send a new code (${resendSecondsLeft}s)` : 'Send a new code'}
              </button>
              <button
                type="button"
                onClick={backToEmailStep}
                disabled={sending}
                className="text-primary-600 hover:underline disabled:text-gray-400 disabled:no-underline disabled:cursor-not-allowed"
              >
                Use a different email
              </button>
            </div>
          </div>
        )}

        <div className="mt-6 text-center text-sm text-gray-600">
          <p>Need help? Contact your system administrator.</p>
        </div>
      </div>
    </div>
  );
};

