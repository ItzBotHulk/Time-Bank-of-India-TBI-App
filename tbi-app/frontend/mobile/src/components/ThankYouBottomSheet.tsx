import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { colors, radii, spacing, typography, scaleFontSize } from '../theme';
import { fontNames } from '../theme/fonts';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { useTranslation } from '../i18n';
import { useAppStore } from '../store';
import { speechService } from '../services/speechService';
import { tbiApi } from '../services/tbiApi';

export interface ThankYouPreset {
  key: string;
  en: string;
  hi: string;
  icon: string;
}

export const THANK_YOU_PRESETS: ThankYouPreset[] = [
  {
    key: 'preset_kindness',
    en: 'Thank you for your kindness and time!',
    hi: 'आपके समय और स्नेह के लिए बहुत-बहुत धन्यवाद!',
    icon: 'heart-outline',
  },
  {
    key: 'preset_peace',
    en: 'You brought so much joy and peace today.',
    hi: 'आज आपकी मदद से बहुत खुशी और शांति मिली।',
    icon: 'sunny-outline',
  },
  {
    key: 'preset_care',
    en: 'Grateful for your care and support.',
    hi: 'आपके सहयोग और देखभाल के लिए हम आभारी हैं।',
    icon: 'flower-outline',
  },
  {
    key: 'preset_again',
    en: 'Looking forward to seeing you again!',
    hi: 'आपसे दोबारा मिलने का इंतज़ार रहेगा!',
    icon: 'calendar-outline',
  },
];

interface ThankYouBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  visitId: string;
  volunteerName?: string;
  onSuccess: (message: string) => void;
}

