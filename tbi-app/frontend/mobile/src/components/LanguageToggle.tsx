import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors, radii, spacing } from '../theme';
import { fontNames } from '../theme/fonts';
import { useTranslation } from '../i18n';

export interface LanguageToggleProps {
  style?: ViewStyle;
}

export const LanguageToggle: React.FC<LanguageToggleProps> = ({ style }) => {
  const { language, setLanguage } = useTranslation();

  const handleSelect = (lang: 'en' | 'hi') => {
    if (lang === language) return;
    try {
      Haptics.selectionAsync();
    } catch {
      // Haptics optional
    }
    setLanguage(lang);
  };

  return (
    <View style={[styles.container, style]}>
      {/* English Segment */}
      <TouchableOpacity
        style={[
          styles.segment,
          language === 'en' && styles.segmentActive,
        ]}
        onPress={() => handleSelect('en')}
        accessibilityRole="button"
        accessibilityLabel="Switch language to English"
        accessibilityState={{ selected: language === 'en' }}
        activeOpacity={0.8}
      >
        <Text
          style={[
            styles.text,
            language === 'en' ? styles.textActive : styles.textInactive,
          ]}
        >
          English
        </Text>
      </TouchableOpacity>

      {/* Hindi Segment */}
      <TouchableOpacity
        style={[
          styles.segment,
          language === 'hi' && styles.segmentActive,
        ]}
        onPress={() => handleSelect('hi')}
        accessibilityRole="button"
        accessibilityLabel="भाषा बदलकर हिन्दी करें"
        accessibilityState={{ selected: language === 'hi' }}
        activeOpacity={0.8}
      >
        <Text
          style={[
            styles.text,
            styles.hindiText,
            language === 'hi' ? styles.textActive : styles.textInactive,
          ]}
        >
          हिन्दी
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceWarm,
    borderRadius: radii.full,
    padding: 3,
    borderWidth: 1,
    borderColor: colors.border,
    alignSelf: 'center',
  },
  segment: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: radii.full,
    minHeight: 34,
    minWidth: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentActive: {
    backgroundColor: colors.primary,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  text: {
    fontFamily: fontNames.sansSemiBold,
    fontSize: 13,
    fontWeight: '600',
  },
  hindiText: {
    fontFamily: fontNames.devanagariSemiBold,
    fontSize: 13,
  },
  textActive: {
    color: '#FFFFFF',
  },
  textInactive: {
    color: colors.textSecondary,
  },
});
