import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, ViewStyle, AccessibilityInfo } from 'react-native';
import { colors, radii } from '../theme';

export interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = 16,
  borderRadius = radii.sm,
  style,
}) => {
  const opacityAnim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    let pulse: Animated.CompositeAnimation | null = null;

    AccessibilityInfo.isReduceMotionEnabled?.().then((reduceMotion) => {
      if (reduceMotion) {
        opacityAnim.setValue(0.5);
        return;
      }
      pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(opacityAnim, {
            toValue: 0.8,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(opacityAnim, {
            toValue: 0.4,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      );
      pulse.start();
    }).catch(() => {
      // Fallback: standard pulse
      pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(opacityAnim, {
            toValue: 0.8,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(opacityAnim, {
            toValue: 0.4,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      );
      pulse.start();
    });

    return () => {
      if (pulse) pulse.stop();
    };
  }, [opacityAnim]);

  return (
    <Animated.View
      accessible={false}
      style={[
        styles.skeleton,
        {
          width: width as any,
          height,
          borderRadius,
          opacity: opacityAnim,
        },
        style,
      ]}
    />
  );
};

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: colors.border,
  },
});
