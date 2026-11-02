import React, { useState, useEffect } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { colors, radii, spacing, typography, scaleFontSize } from '../theme';
import { fontNames } from '../theme/fonts';
import { useTranslation } from '../i18n';
import { useAppStore } from '../store';
import { readAloudService } from '../services/readAloudService';

interface ReadAloudButtonProps {
  /**
   * Function returning the i18n-composed text to speak for the current screen.
   * Content MUST be generated from predefined i18n keys, never scraped from dynamic UI.
   */
  getText: () => string;
  /**
   * Optional custom warning or toast callback
   */
  onWarning?: (msg: string) => void;
  /**
   * Compact variant (e.g. for headers) or standard button
   */
  variant?: 'pill' | 'icon';
  style?: any;
}

export const ReadAloudButton: React.FC<ReadAloudButtonProps> = ({
  getText,
  onWarning,
  variant = 'pill',
  style,
}) => {
  const { t } = useTranslation();
  const { language, textScale } = useAppStore();
  const isHindi = language === 'hi';

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [hasHindiVoice, setHasHindiVoice] = useState<boolean | null>(null);

  // Check Hindi voice availability on mount and when language changes
  useEffect(() => {
    let isMounted = true;
    readAloudService.isHindiVoiceAvailable().then(available => {
      if (isMounted) {
        setHasHindiVoice(available);
      }
    });

    // Cleanup: always stop speech when navigating away from the screen
    return () => {
      isMounted = false;
      readAloudService.stop();
    };
  }, [language]);

  // If app is in Hindi and no native Hindi voice is installed on the phone,
  // hide the button rather than speaking Hindi with an unnatural English voice
  if (isHindi && hasHindiVoice === false) {
    return null;
  }

  const handleToggleSpeak = async () => {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {}

    if (isSpeaking) {
      await readAloudService.stop();
      setIsSpeaking(false);
      return;
    }

    const textToRead = getText();
    if (!textToRead) return;

    await readAloudService.speakText({
      text: textToRead,
      language,
      onStateChange: (speaking) => {
        setIsSpeaking(speaking);
      },
      onWarning: (msg) => {
        if (onWarning) {
          onWarning(msg);
        }
      },
    });
  };

  const label = isSpeaking
    ? isHindi ? 'रोकें' : 'Stop'
    : isHindi ? 'सुनें' : 'Listen';

  const iconName = isSpeaking ? 'stop-circle' : 'volume-high';

  return (
    <TouchableOpacity
      onPress={handleToggleSpeak}
      activeOpacity={0.7}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={
        isSpeaking
          ? isHindi ? 'वाचन रोकें' : 'Stop read aloud'
          : isHindi ? 'स्क्रीन का विवरण सुनें' : 'Listen to screen instructions'
      }
      accessibilityHint={
        isSpeaking
          ? 'Stops reading screen text aloud'
          : 'Reads out loud key instructions and status in current language'
      }
      style={[
        styles.buttonBase,
        isSpeaking ? styles.buttonSpeaking : styles.buttonIdle,
        variant === 'icon' && styles.iconOnlyButton,
        style,
      ]}>
      <Ionicons
        name={iconName}
        size={22}
        color={isSpeaking ? colors.danger : colors.primary}
        style={variant === 'icon' ? undefined : styles.icon}
      />
      {variant !== 'icon' && (
        <Text
          style={[
            styles.buttonText,
            isSpeaking ? styles.textSpeaking : styles.textIdle,
            {
              fontSize: scaleFontSize(typography.sizes.bodySm, textScale),
              fontFamily: fontNames.sansBold,
            },
          ]}>
          {label}
        </Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  buttonBase: {
    minHeight: 48,
    minWidth: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.full,
    borderWidth: 1.5,
  },
  buttonIdle: {
    backgroundColor: '#F0F9F4',
    borderColor: '#C6E7D6',
  },
  buttonSpeaking: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  iconOnlyButton: {
    paddingHorizontal: spacing.sm,
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  icon: {
    marginRight: 6,
  },
  buttonText: {
    fontWeight: '700',
  },
  textIdle: {
    color: colors.primary,
  },
  textSpeaking: {
    color: colors.danger,
  },
});
