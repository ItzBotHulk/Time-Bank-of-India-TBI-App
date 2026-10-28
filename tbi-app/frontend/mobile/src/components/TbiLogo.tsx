import React from 'react';
import { View, Text, StyleSheet, StyleProp, ViewStyle, Image } from 'react-native';
import Svg, { Path, Circle, Line } from 'react-native-svg';
import { colors } from '../theme';
import { fontNames } from '../theme/fonts';

export interface TbiLogoProps {
  variant?: 'mark' | 'full' | 'mono' | 'trust' | 'official';
  size?: number;
  color?: string;
  inverted?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export const TbiLogo: React.FC<TbiLogoProps> = ({
  variant = 'mark',
  size = 48,
  color,
  inverted = false,
  style,
  accessibilityLabel = 'Time Bank of India',
}) => {
  if (variant !== 'mono') {
    return (
      <View style={[styles.container, style]}>
        <Image
          source={require('../../assets/brand/tbi_trust_logo.png')}
          style={{ width: size, height: size }}
          resizeMode="contain"
          accessible={true}
          accessibilityRole="image"
          accessibilityLabel={accessibilityLabel || 'Time Bank of India Trust (REGD)'}
        />
      </View>
    );
  }

  // Mono variant fallback
  const handColor = color || (inverted ? '#FFFFFF' : colors.primary);
  const baseColor = color || (inverted ? 'rgba(255, 255, 255, 0.7)' : colors.primaryDark);
  const heartColor = color || '#FFFFFF';
  const accentLineColor = inverted ? '#111827' : '#FFFFFF';

  return (
    <View style={[styles.container, style]}>
      <Svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        accessible={true}
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel}
      >
        <Path
          d="M 34 82 C 30 74, 28 64, 32 52 C 34 46, 39 42, 43 47 C 46 50, 44 57, 44 62 C 46 56, 51 51, 55 56 C 58 59, 56 67, 55 72 C 53 80, 44 86, 34 82 Z"
          fill={handColor}
        />
        <Path
          d="M 86 82 C 90 74, 92 64, 88 52 C 86 46, 81 42, 77 47 C 74 50, 76 57, 76 62 C 74 56, 69 51, 65 56 C 62 59, 64 67, 65 72 C 67 80, 76 86, 86 82 Z"
          fill={handColor}
        />
        <Path
          d="M 34 82 C 46 91, 74 91, 86 82 C 76 89, 44 89, 34 82 Z"
          fill={baseColor}
        />
        <Path
          d="M 60 38 C 56 31, 48 31, 45 38 C 41 45, 51 55, 60 63 C 69 55, 79 45, 75 38 C 72 31, 64 31, 60 38 Z"
          fill={heartColor}
        />
        <Circle cx="60" cy="45" r="2.2" fill={accentLineColor} />
        <Line x1="60" y1="45" x2="60" y2="40.5" stroke={accentLineColor} strokeWidth="1.4" strokeLinecap="round" />
        <Line x1="60" y1="45" x2="64" y2="45" stroke={accentLineColor} strokeWidth="1.4" strokeLinecap="round" />
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  textBlock: {
    alignItems: 'center',
  },
  titleText: {
    fontFamily: fontNames.sansBold,
    fontWeight: '700',
    letterSpacing: -0.3,
    lineHeight: 18,
    textAlign: 'center',
  },
  subTitleText: {
    fontFamily: fontNames.sansSemiBold,
    fontWeight: '600',
    letterSpacing: 0.2,
    lineHeight: 14,
    textAlign: 'center',
  },
});
