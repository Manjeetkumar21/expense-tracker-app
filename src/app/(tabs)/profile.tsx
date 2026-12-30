import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { format, parseISO } from 'date-fns';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as WebBrowser from 'expo-web-browser';
import {
  ArrowRight,
  Camera,
  ChevronRight,
  ExternalLink,
  LogOut,
  Pencil,
  PiggyBank,
  Settings,
} from 'lucide-react-native';
import { COLORS } from '@/constants/theme';
import { ElasticPage } from '@/components/motion/ElasticPage';
import { useMotionEnabled } from '@/hooks/useMotionEnabled';
import { ProfileNameFormValues, profileNameSchema } from '@/schemas/validation';
import { pickAndUploadAvatar } from '@/services/avatarService';
import { signOut, updateUserAvatarUrl, updateUserProfile } from '@/services/authService';
import { useAppStore } from '@/store/useAppStore';
import { showToast } from '@/store/useToastStore';
import { calculateMonthlySpent } from '@/utils/budgetCalculations';
import { formatCurrency } from '@/utils/currency';
import { getLocalMonthPrefix } from '@/utils/date';
import { getEffectiveMonthlyLimit } from '@/utils/monthlyBudget';
import {
  getUserAvatarUrl,
  getUserDisplayName,
  isGoogleSignInUser,
} from '@/utils/userProfile';
import { ConfirmationDialog } from '@/components/ConfirmationDialog';
import { FeedbackBanner } from '@/components/FeedbackBanner';
import { GoogleLogo } from '@/components/GoogleSignInButton';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SecondaryButton } from '@/components/SecondaryButton';
import { TextField } from '@/components/TextField';
import { UserAvatar } from '@/components/UserAvatar';

function ProfileShortcut({
  icon,
  title,
  detail,
  onPress,
}: {
  icon: React.ReactNode;
  title: string;
  detail: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="min-h-[60px] flex-row items-center gap-3 rounded-2xl bg-surface-primary p-3.5 active:bg-surface-secondary"
    >
      <View className="rounded-xl bg-surface-elevated p-2.5">
        {icon}
      </View>
      <View className="min-w-0 flex-1 gap-0.5">
        <Text className="font-semibold text-[15px] text-ink-primary">{title}</Text>
        <Text className="font-medium text-[13px] text-ink-secondary">{detail}</Text>
      </View>
      <ChevronRight size={18} color={COLORS.textSecondary} strokeWidth={1.8} />
    </Pressable>
  );
}

