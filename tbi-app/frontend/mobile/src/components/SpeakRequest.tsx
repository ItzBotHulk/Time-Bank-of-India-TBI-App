import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Platform,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors, radii, spacing, typography, scaleFontSize, accessibility } from '../theme';
import { useTranslation } from '../i18n';
import { useAppStore } from '../store';
import { speechService } from '../services/speechService';
import { Ionicons } from '@expo/vector-icons';

export interface SpeakRequestProps {
  onTranscriptReady: (transcript: string) => void;
}

export type VoiceState = 'idle' | 'listening' | 'done';

export const SpeakRequest: React.FC<SpeakRequestProps> = ({ onTranscriptReady }) => {
  const { t, language } = useTranslation();
  const textScale = useAppStore((state) => state.textScale);

  const [voiceState, setVoiceState] = useState<VoiceState>('idle');

  const handlePress = async () => {
    if (voiceState === 'listening') return;

    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch {
        // Haptics optional
      }
    }

    setVoiceState('listening');

    try {
      const result = await speechService.simulateVoiceInput(language);
      onTranscriptReady(result.transcript);
      setVoiceState('done');

      if (Platform.OS !== 'web') {
        try {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } catch {
          // Haptics optional
        }
      }

      // Reset to idle after 3 seconds
      setTimeout(() => {
        setVoiceState('idle');
      }, 3000);
    } catch {
      setVoiceState('idle');
    }
  };

  const isHindi = language === 'hi';

  const accessibilityLabel =
    voiceState === 'listening'
      ? isHindi
        ? 'आवाज़ सुनी जा रही है... बोलिए'
        : 'Listening... speak now'
      : voiceState === 'done'
      ? isHindi
        ? 'आवाज़ इनपुट पूर्ण'
        : 'Voice input captured'
      : isHindi
      ? 'बोलकर अनुरोध करें, डेमो आवाज़ इनपुट'
      : 'Speak your request, demo voice input';

  const buttonText =
    voiceState === 'listening'
      ? isHindi
        ? 'सुन रहे हैं... बोलिए...'
        : 'Listening... speak now...'
      : voiceState === 'done'
      ? isHindi
        ? 'आवाज़ इनपुट प्राप्त हुआ'
        : 'Voice captured'
      : isHindi
      ? 'बोलकर अनुरोध करें'
      : 'Speak your request';

  return (
    <View style={styles.container}>
      {/* 56dp or larger touch target */}
      <TouchableOpacity
        onPress={handlePress}
        disabled={voiceState === 'listening'}
        activeOpacity={0.8}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={
          isHindi
            ? '2 सेकंड के लिए आवाज़ इनपुट सिमुलेट करता है'
            : 'Simulates 2-second voice listening and fills request notes'
        }
        style={[
          styles.button,
          voiceState === 'listening' && styles.buttonListening,
          voiceState === 'done' && styles.buttonDone,
        ]}>
        {voiceState === 'listening' ? (
          <ActivityIndicator color={colors.surface} style={styles.spinner} />
        ) : voiceState === 'done' ? (
          <Ionicons
            name="checkmark-circle"
            size={22}
            color="#065F46"
            style={{ marginRight: spacing.sm }}
          />
        ) : (
          <Ionicons
            name="mic"
            size={22}
            color={colors.primary}
            style={{ marginRight: spacing.sm }}
          />
        )}
        <Text
          style={[
            styles.buttonText,
            voiceState === 'listening' && styles.buttonTextListening,
            voiceState === 'done' && styles.buttonTextDone,
            { fontSize: scaleFontSize(typography.sizes.body, textScale) },
          ]}>
          {buttonText}
        </Text>
      </TouchableOpacity>

      {/* Honest Mock Banner */}
      <View style={styles.mockBanner}>
        <Text style={styles.mockText}>
          {isHindi ? 'डेमो वॉइस इनपुट (मॉक)' : 'Demo voice input (mock)'}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: spacing.xs,
    alignItems: 'center',
    width: '100%',
  },
  button: {
    minHeight: accessibility.minTapTargetSize, // 56dp
    width: '100%',
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.primary,
    borderRadius: radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  buttonListening: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryDark,
  },
  buttonDone: {
    backgroundColor: '#ECFDF5',
    borderColor: '#10B981',
  },
  buttonText: {
    fontWeight: '800',
    color: colors.primary,
  },
  buttonTextListening: {
    color: colors.surface,
  },
  buttonTextDone: {
    color: '#065F46',
  },
  spinner: {
    marginRight: spacing.sm,
  },
  mockBanner: {
    marginTop: 4,
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B',
    borderWidth: 1,
    borderRadius: radii.round,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  mockText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#92400E',
    letterSpacing: 0.3,
  },
});
