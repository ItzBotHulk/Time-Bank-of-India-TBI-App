import React, { useEffect } from 'react';
import {
  Pressable,
  StyleSheet,
  StyleProp,
  ViewStyle,
  Platform,
  BackHandler,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors, radii } from '../theme';
import { useTranslation } from '../i18n';

export interface BackButtonProps {
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  color?: string;
  backgroundColor?: string;
  borderColor?: string;
  testID?: string;
  showLabel?: boolean; // Kept for backwards compatibility, but button is icon-only per design spec
  label?: string;
}

export const BackButton: React.FC<BackButtonProps> = ({
  onPress,
  style,
  color = colors.textPrimary,
  backgroundColor = colors.surface,
  borderColor = colors.cardBorder,
  testID = 'shared-back-button',
}) => {
  const { language } = useTranslation();
  const accessibilityText = language === 'hi' ? 'वापस' : 'Back';

  // Android hardware back button handler
  useEffect(() => {
    const handleHardwareBack = () => {
      if (onPress) {
        if (Platform.OS !== 'web') {
          try {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          } catch {
            // Haptics optional
          }
        }
        onPress();
        return true;
      }
      return false;
    };

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      handleHardwareBack
    );
    return () => subscription.remove();
  }, [onPress]);

  const handlePress = () => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch {
        // Haptics optional
      }
    }
    onPress();
  };

  return (
    <Pressable
      testID={testID}
      onPress={handlePress}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={accessibilityText}
      accessibilityHint={
        language === 'hi'
          ? 'पिछली स्क्रीन पर वापस जाएं'
          : 'Navigate back to the previous screen'
      }
      hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
      style={({ pressed }) => [
        styles.buttonBase,
        {
          backgroundColor: pressed ? colors.primaryLight : backgroundColor,
          borderColor: pressed ? colors.primary : borderColor,
          opacity: pressed ? 0.85 : 1.0,
        },
        style,
      ]}>
      <Ionicons
        name="chevron-back"
        size={22}
        color={color}
      />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  buttonBase: {
    width: 44,
    height: 44,
    borderRadius: radii.round,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

