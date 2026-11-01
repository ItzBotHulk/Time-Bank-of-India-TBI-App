import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, scaleFontSize } from '../theme';
import { fontNames } from '../theme/fonts';
import { useAppStore } from '../store';
import { Button } from './Button';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  actionTitle?: string;
  onActionPress?: () => void;
  isHindi?: boolean;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  actionTitle,
  onActionPress,
  isHindi = false,
}) => {
  const textScale = useAppStore((state) => state.textScale);

  return (
    <View style={styles.container}>
      {icon && (
        <View style={styles.iconWrap}>
          <Ionicons name={icon} size={32} color={colors.primary} />
        </View>
      )}
      <Text
        style={[
          styles.title,
          isHindi && styles.hindiTitle,
          { fontSize: scaleFontSize(typography.sizes.titleSm, textScale) },
        ]}
      >
        {title}
      </Text>
      {description && (
        <Text
          style={[
            styles.description,
            isHindi && styles.hindiDescription,
            { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) },
          ]}
        >
          {description}
        </Text>
      )}
      {actionTitle && onActionPress && (
        <Button
          title={actionTitle}
          onPress={onActionPress}
          variant="outline"
          style={styles.btn}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: spacing.md,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  title: {
    fontFamily: fontNames.sansBold,
    color: colors.textPrimary,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  hindiTitle: {
    fontFamily: fontNames.devanagariBold,
    lineHeight: 26,
  },
  description: {
    fontFamily: fontNames.sansRegular,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.md,
    lineHeight: 22,
    paddingHorizontal: spacing.md,
  },
  hindiDescription: {
    fontFamily: fontNames.devanagariRegular,
    lineHeight: 22,
  },
  btn: {
    marginTop: spacing.xs,
  },
});
