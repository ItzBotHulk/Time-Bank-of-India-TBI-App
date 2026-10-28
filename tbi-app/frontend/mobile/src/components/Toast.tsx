import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, radii, spacing, shadows } from '../theme';
import { fontNames } from '../theme/fonts';

export interface ToastProps {
  message: string;
  type?: 'success' | 'error' | 'info';
  visible?: boolean;
  onHide?: () => void;
  duration?: number;
}

export const Toast: React.FC<ToastProps> = ({
  message,
  type = 'info',
  visible = true,
  onHide,
  duration = 2000,
}) => {
  useEffect(() => {
    if (visible && onHide) {
      const timer = setTimeout(() => {
        onHide();
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [visible, onHide, duration]);

  if (!visible || !message) return null;

  return (
    <View style={[styles.container, typeStyles[type]]}>
      <Text style={styles.text}>{message}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 30,
    left: 20,
    right: 20,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    ...shadows.modal,
  },
  text: {
    fontFamily: fontNames.sansSemiBold,
    color: colors.textInverse,
    fontWeight: '600',
    fontSize: 13,
    textAlign: 'center',
  },
});

const typeStyles: Record<'success' | 'error' | 'info', { backgroundColor: string }> = {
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
