import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { colors, spacing, typography, scaleFontSize } from '../theme';
import { useAppStore } from '../store';
import { BackButton } from './BackButton';

export interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  showBackLabel?: boolean;
  rightAction?: React.ReactNode;
  alignTitle?: 'left' | 'center';
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  title,
  subtitle,
  onBack,
  showBackLabel = false,
  rightAction,
  alignTitle = 'center',
  style,
  testID = 'shared-screen-header',
}) => {
  const textScale = useAppStore((state) => state.textScale);

  return (
    <View testID={testID} style={[styles.container, style]}>
      <View style={styles.leftSlot}>
        {onBack ? (
          <BackButton onPress={onBack} showLabel={showBackLabel} />
        ) : (
          <View style={styles.spacer} />
        )}
      </View>

      <View
        style={[
          styles.titleContainer,
          alignTitle === 'center' ? styles.titleCentered : styles.titleLeftAligned,
        ]}>
        <Text
          numberOfLines={1}
          style={[
            styles.titleText,
            {
              fontSize: scaleFontSize(typography.sizes.titleMd, textScale),
              textAlign: alignTitle === 'center' ? 'center' : 'left',
            },
          ]}>
          {title}
        </Text>
        {subtitle ? (
          <Text
            numberOfLines={1}
            style={[
              styles.subtitleText,
              {
                fontSize: scaleFontSize(typography.sizes.caption, textScale),
                textAlign: alignTitle === 'center' ? 'center' : 'left',
              },
            ]}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      <View style={styles.rightSlot}>
        {rightAction ? (
          rightAction
        ) : (
          // Symmetric placeholder to ensure title centering
          <View style={styles.spacer} />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.background,
    minHeight: 64,
  },
  leftSlot: {
    minWidth: 56,
    alignItems: 'flex-start',
    justifyContent: 'center',
    zIndex: 2,
  },
  titleContainer: {
    flex: 1,
    paddingHorizontal: spacing.sm,
    justifyContent: 'center',
  },
  titleCentered: {
    alignItems: 'center',
  },
  titleLeftAligned: {
    alignItems: 'flex-start',
  },
  titleText: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  subtitleText: {
    color: colors.textSecondary,
    marginTop: 2,
  },
  rightSlot: {
    minWidth: 56,
    alignItems: 'flex-end',
    justifyContent: 'center',
    zIndex: 2,
  },
  spacer: {
    width: 56,
    height: 56,
  },
});
