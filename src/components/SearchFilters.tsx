import React from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Search, X } from 'lucide-react-native';
import { COLORS } from '@/constants/theme';
import type { ExpenseFilterMode } from '@/utils/budgetCalculations';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'today', label: 'Today' },
  { id: 'month', label: 'This Month' },
  { id: 'custom', label: 'Custom' },
] as const;

interface SearchFiltersProps {
  query: string;
  onQueryChange: (text: string) => void;
  placeholder: string;
  mode: ExpenseFilterMode;
  onModeChange: (mode: ExpenseFilterMode) => void;
}

export function SearchFilters({ query, onQueryChange, placeholder, mode, onModeChange }: SearchFiltersProps) {
  return (
    <View className="gap-4 flex flex-col justify-center items-center">
      <View className="min-h-[48px] flex-row items-center rounded-full border border-border bg-surface-primary px-4">
        <Search size={18} color={COLORS.textMuted} strokeWidth={1.85} />
        <TextInput
          value={query}
          onChangeText={onQueryChange}
          placeholder={placeholder}
          accessibilityLabel={placeholder}
          placeholderTextColor={COLORS.textMuted}
          selectionColor={COLORS.brand}
          returnKeyType="search"
          multiline={false}
          scrollEnabled={false}
          underlineColorAndroid="transparent"
          className="ml-2.5 flex-1 font-sans text-[15px] text-ink-primary"
          style={{ minHeight: 46, padding: 0, includeFontPadding: false, textAlignVertical: 'center' }}
        />
        {query.length > 0 && (
          <Pressable
            onPress={() => onQueryChange('')}
            hitSlop={8}
            className="h-8 w-8 items-center justify-center rounded-full bg-surface-secondary"
            accessibilityRole="button"
            accessibilityLabel="Clear search"
          >
            <X size={16} color={COLORS.textSecondary} strokeWidth={2} />
          </Pressable>
        )}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ alignItems: 'center', gap: 8, paddingRight: 4 }}
      >
        {FILTERS.map(({ id, label }) => {
          const active = mode === id;
          return (
            <Pressable
              key={id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => onModeChange(id)}
              className={`items-center justify-center rounded-full border px-4 py-2.5 ${
                active ? 'border-brand bg-brand' : 'border-border bg-surface-primary'
              }`}
            >
              <Text
                style={{ includeFontPadding: false }}
                className={`text-center font-semibold text-[13px] leading-4 ${active ? 'text-bg' : 'text-ink-secondary'}`}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
