import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '../theme';
import { fontNames } from '../theme/fonts';

export interface SectionHeaderProps {
  title: string;
  actionText?: string;
  onAction?: () => void;
  style?: ViewStyle;
  isHindi?: boolean;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  actionText,
  onAction,
  style,
  isHindi = false,
}) => {
  return (
    <View style={[styles.container, style]}>
      <Text
        style={[
          styles.title,
          isHindi && styles.hindiTitle,
        ]}
        maxFontSizeMultiplier={1.3}
      >
        {title}
      </Text>

      {actionText && onAction && (
        <TouchableOpacity
          onPress={onAction}
          style={styles.actionBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel={actionText}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.actionText,
              isHindi && styles.hindiAction,
            ]}
            maxFontSizeMultiplier={1.2}
          >
            {actionText}
          </Text>
          <Ionicons name="chevron-forward" size={14} color={colors.primary} />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
    marginTop: spacing.sm,
  },
  title: {
    fontFamily: fontNames.sansBold,
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },
  hindiTitle: {
    fontFamily: fontNames.devanagariBold,
    fontSize: 17,
    lineHeight: 24,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 6,
    paddingHorizontal: 6,
    minHeight: 36,
  },
  actionText: {
    fontFamily: fontNames.sansSemiBold,
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  hindiAction: {
    fontFamily: fontNames.devanagariSemiBold,
    fontSize: 13,
  },
});
