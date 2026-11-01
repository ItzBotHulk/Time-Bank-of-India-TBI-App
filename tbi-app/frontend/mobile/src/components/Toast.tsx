import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, AccessibilityInfo } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, spacing, shadows, motion } from '../theme';
import { fontNames } from '../theme/fonts';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastProps {
  message: string;
  type?: ToastType;
  visible?: boolean;
  onHide?: () => void;
  duration?: number;
}

const typeIcons: Record<ToastType, keyof typeof Ionicons.glyphMap> = {
  success: 'checkmark-circle',
  error: 'alert-circle',
  info: 'information-circle',
};

export const Toast: React.FC<ToastProps> = ({
  message,
  type = 'info',
  visible = true,
  onHide,
  duration = 2400,
}) => {
  const translateY = useRef(new Animated.Value(16)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible && message) {
      // Entrance
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: motion.durationNormal,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: motion.durationNormal,
          useNativeDriver: true,
        }),
      ]).start();

      // Accessibility announcement
      AccessibilityInfo.announceForAccessibility?.(message);

      // Auto-hide timer
      if (onHide) {
        const timer = setTimeout(() => {
          Animated.parallel([
            Animated.timing(opacity, {
              toValue: 0,
              duration: motion.durationFast,
              useNativeDriver: true,
            }),
            Animated.timing(translateY, {
              toValue: 10,
              duration: motion.durationFast,
              useNativeDriver: true,
            }),
          ]).start(() => {
            onHide();
          });
        }, duration);

        return () => clearTimeout(timer);
      }
    }
  }, [visible, message, duration, onHide, opacity, translateY]);

  if (!visible || !message) return null;

  return (
    <Animated.View
      style={[
        styles.container,
        typeStyles[type],
        {
          opacity,
          transform: [{ translateY }],
        },
      ]}
      accessible={true}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite">
      <Ionicons name={typeIcons[type]} size={18} color={colors.textInverse} style={styles.icon} />
      <Text style={styles.text} numberOfLines={2}>
        {message}
      </Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 32,
    left: 20,
    right: 20,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.control,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    ...shadows.modal,
  },
  icon: {
    marginRight: spacing.xs,
  },
  text: {
    fontFamily: fontNames.sansSemiBold,
    color: colors.textInverse,
    fontWeight: '600',
    fontSize: 13,
    textAlign: 'center',
    flexShrink: 1,
  },
});

const typeStyles: Record<ToastType, { backgroundColor: string }> = {
  success: {
    backgroundColor: colors.primary,
  },
  error: {
    backgroundColor: colors.danger,
  },
  info: {
    backgroundColor: colors.textPrimary,
  },
};
