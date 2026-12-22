/**
 * Shared login error mapping for all portal sign-in screens.
 *
 * The API returns SimpleJWT `{detail}` on 401 and the project envelope
 * `{status, message, data}` elsewhere — this handles both, plus lockout,
 * verification, rate-limit, network and server failures.
 */
export const getLoginErrorMessage = (err: any): string => {
  const status: number | undefined = err?.response?.status;
  const body = err?.response?.data;
  const detail = typeof body?.detail === 'string' ? body.detail : '';
  const message = typeof body?.message === 'string' ? body.message : '';
  const text = `${detail} ${message}`.toLowerCase();

  // Transport-level failure — no HTTP response at all.
  if (!err?.response) {
    return "Can't reach the server. Check your internet connection and try again.";
  }
  if (status === 429 || text.includes('throttl')) {
    return "Too many login attempts. Please wait a few minutes and try again.";
  }
  if (text.includes('locked') || text.includes('too many failed') || text.includes('temporarily locked')) {
    return "Account temporarily locked due to failed attempts. Try again later.";
  }
  if (text.includes('verify your email') || text.includes('email not verified') || text.includes('unverified')) {
    return "Please verify your email first. Check your inbox for the verification link.";
  }
  if (status === 401 || text.includes('credentials') || text.includes('no active account')) {
    return "Incorrect ID or password. Please check your credentials and try again.";
  }
  if (status === 403) {
    return "This account isn't allowed to sign in here.";
  }
  if (status && status >= 500) {
    return "Server error — the login service is having trouble. Please try again in a moment.";
  }
  return message || detail || "Login failed. Please try again.";
};
