import '../../global.css';
import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  GoogleSansFlex_400Regular,
  GoogleSansFlex_500Medium,
  GoogleSansFlex_600SemiBold,
  GoogleSansFlex_700Bold,
  useFonts,
} from '@expo-google-fonts/google-sans-flex';
import { Playball_400Regular } from '@expo-google-fonts/playball';
import { COLORS } from '@/constants/theme';
import {
  getCurrentSession,
  subscribeToAuthChanges,
} from '@/services/authService';
import { useOAuthDeepLinkHandler } from '@/hooks/useOAuthDeepLinkHandler';
import { useAppStore } from '@/store/useAppStore';
import { ToastHost } from '@/components/ToastHost';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  useOAuthDeepLinkHandler();

  const router = useRouter();
  const segments = useSegments();

  const session = useAppStore((state) => state.session);
  const authInitialized = useAppStore((state) => state.authInitialized);
  const setSession = useAppStore((state) => state.setSession);
  const setAuthInitialized = useAppStore((state) => state.setAuthInitialized);
  const loadUserData = useAppStore((state) => state.loadUserData);
  const clearUserData = useAppStore((state) => state.clearUserData);

  const [fontsLoaded, fontError] = useFonts({
    GoogleSansFlex_400Regular,
    GoogleSansFlex_500Medium,
    GoogleSansFlex_600SemiBold,
    GoogleSansFlex_700Bold,
    Playball_400Regular,
  });

  useEffect(() => {
    let mounted = true;

    const initAuth = async () => {
      try {
        const initialSession = await getCurrentSession();
        if (!mounted) return;
        setSession(initialSession);
        if (initialSession) {
          void loadUserData();
        }
      } catch {
        if (mounted) {
          setSession(null);
        }
      } finally {
        if (mounted) {
          setAuthInitialized(true);
        }
      }
    };

    void initAuth();

    const unsubscribe = subscribeToAuthChanges((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession) {
        void loadUserData();
      } else {
        clearUserData();
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [clearUserData, loadUserData, setAuthInitialized, setSession]);

  const isReady = (fontsLoaded || Boolean(fontError)) && authInitialized;

  useEffect(() => {
    if (isReady) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [isReady]);

  useEffect(() => {
    if (!isReady) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!session && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (session && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [isReady, router, segments, session]);

  if (!isReady) {
    return (
      <SafeAreaProvider>
        <StatusBar style="light" />
        <View className="flex-1 items-center justify-center bg-bg">
          <ActivityIndicator size="large" color={COLORS.brand} />
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: COLORS.background },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="google-auth" options={{ animation: 'fade' }} />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="settings" />
        <Stack.Screen
          name="expense-form"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen name="savings" />
        <Stack.Screen
          name="lend-form"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
          }}
        />
      </Stack>
      <ToastHost />
    </SafeAreaProvider>
  );
}
