import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  ImageBackground,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, Mail, User } from 'lucide-react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { COLORS, FONTS } from '@/constants/theme';
import { isSupabaseConfigured } from '@/lib/supabase';
import { getGoogleOAuthRedirectUri, getSupabaseAuthCallbackUrl } from '@/utils/oauthRedirect';
import { EmailAuthFormValues, emailFormSchema, signUpSchema } from '@/schemas/validation';
import {
  createSessionFromOAuthUrl,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '@/services/authService';
import { useAppStore } from '@/store/useAppStore';
import { FeedbackBanner } from '@/components/FeedbackBanner';
import { GoogleSignInButton } from '@/components/GoogleSignInButton';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SecondaryButton } from '@/components/SecondaryButton';
import { TextField } from '@/components/TextField';

const BACKGROUND_IMAGE = require('../../../assets/images/login-bg.jpg');

type AuthMode = 'signin' | 'signup';
type AuthStep = 'options' | 'email';

/** Friendly speech-bubble logo: a brand-colored bubble with a smile. */
function HelloMark() {
  return (
    <Svg width={46} height={46} viewBox="0 0 44 44" accessibilityElementsHidden>
      <Path
        d="M13 4 H31 A10 10 0 0 1 41 14 V22 A10 10 0 0 1 31 32 H22 L12 40 V32 H13 A10 10 0 0 1 3 22 V14 A10 10 0 0 1 13 4 Z"
        fill={COLORS.brand}
      />
      <Circle cx={16} cy={14} r={2} fill="#FFFFFF" />
      <Circle cx={28} cy={14} r={2} fill="#FFFFFF" />
      <Path
        d="M14 20 Q22 27.5 30 20"
        stroke="#FFFFFF"
        strokeWidth={2.2}
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

function PlaceholderAppleIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" accessibilityElementsHidden>
      <Path
        fill={COLORS.textPrimary}
        d="M17.05 12.67c.03 3.14 2.76 4.19 2.79 4.2-.02.06-.43 1.47-1.42 2.91-0.86 1.27-1.75 2.54-3.14 2.57-1.37.03-1.81-.81-3.38-.81-1.56 0-2.05.78-3.35.84-1.35.06-2.37-1.35-3.24-2.62-1.78-2.47-3.14-6.98-1.31-10.03 0.9-1.57 2.53-2.56 4.3-2.59 1.34-.03 2.61.88 3.38.88.76 0 2.19-1.09 3.69-.93.63.03 2.39.25 3.52 1.88-.09.06-2.1 1.23-2.08 3.66zM14.03 4.02c.73-.89 1.23-2.12 1.09-3.35-1.06.04-2.33.71-3.09 1.59-.68.79-1.27 2.06-1.11 3.28 1.17.09 2.37-.6 3.11-1.52z"
      />
    </Svg>
  );
}

/** Logo sits just left of the "Hello" text. */
function HelloGreeting() {
  return (
    <View className="flex-row items-center gap-3">
      <HelloMark />
      <Text
        className="text-[64px] leading-[68px] text-white"
        style={{
          fontFamily: FONTS.playball,
          textShadowColor: 'rgba(0,0,0,0.35)',
          textShadowOffset: { width: 0, height: 2 },
          textShadowRadius: 12,
        }}
      >
        Hello
      </Text>
    </View>
  );
}

