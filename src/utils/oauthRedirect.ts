import Constants from 'expo-constants';
import * as Linking from 'expo-linking';

const GOOGLE_AUTH_PATH = 'google-auth';
const APP_SCHEME = 'expense-tracker';

function buildExpoGoRedirect(path: string): string | null {
  const fromCreateUrl = Linking.createURL(path);
  if (fromCreateUrl.startsWith('exp://') || fromCreateUrl.startsWith('exps://')) {
    return fromCreateUrl;
  }

  const linkingUri = Constants.linkingUri?.trim();
  if (!linkingUri?.startsWith('exp://') && !linkingUri?.startsWith('exps://')) {
    return null;
  }

  const withoutQuery = linkingUri.split('?')[0] ?? linkingUri;
  const hostBase = withoutQuery.replace(/\/+$/, '').replace(/\/--\/?$/, '');
  return `${hostBase}/--/${path.replace(/^\//, '')}`;
}

/**
 * OAuth return URL for Supabase `redirectTo`.
 *
 * - Expo Go: `exp://<ip>:8081/--/google-auth`
 * - Dev/production build: `expense-tracker://google-auth`
 */
export function getGoogleOAuthRedirectUri(): string {
  const expoGoRedirect = buildExpoGoRedirect(GOOGLE_AUTH_PATH);
  if (expoGoRedirect) {
    return expoGoRedirect;
  }

  return `${APP_SCHEME}://${GOOGLE_AUTH_PATH}`;
}

export function isExpoGoOAuthRedirect(redirectUri: string): boolean {
  return redirectUri.startsWith('exp://') || redirectUri.startsWith('exps://');
}

export function isOAuthCallbackUrl(url: string): boolean {
  return url.includes('google-auth') || url.includes('access_token=') || url.includes('code=');
}

/** Must be the only Authorized redirect URI on the Google Cloud Web OAuth client. */
export function getSupabaseAuthCallbackUrl(): string | null {
  const baseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
  if (!baseUrl || baseUrl.includes('your-project-id')) {
    return null;
  }
  return `${baseUrl.replace(/\/$/, '')}/auth/v1/callback`;
}