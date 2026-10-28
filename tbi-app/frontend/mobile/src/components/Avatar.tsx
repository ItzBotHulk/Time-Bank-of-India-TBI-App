import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { colors, radii } from '../theme';
import { fontNames } from '../theme/fonts';

export interface AvatarProps {
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'teal' | 'amber' | 'neutral';
  style?: ViewStyle;
}

const sizeConfig = {
  sm: { size: 28, fontSize: 12 },
  md: { size: 36, fontSize: 14 },
  lg: { size: 48, fontSize: 18 },
  xl: { size: 64, fontSize: 24 },
};

export const Avatar: React.FC<AvatarProps> = ({
  name,
  size = 'md',
  variant = 'teal',
  style,
}) => {
  const { size: dim, fontSize } = sizeConfig[size];
  const initial = (name || '?').trim().charAt(0).toUpperCase();

  const variantStyle =
    variant === 'teal'
      ? { backgroundColor: colors.primaryLight, textColor: colors.primary }
      : variant === 'amber'
      ? { backgroundColor: colors.accentLight, textColor: colors.accentDark }
      : { backgroundColor: colors.surfaceWarm, textColor: colors.textSecondary };

  return (
    <View
      style={[
        styles.circle,
        {
          width: dim,
          height: dim,
          borderRadius: radii.full,
          backgroundColor: variantStyle.backgroundColor,
        },
        style,
      ]}
      accessible={true}
      accessibilityRole="image"
      accessibilityLabel={`Avatar for ${name}`}
    >
      <Text
        style={[
          styles.text,
          {
            fontSize,
            color: variantStyle.textColor,
          },
        ]}
      >
        {initial}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.04)',
  },
  text: {
    fontFamily: fontNames.sansBold,
    fontWeight: '700',
  },
});
