import { sha256Hex } from '@/lib/auth-hash';

// Single-admin local gate (password is NEVER stored in plaintext in source code).
const ADMIN_SESSION_KEY = 'ewt_admin_session_v1';
const ADMIN_USER_ID = 'tcetewt250809';
const ADMIN_PASSWORD_SALT = '32cb02e2c9b346fe';
const ADMIN_PASSWORD_HASH = '25bd7898dfc0d8e6c781b834f806f06edfa367a692269ff027c7be4ca4d4e365';

export function isAdminSessionActive(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(ADMIN_SESSION_KEY) === ADMIN_USER_ID;
  } catch {
    return false;
  }
}

export function clearAdminSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
  } catch {
    // ignore storage errors
  }
}

export async function verifySingleAdminLogin(
  userId: string,
  password: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const cleanId = userId.trim();
  const cleanPw = password;
  if (!cleanId || !cleanPw) {
    return { ok: false, error: 'Enter both admin user ID and password.' };
  }
  if (cleanId !== ADMIN_USER_ID) {
    return { ok: false, error: 'Invalid admin user ID or password.' };
  }
  const computed = await sha256Hex(`ewt-admin-v1:${ADMIN_PASSWORD_SALT}:${cleanPw}`);
  if (computed !== ADMIN_PASSWORD_HASH) {
    return { ok: false, error: 'Invalid admin user ID or password.' };
  }
  try {
    window.sessionStorage.setItem(ADMIN_SESSION_KEY, ADMIN_USER_ID);
  } catch {
    // allow access in strict private contexts
  }
  return { ok: true };
}
