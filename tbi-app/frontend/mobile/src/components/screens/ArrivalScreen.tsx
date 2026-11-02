import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radii, spacing, typography, scaleFontSize, shadows } from '../../theme';
import { useTranslation } from '../../i18n';
import { useAppStore } from '../../store';
import { Visit, HelpRequest } from '../../types';
import { visitFlowService, VISIT_FLOW_CONFIG } from '../../services/visitFlowService';
import { tbiApi } from '../../services/tbiApi';
import { localMockStore } from '../../services/localMockStore';
import { isMockModeActive } from '../../services/apiClient';
import { formatNameDisplay, formatLocationDisplay } from '../../utils';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '../Card';
import { Button } from '../Button';
import { Toast } from '../Toast';
import { ScreenHeader } from '../ScreenHeader';

export interface ArrivalScreenProps {
  visitId: string;
  requestId?: string;
  onVerified: (visit: Visit) => void;
  onBack?: () => void;
}

type ArrivalStep = 'confirm_address' | 'enter_otp';

export const ArrivalScreen: React.FC<ArrivalScreenProps> = ({
  visitId,
  requestId,
  onVerified,
  onBack,
}) => {
  const { t, language } = useTranslation();
  const textScale = useAppStore((state) => state.textScale);
  const [isOffline, setIsOffline] = useState(false);

  const [visit, setVisit] = useState<Visit | null>(null);
  const [request, setRequest] = useState<HelpRequest | null>(null);
  const [currentStep, setCurrentStep] = useState<ArrivalStep>('confirm_address');

  // Step 1: Visit reference code input
  const [visitCodeInput, setVisitCodeInput] = useState('');
  const [visitCodeError, setVisitCodeError] = useState('');
  const [verifyingVisitCode, setVerifyingVisitCode] = useState(false);

  // Step 2: 4-digit OTP state
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '']);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [otpError, setOtpError] = useState('');
  const [otpLocked, setOtpLocked] = useState(false);
  const [isExpired, setIsExpired] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [resending, setResending] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [secondsRemaining, setSecondsRemaining] = useState<number>(
    VISIT_FLOW_CONFIG.otpExpiryMinutes * 60
  );

  // Active mock code for demo display
  const [activeMockOtp, setActiveMockOtp] = useState<string>('4817');

  // Digit box input refs for focus navigation
  const inputRefs = [
    useRef<any>(null),
    useRef<any>(null),
    useRef<any>(null),
    useRef<any>(null),
  ];

  // Hydrate visit and request data
  useEffect(() => {
    const active = localMockStore.getActiveVisit();
    if (active) {
      setVisit(active);
      setOtpLocked(!!active.otpLocked);
      if (active.checkInCode) {
        setActiveMockOtp(active.checkInCode);
      }
      if (active.otpExpiresAt) {
        const msLeft = new Date(active.otpExpiresAt).getTime() - Date.now();
        const secs = Math.max(0, Math.floor(msLeft / 1000));
        setSecondsRemaining(secs);
        setIsExpired(secs <= 0);
      }
    }

    const allReqs = localMockStore.getRequests();
    const req = allReqs.find((r) => r.id === (active?.requestId || requestId || 'req-mock-1'));
    if (req) {
      setRequest(req);
    }
  }, [visitId, requestId]);

  // Expiry countdown timer
  useEffect(() => {
    if (currentStep !== 'enter_otp' || secondsRemaining <= 0) {
      if (secondsRemaining <= 0 && currentStep === 'enter_otp') {
        setIsExpired(true);
        setOtpError(t('arrival.otpExpiredError'));
      }
      return;
    }

    const interval = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          setIsExpired(true);
          setOtpError(t('arrival.otpExpiredError'));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [currentStep, secondsRemaining]);

  // Format countdown mm:ss
  const formatCountdown = (secs: number): string => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // STEP 1: Handle Visit Code Verification
  const handleVerifyVisitCode = () => {
    if (verifyingVisitCode) return; // Prevent double taps
    setVerifyingVisitCode(true);
    setVisitCodeError('');

    try {
      const active = visit || localMockStore.getActiveVisit() || {};
      visitFlowService.verifyVisitReferenceCode(active, visitCodeInput);

      if (Platform.OS !== 'web') {
        try {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        } catch {}
      }

      // Address & code confirmed -> advance to OTP entry
      setCurrentStep('enter_otp');
      setTimeout(() => {
        inputRefs[0].current?.focus();
      }, 100);
    } catch (err: any) {
      setVisitCodeError(
        err.message || t('arrival.invalidVisitCode')
      );
    } finally {
      setVerifyingVisitCode(false);
    }
  };

  // STEP 2: Handle OTP Digits Change & Paste Friendly Support
  const handleOtpChange = (text: string, index: number) => {
    setOtpError('');

    const cleanDigits = text.replace(/[^0-9]/g, '');

    // Handle paste: if user pasted multiple characters (e.g. "4817") anywhere
    if (cleanDigits.length > 1) {
      const newDigits = ['', '', '', ''];
      for (let i = 0; i < 4 && i < cleanDigits.length; i++) {
        newDigits[i] = cleanDigits[i];
      }
      setOtpDigits(newDigits);
      if (cleanDigits.length >= 4) {
        inputRefs[3].current?.focus();
        setFocusedIndex(3);
        // If 4 digits pasted, auto-trigger verification
        triggerOtpVerification(newDigits.slice(0, 4).join(''));
      } else {
        const nextIndex = Math.min(3, cleanDigits.length);
        inputRefs[nextIndex].current?.focus();
        setFocusedIndex(nextIndex);
      }
      return;
    }

    // Normal single-digit entry
    const newDigits = [...otpDigits];
    newDigits[index] = cleanDigits.slice(-1);
    setOtpDigits(newDigits);

    // Auto-advance focus to next box
    if (cleanDigits && index < 3) {
      inputRefs[index + 1].current?.focus();
      setFocusedIndex(index + 1);
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace') {
      if (!otpDigits[index] && index > 0) {
        // Current box is empty, clear previous box and focus it
        const newDigits = [...otpDigits];
        newDigits[index - 1] = '';
        setOtpDigits(newDigits);
        inputRefs[index - 1].current?.focus();
        setFocusedIndex(index - 1);
      } else if (otpDigits[index]) {
        // Clear current box digit
        const newDigits = [...otpDigits];
        newDigits[index] = '';
        setOtpDigits(newDigits);
      }
    }
  };

  // STEP 2: Handle Verification via visitFlowService
  const triggerOtpVerification = async (codeToVerify?: string) => {
    if (verifyingOtp) return; // Prevent double taps

    // Check for offline network in non-mock mode
    if (!isMockModeActive() && isOffline) {
      setOtpError(t('arrival.networkOfflineError'));
      return;
    }

    const fullCode = (codeToVerify || otpDigits.join('')).trim();
    if (fullCode.length < VISIT_FLOW_CONFIG.otpLength) {
      setOtpError(
        language === 'hi'
          ? `कृपया पूरा ${VISIT_FLOW_CONFIG.otpLength}-अंकीय ओटीपी दर्ज करें (${fullCode.length}/${VISIT_FLOW_CONFIG.otpLength} दर्ज)।`
          : `Please enter all ${VISIT_FLOW_CONFIG.otpLength} digits of the OTP (${fullCode.length}/${VISIT_FLOW_CONFIG.otpLength} entered).`
      );
      return;
    }

    setVerifyingOtp(true);
    setOtpError('');

    try {
      // Call service solely (no OTP logic in component)
      const result = await visitFlowService.verifyOtp(visitId, fullCode, visit || undefined);
      tbiApi.verifyVisitOtp(visitId, fullCode, (visit?.volunteerId || 'u-vol-1')).catch(() => {});

      if (Platform.OS !== 'web') {
        try {
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } catch {}
      }

      setToastMsg(t('arrival.verifiedSuccess'));

      setTimeout(() => {
        setToastMsg('');
        onVerified(result.visit);
      }, 700);
    } catch (err: any) {
      const errMsg =
        err?.message ||
        (language === 'hi'
          ? 'अमान्य विज़िट कोड। कृपया वरिष्ठ नागरिक से पुष्टि करें।'
          : 'Incorrect visit code. Please check with the senior.');
      setOtpError(errMsg);

      if (Platform.OS !== 'web') {
        try {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        } catch {}
      }
    } finally {
      setVerifyingOtp(false);
    }
  };

  const insets = useSafeAreaInsets();
  const bottomPadding = insets.bottom + spacing.xl;

  const seniorName = visit?.seniorName || request?.seniorName || 'Asha Devi';
  const displaySeniorName = formatNameDisplay(seniorName, language);
  const exactAddress =
    visit?.exactAddress ||
    request?.exactAddress ||
    visit?.notes ||
    request?.location ||
    '14-B, Doctors Colony, Bapu Nagar, Jaipur';
  const displayAddress = formatLocationDisplay(exactAddress, language);

  const enteredCount = otpDigits.filter(Boolean).length;

  return (
    <View style={styles.container}>
      {/* Navigation Header */}
      <ScreenHeader
        title={language === 'hi' ? 'आगमन सत्यापन' : 'Verify Your Arrival'}
        onBack={onBack}
        alignTitle="center"
      />

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPadding }]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.stepContainer}>
          {/* Senior Address Card */}
          <Card style={styles.card}>
            <View style={styles.addressBox}>
              <Text style={styles.addressLabel}>{t('arrival.seniorAddressLabel')}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                <Ionicons name="home-outline" size={20} color={colors.primary} style={{ marginRight: 6 }} />
                <Text style={[styles.addressText, { fontSize: scaleFontSize(typography.sizes.titleSm, textScale), flex: 1 }]}>
                  {displayAddress}
                </Text>
              </View>
              <Text style={styles.seniorRecipientText}>
                {t('arrival.seniorRecipientLabel')}{' '}
                <Text style={styles.seniorNameBold}>{displaySeniorName}</Text>
              </Text>
            </View>

            <Text style={[styles.cardHeading, { fontSize: scaleFontSize(typography.sizes.titleSm, textScale) }]}>
              {language === 'hi' ? 'अपने आगमन का सत्यापन करें' : 'Verify Your Arrival'}
            </Text>
            <Text style={[styles.stepSubtitle, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
              {language === 'hi'
                ? 'वरिष्ठ नागरिक या परिवार के सदस्य से उनकी स्क्रीन पर दिख रहा 4-अंकीय कोड पूछें।'
                : 'Enter the 4-digit check-in OTP provided by the senior citizen.'}
            </Text>

            {/* 4 Large Digit Boxes with Teal Focus Indicators */}
            <View style={styles.digitsRow}>
              {otpDigits.map((digit, idx) => {
                const isFocused = focusedIndex === idx;
                const isFilled = !!digit;
                const hasError = !!otpError;

                return (
                  <View key={idx} style={styles.digitBoxWrapper}>
                    <TextInput
                      ref={inputRefs[idx]}
                      value={digit}
                      onChangeText={(text) => handleOtpChange(text, idx)}
                      onKeyPress={(e) => handleKeyPress(e, idx)}
                      onFocus={() => {
                        setFocusedIndex(idx);
                        if (otpError) setOtpError('');
                      }}
                      onBlur={() => setFocusedIndex((prev) => (prev === idx ? null : prev))}
                      keyboardType="number-pad"
                      maxLength={4}
                      editable={!verifyingOtp}
                      selectTextOnFocus
                      maxFontSizeMultiplier={1.2}
                      style={[
                        styles.digitBox,
                        isFocused && styles.digitBoxFocused,
                        isFilled && !isFocused && styles.digitBoxFilled,
                        hasError && styles.digitBoxError,
                        { fontSize: scaleFontSize(26, textScale) },
                      ]}
                      accessible={true}
                      accessibilityRole="none"
                      accessibilityLabel={`${language === 'hi' ? 'अंक' : 'Digit'} ${idx + 1}`}
                      accessibilityHint={language === 'hi' ? '4-अंकीय विज़िट चेक-इन कोड का अंक' : 'Digit of 4-digit visit check-in code'}
                    />
                    {isFocused && <View style={styles.digitActiveAccent} />}
                  </View>
                );
              })}
            </View>

            {/* Incomplete / Ready Code Status Indicator */}
            <View style={styles.codeStatusContainer}>
              {enteredCount === 4 ? (
                <View style={styles.statusBadgeComplete}>
                  <Ionicons name="checkmark-circle" size={16} color={colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.statusTextComplete}>
                    {language === 'hi' ? '4/4 अंक दर्ज • सत्यापन हेतु तैयार' : '4/4 digits entered • Ready to verify'}
                  </Text>
                </View>
              ) : (
                <View style={styles.statusBadgeIncomplete}>
                  <Ionicons name="keypad-outline" size={15} color={colors.textSecondary} style={{ marginRight: 6 }} />
                  <Text style={styles.statusTextIncomplete}>
                    {language === 'hi'
                      ? `${enteredCount}/4 अंक दर्ज • वरिष्ठ नागरिक से कोड पूछें`
                      : `${enteredCount}/4 digits entered • Ask senior for code`}
                  </Text>
                </View>
              )}
            </View>

            {/* Error Message */}
            {!!otpError && (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle" size={18} color={colors.danger} style={{ marginRight: 6 }} />
                <Text style={styles.errorBannerText}>{otpError}</Text>
              </View>
            )}

            {/* Demo Assistance Helper Banner */}
            <View style={styles.demoHelperRow}>
              <View style={styles.demoHelperPill}>
                <Ionicons name="information-circle-outline" size={14} color={colors.primary} style={{ marginRight: 4 }} />
                <Text style={styles.demoHelperText}>
                  {language === 'hi' ? `सक्रिय कोड: ${activeMockOtp}` : `Active Demo Code: ${activeMockOtp}`}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  const digits = activeMockOtp.split('').slice(0, 4);
                  setOtpDigits(digits);
                  setOtpError('');
                  if (Platform.OS !== 'web') {
                    try { Haptics.selectionAsync(); } catch {}
                  }
                }}
                style={styles.demoAutofillBtn}
                accessibilityRole="button"
                accessibilityLabel="Autofill demo code">
                <Text style={styles.demoAutofillText}>
                  {language === 'hi' ? 'स्वतः भरें' : 'Autofill'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Submit Verification Button (Minimum 56dp Touch Target, Protected Against Double Taps) */}
            <Button
              title={language === 'hi' ? 'ओटीपी सत्यापित करें और विज़िट शुरू करें' : 'Verify OTP & Start Visit'}
              variant="primary"
              loading={verifyingOtp}
              disabled={verifyingOtp}
              onPress={() => triggerOtpVerification()}
              style={styles.primaryButton}
              accessibilityLabel={language === 'hi' ? 'ओटीपी सत्यापित करें और विज़िट शुरू करें' : 'Verify OTP & Start Visit'}
            />
          </Card>
        </View>
      </ScrollView>

      <Toast visible={!!toastMsg} message={toastMsg} type="success" />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  backBtn: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    minHeight: 56,
    minWidth: 56,
    justifyContent: 'center',
  },
  backText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  headerTitle: {
    fontWeight: '800',
    color: colors.textPrimary,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  stepPill: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radii.full,
    backgroundColor: colors.cardBorder,
  },
  stepPillActive: {
    backgroundColor: colors.primary,
  },
  stepPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  stepPillTextActive: {
    color: colors.textInverse,
  },
  stepDivider: {
    width: 20,
    height: 2,
    backgroundColor: colors.cardBorder,
    marginHorizontal: spacing.xs,
  },
  stepContainer: {
    width: '100%',
  },
  card: {
    padding: spacing.lg,
    borderRadius: radii.lg,
    ...shadows.sm,
  },
  cardHeading: {
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  stepSubtitle: {
    color: colors.textSecondary,
    marginBottom: spacing.md,
    lineHeight: 20,
  },
  addressBox: {
    backgroundColor: colors.primaryLight,
    padding: spacing.md,
    borderRadius: radii.md,
    marginBottom: spacing.md,
  },
  addressLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  addressText: {
    fontWeight: '800',
    color: colors.textPrimary,
    lineHeight: 24,
    marginBottom: spacing.xs,
  },
  seniorRecipientText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  seniorNameBold: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  referenceBadgeWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    padding: spacing.sm,
    borderRadius: radii.sm,
    marginBottom: spacing.lg,
  },
  referenceBadgeLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  referenceBadge: {
    backgroundColor: colors.primarySubtle,
    borderWidth: 1,
    borderColor: colors.primary,
    paddingVertical: 4,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.xs,
  },
  referenceBadgeText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primary,
  },
  inputSection: {
    marginBottom: spacing.lg,
  },
  inputLabel: {
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  textInput: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    color: colors.textPrimary,
    fontWeight: '700',
    minHeight: 56,
  },
  textInputError: {
    borderColor: colors.danger,
    backgroundColor: '#FFF8F8',
  },
  mockOtpBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: radii.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  mockOtpIcon: {
    fontSize: 16,
    marginRight: spacing.xs,
  },
  mockOtpText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primary,
  },
  digitsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  digitBoxWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitBox: {
    width: 58,
    height: 66,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    borderRadius: 14,
    backgroundColor: colors.surfaceWarm,
    textAlign: 'center',
    fontWeight: '800',
    color: colors.textPrimary,
  },
  digitBoxFocused: {
    borderColor: colors.primary,
    borderWidth: 2,
    backgroundColor: colors.primarySubtle,
    ...shadows.sm,
  },
  digitBoxFilled: {
    borderColor: colors.primaryDark,
    backgroundColor: colors.surface,
    color: colors.primaryDark,
  },
  digitBoxError: {
    borderColor: colors.danger,
    borderWidth: 2,
    backgroundColor: '#FFF5F5',
  },
  digitActiveAccent: {
    position: 'absolute',
    bottom: 6,
    width: 24,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.primary,
  },
  codeStatusContainer: {
    marginVertical: spacing.xs,
    alignItems: 'center',
  },
  statusBadgeComplete: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primarySubtle,
    borderWidth: 1,
    borderColor: colors.primaryLight,
    paddingVertical: 5,
    paddingHorizontal: spacing.md,
    borderRadius: radii.full,
  },
  statusTextComplete: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  statusBadgeIncomplete: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceWarm,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 5,
    paddingHorizontal: spacing.md,
    borderRadius: radii.full,
  },
  statusTextIncomplete: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  demoHelperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceWarm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingVertical: 6,
    paddingHorizontal: spacing.md,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  demoHelperPill: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  demoHelperText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  demoAutofillBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 4,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.xs,
  },
  demoAutofillText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textInverse,
  },
  expiryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  countdownText: {
    fontWeight: '700',
    color: colors.primary,
  },
  countdownExpiredText: {
    color: colors.danger,
  },
  resendBtn: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    minHeight: 56,
    justifyContent: 'center',
  },
  resendBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primary,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFEBEE',
    borderWidth: 1,
    borderColor: '#FFCDD2',
    padding: spacing.sm,
    borderRadius: radii.sm,
    marginBottom: spacing.md,
  },
  errorBannerLocked: {
    backgroundColor: '#FBE9E7',
    borderColor: '#FFAB91',
  },
  errorBannerIcon: {
    fontSize: 16,
    marginRight: spacing.xs,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 13,
    color: colors.danger,
    fontWeight: '600',
    lineHeight: 18,
  },
  offlineNotice: {
    backgroundColor: '#FFF3E0',
    padding: spacing.sm,
    borderRadius: radii.sm,
    marginBottom: spacing.md,
  },
  offlineNoticeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.warning,
  },
  primaryButton: {
    minHeight: 56,
    marginTop: spacing.xs,
  },
  backToAddressBtn: {
    alignItems: 'center',
    marginTop: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 56,
    justifyContent: 'center',
  },
  backToAddressText: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '700',
  },
});
