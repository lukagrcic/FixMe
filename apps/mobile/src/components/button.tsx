import { ActivityIndicator, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { Spacing } from '@/constants/theme';

import { ThemedText } from './themed-text';

export const PRIMARY = '#208AEF';
export const DANGER = '#D63B3B';
export const SUCCESS = '#1E9E5A';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'success';
  busy?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Veliko dugme (48 px visine, lako za pritisak i starijim korisnicima). */
export function Button({ title, onPress, variant = 'primary', busy, disabled, style }: ButtonProps) {
  const filled = variant === 'primary' || variant === 'success';
  const color = variant === 'danger' ? DANGER : variant === 'success' ? SUCCESS : PRIMARY;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || busy}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        filled ? { backgroundColor: color } : { borderColor: color, borderWidth: 1 },
        (pressed || disabled || busy) && styles.dimmed,
        style,
      ]}>
      {busy ? (
        <ActivityIndicator color={filled ? '#ffffff' : color} />
      ) : (
        <ThemedText type="smallBold" style={{ color: filled ? '#ffffff' : color }}>
          {title}
        </ThemedText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dimmed: { opacity: 0.55 },
});