export const ThankYouBottomSheet: React.FC<ThankYouBottomSheetProps> = ({
  visible,
  onClose,
  visitId,
  volunteerName = 'Volunteer',
  onSuccess,
}) => {
  const { t } = useTranslation();
  const { language, textScale, currentUser } = useAppStore();
  const isHindi = language === 'hi';

  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);
  const [customText, setCustomText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [isListeningVoice, setIsListeningVoice] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSelectPreset = (preset: ThankYouPreset) => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {}

    if (selectedPreset === preset.key) {
      setSelectedPreset(null);
    } else {
      setSelectedPreset(preset.key);
      setCustomText(isHindi ? preset.hi : preset.en);
      setErrorMessage(null);
    }
  };

  const handleSimulateVoice = async () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch {}

    setIsListeningVoice(true);
    setErrorMessage(null);

    try {
      const res = await speechService.simulateVoiceInput(language === 'hi' ? 'hi' : 'en');
      if (res.transcript) {
        setCustomText(res.transcript.slice(0, 200));
        setSelectedPreset(null);
      }
    } catch {
      setErrorMessage(
        isHindi ? 'आवाज़ रिकॉर्डिंग विफल रही।' : 'Voice transcription failed.'
      );
    } finally {
      setIsListeningVoice(false);
    }
  };

  const handleSend = async () => {
    const trimmed = customText.trim();
    if (!trimmed) {
      setErrorMessage(
        isHindi
          ? 'कृपया धन्यवाद संदेश लिखें या कोई विकल्प चुनें।'
          : 'Please select a preset or write a message.'
      );
      return;
    }

    if (trimmed.length > 200) {
      setErrorMessage(
        isHindi
          ? 'संदेश 200 अक्षरों से अधिक नहीं हो सकता।'
          : 'Note cannot exceed 200 characters.'
      );
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    try {
      await tbiApi.sendThankYouNote({
        visitId,
        senderUserId: currentUser?.id || 'u-sen-1',
        text: trimmed,
        presetKey: selectedPreset || undefined,
      });

      try {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch {}

      onSuccess(
        isHindi
          ? `${volunteerName} को धन्यवाद संदेश भेजा गया!`
          : `Thank-you note sent to ${volunteerName}!`
      );
      onClose();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Could not send thank-you note.');
    } finally {
      setSubmitting(false);
    }
  };

  const charCount = customText.length;
  const isOverLimit = charCount > 200;

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={isHindi ? 'धन्यवाद कहें' : 'Say Thank You'}>
      <View style={styles.container}>
        <Text style={[styles.subtitle, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
          {isHindi
            ? `${volunteerName} को अपना सप्रेम संदेश भेजें:`
            : `Send a warm thank-you message to ${volunteerName}:`}
        </Text>

        {/* 4 Preset Chips */}
        <View style={styles.presetsGrid}>
          {THANK_YOU_PRESETS.map((preset) => {
            const isSelected = selectedPreset === preset.key;
            const text = isHindi ? preset.hi : preset.en;

            return (
              <TouchableOpacity
                key={preset.key}
                style={[
                  styles.presetChip,
                  isSelected && styles.presetChipSelected,
                ]}
                onPress={() => handleSelectPreset(preset)}
                activeOpacity={0.7}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={text}>
                <Ionicons
                  name={preset.icon as any}
                  size={16}
                  color={isSelected ? colors.primary : colors.textSecondary}
                  style={{ marginRight: 6 }}
                />
                <Text
                  style={[
                    styles.presetText,
                    isSelected && styles.presetTextSelected,
                    { fontSize: scaleFontSize(12, textScale) },
                  ]}
                  numberOfLines={2}>
                  {text}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Voice Mock Option (Labelled Demo) */}
        <View style={styles.voiceRow}>
          <TouchableOpacity
            style={[styles.voiceBtn, isListeningVoice && styles.voiceBtnActive]}
            onPress={handleSimulateVoice}
            disabled={isListeningVoice}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={
              isHindi ? 'बोलकर संदेश लिखें' : 'Speak message'
            }>
            {isListeningVoice ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Ionicons name="mic" size={18} color={colors.primary} />
            )}
            <Text style={styles.voiceBtnText}>
              {isListeningVoice
                ? isHindi ? 'सुन रहे हैं...' : 'Listening...'
                : isHindi ? 'बोलकर लिखें' : 'Speak message'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Custom Text Area */}
        <View style={[styles.inputBox, isOverLimit && styles.inputBoxError]}>
          <TextInput
            value={customText}
            onChangeText={(txt) => {
              setCustomText(txt);
              if (selectedPreset) setSelectedPreset(null);
              if (errorMessage) setErrorMessage(null);
            }}
            placeholder={
              isHindi
                ? 'या अपने शब्दों में लिखें (अधिकतम 200 अक्षर)...'
                : 'Or write in your own words (max 200 characters)...'
            }
            placeholderTextColor={colors.textSecondary}
            multiline
            numberOfLines={3}
            maxLength={220} // small buffer to show overage
            style={[
              styles.textInput,
              { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) },
            ]}
          />
          <View style={styles.counterRow}>
            <Text
              style={[
                styles.counterText,
                charCount > 180 && { color: '#B45309' },
                isOverLimit && { color: colors.danger, fontWeight: '700' },
              ]}>
              {charCount}/200
            </Text>
          </View>
        </View>

        {errorMessage && (
          <Text style={styles.errorText}>{errorMessage}</Text>
        )}

        {/* Action Buttons */}
        <View style={styles.actionRow}>
          <Button
            title={
              submitting
                ? isHindi ? 'भेज रहे हैं...' : 'Sending...'
                : isHindi ? 'धन्यवाद संदेश भेजें' : 'Send Thank-You Note'
            }
            onPress={handleSend}
            variant="primary"
            loading={submitting}
            disabled={!customText.trim() || isOverLimit}
            style={{ width: '100%', marginBottom: spacing.xs }}
          />

          <Button
            title={isHindi ? 'रद्द करें' : 'Cancel'}
            onPress={onClose}
            variant="ghost"
            style={{ width: '100%' }}
          />
        </View>
      </View>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingTop: spacing.xs,
  },
  subtitle: {
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  presetsGrid: {
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  presetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9F6F0',
    borderWidth: 1,
    borderColor: '#E8E1D7',
    borderRadius: radii.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  presetChipSelected: {
    backgroundColor: '#E8F5EE',
    borderColor: colors.primary,
  },
  presetText: {
    color: colors.textPrimary,
    flex: 1,
    fontWeight: '500',
  },
  presetTextSelected: {
    color: colors.primary,
    fontWeight: '700',
  },
  voiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  voiceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F9F4',
    borderWidth: 1,
    borderColor: '#C6E7D6',
    borderRadius: radii.full,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  voiceBtnActive: {
    backgroundColor: '#E8F5EE',
    borderColor: colors.primary,
  },
  voiceBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    marginLeft: 6,
  },
  inputBox: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: '#E2D9CE',
    borderRadius: radii.md,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
  inputBoxError: {
    borderColor: colors.danger,
  },
  textInput: {
    color: colors.textPrimary,
    minHeight: 64,
    textAlignVertical: 'top',
  },
  counterRow: {
    alignItems: 'flex-end',
    marginTop: 4,
  },
  counterText: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  errorText: {
    color: colors.danger,
    fontSize: 12,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  actionRow: {
    marginTop: spacing.xs,
  },
});
