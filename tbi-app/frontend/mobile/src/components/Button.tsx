import React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  TextStyle,
  Platform,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors, radii, spacing, accessibility, scaleFontSize } from '../theme';
import { fontNames } from '../theme/fonts';
import { useAppStore } from '../store';

export type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'outline' | 'danger' | 'ghost';

export interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  isSimpleMode?: boolean; // When true, enforces >= 56dp and >= 18pt font
  leadingIcon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  style,
  textStyle,
  accessibilityLabel,
  accessibilityHint,
  isSimpleMode = false,
  leadingIcon,
}) => {
  const textScale = useAppStore((state) => state.textScale);

  const handlePress = () => {
    if (disabled || loading) return;
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch {
        // Haptics optional fallback
      }
    }
    onPress();
  };

  const minHeight = isSimpleMode ? 56 : Math.max(accessibility.minTapTargetSize, 48);
  const baseFontSize = isSimpleMode ? 18 : 16;
  const fontSize = scaleFontSize(baseFontSize, textScale);

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={handlePress}
      disabled={disabled || loading}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      style={[
        styles.base,
        { minHeight },
        variantStyles[variant],
        disabled && styles.disabled,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator
          size="small"
          color={
            variant === 'outline' || variant === 'ghost' || variant === 'secondary'
              ? colors.primary
              : colors.textInverse
          }
        />
      ) : (
        <>
          {leadingIcon && <>{leadingIcon}</>}
          <Text
            style={[
              styles.text,
              { fontSize, lineHeight: Math.max(22, Math.round(fontSize * 1.4)) },
              textVariantStyles[variant],
              disabled && styles.disabledText,
              leadingIcon ? { marginLeft: spacing.xs } : null,
              textStyle,
            ]}>
            {title}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.control,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  text: {
    fontFamily: fontNames.sansSemiBold,
    fontWeight: '600',
    textAlign: 'center',
  },
  disabled: {
    opacity: 0.45,
  },
  disabledText: {
    color: colors.textLight,
  },
});

const variantStyles: Record<ButtonVariant, ViewStyle> = {
  primary: {
    backgroundColor: colors.primary,
  },
  secondary: {
    backgroundColor: colors.surfaceWarm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  accent: {
    backgroundColor: colors.accent,
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  danger: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: colors.danger,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
};

const textVariantStyles: Record<ButtonVariant, TextStyle> = {
  primary: {
    color: colors.textInverse,
  },
  secondary: {
    color: colors.textPrimary,
  },
  accent: {
    color: colors.textInverse,
  },
  outline: {
    color: colors.primary,
  },
  danger: {
    color: colors.danger,
    fontWeight: '700',
  },
  ghost: {
    color: colors.primary,
  },
};
