import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { colors, typography } from '../theme';
import { useAppStore } from '../store';

export interface CreditRingProps {
  balanceHours: number;
  label?: string;
  size?: number;
  strokeWidth?: number;
}

export const CreditRing: React.FC<CreditRingProps> = ({
  balanceHours,
  label = 'hours saved',
  size = 200,
  strokeWidth = 16,
}) => {
  const textScale = useAppStore((state) => state.textScale);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Let's draw 80% arc progress ring for visually stunning look
  const strokeDashoffset = circumference * 0.15;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Background track circle */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.primarySubtle}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {/* Active progress circle */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.primary}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="none"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.content}>
        <Text
          style={[
            styles.number,
            { fontSize: Math.round(typography.sizes.display * 1.3 * textScale) },
          ]}>
          {balanceHours}
        </Text>
        <Text
          style={[
            styles.label,
            { fontSize: Math.round(typography.sizes.bodySm * textScale) },
          ]}>
          {label}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginVertical: 16,
  },
  content: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },

  number: {
    fontWeight: '800',
    color: colors.textPrimary,
  },
  label: {
    color: colors.textSecondary,
    marginTop: 4,
  },
});
