import { useReducedMotion } from 'react-native-reanimated';

/**
 * Returns true when decorative motion should run.
 * Respects the OS "reduce motion" accessibility setting.
 */
export function useMotionEnabled(): boolean {
  return !useReducedMotion();
}
