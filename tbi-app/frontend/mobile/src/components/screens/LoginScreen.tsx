import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Platform,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { colors, radii, spacing, typography } from '../../theme';
import { fontNames } from '../../theme/fonts';
import { useTranslation } from '../../i18n';
import { useAppStore } from '../../store';
import { UserRole } from '../../types';
import { Button } from '../Button';
import { TextField } from '../TextField';
import { TbiLogo } from '../TbiLogo';
import { LanguageToggle } from '../LanguageToggle';
import { Toast } from '../Toast';
import { Screen } from '../Screen';

export interface LoginScreenProps {
  onLoginSuccess: () => void;
  onNavigateToRegister?: () => void;
}

const GoogleIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 48 48">
    <Path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
    />
    <Path
      fill="#4285F4"
      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
    />
    <Path
      fill="#FBBC05"
      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.79l7.97-6.2z"
    />
    <Path
      fill="#34A853"
      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
    />
  </Svg>
);

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLoginSuccess,
  onNavigateToRegister,
}) => {
  const insets = useSafeAreaInsets();
  const { t, language } = useTranslation();
  const isHindi = language === 'hi';

  const setCurrentUser = useAppStore((state) => state.setCurrentUser);
  const setCurrentRole = useAppStore((state) => state.setCurrentRole);

  const [identifier, setIdentifier] = useState('9876543210');
  const [password, setPassword] = useState('password123');
  const [selectedRole, setSelectedRole] = useState<UserRole>('volunteer');
  const [loading, setLoading] = useState(false);
  const [identifierError, setIdentifierError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const handleLogin = async () => {
    let hasError = false;
    setIdentifierError('');
    setPasswordError('');

    if (!identifier.trim()) {
      setIdentifierError(isHindi ? 'कृपया मोबाइल नंबर या ईमेल दर्ज करें' : 'Please enter mobile number or email');
      hasError = true;
    } else if (identifier.length < 5) {
      setIdentifierError(isHindi ? 'मान्य 10-अंकीय नंबर दर्ज करें' : 'Enter a valid identifier');
      hasError = true;
    }

    if (!password) {
      setPasswordError(isHindi ? 'कृपया अपना पासवर्ड दर्ज करें' : 'Please enter your password');
      hasError = true;
    }

    if (hasError) return;

    setLoading(true);
    try {
      Haptics.selectionAsync();
    } catch {
      // Haptics optional
    }

    // Set demo user state
    setTimeout(() => {
      const user = {
        id: selectedRole === 'senior' ? 'u-sen-1' : selectedRole === 'family' ? 'u-fam-1' : 'u-vol-1',
        name: selectedRole === 'senior' ? 'Asha Devi' : selectedRole === 'family' ? 'Vikram Devi' : 'Riya Sharma',
        phone: '+91 98765 43210',
        role: selectedRole,
        language: language,
        unitId: 'unit-jaipur-1',
        status: 'active' as const,
        emergencyContacts: [
          { name: 'Sanjay Sharma', phone: '+91 98765 00001', relation: 'Family' },
        ],
      };

      setCurrentUser(user);
      setCurrentRole(selectedRole);
      setLoading(false);
      onLoginSuccess();
    }, 400);
  };

  const handleDemoSignIn = (methodName: string) => {
    setToastMessage(isHindi ? `डेमो साइन इन (${methodName})` : `Demo sign-in (${methodName})`);
    try {
      Haptics.selectionAsync();
    } catch {
      // Haptics optional
    }

    setTimeout(() => {
      const user = {
        id: selectedRole === 'senior' ? 'u-sen-1' : selectedRole === 'family' ? 'u-fam-1' : 'u-vol-1',
        name: selectedRole === 'senior' ? 'Asha Devi' : selectedRole === 'family' ? 'Vikram Devi' : 'Riya Sharma',
        phone: '+91 98765 43210',
        role: selectedRole,
        language: language,
        unitId: 'unit-jaipur-1',
        status: 'active' as const,
        emergencyContacts: [
          { name: 'Sanjay Sharma', phone: '+91 98765 00001', relation: 'Family' },
        ],
      };
      setCurrentUser(user);
      setCurrentRole(selectedRole);
      onLoginSuccess();
    }, 700);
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
          {isHindi ? 'पंजीकृत चैरिटेबल ट्रस्ट (REGD)' : 'Registered Charitable Trust (REGD)'}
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
          {isHindi ? 'जारी रखने के लिए अपने खाते में साइन इन करें' : 'Sign in to continue to Time Bank of India'}
        </Text>
      </View>

      {/* Role Selection Tabs for Demo Experience */}
      <View style={styles.roleTabsWrap}>
        <Text style={styles.roleTabsLabel}>
          {isHindi ? 'भूमिका चुनें (Demo Role)' : 'Demo Active Role:'}
        </Text>
        <View style={styles.roleTabs}>
          {(['volunteer', 'senior', 'family'] as UserRole[]).map((role) => {
            const isSelected = selectedRole === role;
            const label =
              role === 'volunteer'
                ? isHindi ? 'स्वयंसेवक' : 'Volunteer'
                : role === 'senior'
                ? isHindi ? 'वरिष्ठ नागरिक' : 'Senior'
                : isHindi ? 'परिवार' : 'Family';

            return (
              <TouchableOpacity
                key={role}
                onPress={() => setSelectedRole(role)}
                style={[styles.roleTab, isSelected && styles.roleTabSelected]}
                accessibilityRole="button"
                accessibilityLabel={`Select ${label} demo role`}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.roleTabText,
                    isSelected ? styles.roleTabTextSelected : styles.roleTabTextUnselected,
                    isHindi && styles.hindiTabText,
                  ]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Main Login Form Card */}
      <View style={styles.formCard}>
        {/* Identifier Field */}
        <TextField
          label={isHindi ? 'मोबाइल नंबर या ईमेल' : 'Mobile number or email'}
          placeholder={isHindi ? '10-अंकीय मोबाइल नंबर' : 'e.g. 9876543210'}
          leadingIcon="call-outline"
          value={identifier}
          onChangeText={(text) => {
            setIdentifier(text);
            if (identifierError) setIdentifierError('');
          }}
          error={identifierError}
          keyboardType="email-address"
          autoCapitalize="none"
          isHindi={isHindi}
        />

        {/* Password Field */}
        <TextField
          label={isHindi ? 'पासवर्ड' : 'Password'}
          placeholder="••••••••"
          leadingIcon="lock-closed-outline"
          isPassword={true}
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            if (passwordError) setPasswordError('');
          }}
          error={passwordError}
          isHindi={isHindi}
        />

        {/* Forgot Password Link */}
        <TouchableOpacity
          onPress={() => setToastMessage(isHindi ? 'पासवर्ड रीसेट लिंक भेजा गया (Demo)' : 'Password reset link sent (Demo)')}
          style={styles.forgotPassBtn}
          accessibilityRole="button"
          accessibilityLabel={isHindi ? 'पासवर्ड भूल गए?' : 'Forgot password?'}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={[styles.forgotPassText, isHindi && styles.hindiText]}>
            {isHindi ? 'पासवर्ड भूल गए?' : 'Forgot password?'}
          </Text>
        </TouchableOpacity>

        {/* Primary Login Button */}
        <Button
          title={isHindi ? 'लॉग इन करें' : 'Login'}
          onPress={handleLogin}
          loading={loading}
          variant="primary"
          style={styles.loginBtn}
        />

        {/* Or Continue With Divider */}
        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={[styles.dividerText, isHindi && styles.hindiDividerText]}>
            {isHindi ? 'या इसके साथ जारी रखें' : 'or continue with'}
          </Text>
          <View style={styles.dividerLine} />
        </View>

        {/* Social / Alternate Login Outline Buttons */}
        <View style={styles.socialButtonsRow}>
          <TouchableOpacity
            style={styles.socialBtn}
            onPress={() => handleDemoSignIn('Google')}
            accessibilityRole="button"
            accessibilityLabel="Continue with Google"
            activeOpacity={0.8}
          >
            <GoogleIcon />
            <Text style={styles.socialBtnText}>Google</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.socialBtn}
            onPress={() => handleDemoSignIn('Phone OTP')}
            accessibilityRole="button"
            accessibilityLabel="Sign in with Phone OTP"
            activeOpacity={0.8}
          >
            <Ionicons name="chatbox-ellipses-outline" size={18} color={colors.primary} />
            <Text style={styles.socialBtnText}>Phone OTP</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Footer: Sign Up */}
      <View style={styles.footerSection}>
        <Text style={[styles.footerText, isHindi && styles.hindiText]}>
          {isHindi ? 'खाता नहीं है?' : "Don't have an account?"}{' '}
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
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={[styles.signUpLink, isHindi && styles.hindiSignUpLink]}>
            {isHindi ? 'साइन अप करें' : 'Sign up'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Demo Toast */}
      {toastMessage && (
        <Toast
          message={toastMessage}
          onHide={() => setToastMessage(null)}
        />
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
    width: 108,
    height: 108,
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
  roleTabsWrap: {
    marginBottom: spacing.md,
  },
  roleTabsLabel: {
    fontFamily: fontNames.sansSemiBold,
    fontSize: 11,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  roleTabs: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceWarm,
    borderRadius: radii.control,
    padding: 3,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
  },
  roleTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleTabSelected: {
    backgroundColor: colors.primary,
  },
  roleTabText: {
    fontFamily: fontNames.sansSemiBold,
    fontSize: 12,
    fontWeight: '600',
  },
  roleTabTextSelected: {
    color: '#FFFFFF',
  },
  roleTabTextUnselected: {
    color: colors.textSecondary,
  },
  hindiTabText: {
    fontFamily: fontNames.devanagariSemiBold,
    fontSize: 12,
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
  },
  forgotPassBtn: {
    alignSelf: 'flex-end',
    marginBottom: spacing.md,
    marginTop: -4,
  },
  forgotPassText: {
    fontFamily: fontNames.sansSemiBold,
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  hindiText: {
    fontFamily: fontNames.devanagariMedium,
  },
  loginBtn: {
    height: 54,
    marginBottom: spacing.md,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.sm,
    gap: spacing.sm,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    fontFamily: fontNames.sansRegular,
    fontSize: 12,
    color: colors.textMuted,
  },
  hindiDividerText: {
    fontFamily: fontNames.devanagariRegular,
    fontSize: 12,
  },
  socialButtonsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  socialBtn: {
    flex: 1,
    height: 48,
    borderRadius: radii.control,
    borderWidth: 1.2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  socialBtnText: {
    fontFamily: fontNames.sansSemiBold,
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  footerSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.lg,
  },
  footerText: {
    fontFamily: fontNames.sansRegular,
    fontSize: 14,
    color: colors.textSecondary,
  },
  signUpLink: {
    fontFamily: fontNames.sansBold,
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  hindiSignUpLink: {
    fontFamily: fontNames.devanagariBold,
    fontSize: 14,
  },
});
