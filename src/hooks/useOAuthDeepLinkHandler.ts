import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import type { Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import { handleIncomingOAuthUrl } from '@/services/authService';
import { isOAuthCallbackUrl } from '@/utils/oauthRedirect';
import { useAppStore } from '@/store/useAppStore';

async function tryCompleteOAuthFromUrl(
  url: string | null,
  setSession: (session: Session | null) => void,
  loadUserData: () => Promise<void>
): Promise<boolean> {
  if (!url || !isOAuthCallbackUrl(url)) {
    return false;
  }

  try {
    const session = await handleIncomingOAuthUrl(url);
    if (session) {
      setSession(session);
      void loadUserData();
      return true;
    }
  } catch (error) {
    if (__DEV__) {
      const message = error instanceof Error ? error.message : 'OAuth callback failed';
      console.warn('[Google OAuth] Deep link:', message);
    }
  }

  return false;
}

/** Completes Google OAuth when Supabase redirects back to `exp://…/google-auth`. */
export function useOAuthDeepLinkHandler(): void {
  const setSession = useAppStore((state) => state.setSession);
  const loadUserData = useAppStore((state) => state.loadUserData);
  const handlingRef = useRef(false);
  const lastUrlRef = useRef<string | null>(null);

  const linkingUrl = Linking.useURL();

  useEffect(() => {
    void (async () => {
      const initialUrl = await Linking.getInitialURL();
      if (initialUrl) {
        await tryCompleteOAuthFromUrl(initialUrl, setSession, loadUserData);
      }
    })();
  }, [loadUserData, setSession]);

  useEffect(() => {
    if (!linkingUrl || linkingUrl === lastUrlRef.current) return;

    lastUrlRef.current = linkingUrl;
    if (handlingRef.current) return;

    handlingRef.current = true;
    void tryCompleteOAuthFromUrl(linkingUrl, setSession, loadUserData).finally(() => {
      handlingRef.current = false;
    });
  }, [linkingUrl, loadUserData, setSession]);

  useEffect(() => {
    const onAppState = (nextState: AppStateStatus) => {
      if (nextState !== 'active') return;

      const resumedUrl = Linking.getLinkingURL();
      if (!resumedUrl || resumedUrl === lastUrlRef.current) return;

      void tryCompleteOAuthFromUrl(resumedUrl, setSession, loadUserData);
    };

    const subscription = AppState.addEventListener('change', onAppState);
    return () => subscription.remove();
  }, [loadUserData, setSession]);
}