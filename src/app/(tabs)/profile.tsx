import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { format, parseISO } from 'date-fns';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LinearGradient } from 'expo-linear-gradient';
import * as WebBrowser from 'expo-web-browser';
import {
  Calendar,
  Camera,
  ExternalLink,
  LogOut,
  Mail,
  Pencil,
  ReceiptText,
  TrendingUp,
  User,
  Wallet,
} from 'lucide-react-native';
import { COLORS } from '@/constants/theme';
import { ProfileNameFormValues, profileNameSchema } from '@/schemas/validation';
import { pickAndUploadAvatar } from '@/services/avatarService';
import { signOut, updateUserAvatarUrl, updateUserProfile } from '@/services/authService';
import { useAppStore } from '@/store/useAppStore';
import { showToast } from '@/store/useToastStore';
import { calculateMonthlySpent } from '@/utils/budgetCalculations';
import { formatCurrency } from '@/utils/currency';
import {
  getUserAvatarUrl,
  getUserDisplayName,
  isGoogleSignInUser,
} from '@/utils/userProfile';
import { ConfirmationDialog } from '@/components/ConfirmationDialog';
import { FeedbackBanner } from '@/components/FeedbackBanner';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SecondaryButton } from '@/components/SecondaryButton';
import { TextField } from '@/components/TextField';
import { UserAvatar } from '@/components/UserAvatar';
function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <View className="flex-1 items-center rounded-3xl border border-border bg-surface-primary px-3 py-4">
      <View className="mb-2 h-10 w-10 items-center justify-center rounded-xl border border-brand/25 bg-brand/12">
        {icon}
      </View>
      <Text
        className="font-bold text-[16px] leading-5 text-ink-primary"
        style={{ fontVariant: ['tabular-nums'] }}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
      <Text className="mt-1 text-center font-medium text-[11px] leading-4 text-ink-muted" numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
}

