import { Session, AuthChangeEvent } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  getGoogleOAuthRedirectUri,
  isExpoGoOAuthRedirect,
  isOAuthCallbackUrl,
} from '@/utils/oauthRedirect';
import { getOAuthCallbackParams } from '@/utils/parseOAuthCallbackUrl';

WebBrowser.maybeCompleteAuthSession();

function assertSupabaseConfigured(): void {
  if (!isSupabaseConfigured) {
    throw new Error(
      'Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to your .env file.'
    );
  }
}

export async function handleIncomingOAuthUrl(url: string): Promise<Session | null> {
  await WebBrowser.dismissBrowser().catch(() => {});
  return createSessionFromOAuthUrl(url);
}

let pendingOAuthExchange: { key: string; promise: Promise<Session | null> } | null = null;

export async function createSessionFromOAuthUrl(url: string): Promise<Session | null> {
  assertSupabaseConfigured();

  const { params, errorCode } = getOAuthCallbackParams(url);

  if (errorCode) {
    throw new Error(errorCode);
  }

  const accessToken = params.access_token;
  const refreshToken = params.refresh_token;
  const authCode = params.code;

  if (accessToken && refreshToken) {
    const { data, error } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    if (error) {
      throw new Error(error.message);
    }
    return data.session;
  }

  if (authCode) {
    if (pendingOAuthExchange?.key === authCode) {
      return pendingOAuthExchange.promise;
    }

    const exchangePromise = (async (): Promise<Session | null> => {
      let lastError: Error | null = null;
      for (let attempt = 0; attempt < 4; attempt += 1) {
        if (attempt > 0) {
          await new Promise((resolve) => setTimeout(resolve, 350 * attempt));
        }

        const { data, error } = await supabase.auth.exchangeCodeForSession(authCode);
        if (!error) {
          return data.session;
        }

        lastError = new Error(error.message);
      }

      const { data: existingSession } = await supabase.auth.getSession();
      if (existingSession.session) {
        return existingSession.session;
      }

      throw new Error(
        lastError?.message ??
          'Sign-in succeeded in Supabase but the app could not finish the redirect. Close the browser, return to the app, and try Google sign-in once more.'
      );
    })().finally(() => {
      if (pendingOAuthExchange?.key === authCode) {
        pendingOAuthExchange = null;
      }
    });

    pendingOAuthExchange = { key: authCode, promise: exchangePromise };
    return exchangePromise;
  }

  throw new Error('Google sign-in did not return a valid session.');
}

const OAUTH_TIMEOUT_MS = 120_000;

function waitForOAuthRedirect(authUrl: string, redirectTo: string): Promise<string> {
  return new Promise((resolve, reject) => {
    let settled = false;

    const cleanup = (subscription: { remove: () => void }, timeoutId: ReturnType<typeof setTimeout>) => {
      subscription.remove();
      clearTimeout(timeoutId);
    };

    const finish = (url: string, subscription: { remove: () => void }, timeoutId: ReturnType<typeof setTimeout>) => {
      if (settled) return;
      settled = true;
      cleanup(subscription, timeoutId);
      resolve(url);
    };

    const fail = (
      message: string,
      subscription: { remove: () => void },
      timeoutId: ReturnType<typeof setTimeout>
    ) => {
      if (settled) return;
      settled = true;
      cleanup(subscription, timeoutId);
      reject(new Error(message));
    };

    let timeoutId: ReturnType<typeof setTimeout>;

    const subscription = Linking.addEventListener('url', (event) => {
      if (!isOAuthCallbackUrl(event.url)) return;
      void WebBrowser.dismissBrowser();
      finish(event.url, subscription, timeoutId);
    });

    timeoutId = setTimeout(() => {
      void WebBrowser.dismissBrowser();
      fail(
        'Google sign-in timed out. Confirm Google Console redirect URI is your Supabase /auth/v1/callback, Supabase has exp://**, and Site URL is not localhost.',
        subscription,
        timeoutId
      );
    }, OAUTH_TIMEOUT_MS);

    void WebBrowser.openAuthSessionAsync(authUrl, redirectTo).then((authResult) => {
      if (settled) return;

      if (authResult.type === 'success' && isOAuthCallbackUrl(authResult.url)) {
        finish(authResult.url, subscription, timeoutId);
        return;
      }

      if (authResult.type === 'cancel' || authResult.type === 'dismiss') {
        fail('Google sign-in was cancelled.', subscription, timeoutId);
        return;
      }

      if (authResult.type !== 'opened') {
        fail('Google sign-in did not complete.', subscription, timeoutId);
      }
    });
  });
}

