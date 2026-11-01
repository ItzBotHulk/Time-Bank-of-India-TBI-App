import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  FlatList,
  Animated,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Rect, Path, G } from 'react-native-svg';
import { colors, radii, spacing } from '../../theme';
import { fontNames } from '../../theme/fonts';
import { useTranslation } from '../../i18n';
import { Button } from '../Button';
import { TbiLogo } from '../TbiLogo';
import { LanguageToggle } from '../LanguageToggle';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export interface WelcomeSplashScreenProps {
  onContinue: () => void;
  onRegister?: () => void;
}

interface SlideItem {
  id: string;
  titleEn: string;
  titleHi: string;
  descEn: string;
  descHi: string;
  renderIllustration: () => React.ReactNode;
}

const SLIDES: SlideItem[] = [
  {
    id: 'give_time',
    titleEn: 'Give Time',
    titleHi: 'समय दें',
    descEn: 'Share your skills, hospital accompaniment, or companionship with seniors in your neighborhood.',
    descHi: 'अपने पड़ोस के वरिष्ठ नागरिकों के साथ समय, अस्पताल जाने में सहयोग या सहायता कॉल साझा करें।',
    renderIllustration: () => (
      <Svg width={140} height={110} viewBox="0 0 140 110">
        <Circle cx="70" cy="55" r="48" fill={colors.primaryLight} opacity={0.7} />
        {/* Heart Clock / Giving time */}
        <Circle cx="70" cy="55" r="28" fill={colors.surface} stroke={colors.primary} strokeWidth="2.5" />
        <Path d="M 70 42 L 70 55 L 80 55" stroke={colors.accent} strokeWidth="3" strokeLinecap="round" />
        <Circle cx="70" cy="55" r="3.5" fill={colors.accent} />
        {/* Two caring hands underneath */}
        <Path d="M 42 78 C 48 70, 60 72, 70 78 C 80 72, 92 70, 98 78" stroke={colors.primary} strokeWidth="3" strokeLinecap="round" fill="none" />
      </Svg>
    ),
  },
  {
    id: 'get_help',
    titleEn: 'Get Help',
    titleHi: 'सहयोग प्राप्त करें',
    descEn: 'Request trusted assistance for medical checkups, phone calls, reading, or everyday errands.',
    descHi: 'दवा, अस्पताल जांच, सहायता कॉल या रोज़मर्रा के कार्यों के लिए भरोसेमंद स्वयंसेवकों से मदद पाएं।',
    renderIllustration: () => (
      <Svg width={140} height={110} viewBox="0 0 140 110">
        <Circle cx="70" cy="55" r="48" fill={colors.accentLight} opacity={0.6} />
        {/* Protective Home Shield */}
        <Path d="M 70 28 L 98 48 L 98 80 L 42 80 L 42 48 Z" fill={colors.surface} stroke={colors.accentDark} strokeWidth="2.5" />
        {/* Heart in doorway */}
        <Path d="M 70 54 C 67 49, 61 49, 58 54 C 55 60, 63 68, 70 73 C 77 68, 85 60, 82 54 C 79 49, 73 49, 70 54 Z" fill={colors.primary} />
      </Svg>
    ),
  },
  {
    id: 'track_hours',
    titleEn: 'Track Every Hour',
    titleHi: 'हर घंटे का हिसाब',
    descEn: 'Every hour volunteered is securely credited into your digital time bank wallet.',
    descHi: 'सेवा का हर एक घंटा आपके डिजिटल टाइम बैंक वॉलेट में सुरक्षित रूप से जमा होता है।',
    renderIllustration: () => (
      <Svg width={140} height={110} viewBox="0 0 140 110">
        <Circle cx="70" cy="55" r="48" fill={colors.primaryLight} opacity={0.7} />
        {/* Wallet / Ledger Card */}
        <Rect x="40" y="36" width="60" height="42" rx="8" fill={colors.surface} stroke={colors.primary} strokeWidth="2.5" />
        <Path d="M 40 48 L 100 48" stroke={colors.primaryLight} strokeWidth="2" />
        <Circle cx="84" cy="57" r="5" fill={colors.accent} />
        <Path d="M 52 64 L 68 64" stroke={colors.primary} strokeWidth="2.5" strokeLinecap="round" />
      </Svg>
    ),
  },
];

