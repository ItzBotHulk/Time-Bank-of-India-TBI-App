import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radii, spacing, typography, scaleFontSize } from '../../theme';
import { fontNames } from '../../theme/fonts';
import { ScreenHeader } from '../ScreenHeader';
import { Button } from '../Button';
import { Card } from '../Card';
import { Toast } from '../Toast';
import { useTranslation } from '../../i18n';
import { useAppStore } from '../../store';
import { readAloudService, SpeechRate } from '../../services/readAloudService';

interface VoiceSettingsScreenProps {
  onBack: () => void;
}

export const VoiceSettingsScreen: React.FC<VoiceSettingsScreenProps> = ({ onBack }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { language, textScale, speechRate, setSpeechRate } = useAppStore();
  const isHindi = language === 'hi';

  const [loading, setLoading] = useState(true);
  const [hasHindiVoice, setHasHindiVoice] = useState(false);
  const [isSpeakingTest, setIsSpeakingTest] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        await readAloudService.loadAvailableVoices();
        const hiAvailable = await readAloudService.isHindiVoiceAvailable();
        if (isMounted) {
          setHasHindiVoice(hiAvailable);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    })();

    return () => {
      isMounted = false;
      readAloudService.stop();
    };
  }, []);

  const handleSelectRate = async (rate: SpeechRate) => {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {}
    setSpeechRate(rate);
  };

  const handleToggleTest = async () => {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch {}

    if (isSpeakingTest) {
      await readAloudService.stop();
      setIsSpeakingTest(false);
      return;
    }

    if (isHindi && !hasHindiVoice) {
      setToastMessage(
        isHindi
          ? 'हिंदी आवाज़ उपलब्ध नहीं है। कृपया नीचे दिए गए चरणों का पालन करें।'
          : 'Hindi voice not installed. Follow instructions below.'
      );
      return;
    }

    const testText = isHindi
      ? 'नमस्ते! यह टाइम बैंक ऑफ़ इंडिया है। हम सम्मान और देखभाल के साथ आपकी सहायता के लिए यहाँ हैं।'
      : 'Hello! This is Time Bank of India. We are here to support you with care and dignity.';

    await readAloudService.speakText({
      text: testText,
      language,
      onStateChange: (speaking) => {
        setIsSpeakingTest(speaking);
      },
      onWarning: (msg) => {
        setToastMessage(msg);
      },
    });
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScreenHeader
        title={isHindi ? 'आवाज़ और वाचन' : 'Voice & Read Aloud'}
        subtitle={isHindi ? 'स्क्रीन को बोलकर सुनाने की सेटिंग्स' : 'Text-to-speech accessibility settings'}
        onBack={onBack}
      />

      {toastMessage && (
        <Toast
          message={toastMessage}
          type="info"
          onHide={() => setToastMessage(null)}
        />
      )}

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}>

        {/* 1. Speech Speed Control */}
        <Text style={[styles.sectionTitle, { fontSize: scaleFontSize(typography.sizes.body, textScale) }]}>
          {isHindi ? 'पढ़ने की गति' : 'Reading Speed'}
        </Text>

        <View style={styles.rateCardContainer}>
          <TouchableOpacity
            style={[
              styles.rateOption,
              speechRate === 'normal' && styles.rateOptionSelected,
            ]}
            onPress={() => handleSelectRate('normal')}
            accessible={true}
            accessibilityRole="radio"
            accessibilityState={{ selected: speechRate === 'normal' }}
            accessibilityLabel={isHindi ? 'सामान्य गति 1.0x' : 'Normal Speed 1.0x'}>
            <View style={styles.radioCircle}>
              {speechRate === 'normal' && <View style={styles.radioInnerCircle} />}
            </View>
            <View style={styles.rateTextCol}>
              <Text style={[styles.rateTitle, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
                {isHindi ? 'सामान्य गति (1.0x)' : 'Normal Speed (1.0x)'}
              </Text>
              <Text style={styles.rateSubtitle}>
                {isHindi ? 'मानक वाचन गति' : 'Standard conversational pace'}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.rateOption,
              speechRate === 'slow' && styles.rateOptionSelected,
            ]}
            onPress={() => handleSelectRate('slow')}
            accessible={true}
            accessibilityRole="radio"
            accessibilityState={{ selected: speechRate === 'slow' }}
            accessibilityLabel={isHindi ? 'धीमी गति 0.75x' : 'Slow Speed 0.75x'}>
            <View style={styles.radioCircle}>
              {speechRate === 'slow' && <View style={styles.radioInnerCircle} />}
            </View>
            <View style={styles.rateTextCol}>
              <Text style={[styles.rateTitle, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
                {isHindi ? 'धीमी गति (0.75x)' : 'Slow Speed (0.75x)'}
              </Text>
              <Text style={styles.rateSubtitle}>
                {isHindi ? 'वरिष्ठजनों के लिए अनुशंसित • स्पष्ट उच्चारण' : 'Recommended for senior elders • Clearer cadence'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* 2. Test Voice Section */}
        <View style={styles.testSection}>
          <Button
            title={
              isSpeakingTest
                ? isHindi ? 'परीक्षण रोकें' : 'Stop Test'
                : isHindi ? 'आवाज़ का परीक्षण करें' : 'Test Voice'
            }
            onPress={handleToggleTest}
            variant={isSpeakingTest ? 'danger' : 'primary'}
            style={styles.testBtn}
          />
        </View>

        {/* 3. Voice Status & Guidance Card */}
        <Text style={[styles.sectionTitle, { fontSize: scaleFontSize(typography.sizes.body, textScale), marginTop: spacing.lg }]}>
          {isHindi ? 'उपकरण आवाज़ स्थिति' : 'Device Voice Engine Status'}
        </Text>

        {loading ? (
          <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: spacing.md }} />
        ) : (
          <Card style={styles.statusCard}>
            {/* English Voice Status */}
            <View style={styles.statusRow}>
              <View style={styles.statusIconWrap}>
                <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: spacing.sm }}>
                <Text style={styles.statusTitle}>English (India / US)</Text>
                <Text style={styles.statusSubtitle}>
                  {isHindi ? 'आवाज़ स्थापित एवं तैयार है' : 'Voice data installed and ready'}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            {/* Hindi Voice Status */}
            <View style={styles.statusRow}>
              <View style={styles.statusIconWrap}>
                <Ionicons
                  name={hasHindiVoice ? 'checkmark-circle' : 'alert-circle'}
                  size={20}
                  color={hasHindiVoice ? colors.primary : '#D97706'}
                />
              </View>
              <View style={{ flex: 1, marginLeft: spacing.sm }}>
                <Text style={styles.statusTitle}>हिंदी (भारत)</Text>
                <Text
                  style={[
                    styles.statusSubtitle,
                    !hasHindiVoice && { color: '#B45309', fontWeight: '600' },
                  ]}>
                  {hasHindiVoice
                    ? isHindi ? 'आवाज़ स्थापित एवं तैयार है' : 'Hindi voice installed and ready'
                    : isHindi ? 'हिंदी आवाज़ का डेटा नहीं मिला' : 'Hindi voice not detected'}
                </Text>
              </View>
            </View>

            {/* If Hindi voice is NOT installed, show helpful instructions */}
            {!hasHindiVoice && (
              <View style={styles.installHelpBox}>
                <Text style={styles.helpHeading}>
                  {isHindi
                    ? 'हिंदी आवाज़ कैसे स्थापित करें:'
                    : 'How to install Hindi voice on your device:'}
                </Text>

                {Platform.OS === 'android' ? (
                  <View style={styles.helpSteps}>
                    <Text style={styles.helpStepItem}>
                      1. {isHindi ? 'फ़ोन की ' : 'Open phone '}
                      <Text style={{ fontWeight: '700' }}>Settings &gt; Accessibility</Text>
                      {isHindi ? ' (या सिस्टम &gt; भाषा) खोलें।' : ' (or System &gt; Languages).'}
                    </Text>
                    <Text style={styles.helpStepItem}>
                      2. <Text style={{ fontWeight: '700' }}>Text-to-speech output</Text>
                      {isHindi ? ' पर टैप करें।' : ' tap here.'}
                    </Text>
                    <Text style={styles.helpStepItem}>
                      3. {isHindi ? 'गूगल स्पीच सर्विसेज के पास गियर ' : 'Tap the Gear icon next to '}
                      <Text style={{ fontWeight: '700' }}>Google Speech Services</Text>.
                    </Text>
                    <Text style={styles.helpStepItem}>
                      4. <Text style={{ fontWeight: '700' }}>Install voice data</Text>
                      {isHindi ? ' में जाकर ' : ' and select '}
                      <Text style={{ fontWeight: '700' }}>Hindi (India)</Text>
                      {isHindi ? ' डाउनलोड करें।' : '.'}
                    </Text>
                  </View>
                ) : (
                  <View style={styles.helpSteps}>
                    <Text style={styles.helpStepItem}>
                      1. Open <Text style={{ fontWeight: '700' }}>Settings &gt; Accessibility</Text>.
                    </Text>
                    <Text style={styles.helpStepItem}>
                      2. Tap <Text style={{ fontWeight: '700' }}>Spoken Content &gt; Voices</Text>.
                    </Text>
                    <Text style={styles.helpStepItem}>
                      3. Select <Text style={{ fontWeight: '700' }}>Hindi</Text> and tap download.
                    </Text>
                  </View>
                )}

                <Text style={styles.helpFooterNote}>
                  {isHindi
                    ? 'नोट: आवाज़ स्थापित न होने पर गलत उच्चारण से बचने के लिए ऐप में हिंदी वाचन बटन छिपा रहता है।'
                    : 'Note: To prevent mispronunciation with an English voice, the Hindi Listen button is safely hidden until voice data is installed.'}
                </Text>
              </View>
            )}
          </Card>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: spacing.md,
  },
  sectionTitle: {
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  rateCardContainer: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  rateOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: '#E2D9CE',
  },
  rateOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: '#F0F9F4',
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  radioInnerCircle: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.primary,
  },
  rateTextCol: {
    flex: 1,
  },
  rateTitle: {
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  rateSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  testSection: {
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  testBtn: {
    minHeight: 52,
  },
  statusCard: {
    padding: spacing.md,
    backgroundColor: colors.surface,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  statusIconWrap: {
    width: 28,
    alignItems: 'center',
  },
  statusTitle: {
    fontWeight: '700',
    color: colors.textPrimary,
    fontSize: 14,
  },
  statusSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#EFE9E1',
    marginVertical: spacing.sm,
  },
  installHelpBox: {
    marginTop: spacing.md,
    padding: spacing.md,
    backgroundColor: '#FEF9F3',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  helpHeading: {
    fontWeight: '800',
    color: '#92400E',
    fontSize: 13,
    marginBottom: spacing.xs,
  },
  helpSteps: {
    gap: 6,
    marginVertical: spacing.xs,
  },
  helpStepItem: {
    fontSize: 12,
    color: '#78350F',
    lineHeight: 18,
  },
  helpFooterNote: {
    marginTop: spacing.sm,
    fontSize: 11,
    fontStyle: 'italic',
    color: '#92400E',
    borderTopWidth: 1,
    borderTopColor: '#FDE68A',
    paddingTop: 6,
  },
});
