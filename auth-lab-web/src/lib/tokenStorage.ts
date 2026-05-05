/**
 * Token storage.
 *
 * We use sessionStorage so the token does not survive a closed tab — a safer
 * default than localStorage against XSS persistence. For SPA sessions the
 * 24h backend expiry still applies; we additionally track an absolute
 * expiry timestamp client-side so stale tokens are not sent.
 *
 * For maximum security in production, prefer an HttpOnly + Secure cookie
 * issued by the API instead of any browser-accessible storage.
 */

const TOKEN_KEY = "auth_token";
const EXPIRES_AT_KEY = "auth_token_expires_at";

export type StoredToken = {
  token: string;
  expiresAt: number; // epoch ms
};

export function saveToken(token: string, expiresInSeconds: number): StoredToken {
  const expiresAt = Date.now() + expiresInSeconds * 1000;
  sessionStorage.setItem(TOKEN_KEY, token);
  sessionStorage.setItem(EXPIRES_AT_KEY, String(expiresAt));
  return { token, expiresAt };
}

export function loadToken(): StoredToken | null {
  const token = sessionStorage.getItem(TOKEN_KEY);
  const expiresAtRaw = sessionStorage.getItem(EXPIRES_AT_KEY);
  if (!token || !expiresAtRaw) return null;
  const expiresAt = Number(expiresAtRaw);
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
    clearToken();
    return null;
  }
  return { token, expiresAt };
}

export function clearToken(): void {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(EXPIRES_AT_KEY);
}