export async function signInWithGoogle(): Promise<Session | null> {
  assertSupabaseConfigured();

  const redirectTo = getGoogleOAuthRedirectUri();

  if (__DEV__) {
    console.info('[Google OAuth] redirectTo:', redirectTo);
    if (isExpoGoOAuthRedirect(redirectTo)) {
      console.info('[Google OAuth] Expo Go — add Supabase Redirect URL: exp://** (not expense-tracker://)');
    } else {
      console.info(
        '[Google OAuth] Dev/production build — add Supabase Redirect URL:',
        redirectTo
      );
      console.warn(
        '[Google OAuth] You are NOT using an exp:// redirect. Expo Go cannot open expense-tracker:// — use a dev build or scan the QR in Expo Go.'
      );
    }
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: Platform.OS !== 'web',
    },
  });

  if (error) {
    throw new Error(error.message);
  }

  if (!data.url) {
    throw new Error('Could not start Google sign-in. Try again.');
  }

  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.location.assign(data.url);
    }
    return null;
  }

  const callbackUrl = await waitForOAuthRedirect(data.url, redirectTo);
  return createSessionFromOAuthUrl(callbackUrl);
}

export async function signInWithEmail(email: string, password: string): Promise<Session | null> {
  assertSupabaseConfigured();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error) {
    throw new Error(error.message);
  }

  return data.session;
}

export async function signUpWithEmail(
  email: string,
  password: string,
  fullName?: string
): Promise<{ session: Session | null; requiresEmailConfirmation: boolean }> {
  assertSupabaseConfigured();
  const trimmedName = fullName?.trim();
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: trimmedName
      ? {
          data: {
            full_name: trimmedName,
          },
        }
      : undefined,
  });

  if (error) {
    throw new Error(error.message);
  }

  return {
    session: data.session,
    requiresEmailConfirmation: !data.session && Boolean(data.user),
  };
}

export async function signOut(): Promise<void> {
  if (!isSupabaseConfigured) {
    return;
  }
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(error.message);
  }
}

export async function getCurrentSession(): Promise<Session | null> {
  if (!isSupabaseConfigured) {
    return null;
  }
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    throw new Error(error.message);
  }
  return data.session;
}

export async function updateUserProfile(fullName: string): Promise<Session | null> {
  assertSupabaseConfigured();
  const { error } = await supabase.auth.updateUser({
    data: { full_name: fullName.trim() },
  });
  if (error) {
    throw new Error(error.message);
  }

  return refreshSession();
}

export async function updateUserAvatarUrl(avatarUrl: string): Promise<Session | null> {
  assertSupabaseConfigured();
  const { error } = await supabase.auth.updateUser({
    data: { avatar_url: avatarUrl },
  });
  if (error) {
    throw new Error(error.message);
  }

  return refreshSession();
}

async function refreshSession(): Promise<Session | null> {
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) {
    throw new Error(sessionError.message);
  }
  return sessionData.session;
}

export function subscribeToAuthChanges(
  callback: (event: AuthChangeEvent, session: Session | null) => void
): () => void {
  if (!isSupabaseConfigured) {
    return () => {};
  }

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange(callback);

  return () => {
    subscription.unsubscribe();
  };
}