export default function ProfileScreen() {
  const router = useRouter();
  const motionEnabled = useMotionEnabled();
  const session = useAppStore((state) => state.session);
  const setSession = useAppStore((state) => state.setSession);
  const expenses = useAppStore((state) => state.expenseIndex);
  const monthlyBudgets = useAppStore((state) => state.monthlyBudgets);

  const [logoutDialogVisible, setLogoutDialogVisible] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  const [editNameVisible, setEditNameVisible] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const user = session?.user;
  const email = user?.email ?? 'Unknown user';
  const displayName = getUserDisplayName(user, email);
  const avatarUrl = getUserAvatarUrl(user);
  const signedInWithGoogle = isGoogleSignInUser(user);
  const currentMonth = getLocalMonthPrefix();
  const monthlyLimit = getEffectiveMonthlyLimit(monthlyBudgets, currentMonth);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileNameFormValues>({
    resolver: zodResolver(profileNameSchema),
    defaultValues: {
      full_name: displayName,
    },
  });

  useEffect(() => {
    reset({ full_name: displayName });
  }, [displayName, reset]);

  const memberSince = useMemo(() => {
    const createdAt = user?.created_at;
    if (!createdAt) return null;
    try {
      return format(parseISO(createdAt), 'MMM yyyy');
    } catch {
      return null;
    }
  }, [user]);

  const totalExpenses = expenses.length;
  // The spending record includes expenses excluded from budgets.
  const monthlySpent = calculateMonthlySpent(expenses, parseISO(`${currentMonth}-01`), {
    includeExcluded: true,
  });
  const totalLifetimeSpent = useMemo(
    () => expenses.reduce((sum, e) => sum + Number(e.amount), 0),
    [expenses]
  );

  const openEditName = () => {
    setProfileError(null);
    reset({ full_name: displayName });
    setEditNameVisible(true);
  };

  const closeEditName = () => {
    if (isSavingProfile) return;
    setEditNameVisible(false);
    setProfileError(null);
  };

  const handleChangeAvatar = async () => {
    if (!user?.id || isUploadingAvatar) return;

    setAvatarError(null);
    setIsUploadingAvatar(true);

    try {
      const publicUrl = await pickAndUploadAvatar(user.id);
      if (!publicUrl) {
        return;
      }

      const nextSession = await updateUserAvatarUrl(publicUrl);
      if (nextSession) {
        setSession(nextSession);
      }
      showToast('success', 'Profile photo updated');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not update profile photo.';
      setAvatarError(message);
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const onSaveProfileName = async (values: ProfileNameFormValues) => {
    setProfileError(null);
    setIsSavingProfile(true);

    try {
      const nextSession = await updateUserProfile(values.full_name);
      if (nextSession) {
        setSession(nextSession);
      }
      setEditNameVisible(false);
      showToast('success', 'Name updated');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not update name.';
      setProfileError(message);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    setLogoutError(null);
    try {
      await signOut();
      setLogoutDialogVisible(false);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to sign out.';
      setLogoutError(message);
      setLogoutDialogVisible(false);
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top', 'left', 'right']}>
      <ElasticPage>
        {(edgeProps) => (
          <ScrollView
            {...edgeProps}
            className="flex-1"
            keyboardShouldPersistTaps="handled"
          >
            <View className="mx-auto w-full max-w-[560px] gap-6 px-5 pb-8 pt-4">
              <Text accessibilityRole="header" className="font-bold text-[30px] text-ink-primary">
                Profile
              </Text>

              <View className="gap-5 rounded-[24px] border border-border bg-surface-elevated px-5 py-5">
                <View className="flex-row items-start gap-4">
                  <View className="min-w-0 flex-1 gap-1.5">
                    <Text className="font-bold text-[27px] text-ink-primary">{displayName}</Text>
                    <Text className="font-medium text-[14px] text-ink-secondary">{email}</Text>
                    {signedInWithGoogle && (
                      <View className="mt-1 flex-row items-center gap-1.5">
                        <GoogleLogo size={16} />
                        <Text className="shrink font-medium text-[12px] text-ink-secondary">
                          Signed in with Google
                        </Text>
                      </View>
                    )}
                  </View>

                  <Pressable
                    onPress={() => void handleChangeAvatar()}
                    disabled={!user?.id || isUploadingAvatar}
                    accessibilityRole="button"
                    accessibilityLabel={isUploadingAvatar ? 'Updating profile photo' : 'Change profile photo'}
                    accessibilityState={{ disabled: !user?.id || isUploadingAvatar, busy: isUploadingAvatar }}
                    className="shrink-0 rounded-full bg-surface-primary active:opacity-80"
                  >
                    <UserAvatar
                      key={avatarUrl ?? 'initials'}
                      displayName={displayName}
                      email={email}
                      avatarUrl={avatarUrl}
                      size={72}
                    />
                    <View className="absolute -right-1 -bottom-1 h-[31px] w-[31px] items-center justify-center rounded-full border-2 border-surface-elevated bg-surface-primary">
                      {isUploadingAvatar ? (
                        <ActivityIndicator size="small" color={COLORS.brandSoft} />
                      ) : (
                        <Camera size={14} color={COLORS.brandSoft} strokeWidth={2} />
                      )}
                    </View>
                  </Pressable>
                </View>

                {(memberSince || !signedInWithGoogle) && (
                  <View className="flex-row flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-border pt-3">
                    {memberSince && (
                      <Text className="shrink font-medium text-[13px] text-ink-secondary">
                        Member since {memberSince}
                      </Text>
                    )}
                    {!signedInWithGoogle && (
                      <Pressable
                        onPress={openEditName}
                        accessibilityRole="button"
                        className="min-h-[48px] max-w-full flex-row items-center justify-center gap-2 rounded-full bg-surface-primary px-4 active:bg-surface-secondary"
                      >
                        <Pencil size={16} color={COLORS.brandSoft} strokeWidth={1.9} />
                        <Text className="shrink py-2 font-semibold text-[14px] text-brand-soft">Edit name</Text>
                      </Pressable>
                    )}
                  </View>
                )}
              </View>
              {avatarError && <FeedbackBanner type="error" message={avatarError} />}

              <View className="gap-2.5">
                <Text accessibilityRole="header" className="font-semibold text-[18px] text-ink-primary">
                  Budget and savings
                </Text>
                <ProfileShortcut
                  icon={<Settings size={19} color={COLORS.brandSoft} strokeWidth={1.9} />}
                  title="Settings"
                  detail={monthlyLimit > 0 ? `${formatCurrency(monthlyLimit)} monthly limit` : 'Set your daily and monthly limits'}
                  onPress={() => router.push('/settings')}
                />
                <ProfileShortcut
                  icon={<PiggyBank size={19} color={COLORS.brandSoft} strokeWidth={1.9} />}
                  title="Savings history"
                  detail="Review completed months"
                  onPress={() => router.push('/savings')}
                />
              </View>

              <View className="gap-2.5">
                <Text accessibilityRole="header" className="font-semibold text-[18px] text-ink-primary">
                  Spending record
                </Text>
                <View className="gap-4 rounded-2xl border border-border bg-surface-primary px-4 pt-4">
                  <View className="gap-1">
                    <Text className="font-medium text-[13px] text-ink-secondary">Spent this month</Text>
                    <Text className="font-bold text-[28px] tabular-nums text-ink-primary">
                      {formatCurrency(monthlySpent)}
                    </Text>
                  </View>
                  <View className="flex-row flex-wrap gap-x-6 gap-y-3">
                    <View className="min-w-[112px] max-w-full grow gap-0.5">
                      <Text className="font-medium text-[12px] text-ink-secondary">All-time spending</Text>
                      <Text className="font-semibold text-[17px] tabular-nums text-ink-primary">
                        {formatCurrency(totalLifetimeSpent)}
                      </Text>
                    </View>
                    <View className="min-w-[104px] max-w-full grow gap-0.5">
                      <Text className="font-medium text-[12px] text-ink-secondary">Total expenses</Text>
                      <Text className="font-semibold text-[17px] tabular-nums text-ink-primary">
                        {totalExpenses}
                      </Text>
                    </View>
                  </View>
                  <Pressable
                    onPress={() => router.navigate('/(tabs)/expenses')}
                    accessibilityRole="button"
                    className="min-h-[48px] flex-row items-center justify-between gap-3 border-t border-border active:opacity-70"
                  >
                    <Text className="shrink py-2 font-semibold text-[14px] text-brand-soft">View expenses</Text>
                    <ArrowRight size={17} color={COLORS.brandSoft} strokeWidth={1.9} />
                  </Pressable>
                </View>
              </View>

              <View className="gap-2 border-t border-border pt-2">
                <Pressable
                  onPress={() => setLogoutDialogVisible(true)}
                  accessibilityRole="button"
                  className="min-h-[48px] flex-row items-center gap-2.5 rounded-xl px-2 active:bg-surface-primary"
                >
                  <LogOut size={18} color={COLORS.danger} strokeWidth={1.9} />
                  <Text className="shrink py-2 font-semibold text-[14px] text-danger">Sign out</Text>
                </Pressable>
                {logoutError && <FeedbackBanner type="error" message={logoutError} />}

                <Pressable
                  onPress={() => void WebBrowser.openBrowserAsync('https://manjeet-portfolio-21.web.app/')}
                  className="min-h-[48px] flex-row items-center justify-between gap-3 rounded-xl px-2 py-2 active:bg-surface-primary"
                  accessibilityRole="link"
                  accessibilityLabel="View Manjeet Kumar's portfolio"
                >
                  <Text className="min-w-0 flex-1 font-medium text-[12px] text-ink-secondary">
                    Developed by {'<Manjeet Kumar />'}
                  </Text>
                  <ExternalLink size={15} color={COLORS.textSecondary} strokeWidth={1.9} />
                </Pressable>
              </View>
            </View>
          </ScrollView>
        )}
      </ElasticPage>

      <Modal
        visible={editNameVisible}
        transparent
        animationType={motionEnabled ? 'slide' : 'none'}
        onRequestClose={closeEditName}
      >
        <KeyboardAvoidingView
          behavior={Platform.select({ ios: 'padding', android: 'height' })}
          className="flex-1 bg-black/70"
        >
          <SafeAreaView className="flex-1 items-center justify-end px-5 py-4">
            <Pressable
              onPress={closeEditName}
              disabled={isSavingProfile}
              accessible={false}
              className="absolute inset-0"
            />
            <ScrollView
              className="w-full max-w-[480px] grow-0 rounded-2xl border border-border bg-surface-primary"
              keyboardShouldPersistTaps="handled"
              accessibilityViewIsModal
            >
              <View className="gap-4 p-5">
                <View className="gap-1">
                  <Text accessibilityRole="header" className="font-semibold text-[20px] text-ink-primary">
                    Edit name
                  </Text>
                  <Text className="font-sans text-[14px] text-ink-secondary">
                    This updates your profile and avatar initials.
                  </Text>
                </View>

                {profileError && <FeedbackBanner type="error" message={profileError} />}

                <Controller
                  control={control}
                  name="full_name"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextField
                      label="Full name"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      placeholder="Your name"
                      autoCapitalize="words"
                      autoComplete="name"
                      textContentType="name"
                      editable={!isSavingProfile}
                      error={errors.full_name?.message}
                    />
                  )}
                />

                <View className="flex-row gap-3">
                  <View className="flex-1">
                    <SecondaryButton label="Cancel" onPress={closeEditName} disabled={isSavingProfile} />
                  </View>
                  <View className="flex-1">
                    <PrimaryButton
                      label="Save"
                      onPress={handleSubmit(onSaveProfileName)}
                      loading={isSavingProfile}
                    />
                  </View>
                </View>
              </View>
            </ScrollView>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </Modal>

      <ConfirmationDialog
        visible={logoutDialogVisible}
        title="Sign out?"
        message="You will need to sign in again to access your budgets and expenses."
        confirmLabel="Sign out"
        cancelLabel="Stay"
        destructive
        loading={isLoggingOut}
        onConfirm={() => void handleConfirmLogout()}
        onCancel={() => setLogoutDialogVisible(false)}
      />
    </SafeAreaView>
  );
}
