import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { MOTION } from '@/constants/motion';
import { useMotionEnabled } from '@/hooks/useMotionEnabled';
import { SecondaryButton } from './SecondaryButton';
import { PrimaryButton } from './PrimaryButton';

interface ConfirmationDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmationDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = true,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmationDialogProps) {
  const motionEnabled = useMotionEnabled();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={loading ? undefined : onCancel}
    >
      <Pressable
        onPress={loading ? undefined : onCancel}
        className="flex-1 items-center justify-center bg-black/75 px-6"
      >
        <Animated.View
          entering={
            motionEnabled
              ? ZoomIn.withInitialValues({ transform: [{ scale: 0.92 }] }).duration(MOTION.base)
              : undefined
          }
          style={{ width: '100%', maxWidth: 380 }}
        >
          <Pressable
            onPress={() => {}}
            className="w-full max-w-[380px] rounded-2xl border border-border bg-surface-elevated p-5"
          >
            <Text className="font-semibold text-[18px] text-ink-primary">
              {title}
            </Text>
            <Text className="mt-2 font-sans text-[14px] leading-5 text-ink-secondary">
              {message}
            </Text>

            <View className="mt-5 flex-row gap-3">
              <View className="flex-1">
                <SecondaryButton
                  label={cancelLabel}
                  onPress={onCancel}
                  disabled={loading}
                />
              </View>
              <View className="flex-1">
                {destructive ? (
                  <SecondaryButton
                    label={confirmLabel}
                    onPress={onConfirm}
                    loading={loading}
                    variant="danger"
                  />
                ) : (
                  <PrimaryButton
                    label={confirmLabel}
                    onPress={onConfirm}
                    loading={loading}
                  />
                )}
              </View>
            </View>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}
