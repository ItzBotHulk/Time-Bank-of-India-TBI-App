import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle, TouchableOpacity } from 'react-native';
import { colors, radii, spacing } from '../theme';

export type ChipVariant = 'matched' | 'pending' | 'completed' | 'cancelled' | 'neutral' | 'mock';

export interface ChipProps {
  label: string;
  variant?: ChipVariant;
  selected?: boolean;
  onPress?: () => void;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const Chip: React.FC<ChipProps> = ({
  label,
  variant = 'neutral',
  selected = false,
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
        style,
      ]}>
      <Text
        style={[
          styles.text,
          textVariantStyles[variant],
          selected && styles.selectedText,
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
        activeOpacity={0.7}
        accessible={true}
        accessibilityRole="checkbox"
        accessibilityState={{ selected }}>
        {content}
      </TouchableOpacity>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  base: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.round,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  selectedBase: {
    backgroundColor: colors.primarySubtle,
    borderColor: colors.primary,
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
  },
  selectedText: {
    color: colors.primary,
    fontWeight: '700',
  },
});

const variantStyles: Record<ChipVariant, ViewStyle> = {
  matched: {
    backgroundColor: '#E6F4F1',
  },
  pending: {
    backgroundColor: '#FEF3C7',
  },
  completed: {
    backgroundColor: '#E5E7EB',
  },
  cancelled: {
    backgroundColor: '#FEE2E2',
  },
  neutral: {
    backgroundColor: '#F3F4F6',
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
