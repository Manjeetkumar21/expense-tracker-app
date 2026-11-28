import type { User } from '@supabase/supabase-js';

function readMetadataString(user: User | undefined, key: string): string | null {
  const value = user?.user_metadata?.[key];
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function getUserAvatarUrl(user: User | undefined): string | null {
  const avatarUrl =
    readMetadataString(user, 'avatar_url') ?? readMetadataString(user, 'picture');
  return avatarUrl;
}

export function getUserDisplayName(user: User | undefined, email?: string | null): string {
  const fullName =
    readMetadataString(user, 'full_name') ??
    readMetadataString(user, 'name');

  if (fullName) return fullName;

  if (email) {
    const local = email.split('@')[0] ?? '';
    if (local.length > 0) {
      return local.replace(/[._-]/g, ' ').trim() || local;
    }
  }

  return 'User';
}

export function getUserInitials(displayName: string, email?: string | null): string {
  const parts = displayName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase());

  if (parts.length >= 2) {
    return `${parts[0]}${parts[1]}`.slice(0, 2);
  }

  if (parts.length === 1 && parts[0].length >= 2) {
    return parts[0].slice(0, 2);
  }

  if (email) {
    return (
      email
        .split('@')[0]
        ?.split(/[._-]/)
        .map((s) => s.charAt(0).toUpperCase())
        .slice(0, 2)
        .join('') ?? '?'
    );
  }

  return '?';
}

export function isGoogleSignInUser(user: User | undefined): boolean {
  if (!user) return false;

  const providers = user.app_metadata?.providers;
  if (Array.isArray(providers) && providers.includes('google')) {
    return true;
  }

  return user.identities?.some((identity) => identity.provider === 'google') ?? false;
}