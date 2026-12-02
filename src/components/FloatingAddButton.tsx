import React from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Plus } from 'lucide-react-native';
import { COLORS } from '@/constants/theme';
import { ScalePressable } from '@/components/motion/ScalePressable';

interface FloatingAddButtonProps {
  onPress: () => void;
  accessibilityLabel?: string;
}

export function FloatingAddButton({
  onPress,
  accessibilityLabel = 'Add Expense',
}: FloatingAddButtonProps) {
  return (
    <ScalePressable
      onPress={onPress}
      style={{
        position: 'absolute',
        bottom: 20,
        right: 20,
        elevation: 6,
        shadowColor: COLORS.brandMuted,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 8,
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      <LinearGradient
        colors={[COLORS.brandSoft, COLORS.brandMuted]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          width: 56,
          height: 56,
          borderRadius: 28,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Plus size={26} color={COLORS.background} strokeWidth={2.4} />
      </LinearGradient>
    </ScalePressable>
  );
}
