import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, spacing } from '../theme';
import { fontNames } from '../theme/fonts';

export interface ListRowProps {
  title: string;
  subtitle?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  showChevron?: boolean;
  onPress?: () => void;
  style?: ViewStyle;
  isHindi?: boolean;
  destructive?: boolean;
}

export const ListRow: React.FC<ListRowProps> = ({
  title,
  subtitle,
  leading,
  trailing,
  showChevron = true,
  onPress,
  style,
  isHindi = false,
  destructive = false,
}) => {
  const content = (
    <View style={[styles.container, style]}>
      {leading && <View style={styles.leadingWrap}>{leading}</View>}

      <View style={styles.textWrap}>
        <Text
          style={[
            styles.title,
            destructive && { color: colors.danger },
            isHindi && styles.hindiTitle,
          ]}
          numberOfLines={1}
          maxFontSizeMultiplier={1.3}
        >
          {title}
        </Text>
        {subtitle && (
          <Text
            style={[
              styles.subtitle,
              isHindi && styles.hindiSubtitle,
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.2}
          >
            {subtitle}
          </Text>
        )}
      </View>

      {trailing && <View style={styles.trailingWrap}>{trailing}</View>}

      {showChevron && onPress && !trailing && (
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      )}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.7}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={`${title}${subtitle ? `, ${subtitle}` : ''}`}
      >
        {content}
      </TouchableOpacity>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.xs,
    gap: spacing.sm,
    minHeight: 48,
  },
  leadingWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
  },
  title: {
    fontFamily: fontNames.sansSemiBold,
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  hindiTitle: {
    fontFamily: fontNames.devanagariSemiBold,
    fontSize: 15,
  },
  subtitle: {
    fontFamily: fontNames.sansRegular,
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  hindiSubtitle: {
    fontFamily: fontNames.devanagariRegular,
    fontSize: 13,
  },
  trailingWrap: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
});