export default function ProfileScreen() {
  const session = useAppStore((state) => state.session);
  const setSession = useAppStore((state) => state.setSession);
  const expenses = useAppStore((state) => state.expenses);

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
    if (!createdAt) return 'N/A';
    try {
      return format(parseISO(createdAt), 'MMM yyyy');
    } catch {
      return 'N/A';
    }
  }, [user]);

  const totalExpenses = expenses.length;
  // Profile is a full record of spending, so it includes expenses kept out of budgets.
  const monthlySpent = useMemo(
    () => calculateMonthlySpent(expenses, new Date(), { includeExcluded: true }),
    [expenses]
  );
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
    <SafeAreaView className="flex-1 bg-bg" edges={['top']}>
      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{ paddingBottom: 36, paddingTop: 8 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View className="pb-4 pt-2">
          <Text className="font-bold text-[30px] leading-9 text-ink-primary">Profile</Text>
          <Text className="mt-1 font-medium text-[14px] leading-5 text-ink-secondary">
            Your account and spending summary
          </Text>
        </View>

        <LinearGradient
          colors={[`${COLORS.brand}1F`, COLORS.surfacePrimary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            borderRadius: 24,
            borderWidth: 1,
            borderColor: `${COLORS.brand}2E`,
            marginBottom: 16,
          }}
        >
          <View className="items-center overflow-hidden rounded-3xl px-5 py-6">
            <Pressable
              onPress={() => void handleChangeAvatar()}
              disabled={isUploadingAvatar}
              className="active:opacity-90"
              accessibilityRole="button"
              accessibilityLabel="Change profile photo"
            >
              <View className="relative">
                <UserAvatar
                  key={avatarUrl ?? 'initials'}
                  displayName={displayName}
                  email={email}
                  avatarUrl={avatarUrl}
                  size={88}
                />
                <View className="absolute -bottom-0.5 -right-0.5 h-9 w-9 items-center justify-center rounded-full border border-border bg-surface-secondary">
                  {isUploadingAvatar ? (
                    <ActivityIndicator size="small" color={COLORS.brandSoft} />
                  ) : (
                    <Camera size={16} color={COLORS.brandSoft} strokeWidth={2} />
                  )}
                </View>
              </View>
            </Pressable>
            {avatarError ? (
              <View className="mt-2 w-full">
                <FeedbackBanner type="error" message={avatarError} />
              </View>
            ) : null}

            <View className="mt-5 max-w-full flex-row items-center justify-center gap-2 px-2">
              <Text
                className="shrink text-center font-bold text-[22px] leading-7 text-ink-primary"
                numberOfLines={2}
              >
                {displayName}
              </Text>
              {!signedInWithGoogle ? (
                <Pressable
                  onPress={openEditName}
                  hitSlop={8}
                  className="h-6 w-6 items-center justify-center active:opacity-80"
                  accessibilityRole="button"
                  accessibilityLabel="Edit name"
                >
                  <Pencil size={16} color={COLORS.brandSoft} strokeWidth={2} />
                </Pressable>
              ) : null}
            </View>

            <View className="mt-2 flex-row items-center gap-1.5">
              <Mail size={14} color={COLORS.textMuted} strokeWidth={1.9} />
              <Text className="font-sans text-[13px] text-ink-secondary" numberOfLines={1}>
                {email}
              </Text>
            </View>

            <View className="mt-2 flex-row items-center gap-1.5">
              <Calendar size={14} color={COLORS.textMuted} strokeWidth={1.9} />
              <Text className="font-sans text-[12px] text-ink-muted">Member since {memberSince}</Text>
            </View>

            {signedInWithGoogle ? (
              <View className="mt-3 rounded-full border border-border bg-surface-secondary/80 px-3 py-1">
                <Text className="font-medium text-[11px] text-ink-secondary">Signed in with Google</Text>
              </View>
            ) : null}
          </View>
        </LinearGradient>

        <View className='flex flex-col gap-6'>

          <View className="mb-6">
            <Text className="mb-3 font-semibold text-[15px] text-ink-primary">Your activity</Text>
            <View className="flex-row items-stretch gap-3">
              <StatCard
                icon={<ReceiptText size={18} color={COLORS.brandSoft} strokeWidth={1.85} />}
                label="Total expenses"
                value={String(totalExpenses)}
              />
              <StatCard
                icon={<TrendingUp size={18} color={COLORS.brandSoft} strokeWidth={1.85} />}
                label="This month"
                value={formatCurrency(monthlySpent)}
              />
              <StatCard
                icon={<Wallet size={18} color={COLORS.brandSoft} strokeWidth={1.85} />}
                label="All time"
                value={formatCurrency(totalLifetimeSpent)}
              />
            </View>
          </View>
          
          <View>
            <SecondaryButton
              label="Sign out"
              variant="danger"
              onPress={() => setLogoutDialogVisible(true)}
              icon={<LogOut size={18} color={COLORS.danger} strokeWidth={1.9} />}
            />
            {logoutError ? <FeedbackBanner type="error" message={logoutError} /> : null}


            <View className="mt-8 items-center gap-2">
              <Text className="font-sans text-[12px] text-ink-muted">Developed by {'<Manjeet Kumar />'}</Text>
              <Pressable
                onPress={() => void WebBrowser.openBrowserAsync('https://manjeet-portfolio-21.web.app/')}
                hitSlop={8}
                className="flex-row items-center gap-1.5 active:opacity-70"
                accessibilityRole="link"
                accessibilityLabel="View portfolio"
              >
                <Text className="font-medium text-[13px] text-brand-soft">View portfolio</Text>
                <ExternalLink size={14} color={COLORS.brandSoft} strokeWidth={2} />
              </Pressable>
            </View>
          </View>
          
        </View>
      </ScrollView>

      <Modal
        visible={editNameVisible}
        transparent
        animationType="slide"
        onRequestClose={closeEditName}
      >
        <Pressable
          onPress={closeEditName}
          className="flex-1 justify-end bg-black/70 px-5 pb-8"
        >
          <Pressable onPress={() => {}} className="rounded-3xl border border-border bg-surface-primary p-5">
            <Text className="font-semibold text-[18px] text-ink-primary">Edit name</Text>
            <Text className="mt-1 font-sans text-[13px] leading-5 text-ink-secondary">
              This updates your profile and avatar initials.
            </Text>

            <View className="mt-4 gap-3">
              {profileError ? <FeedbackBanner type="error" message={profileError} /> : null}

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
                    leftIcon={<User size={17} color={COLORS.textMuted} strokeWidth={1.85} />}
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
          </Pressable>
        </Pressable>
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