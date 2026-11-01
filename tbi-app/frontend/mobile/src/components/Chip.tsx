import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle, TouchableOpacity } from 'react-native';
import { colors, radii, spacing } from '../theme';
import { fontNames } from '../theme/fonts';

export type ChipVariant = 'matched' | 'pending' | 'completed' | 'cancelled' | 'neutral' | 'mock';

export interface ChipProps {
  label: string;
  variant?: ChipVariant;
  selected?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const Chip: React.FC<ChipProps> = ({
  label,
  variant = 'neutral',
  selected = false,
  disabled = false,
  icon,
  onPress,
  style,
  textStyle,
}) => {
  const content = (
    <View
      style={[
        styles.base,
        variantStyles[variant],
        selected && styles.selectedBase,
        disabled && styles.disabledBase,
        style,
      ]}>
      {icon && <View style={styles.iconWrap}>{icon}</View>}
      <Text
        style={[
          styles.text,
          textVariantStyles[variant],
          selected && styles.selectedText,
          disabled && styles.disabledText,
          textStyle,
        ]}>
        {label}
      </Text>
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        onPress={onPress}
        disabled={disabled}
        activeOpacity={0.75}
        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        accessible={true}
        accessibilityRole="checkbox"
        accessibilityState={{ selected, disabled }}>
        {content}
      </TouchableOpacity>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.round,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: 'transparent',
    minHeight: 32,
    gap: 6,
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedBase: {
    backgroundColor: colors.primarySubtle,
    borderColor: colors.primary,
  },
  disabledBase: {
    opacity: 0.5,
  },
  text: {
    fontFamily: fontNames.sansSemiBold,
    fontSize: 12,
    fontWeight: '600',
  },
  selectedText: {
    color: colors.primary,
    fontWeight: '700',
  },
  disabledText: {
    color: colors.textMuted,
  },
});

const variantStyles: Record<ChipVariant, ViewStyle> = {
  matched: {
    backgroundColor: '#E6F4F1',
    borderColor: '#B3DFD2',
  },
  pending: {
    backgroundColor: '#FEF3C7',
    borderColor: '#FDE68A',
  },
  completed: {
    backgroundColor: '#F3F4F6',
    borderColor: '#E5E7EB',
  },
  cancelled: {
    backgroundColor: '#FEE2E2',
    borderColor: '#FECACA',
  },
  neutral: {
    backgroundColor: '#F3F4F6',
    borderColor: '#E5E7EB',
  },
  mock: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#F87171',
  },
};

const textVariantStyles: Record<ChipVariant, TextStyle> = {
  matched: {
    color: colors.primary,
  },
  pending: {
    color: '#B45309',
  },
  completed: {
    color: '#4B5563',
  },
  cancelled: {
    color: colors.danger,
  },
  neutral: {
    color: colors.textSecondary,
  },
  mock: {
    color: colors.danger,
    fontWeight: '700',
    fontSize: 10,
    letterSpacing: 0.5,
  },
};
