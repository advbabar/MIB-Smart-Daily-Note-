/** Google sign-in and Calendar HTTP. Tokens are held by Google Play services, not by this app. */
import type { Api } from './syncEngine';

const SCOPE = 'https://www.googleapis.com/auth/calendar.events';
const BASE = 'https://www.googleapis.com/calendar/v3';

// Loaded on demand: the native module exists only in a built APK, not in Expo Go.
function google() {
  const { GoogleSignin } = require('@react-native-google-signin/google-signin') as typeof import('@react-native-google-signin/google-signin');
  GoogleSignin.configure({ scopes: [SCOPE] });
  return GoogleSignin;
}

/** Returns the account email, or null if the user cancelled. */
export async function signIn(): Promise<string | null> {
  const g = google();
  await g.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const res = await g.signIn();
  if (res.type !== 'success') return null;
  if (!res.data.scopes.includes(SCOPE)) {
    const more = await g.addScopes({ scopes: [SCOPE] });
    if (more?.type !== 'success') return null;
  }
  return res.data.user.email;
}

export async function signOut() {
  const g = google();
  try { await g.revokeAccess(); } catch { /* offline or already revoked */ }
  await g.signOut();
}

export async function googleApi(): Promise<Api> {
  const g = google();
  if (!g.getCurrentUser() && (await g.signInSilently()).type !== 'success') {
    throw new Error('Google sign-in expired. Disconnect and connect again in Settings.');
  }
  let { accessToken } = await g.getTokens();
  return async (method, path, body, etag) => {
    for (let attempt = 0; ; attempt++) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 30000);
      try {
        const res = await fetch(BASE + path, {
          method,
          signal: ctrl.signal,
          headers: {
            Authorization: `Bearer ${accessToken}`,
            ...(body ? { 'Content-Type': 'application/json' } : {}),
            ...(etag ? { 'If-Match': etag } : {}),
          },
          body: body ? JSON.stringify(body) : undefined,
        });
        if (res.status === 401 && attempt === 0) {
          await g.clearCachedAccessToken(accessToken);
          accessToken = (await g.getTokens()).accessToken;
          continue;
        }
        const text = await res.text();
        let json: unknown = null;
        try { json = text ? JSON.parse(text) : null; } catch { /* non-JSON error page */ }
        return { status: res.status, body: json };
      } finally {
        clearTimeout(timer);
      }
    }
  };
}
