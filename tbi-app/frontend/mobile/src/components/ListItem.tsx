import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { colors, radii, spacing, typography, scaleFontSize } from '../theme';
import { useAppStore } from '../store';
import { Button } from './Button';

export interface ListItemProps {
  title: string;
  subtitle: string;
  tertiaryText?: string;
  actionButtonTitle?: string;
  actionButtonVariant?: 'primary' | 'accent' | 'outline';
  actionButtonDisabled?: boolean;
  onActionPress?: () => void;
  onPress?: () => void;
  badgeValue?: string; // e.g. "+2 hrs" or "-1 hr"
  badgeColor?: string;
  style?: ViewStyle;
}

export const ListItem: React.FC<ListItemProps> = ({
  title,
  subtitle,
  tertiaryText,
  actionButtonTitle,
  actionButtonVariant = 'primary',
  actionButtonDisabled = false,
  onActionPress,
  onPress,
  badgeValue,
  badgeColor,
  style,
}) => {
  const textScale = useAppStore((state) => state.textScale);

  const Container = onPress ? TouchableOpacity : View;

  return (
    <Container
      onPress={onPress}
      activeOpacity={0.8}
      style={[styles.card, style]}>
      <View style={styles.content}>
        {tertiaryText && (
          <Text style={[styles.tertiary, { fontSize: scaleFontSize(11, textScale) }]}>
            {tertiaryText.toUpperCase()}
          </Text>
        )}
        <Text style={[styles.title, { fontSize: scaleFontSize(typography.sizes.body, textScale) }]}>
          {title}
        </Text>
        <Text style={[styles.subtitle, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
          {subtitle}
        </Text>
      </View>

      {actionButtonTitle && onActionPress && (
        <View style={styles.actionCol}>
          <Button
            title={actionButtonTitle}
            variant={actionButtonVariant}
            disabled={actionButtonDisabled}
            onPress={onActionPress}
            style={styles.actionBtn}
            textStyle={styles.actionBtnText}
          />
        </View>
      )}

      {badgeValue && (
        <View style={styles.badgeCol}>
          <Text
            style={[
              styles.badgeText,
              {
                fontSize: scaleFontSize(typography.sizes.body, textScale),
                color: badgeColor || (badgeValue.startsWith('-') ? colors.danger : colors.primary),
              },
            ]}>
            {badgeValue}
          </Text>
        </View>
      )}
    </Container>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  content: {
    flex: 1,
    marginRight: spacing.md,
  },
  tertiary: {
    color: colors.textSecondary,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  title: {
    color: colors.textPrimary,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.textSecondary,
    marginTop: 2,
  },
  actionCol: {
    marginLeft: spacing.sm,
  },
  actionBtn: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    minHeight: 40,
    borderRadius: radii.md,
  },
  actionBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  badgeCol: {
    marginLeft: spacing.md,
  },
  badgeText: {
    fontWeight: '800',
  },
});
