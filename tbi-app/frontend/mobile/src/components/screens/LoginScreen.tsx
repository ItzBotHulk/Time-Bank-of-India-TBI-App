import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Platform,
  Image,
  TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors, radii, spacing, typography, scaleFontSize } from '../../theme';
import { fontNames } from '../../theme/fonts';
import { useTranslation } from '../../i18n';
import { useAppStore } from '../../store';
import { UserRole, User } from '../../types';
import { Button } from '../Button';
import { TextField } from '../TextField';
import { LanguageToggle } from '../LanguageToggle';
import { Toast } from '../Toast';
import { Screen } from '../Screen';
import { tbiApi } from '../../services/tbiApi';

export interface LoginScreenProps {
  onLoginSuccess: () => void;
  onNavigateToRegister?: () => void;
}

type LoginTab = 'otp' | 'pin';

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLoginSuccess,
  onNavigateToRegister,
}) => {
  const insets = useSafeAreaInsets();
  const { t, language } = useTranslation();
  const isHindi = language === 'hi';

  const setCurrentUser = useAppStore((state) => state.setCurrentUser);
  const setCurrentRole = useAppStore((state) => state.setCurrentRole);
  const textScale = useAppStore((state) => state.textScale);

  const [activeTab, setActiveTab] = useState<LoginTab>('otp');
  const [phone, setPhone] = useState('9833344556');
  const [phoneError, setPhoneError] = useState('');

  // Quick PIN state
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [pinError, setPinError] = useState('');
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [lockoutRemaining, setLockoutRemaining] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [showDemoAccounts, setShowDemoAccounts] = useState(false);

  // OTP state
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState('');

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const pinInputRef = useRef<any>(null);
  const otpInputRef = useRef<any>(null);

  // Lockout countdown timer
  useEffect(() => {
    if (!lockedUntil) {
      setLockoutRemaining('');
      return;
    }

    const updateCountdown = () => {
      const remainingMs = lockedUntil - Date.now();
      if (remainingMs <= 0) {
        setLockedUntil(null);
        setLockoutRemaining('');
        setPinError('');
      } else {
        const totalSeconds = Math.ceil(remainingMs / 1000);
        const mins = Math.floor(totalSeconds / 60);
        const secs = totalSeconds % 60;
        setLockoutRemaining(`${mins}:${secs < 10 ? '0' : ''}${secs}`);
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [lockedUntil]);

  const validatePhone = (value: string): boolean => {
    const clean = value.replace(/\D/g, '');
    if (!clean) {
      setPhoneError(isHindi ? 'कृपया 10-अंकीय मोबाइल नंबर दर्ज करें' : 'Please enter a 10-digit mobile number');
      return false;
    }
    if (clean.length < 10) {
      setPhoneError(isHindi ? 'मोबाइल नंबर 10 अंकों का होना चाहिए' : 'Phone number must be 10 digits');
      return false;
    }
    setPhoneError('');
    return true;
  };

  const handleSendOtp = async () => {
    if (!validatePhone(phone)) return;
    setLoading(true);
    setOtpError('');
    try {
      try { await Haptics.selectionAsync(); } catch {}
      // Format phone with +91
      const cleanPhone = phone.startsWith('+91') ? phone : `+91 ${phone.replace(/\D/g, '')}`;
      await tbiApi.sendOtp(cleanPhone);
      setOtpSent(true);
      setToastMessage(isHindi ? 'डेमो OTP भेजा गया: 1234' : 'Demo OTP sent: 1234');
    } catch (err: any) {
      setOtpError(err.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (otpCode.length < 4) {
      setOtpError(isHindi ? 'कृपया 4-अंकीय OTP दर्ज करें' : 'Please enter 4-digit OTP');
      return;
    }
    setLoading(true);
    setOtpError('');
    try {
      try { await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch {}
      const cleanPhone = phone.startsWith('+91') ? phone : `+91 ${phone.replace(/\D/g, '')}`;
      const res = await tbiApi.verifyOtp(cleanPhone, otpCode);
      if (res && res.user) {
        setCurrentUser(res.user);
        const roleToSet = res.user.activeRole || res.user.role || 'volunteer';
        setCurrentRole(roleToSet);
        onLoginSuccess();
      }
    } catch (err: any) {
      setOtpError(err.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginWithPin = async () => {
    if (!validatePhone(phone)) return;
    if (pin.length !== 4) {
      setPinError(isHindi ? 'कृपया 4-अंकीय पिन दर्ज करें' : 'Please enter 4-digit PIN');
      return;
    }

    if (lockedUntil && lockedUntil > Date.now()) {
      return;
    }

    setLoading(true);
    setPinError('');
    try {
      try { await Haptics.selectionAsync(); } catch {}
      const cleanPhone = phone.startsWith('+91') ? phone : `+91 ${phone.replace(/\D/g, '')}`;
      // Never log the PIN!
      const res = await tbiApi.loginWithPin(cleanPhone, pin);
      if (res && res.user) {
        setCurrentUser(res.user);
        const roleToSet = res.user.activeRole || res.user.role || 'volunteer';
        setCurrentRole(roleToSet);
        onLoginSuccess();
      }
    } catch (err: any) {
      if (err.code === 'PIN_LOCKED' || err.lockedUntil) {
        const lockTime = err.lockedUntil || (Date.now() + 15 * 60 * 1000);
        setLockedUntil(lockTime);
        setPinError(
          t('login.pinLockoutCountdown', { time: lockoutRemaining || '15:00' })
        );
      } else {
        // Generic error message without revealing if phone or PIN was wrong
        setPinError(t('login.pinGenericError') || 'Incorrect PIN or phone number not found');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPin = () => {
    setActiveTab('otp');
    setPin('');
    setPinError('');
    setToastMessage(isHindi ? 'OTP मोड पर स्विच किया गया' : 'Switched to Phone OTP mode');
  };

  const handleQuickDemoSelect = (pPhone: string, pRole: UserRole, pName: string, pPin?: string) => {
    setPhone(pPhone);
    setPinError('');
    setOtpError('');
    if (pPin) {
      setActiveTab('pin');
      setPin(pPin);
      setToastMessage(
        isHindi
          ? `${pName} (${pRole}) का विवरण और पिन भरा गया`
          : `Filled details for ${pName} (${pRole})`
      );
    } else {
      setActiveTab('otp');
      setToastMessage(
        isHindi
          ? `${pName} (${pRole}) का नंबर भरा गया`
          : `Filled phone for ${pName} (${pRole})`
      );
    }
  };

  return (
    <Screen
      backgroundColor={colors.background}
      contentContainerStyle={[
        styles.container,
        { paddingTop: insets.top + spacing.xs },
      ]}
    >
      {/* Top Utility Bar: Language Toggle */}
      <View style={styles.topBar}>
        <View style={{ flex: 1 }} />
        <LanguageToggle />
      </View>

      {/* Official TBI Trust Logo Header */}
      <View style={styles.logoSection}>
        <Image
          source={require('../../../assets/brand/tbi_trust_logo.png')}
          style={styles.officialLogo}
          resizeMode="contain"
          accessible={true}
          accessibilityRole="image"
          accessibilityLabel="Time Bank of India Trust (REGD) Official Logo"
        />
        <Text style={styles.trustSubtitle}>
          {isHindi ? 'पंजीकृत चैरिटेबल ट्रस्ट' : 'Registered Charitable Trust'}
        </Text>
      </View>

      {/* Title & Subtitle */}
      <View style={styles.titleSection}>
        <Text
          style={[styles.welcomeTitle, isHindi && styles.hindiTitle]}
          maxFontSizeMultiplier={1.3}
        >
          {isHindi ? 'पुनः स्वागत है' : 'Welcome Back'}
        </Text>
        <Text
          style={[styles.welcomeSubtitle, isHindi && styles.hindiSubtitle]}
          maxFontSizeMultiplier={1.2}
        >
          {isHindi ? 'जारी रखने के लिए साइन इन करें' : 'Sign in to continue to Time Bank of India'}
        </Text>
      </View>

      {/* Main Login Card */}
      <View style={styles.formCard}>
        {/* Segmented Control: Phone OTP | Quick PIN */}
        <View style={styles.segmentedControl}>
          <TouchableOpacity
            style={[styles.segmentBtn, activeTab === 'otp' && styles.segmentBtnActive]}
            onPress={() => {
              setActiveTab('otp');
              setPinError('');
            }}
            accessibilityRole="button"
            accessibilityLabel={t('login.phoneOtpTab')}
            activeOpacity={0.8}
          >
            <Ionicons
              name="chatbox-ellipses-outline"
              size={16}
              color={activeTab === 'otp' ? colors.primary : colors.textSecondary}
              style={{ marginRight: 6 }}
            />
            <Text
              style={[
                styles.segmentText,
                activeTab === 'otp' && styles.segmentTextActive,
                isHindi && styles.hindiText,
              ]}
            >
              {t('login.phoneOtpTab')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.segmentBtn, activeTab === 'pin' && styles.segmentBtnActive]}
            onPress={() => {
              setActiveTab('pin');
              setOtpError('');
            }}
            accessibilityRole="button"
            accessibilityLabel={t('login.quickPinTab')}
            activeOpacity={0.8}
          >
            <Ionicons
              name="keypad-outline"
              size={16}
              color={activeTab === 'pin' ? colors.primary : colors.textSecondary}
              style={{ marginRight: 6 }}
            />
            <Text
              style={[
                styles.segmentText,
                activeTab === 'pin' && styles.segmentTextActive,
                isHindi && styles.hindiText,
              ]}
            >
              {t('login.quickPinTab')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Common Mobile Number Input */}
        <TextField
          label={t('login.phoneLabel')}
          placeholder={t('login.phonePlaceholder')}
          leadingIcon="call-outline"
          value={phone}
          onChangeText={(text) => {
            setPhone(text);
            if (phoneError) setPhoneError('');
          }}
          error={phoneError}
          keyboardType="phone-pad"
          isHindi={isHindi}
        />

        {/* TAB 1: PHONE OTP MODE */}
        {activeTab === 'otp' && (
          <View style={styles.tabContent}>
            {!otpSent ? (
              <Button
                title={t('login.sendOtp')}
                onPress={handleSendOtp}
                loading={loading}
                variant="primary"
                style={styles.actionBtn}
              />
            ) : (
              <View style={styles.otpSection}>
                <Text style={[styles.codeLabel, isHindi && styles.hindiText]}>
                  {t('login.enterOtp')}
                </Text>

                {/* 4-Box Visual Code Input */}
                <TouchableOpacity
                  style={styles.boxesRow}
                  activeOpacity={1}
                  onPress={() => otpInputRef.current?.focus()}
                >
                  {[0, 1, 2, 3].map((idx) => {
                    const digit = otpCode[idx] || '';
                    const isFocused = otpCode.length === idx;
                    return (
                      <View
                        key={idx}
                        style={[
                          styles.codeBox,
                          isFocused && styles.codeBoxFocused,
                          digit ? styles.codeBoxFilled : null,
                        ]}
                      >
                        <Text style={styles.codeDigit}>{digit}</Text>
                      </View>
                    );
                  })}
                </TouchableOpacity>

                {/* Hidden native input */}
                <TextInput
                  ref={otpInputRef}
                  value={otpCode}
                  onChangeText={(text) => {
                    const clean = text.replace(/\D/g, '').slice(0, 4);
                    setOtpCode(clean);
                    if (otpError) setOtpError('');
                  }}
                  keyboardType="number-pad"
                  maxLength={4}
                  style={styles.hiddenInput}
                  autoFocus={true}
                />

                {otpError ? <Text style={styles.errorText}>{otpError}</Text> : null}

                {/* Autofill Demo Pill */}
                <TouchableOpacity
                  onPress={() => {
                    setOtpCode('1234');
                    setOtpError('');
                  }}
                  style={styles.demoPill}
                  accessibilityRole="button"
                  accessibilityLabel="Autofill demo OTP"
                >
                  <Ionicons name="flash-outline" size={14} color={colors.primary} />
                  <Text style={[styles.demoPillText, isHindi && styles.hindiText]}>
                    {t('login.autofillOtp')}
                  </Text>
                </TouchableOpacity>

                <Button
                  title={t('login.verifyOtp')}
                  onPress={handleVerifyOtp}
                  loading={loading}
                  variant="primary"
                  style={styles.actionBtn}
                />
              </View>
            )}
          </View>
        )}

        {/* TAB 2: QUICK PIN MODE */}
        {activeTab === 'pin' && (
          <View style={styles.tabContent}>
            <View style={styles.pinHeaderRow}>
              <Text style={[styles.codeLabel, isHindi && styles.hindiText]}>
                {t('login.enter4DigitPin')}
              </Text>
              <TouchableOpacity
                onPress={() => setShowPin(!showPin)}
                style={styles.showPinBtn}
                accessibilityRole="button"
                accessibilityLabel={showPin ? 'Hide PIN' : 'Show PIN'}
              >
                <Ionicons
                  name={showPin ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color={colors.primary}
                />
                <Text style={[styles.showPinText, isHindi && styles.hindiText]}>
                  {showPin ? (isHindi ? 'छिपाएं' : 'Hide') : (isHindi ? 'दिखाएं' : 'Show')}
                </Text>
              </TouchableOpacity>
            </View>

            {/* 4-Box Visual PIN Input */}
            <TouchableOpacity
              style={styles.boxesRow}
              activeOpacity={1}
              onPress={() => pinInputRef.current?.focus()}
            >
              {[0, 1, 2, 3].map((idx) => {
                const char = pin[idx] || '';
                const isFocused = pin.length === idx;
                return (
                  <View
                    key={idx}
                    style={[
                      styles.codeBox,
                      isFocused && styles.codeBoxFocused,
                      char ? styles.codeBoxFilled : null,
                      lockedUntil ? styles.codeBoxLocked : null,
                    ]}
                  >
                    <Text style={styles.codeDigit}>
                      {char ? (showPin ? char : '•') : ''}
                    </Text>
                  </View>
                );
              })}
            </TouchableOpacity>

            {/* Hidden native input */}
            <TextInput
              ref={pinInputRef}
              value={pin}
              onChangeText={(text) => {
                const clean = text.replace(/\D/g, '').slice(0, 4);
                setPin(clean);
                if (pinError) setPinError('');
              }}
              keyboardType="number-pad"
              maxLength={4}
              editable={!lockedUntil}
              style={styles.hiddenInput}
            />

            {/* Error or Lockout Countdown Banner */}
            {lockedUntil ? (
              <View style={styles.lockoutBanner}>
                <Ionicons name="time-outline" size={18} color={colors.danger} />
                <Text style={[styles.lockoutText, isHindi && styles.hindiText]}>
                  {t('login.pinLockoutCountdown', { time: lockoutRemaining || '15:00' })}
                </Text>
              </View>
            ) : pinError ? (
              <Text style={styles.errorText}>{pinError}</Text>
            ) : null}

            {/* Forgot PIN? Use OTP Link */}
            <TouchableOpacity
              onPress={handleForgotPin}
              style={styles.forgotPinBtn}
              accessibilityRole="button"
              accessibilityLabel={t('login.forgotPinLink')}
            >
              <Text style={[styles.forgotPinText, isHindi && styles.hindiText]}>
                {t('login.forgotPinLink')}
              </Text>
            </TouchableOpacity>

            {/* Sign In with PIN Button */}
            <Button
              title={t('login.signInWithPin')}
              onPress={handleLoginWithPin}
              loading={loading}
              disabled={!!lockedUntil || pin.length !== 4}
              variant="primary"
              style={styles.actionBtn}
            />
          </View>
        )}
      </View>

      {/* Seed Testing Quick Switch */}
      <View style={styles.seedSection}>
        <TouchableOpacity
          style={styles.demoAccountsToggle}
          onPress={() => setShowDemoAccounts((prev) => !prev)}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={isHindi ? 'डेमो टेस्ट खाते' : 'Demo Test Accounts'}
          activeOpacity={0.75}
        >
          <Ionicons name="sparkles-outline" size={13} color={colors.textSecondary} />
          <Text style={[styles.seedLabel, isHindi && styles.hindiText]}>
            {isHindi ? 'डेमो टेस्ट खाते' : 'Demo Test Accounts'}
          </Text>
          <Ionicons
            name={showDemoAccounts ? 'chevron-up' : 'chevron-down'}
            size={13}
            color={colors.textMuted}
          />
        </TouchableOpacity>

        {showDemoAccounts && (
          <View style={styles.seedButtonsRow}>
            <TouchableOpacity
              style={styles.seedBtn}
              onPress={() => handleQuickDemoSelect('9833344556', 'senior', 'Kailash Chand', '1234')}
              accessibilityRole="button"
            >
              <Text style={styles.seedBtnTitle}>Kailash (Dual Role)</Text>
              <Text style={styles.seedBtnSub}>PIN: 1234</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.seedBtn}
              onPress={() => handleQuickDemoSelect('9876543210', 'volunteer', 'Riya Sharma')}
              accessibilityRole="button"
            >
              <Text style={styles.seedBtnTitle}>Riya (Volunteer)</Text>
              <Text style={styles.seedBtnSub}>OTP Login</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.seedBtn}
              onPress={() => handleQuickDemoSelect('9822233445', 'senior', 'Asha Devi')}
              accessibilityRole="button"
            >
              <Text style={styles.seedBtnTitle}>Asha (Senior)</Text>
              <Text style={styles.seedBtnSub}>OTP Login</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Footer: Sign Up */}
      <View style={styles.footerSection}>
        <Text style={[styles.footerText, isHindi && styles.hindiText]}>
          {t('login.noAccount')}{' '}
        </Text>
        <TouchableOpacity
          onPress={() => {
            if (onNavigateToRegister) {
              onNavigateToRegister();
            } else {
              setToastMessage(isHindi ? 'साइन अप फॉर्म खुल रहा है...' : 'Opening registration...');
            }
          }}
          accessibilityRole="button"
          accessibilityLabel="Sign up for a new account"
        >
          <Text style={[styles.signUpLink, isHindi && styles.hindiSignUpLink]}>
            {t('login.signUpLink')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Toast Feedback */}
      {toastMessage && (
        <Toast message={toastMessage} onHide={() => setToastMessage(null)} />
      )}
    </Screen>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl,
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginBottom: spacing.xs,
  },
  logoSection: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  officialLogo: {
    width: 104,
    height: 104,
  },
  trustSubtitle: {
    fontFamily: fontNames.sansSemiBold,
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: 6,
  },
  titleSection: {
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  welcomeTitle: {
    fontFamily: fontNames.sansBold,
    fontSize: 24,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  hindiTitle: {
    fontFamily: fontNames.devanagariBold,
    fontSize: 26,
    lineHeight: 34,
  },
  welcomeSubtitle: {
    fontFamily: fontNames.sansRegular,
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  hindiSubtitle: {
    fontFamily: fontNames.devanagariRegular,
    fontSize: 14,
    lineHeight: 22,
  },
  formCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
    marginBottom: spacing.md,
  },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceWarm,
    borderRadius: radii.control,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: radii.sm,
  },
  segmentBtnActive: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primary,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  segmentText: {
    fontFamily: fontNames.sansMedium,
    fontSize: 13,
    color: colors.textSecondary,
  },
  segmentTextActive: {
    fontFamily: fontNames.sansBold,
    color: colors.primary,
    fontWeight: '700',
  },
  tabContent: {
    marginTop: spacing.xs,
  },
  otpSection: {
    marginTop: spacing.xs,
  },
  codeLabel: {
    fontFamily: fontNames.sansSemiBold,
    fontSize: 13,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  pinHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  showPinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  showPinText: {
    fontFamily: fontNames.sansMedium,
    fontSize: 12,
    color: colors.primary,
  },
  boxesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: spacing.sm,
    gap: 10,
  },
  codeBox: {
    flex: 1,
    height: 54,
    borderRadius: radii.control,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeBoxFocused: {
    borderColor: colors.primary,
    backgroundColor: '#FFFFFF',
  },
  codeBoxFilled: {
    borderColor: colors.primary,
    backgroundColor: '#FFFFFF',
  },
  codeBoxLocked: {
    borderColor: colors.danger,
    backgroundColor: '#FEF2F2',
  },
  codeDigit: {
    fontFamily: fontNames.sansBold,
    fontSize: 22,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  hiddenInput: {
    position: 'absolute',
    opacity: 0,
    width: 1,
    height: 1,
  },
  errorText: {
    fontFamily: fontNames.sansMedium,
    fontSize: 12,
    color: colors.danger,
    marginBottom: spacing.xs,
  },
  lockoutBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: radii.sm,
    padding: spacing.sm,
    gap: 8,
    marginBottom: spacing.sm,
  },
  lockoutText: {
    fontFamily: fontNames.sansMedium,
    fontSize: 12,
    color: colors.danger,
    flex: 1,
  },
  forgotPinBtn: {
    alignSelf: 'flex-end',
    marginBottom: spacing.md,
    marginTop: 2,
  },
  forgotPinText: {
    fontFamily: fontNames.sansSemiBold,
    fontSize: 13,
    color: colors.primary,
  },
  demoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.round,
    gap: 4,
    marginBottom: spacing.md,
  },
  demoPillText: {
    fontFamily: fontNames.sansMedium,
    fontSize: 12,
    color: colors.primary,
  },
  actionBtn: {
    height: 52,
    marginTop: spacing.xs,
  },
  seedSection: {
    marginBottom: spacing.md,
  },
  demoAccountsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    alignSelf: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceWarm,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
  },
  seedLabel: {
    fontFamily: fontNames.sansSemiBold,
    fontSize: 11,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  seedButtonsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  seedBtn: {
    flex: 1,
    padding: 8,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  seedBtnTitle: {
    fontFamily: fontNames.sansSemiBold,
    fontSize: 11,
    color: colors.textPrimary,
  },
  seedBtnSub: {
    fontFamily: fontNames.sansRegular,
    fontSize: 10,
    color: colors.primary,
    marginTop: 2,
  },
  footerSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  footerText: {
    fontFamily: fontNames.sansRegular,
    fontSize: 14,
    color: colors.textSecondary,
  },
  signUpLink: {
    fontFamily: fontNames.sansBold,
    fontSize: 14,
    color: colors.primary,
  },
  hindiSignUpLink: {
    fontFamily: fontNames.devanagariBold,
    fontSize: 14,
  },
  hindiText: {
    fontFamily: fontNames.devanagariMedium,
  },
});
