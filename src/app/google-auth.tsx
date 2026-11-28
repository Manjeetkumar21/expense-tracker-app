import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Redirect } from 'expo-router';
import * as Linking from 'expo-linking';
import { COLORS } from '@/constants/theme';
import { handleIncomingOAuthUrl } from '@/services/authService';
import { useAppStore } from '@/store/useAppStore';

/**
 * Route hit when Supabase redirects to `…/google-auth` (Expo Go: exp://…/--/google-auth).
 */
export default function GoogleAuthCallbackScreen() {
  const setSession = useAppStore((state) => state.setSession);
  const loadUserData = useAppStore((state) => state.loadUserData);
  const callbackUrl = Linking.useURL();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    const completeOAuth = async () => {
      const url =
        callbackUrl ?? (await Linking.getInitialURL()) ?? Linking.getLinkingURL();

      if (!url) {
        if (mounted) setReady(true);
        return;
      }

      try {
        const session = await handleIncomingOAuthUrl(url);
        if (session && mounted) {
          setSession(session);
          void loadUserData();
        }
      } catch (error) {
        if (__DEV__) {
          const message = error instanceof Error ? error.message : 'OAuth failed';
          console.warn('[Google OAuth] google-auth route:', message);
        }
      } finally {
        if (mounted) {
          setReady(true);
        }
      }
    };

    void completeOAuth();

    return () => {
      mounted = false;
    };
  }, [callbackUrl, loadUserData, setSession]);

  if (!ready) {
    return (
      <View className="flex-1 items-center justify-center bg-bg">
        <ActivityIndicator size="large" color={COLORS.brand} />
      </View>
    );
  }

  return <Redirect href="/" />;
}