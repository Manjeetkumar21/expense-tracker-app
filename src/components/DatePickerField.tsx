import React, { useState } from 'react';
import { Modal, Platform, Pressable, Text, View } from 'react-native';
import DateTimePicker, {
  DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { Calendar } from 'lucide-react-native';
import { format } from 'date-fns';
import { COLORS } from '@/constants/theme';
import { getLocalDateString, parseLocalDate } from '@/utils/date';
import { PrimaryButton } from './PrimaryButton';

interface DatePickerFieldProps {
  label?: string;
  value: string; // YYYY-MM-DD
  onChange: (dateString: string) => void;
  maximumDate?: Date;
  minimumDate?: Date;
  error?: string;
  compact?: boolean;
}

export function DatePickerField({
  label,
  value,
  onChange,
  maximumDate,
  minimumDate,
  error,
  compact = false,
}: DatePickerFieldProps) {
  const [showPicker, setShowPicker] = useState(false);

  const selectedDate = value ? parseLocalDate(value) : new Date();
  const displayValue = format(selectedDate, compact ? 'dd MMM yyyy' : 'EEE, dd MMM yyyy');

  const handleNativeChange = (event: DateTimePickerEvent, date?: Date) => {
    if (Platform.OS === 'android') {
      setShowPicker(false);
    }
    if (event.type === 'set' && date) {
      onChange(getLocalDateString(date));
    }
  };

  return (
    <View>
      {label ? (
        <Text className="mb-2 font-medium text-[13px] text-ink-secondary">
          {label}
        </Text>
      ) : null}

      <Pressable
        onPress={() => setShowPicker(true)}
        className={`flex-row items-center justify-between rounded-xl border bg-surface-secondary px-4 ${
          compact ? 'py-2.5' : 'py-3.5'
        } ${error ? 'border-danger' : 'border-border'} active:opacity-80`}
        accessibilityRole="button"
        accessibilityLabel={label ? `${label}: ${displayValue}` : displayValue}
      >
        <View className="flex-row items-center gap-2.5">
          <Calendar size={18} color={COLORS.brand} strokeWidth={1.85} />
          <Text className="font-medium text-[14px] text-ink-primary">
            {displayValue}
          </Text>
        </View>
        {!compact ? (
          <Text className="font-medium text-[12px] text-ink-secondary">
            Change
          </Text>
        ) : null}
      </Pressable>

      {error ? (
        <Text className="mt-1.5 font-medium text-[12px] text-danger">
          {error}
        </Text>
      ) : null}

      {showPicker && Platform.OS === 'android' ? (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display="default"
          maximumDate={maximumDate}
          minimumDate={minimumDate}
          onChange={handleNativeChange}
        />
      ) : null}

      {showPicker && Platform.OS === 'ios' ? (
        <Modal
          visible={showPicker}
          transparent
          animationType="fade"
          onRequestClose={() => setShowPicker(false)}
        >
          <Pressable
            onPress={() => setShowPicker(false)}
            className="flex-1 justify-end bg-black/70"
          >
            <Pressable
              onPress={() => {}}
              className="rounded-t-3xl border-t border-border bg-surface-primary px-5 pb-8 pt-5"
            >
              <Text className="mb-3 font-semibold text-[16px] text-ink-primary">
                Select Date
              </Text>
              <DateTimePicker
                value={selectedDate}
                mode="date"
                display="spinner"
                themeVariant="dark"
                maximumDate={maximumDate}
                minimumDate={minimumDate}
                onChange={handleNativeChange}
              />
              <View className="mt-4">
                <PrimaryButton
                  label="Done"
                  onPress={() => setShowPicker(false)}
                />
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      ) : null}

      {showPicker && Platform.OS === 'web' ? (
        <Modal
          visible={showPicker}
          transparent
          animationType="fade"
          onRequestClose={() => setShowPicker(false)}
        >
          <Pressable
            onPress={() => setShowPicker(false)}
            className="flex-1 items-center justify-center bg-black/70 px-6"
          >
            <Pressable
              onPress={() => {}}
              className="w-full max-w-[320px] rounded-2xl border border-border bg-surface-elevated p-5"
            >
              <Text className="mb-3 font-semibold text-[16px] text-ink-primary">
                Quick Select Date
              </Text>
              <View className="gap-2">
                {[0, 1, 2, 7].map((daysAgo) => {
                  const d = new Date();
                  d.setDate(d.getDate() - daysAgo);
                  const dateStr = getLocalDateString(d);
                  return (
                    <Pressable
                      key={daysAgo}
                      onPress={() => {
                        onChange(dateStr);
                        setShowPicker(false);
                      }}
                      className="rounded-xl border border-border bg-surface-secondary px-4 py-3"
                    >
                      <Text className="font-medium text-[14px] text-ink-primary">
                        {daysAgo === 0
                          ? `Today (${dateStr})`
                          : daysAgo === 1
                            ? `Yesterday (${dateStr})`
                            : `${daysAgo} days ago (${dateStr})`}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      ) : null}
    </View>
  );
}
