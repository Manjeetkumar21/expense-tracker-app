import React, { useEffect, useRef, useState } from 'react';
import { Text, type TextProps } from 'react-native';
import { formatCurrency } from '@/utils/currency';

interface AnimatedCurrencyTextProps extends Omit<TextProps, 'children'> {
  value: number;
  duration?: number;
}

/**
 * Displays a currency amount that smoothly increments/transitions from its
 * previous value (or 0 on mount) to the target value.
 */
export function AnimatedCurrencyText({
  value,
  duration = 650,
  style,
  ...rest
}: AnimatedCurrencyTextProps) {
  const safeTarget = Number.isFinite(value) ? value : 0;
  const [displayValue, setDisplayValue] = useState(0);
  const currentRef = useRef(0);

  useEffect(() => {
    const startValue = currentRef.current;
    if (startValue === safeTarget) {
      return;
    }

    const startTime = Date.now();
    let frameId: number | null = null;

    const tick = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextValue = startValue + (safeTarget - startValue) * eased;

      const hasDecimals = Math.abs(safeTarget - Math.round(safeTarget)) > 0.001;
      const formattedStep = hasDecimals
        ? Math.round(nextValue * 100) / 100
        : Math.round(nextValue);

      currentRef.current = formattedStep;
      setDisplayValue(formattedStep);

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        currentRef.current = safeTarget;
        setDisplayValue(safeTarget);
      }
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      if (frameId !== null) {
        cancelAnimationFrame(frameId);
      }
    };
  }, [safeTarget, duration]);

  return (
    <Text {...rest} style={[{ fontVariant: ['tabular-nums'] }, style]}>
      {formatCurrency(displayValue)}
    </Text>
  );
}