export const WelcomeSplashScreen: React.FC<WelcomeSplashScreenProps> = ({
  onContinue,
  onRegister,
}) => {
  const insets = useSafeAreaInsets();
  const { language, setLanguage } = useTranslation();
  const isHindi = language === 'hi';

  const [activeSlide, setActiveSlide] = useState(0);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 350,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const slideIndex = Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    if (slideIndex !== activeSlide && slideIndex >= 0 && slideIndex < SLIDES.length) {
      setActiveSlide(slideIndex);
    }
  };

  const handleHindiStart = () => {
    setLanguage('hi');
    onContinue();
  };

  return (
    <View style={styles.container}>
      {/* Subtle decorative teal curved tint shape at the top */}
      <View style={[styles.topTint, { paddingTop: insets.top }]} />

      {/* Main Content Area */}
      <Animated.View
        style={[
          styles.content,
          {
            paddingTop: insets.top + spacing.lg,
            paddingBottom: insets.bottom + spacing.md,
            opacity: fadeAnim,
          },
        ]}
      >
        {/* Brand Header: Logo Lockup & Tagline */}
        <View style={styles.headerSection}>
          <TbiLogo variant="official" size={88} />
          <Text
            style={[
              styles.tagline,
              isHindi && styles.hindiTagline,
            ]}
            maxFontSizeMultiplier={1.25}
          >
            {isHindi ? 'आज का समय। एक सुखद कल।' : 'Time today. A kinder tomorrow.'}
          </Text>
          <Text style={styles.nonProfitBadge}>
            Time Bank of India Trust · Registered Non-Profit
          </Text>
        </View>

        {/* Carousel Slide Area */}
        <View style={styles.sliderContainer}>
          <FlatList
            data={SLIDES}
            keyExtractor={(item) => item.id}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            renderItem={({ item }) => (
              <View style={[styles.slideCard, { width: SCREEN_WIDTH - 48 }]}>
                <View style={styles.illustrationWrap}>
                  {item.renderIllustration()}
                </View>
                <Text
                  style={[
                    styles.slideTitle,
                    isHindi && styles.hindiSlideTitle,
                  ]}
                  maxFontSizeMultiplier={1.3}
                >
                  {isHindi ? item.titleHi : item.titleEn}
                </Text>
                <Text
                  style={[
                    styles.slideDesc,
                    isHindi && styles.hindiSlideDesc,
                  ]}
                  maxFontSizeMultiplier={1.2}
                >
                  {isHindi ? item.descHi : item.descEn}
                </Text>
              </View>
            )}
          />

          {/* Dots Indicator */}
          <View style={styles.dotsRow}>
            {SLIDES.map((_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  i === activeSlide ? styles.dotActive : styles.dotInactive,
                ]}
              />
            ))}
          </View>
        </View>

        {/* Action Buttons & Language Switcher */}
        <View style={styles.bottomSection}>
          <Button
            title={isHindi ? 'शुरू करें' : 'Get Started'}
            onPress={onContinue}
            variant="primary"
            style={styles.primaryBtn}
          />

          {onRegister && (
            <Button
              title={isHindi ? 'नया खाता बनाएं' : 'Create Account'}
              onPress={onRegister}
              variant="outline"
              style={styles.secondaryBtn}
            />
          )}

          {/* English | हिन्दी Toggle at bottom */}
          <View style={styles.langToggleWrap}>
            <LanguageToggle />
          </View>
        </View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    position: 'relative',
  },
  topTint: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 180,
    backgroundColor: colors.primaryLight,
    opacity: 0.45,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },
  headerSection: {
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  tagline: {
    fontFamily: fontNames.sansBold,
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
    marginTop: 10,
    letterSpacing: -0.2,
    textAlign: 'center',
  },
  hindiTagline: {
    fontFamily: fontNames.devanagariBold,
    fontSize: 17,
    lineHeight: 24,
  },
  nonProfitBadge: {
    fontFamily: fontNames.sansRegular,
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 4,
    textAlign: 'center',
  },
  sliderContainer: {
    alignItems: 'center',
    marginVertical: spacing.md,
  },
  slideCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
    marginHorizontal: 0,
  },
  illustrationWrap: {
    height: 110,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  slideTitle: {
    fontFamily: fontNames.sansBold,
    fontSize: 19,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.3,
    marginBottom: 6,
    textAlign: 'center',
  },
  hindiSlideTitle: {
    fontFamily: fontNames.devanagariBold,
    fontSize: 19,
    lineHeight: 26,
  },
  slideDesc: {
    fontFamily: fontNames.sansRegular,
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
    paddingHorizontal: 12,
  },
  hindiSlideDesc: {
    fontFamily: fontNames.devanagariRegular,
    fontSize: 13,
    lineHeight: 20,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.md,
  },
  dot: {
    height: 6,
    borderRadius: radii.full,
  },
  dotActive: {
    width: 20,
    backgroundColor: colors.primary,
  },
  dotInactive: {
    width: 6,
    backgroundColor: colors.borderDark,
  },
  bottomSection: {
    gap: 10,
    marginTop: spacing.xs,
  },
  primaryBtn: {
    height: 54,
  },
  secondaryBtn: {
    height: 52,
  },
  langToggleWrap: {
    alignItems: 'center',
    marginTop: 4,
  },
});
