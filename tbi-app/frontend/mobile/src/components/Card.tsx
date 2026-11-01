import React from 'react';
import { View, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors, radii, spacing, shadows } from '../theme';

export interface CardProps {
  children: React.ReactNode;
  variant?: 'surface' | 'teal' | 'bordered' | 'warm';
  onPress?: () => void;
  style?: ViewStyle;
  accessibilityLabel?: string;
}

export const Card: React.FC<CardProps> = ({
  children,
  variant = 'surface',
  onPress,
  style,
  accessibilityLabel,
}) => {
  const handlePress = () => {
    if (!onPress) return;
    try {
      Haptics.selectionAsync();
    } catch {
      // Haptics optional
    }
    onPress();
  };

  const cardStyle = [styles.base, cardVariants[variant], style];

  if (onPress) {
    return (
      <TouchableOpacity
        style={cardStyle}
        onPress={handlePress}
        activeOpacity={0.88}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
      >
        {children}
      </TouchableOpacity>
    );
  }

  return <View style={cardStyle}>{children}</View>;
};

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.card, // 16dp per design specification
    padding: spacing.md,
  },
});

const cardVariants: Record<'surface' | 'teal' | 'bordered' | 'warm', ViewStyle> = {
  surface: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.raised,
  },
  teal: {
    backgroundColor: colors.primary,
    borderRadius: radii.hero, // 24dp for hero card
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.primaryDark,
  },
  bordered: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  warm: {
    backgroundColor: colors.surfaceWarm,
    borderWidth: 1,
    borderColor: colors.border,
  },
};
