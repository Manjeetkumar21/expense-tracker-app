import React from 'react';
import { View } from 'react-native';
import {
  Car,
  Film,
  Fuel,
  House,
  KeyRound,
  Receipt,
  ShoppingBag,
  Tag,
  Utensils,
} from 'lucide-react-native';
import { COLORS } from '@/constants/theme';
import { ExpenseCategory } from '@/types/database';

interface CategoryIconProps {
  category: ExpenseCategory;
  size?: number;
  active?: boolean;
  showBackground?: boolean;
}

export function CategoryIcon({
  category,
  size = 20,
  active = false,
  showBackground = true,
}: CategoryIconProps) {
  const iconColor = active ? COLORS.background : COLORS.brandSoft;

  const renderIcon = () => {
    switch (category) {
      case 'Food':
        return <Utensils size={size} color={iconColor} strokeWidth={1.85} />;
      case 'Travel':
        return <Car size={size} color={iconColor} strokeWidth={1.85} />;
      case 'Shopping':
        return <ShoppingBag size={size} color={iconColor} strokeWidth={1.85} />;
      case 'Entertainment':
        return <Film size={size} color={iconColor} strokeWidth={1.85} />;
      case 'Bills':
        return <Receipt size={size} color={iconColor} strokeWidth={1.85} />;
      case 'Home':
        return <House size={size} color={iconColor} strokeWidth={1.85} />;
      case 'Rent':
        return <KeyRound size={size} color={iconColor} strokeWidth={1.85} />;
      case 'Petrol':
        return <Fuel size={size} color={iconColor} strokeWidth={1.85} />;
      case 'Other':
      default:
        return <Tag size={size} color={iconColor} strokeWidth={1.85} />;
    }
  };

  if (!showBackground) {
    return renderIcon();
  }

  return (
    <View
      className={`items-center justify-center rounded-xl border ${
        active
          ? 'h-11 w-11 border-brand bg-brand'
          : 'h-10 w-10 border-brand/25 bg-brand/12'
      }`}
    >
      {renderIcon()}
    </View>
  );
}