/** "Don't have an account? Sign up" / "Already have an account? Sign in" */
function ModeLink({
  mode,
  onPress,
  disabled,
}: {
  mode: AuthMode;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      className="items-center py-2 active:opacity-70"
      accessibilityRole="button"
    >
      <Text className="font-sans text-[14px] leading-5 text-white/70">
        {mode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
        <Text className="font-semibold text-white">
          {mode === 'signin' ? 'Sign up' : 'Sign in'}
        </Text>
      </Text>
    </Pressable>
  );
}

export default function LoginScreen() {
  const setSession = useAppStore((state) => state.setSession);
  const loadUserData = useAppStore((state) => state.loadUserData);
  const oAuthCallbackUrl = Linking.useLinkingURL();
  const googleRedirectHint = useMemo(() => {
    if (!__DEV__) return null;
    return {
      appRedirect: getGoogleOAuthRedirectUri(),
      googleConsoleRedirect: getSupabaseAuthCallbackUrl(),
    };
  }, []);

  const [step, setStep] = useState<AuthStep>('options');
  const [mode, setMode] = useState<AuthMode>('signin');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);

  const enter = useRef(new Animated.Value(0)).current;

  const emailResolver = useMemo(
    () => zodResolver(mode === 'signup' ? signUpSchema : emailFormSchema),
    [mode]
  );

  const {
    control,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<EmailAuthFormValues>({
    resolver: emailResolver,
    defaultValues: {
      email: '',
      password: '',
      full_name: '',
    },
  });

  useEffect(() => {
    void WebBrowser.warmUpAsync();
    Animated.timing(enter, {
      toValue: 1,
      duration: 520,
      delay: 120,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
    return () => {
      void WebBrowser.coolDownAsync();
    };
  }, [enter]);

  useEffect(() => {
    if (!oAuthCallbackUrl) return;

    let mounted = true;

    const finishOAuthFromDeepLink = async () => {
      setIsGoogleSigningIn(true);
      setSubmitError(null);

      try {
        const session = await createSessionFromOAuthUrl(oAuthCallbackUrl);
        if (session && mounted) {
          setSession(session);
          void loadUserData();
        }
      } catch (error) {
        if (mounted) {
          const message =
            error instanceof Error ? error.message : 'Google sign-in failed. Try again.';
          setSubmitError(message);
        }
      } finally {
        if (mounted) {
          setIsGoogleSigningIn(false);
        }
      }
    };

    void finishOAuthFromDeepLink();

    return () => {
      mounted = false;
    };
  }, [loadUserData, oAuthCallbackUrl, setSession]);

  const isBusy = isSubmitting || isGoogleSigningIn;

  const clearMessages = () => {
    setSubmitError(null);
    setSubmitSuccess(null);
  };

  const openEmailStep = () => {
    clearMessages();
    setStep('email');
  };

  const closeEmailStep = () => {
    clearMessages();
    reset();
    setMode('signin');
    setStep('options');
  };

  useEffect(() => {
    if (step !== 'email') return;

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      closeEmailStep();
      return true;
    });

    return () => subscription.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  /** On the email form: just flip between sign in and sign up. */
  const handleToggleMode = () => {
    setMode((current) => (current === 'signin' ? 'signup' : 'signin'));
    clearMessages();
  };

  /** On the first screen: flip the mode and jump straight into the email form. */
  const handleModeFromOptions = () => {
    setMode((current) => (current === 'signin' ? 'signup' : 'signin'));
    openEmailStep();
  };

  const onGoogleSignIn = async () => {
    clearMessages();
    setIsGoogleSigningIn(true);

    try {
      const session = await signInWithGoogle();
      if (session) {
        setSession(session);
        void loadUserData();
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Google sign-in failed. Try again.';
      setSubmitError(message);
    } finally {
      setIsGoogleSigningIn(false);
    }
  };

  const onSubmit = async (values: EmailAuthFormValues) => {
    clearMessages();
    setIsSubmitting(true);

    try {
      if (mode === 'signin') {
        await signInWithEmail(values.email, values.password);
      } else {
        const result = await signUpWithEmail(
          values.email,
          values.password,
          values.full_name
        );
        if (result.requiresEmailConfirmation) {
          setSubmitSuccess('Check your inbox to confirm, then sign in.');
          setMode('signin');
        }
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Authentication failed. Try again.';
      setSubmitError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderAlerts = () => {
    const hasAlerts = !isSupabaseConfigured || submitError || submitSuccess;
    if (!hasAlerts) return null;

    return (
      <View className="gap-2">
        {!isSupabaseConfigured ? (
          <FeedbackBanner
            type="error"
            message="Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to .env."
          />
        ) : null}
        {submitError ? <FeedbackBanner type="error" message={submitError} /> : null}
        {submitSuccess ? <FeedbackBanner type="success" message={submitSuccess} /> : null}
      </View>
    );
  };

  const lowBlockStyle = {
    opacity: enter,
    transform: [
      {
        translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }),
      },
    ],
  };

  const emailForm = (
    <View className="gap-3">
      {renderAlerts()}

      {mode === 'signup' ? (
        <Controller
          control={control}
          name="full_name"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextField
              variant="raised"
              label="Full name"
              value={value ?? ''}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="Your name"
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              editable={!isBusy}
              error={errors.full_name?.message}
              leftIcon={<User size={17} color={COLORS.textMuted} strokeWidth={1.85} />}
            />
          )}
        />
      ) : null}

      <Controller
        control={control}
        name="email"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            variant="raised"
            label="Email"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            editable={!isBusy}
            error={errors.email?.message}
            leftIcon={<Mail size={17} color={COLORS.textMuted} strokeWidth={1.85} />}
          />
        )}
      />

      <Controller
        control={control}
        name="password"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            variant="raised"
            label="Password"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            placeholder="At least 6 characters"
            secureTextEntry
            passwordToggle
            autoCapitalize="none"
            autoComplete={mode === 'signin' ? 'password' : 'new-password'}
            textContentType={mode === 'signin' ? 'password' : 'newPassword'}
            editable={!isBusy}
            error={errors.password?.message}
            leftIcon={<Lock size={17} color={COLORS.textMuted} strokeWidth={1.85} />}
          />
        )}
      />

      <PrimaryButton
        label={mode === 'signin' ? 'Sign in' : 'Create account'}
        onPress={handleSubmit(onSubmit)}
        loading={isSubmitting}
        disabled={!isSupabaseConfigured || isGoogleSigningIn}
      />

      <ModeLink mode={mode} onPress={handleToggleMode} disabled={isBusy} />
    </View>
  );

  return (
    <View className="flex-1 bg-bg">
      <StatusBar style="light" />

      <ImageBackground source={BACKGROUND_IMAGE} resizeMode="cover" style={{ flex: 1 }}>
        <LinearGradient
          colors={[
            'rgba(0,0,0,0.40)',
            'rgba(0,0,0,0.15)',
            'rgba(0,0,0,0.65)',
            'rgba(0,0,0,0.94)',
          ]}
          locations={[0, 0.42, 0.78, 1]}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          pointerEvents="none"
        />

        <SafeAreaView className="flex-1" edges={['top', 'bottom']}>
          <KeyboardAvoidingView className="flex-1" behavior="padding">
            {step === 'options' ? (
              <View className="flex-1 justify-end px-5 pb-4">
                <Animated.View style={lowBlockStyle} className="gap-7">
                  <HelloGreeting />

                  <View className="gap-3">
                    {renderAlerts()}

                    <GoogleSignInButton
                      onPress={onGoogleSignIn}
                      loading={isGoogleSigningIn}
                      disabled={!isSupabaseConfigured || isSubmitting}
                    />

                    {googleRedirectHint ? (
                      <Text className="px-1 text-center font-sans text-[10px] leading-4 text-white/50">
                        If stuck on accounts.google.com: Google Console → Web client → Authorized redirect
                        URI must be only{' '}
                        <Text className="text-white/75">
                          {googleRedirectHint.googleConsoleRedirect ?? '(your-project).supabase.co/auth/v1/callback'}
                        </Text>
                        . Supabase → Redirect URLs: <Text className="text-white/75">exp://**</Text>. App:{' '}
                        {googleRedirectHint.appRedirect}
                      </Text>
                    ) : null}

                    <SecondaryButton
                      label="Continue with email"
                      onPress={openEmailStep}
                      disabled={!isSupabaseConfigured || isBusy}
                      icon={<Mail size={18} color={COLORS.textSecondary} strokeWidth={1.9} />}
                    />

                    <SecondaryButton
                      label="Continue with Apple"
                      onPress={() => {}}
                      disabled={isBusy}
                      icon={<PlaceholderAppleIcon />}
                    />

                    <ModeLink
                      mode={mode}
                      onPress={handleModeFromOptions}
                      disabled={!isSupabaseConfigured || isBusy}
                    />

                    <Text className="px-2 text-center text-[12px] leading-[18px] text-white/50">
                      By continuing, you agree to our Terms of Service and Privacy Policy.
                    </Text>
                  </View>
                </Animated.View>
              </View>
            ) : (
              <ScrollView
                className="flex-1 px-5"
                contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', paddingBottom: 16 }}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {/* gap-4 (was gap-7): Hello sits closer to the inputs */}
                <Animated.View style={lowBlockStyle} className="gap-4 pb-2">
                  <HelloGreeting />
                  {emailForm}
                </Animated.View>
              </ScrollView>
            )}
          </KeyboardAvoidingView>
        </SafeAreaView>
      </ImageBackground>
    </View>
  );
}