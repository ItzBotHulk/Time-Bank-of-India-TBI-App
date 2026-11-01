import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, spacing } from '../theme';
import { fontNames } from '../theme/fonts';

export type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'teal' | 'amber';

export interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  showDot?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  style?: ViewStyle;
  isHindi?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'neutral',
  showDot = true,
  icon,
  style,
  isHindi = false,
}) => {
  const currentVariant = variantStyles[variant];

  return (
    <View style={[styles.container, currentVariant.container, style]}>
      {icon ? (
        <Ionicons name={icon} size={11} color={currentVariant.text.color} />
      ) : showDot ? (
        <View style={[styles.dot, currentVariant.dot]} />
      ) : null}
      <Text
        style={[
          styles.text,
          currentVariant.text,
          isHindi && styles.hindiText,
        ]}
        numberOfLines={1}
        maxFontSizeMultiplier={1.2}
      >
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.full,
    borderWidth: 1,
    gap: 5,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: radii.full,
  },
  text: {
    fontFamily: fontNames.sansSemiBold,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  hindiText: {
    fontFamily: fontNames.devanagariSemiBold,
    fontSize: 11,
  },
});

const variantStyles: Record<
  BadgeVariant,
  { container: ViewStyle; dot: ViewStyle; text: { color: string } }
> = {
  success: {
    container: {
      backgroundColor: colors.successLight,
      borderColor: colors.successBorder,
    },
    dot: {
      backgroundColor: colors.success,
    },
    text: {
      color: colors.success,
    },
  },
  warning: {
    container: {
      backgroundColor: colors.warningLight,
      borderColor: colors.warningBorder,
    },
    dot: {
      backgroundColor: colors.warning,
    },
    text: {
      color: colors.warning,
    },
  },
  danger: {
    container: {
      backgroundColor: colors.dangerLight,
      borderColor: colors.dangerBorder,
    },
    dot: {
      backgroundColor: colors.danger,
    },
    text: {
      color: colors.danger,
    },
  },
  info: {
    container: {
      backgroundColor: colors.infoLight,
      borderColor: colors.infoBorder,
    },
    dot: {
      backgroundColor: colors.info,
    },
    text: {
      color: colors.info,
    },
  },
  neutral: {
    container: {
      backgroundColor: colors.surfaceWarm,
      borderColor: colors.border,
    },
    dot: {
      backgroundColor: colors.textMuted,
    },
    text: {
      color: colors.textSecondary,
    },
  },
  teal: {
    container: {
      backgroundColor: colors.primaryLight,
      borderColor: colors.primaryLight,
    },
    dot: {
      backgroundColor: colors.primary,
    },
    text: {
      color: colors.primary,
    },
  },
  amber: {
    container: {
      backgroundColor: colors.accentLight,
      borderColor: colors.accentLight,
    },
    dot: {
      backgroundColor: colors.accentDark,
    },
    text: {
      color: colors.accentDark,
    },
  },
};
