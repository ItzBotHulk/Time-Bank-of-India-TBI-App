import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors, radii, spacing, typography } from '../../theme';
import { fontNames } from '../../theme/fonts';
import { useTranslation } from '../../i18n';
import { useAppStore } from '../../store';
import { UserRole, PincodeDirectoryResult } from '../../types';
import { Button } from '../Button';
import { TextField } from '../TextField';
import { ProgressSteps, StepItem } from '../ProgressSteps';
import { BackButton } from '../BackButton';
import { Chip } from '../Chip';
import { Badge } from '../Badge';
import { Screen } from '../Screen';
import { Toast } from '../Toast';
import { tbiApi } from '../../services/tbiApi';
import { VerificationScreen } from './VerificationScreen';

export interface RegisterScreenProps {
  onBackToLogin: () => void;
  onRegisterSuccess: () => void;
}

export const RegisterScreen: React.FC<RegisterScreenProps> = ({
  onBackToLogin,
  onRegisterSuccess,
}) => {
  const insets = useSafeAreaInsets();
  const { t, language } = useTranslation();
  const isHindi = language === 'hi';

  const setCurrentUser = useAppStore((state) => state.setCurrentUser);
  const setCurrentRole = useAppStore((state) => state.setCurrentRole);

  const [currentStep, setCurrentStep] = useState<number>(0);

  // Step 1: Account
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accountErrors, setAccountErrors] = useState<{ [key: string]: string }>({});

  // Step 2: Multi-select Roles (Senior, Volunteer, Family)
  const [selectedRoles, setSelectedRoles] = useState<UserRole[]>(['volunteer']);
  const selectedRole = selectedRoles[0] || 'volunteer';

  // Finish Step PIN State
  const [finishPin, setFinishPin] = useState('');
  const [finishConfirmPin, setFinishConfirmPin] = useState('');
  const [showFinishPin, setShowFinishPin] = useState(false);
  const [finishPinError, setFinishPinError] = useState('');
  const [isSettingPin, setIsSettingPin] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Step 3: Details by Role & Pincode / Locality
  const [pincode, setPincode] = useState('302017');
  const [pincodeResult, setPincodeResult] = useState<PincodeDirectoryResult | null>(null);
  const [selectedLocality, setSelectedLocality] = useState('Malviya Nagar');
  const [isLookingUpPin, setIsLookingUpPin] = useState(false);
  const [detailsError, setDetailsError] = useState('');

  const [cityOrArea, setCityOrArea] = useState('Jaipur');
  const [seniorPrefLang, setSeniorPrefLang] = useState('hi');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');
  const [volunteerAvailability, setVolunteerAvailability] = useState<string[]>(['Weekends', 'Mornings']);
  const [familyParentName, setFamilyParentName] = useState('');
  const [familyParentPhone, setFamilyParentPhone] = useState('');

  // Step 4: Consent
  const [consentTerms, setConsentTerms] = useState(false);
  const [consentFamilyVisibility, setConsentFamilyVisibility] = useState(true);
  const [consentError, setConsentError] = useState('');

  // Initial lookup for default pincode
  React.useEffect(() => {
    tbiApi.lookupPincode('302017').then((res) => {
      setPincodeResult(res);
      if (res.localities && res.localities.length > 0) {
        setSelectedLocality(res.localities[0]);
      }
    }).catch(() => {});
  }, []);

  const handlePincodeChange = async (val: string) => {
    const numeric = val.replace(/\D/g, '').slice(0, 6);
    setPincode(numeric);
    setDetailsError('');
    if (numeric.length === 6) {
      setIsLookingUpPin(true);
      try {
        const res = await tbiApi.lookupPincode(numeric);
        setPincodeResult(res);
        if (res.localities && res.localities.length > 0) {
          setSelectedLocality(res.localities[0]);
        }
      } catch {
        setPincodeResult(null);
      } finally {
        setIsLookingUpPin(false);
      }
    } else {
      setPincodeResult(null);
    }
  };

  const steps: StepItem[] = [
    { id: 'account', label: isHindi ? 'खाता' : 'Account' },
    { id: 'role', label: isHindi ? 'भूमिका' : 'Role' },
    { id: 'details', label: isHindi ? 'विवरण' : 'Details' },
    { id: 'verify', label: isHindi ? 'पहचान' : 'Verify' },
    { id: 'consent', label: isHindi ? 'सहमति' : 'Consent' },
  ];

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    } else {
      onBackToLogin();
    }
  };

  const validateAccountStep = () => {
    const errors: { [key: string]: string } = {};
    if (!fullName.trim()) {
      errors.fullName = isHindi ? 'कृपया पूरा नाम दर्ज करें' : 'Please enter full name';
    }
    if (!mobile.trim() || mobile.length < 10) {
      errors.mobile = isHindi ? 'कृपया मान्य 10-अंकीय मोबाइल नंबर दर्ज करें' : 'Enter valid 10-digit mobile';
    }
    if (!password || password.length < 6) {
      errors.password = isHindi ? 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए' : 'Password must be at least 6 characters';
    }
    setAccountErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNextStep = () => {
    try {
      Haptics.selectionAsync();
    } catch {
      // Haptics optional
    }

    if (currentStep === 0) {
      if (!validateAccountStep()) return;
      setCurrentStep(1);
    } else if (currentStep === 1) {
      setCurrentStep(2);
    } else if (currentStep === 2) {
      if (pincode.length !== 6) {
        setDetailsError(t('verification.pincodeError') || (isHindi ? 'कृपया 6-अंकीय पिनकोड दर्ज करें' : 'Please enter a valid 6-digit pincode'));
        return;
      }
      setDetailsError('');

      // Create draft user in store for verification APIs to associate with
      const draftUser = {
        id: `u-${selectedRole}-new`,
        name: fullName.trim() || (selectedRole === 'senior' ? 'Asha Devi' : selectedRole === 'family' ? 'Vikram Devi' : 'Riya Sharma'),
        phone: `+91 ${mobile || '9876543210'}`,
        role: selectedRole,
        roles: selectedRoles,
        activeRole: selectedRoles[0] || selectedRole,
        pincode: pincode,
        locality: selectedLocality,
        unitId: pincodeResult?.unit?.id || 'unit-jaipur-1',
        language: (isHindi ? 'hi' : 'en') as 'en' | 'hi',
        status: 'active' as const,
        emergencyContacts: emergencyContactName
          ? [{ name: emergencyContactName, phone: emergencyContactPhone || '+91 98765 00000', relation: 'Contact' }]
          : [],
      };
      setCurrentUser(draftUser);
      setCurrentRole(selectedRole);

      // Advance to Verify identity (Step 3)
      setCurrentStep(3);
    } else if (currentStep === 3) {
      // Step 3 (Verify) -> Step 4 (Consent)
      setCurrentStep(4);
    } else if (currentStep === 4) {
      // Step 4 (Consent) -> Step 5 (Finish)
      if (!consentTerms) {
        setConsentError(isHindi ? 'कृपया जारी रखने के लिए नियम व गोपनीयता नीति स्वीकार करें' : 'Please accept terms & privacy policy');
        return;
      }
      setConsentError('');
      setCurrentStep(5);
    }
  };

  const handleCompleteRegistration = async (withPin?: string) => {
    try {
      Haptics.selectionAsync();
    } catch {
      // Haptics optional
    }

    const userId = `u-${selectedRole}-new`;
    const newUser = {
      id: userId,
      name: fullName.trim() || (selectedRole === 'senior' ? 'Asha Devi' : selectedRole === 'family' ? 'Vikram Devi' : 'Riya Sharma'),
      phone: `+91 ${mobile || '9876543210'}`,
      role: selectedRoles[0] || selectedRole,
      roles: selectedRoles,
      activeRole: selectedRoles[0] || selectedRole,
      pincode: pincode,
      locality: selectedLocality,
      unitId: pincodeResult?.unit?.id || 'unit-jaipur-1',
      language: (isHindi ? 'hi' : 'en') as 'en' | 'hi',
      status: 'active' as const,
      hasPin: !!withPin,
      emergencyContacts: emergencyContactName
        ? [{ name: emergencyContactName, phone: emergencyContactPhone || '+91 98765 00000', relation: 'Contact' }]
        : [],
    };

    if (withPin) {
      try {
        await tbiApi.setPin(userId, withPin);
      } catch {
        // fallback handled
      }
    }

    setCurrentUser(newUser);
    setCurrentRole(selectedRoles[0] || selectedRole);
    onRegisterSuccess();
  };

  const handleSavePinAndFinish = async () => {
    if (finishPin.length !== 4) {
      setFinishPinError(isHindi ? 'पिन 4 अंकों का होना चाहिए' : 'PIN must be exactly 4 digits');
      return;
    }
    if (finishPin !== finishConfirmPin) {
      setFinishPinError(isHindi ? 'पिन मेल नहीं खाते' : 'PINs do not match');
      return;
    }
    setIsSettingPin(true);
    setFinishPinError('');
    await handleCompleteRegistration(finishPin);
    setIsSettingPin(false);
  };

  const toggleRole = (role: UserRole) => {
    if (selectedRoles.includes(role)) {
      if (selectedRoles.length <= 1) {
        setToastMessage(
          isHindi
            ? 'कम से कम एक भूमिका आवश्यक है'
            : 'At least one role is required'
        );
        return;
      }
      setSelectedRoles(selectedRoles.filter((r) => r !== role));
    } else {
      setSelectedRoles([...selectedRoles, role]);
    }
  };

  const toggleAvailability = (item: string) => {
    setVolunteerAvailability((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

  // When on Step 3 (Verify identity), render VerificationScreen embedded
  if (currentStep === 3) {
    return (
      <VerificationScreen
        onBack={handleBack}
        onSuccess={() => setCurrentStep(4)}
        onSkip={() => setCurrentStep(4)}
        headerExtra={
          <ProgressSteps
            steps={steps}
            activeStepIndex={3}
            isHindi={isHindi}
          />
        }
      />
    );
  }

  return (
    <Screen
      backgroundColor={colors.background}
      contentContainerStyle={[
        styles.container,
        { paddingTop: insets.top + spacing.xs },
      ]}
    >
      {/* Top Header Row with Back Button */}
      <View style={styles.headerRow}>
        <BackButton onPress={handleBack} />
        <Text style={[styles.headerTitle, isHindi && styles.hindiText]}>
          {isHindi ? 'नया खाता बनाएं' : 'Create Account'}
        </Text>
        <View style={{ width: 44 }} />
      </View>

      {/* Official TBI Trust Logo Banner */}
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

      {/* Progress Steps Header (Hidden on success screen) */}
      {currentStep < 5 && (
        <ProgressSteps
          steps={steps}
          activeStepIndex={currentStep}
          isHindi={isHindi}
        />
      )}

      {/* STEP 0: Account Details */}
      {currentStep === 0 && (
        <View style={styles.stepContainer}>
          <Text style={[styles.stepHeading, isHindi && styles.hindiHeading]}>
            {isHindi ? 'खाता विवरण' : 'Your Account'}
          </Text>
          <Text style={[styles.stepSubheading, isHindi && styles.hindiText]}>
            {isHindi ? 'शुरू करने के लिए अपना बुनियादी विवरण दर्ज करें' : 'Enter your basic details to get started'}
          </Text>

          <View style={styles.formCard}>
            <TextField
              label={isHindi ? 'पूरा नाम' : 'Full Name'}
              placeholder={isHindi ? 'उदा. रिया शर्मा' : 'e.g. Riya Sharma'}
              leadingIcon="person-outline"
              value={fullName}
              onChangeText={(t) => {
                setFullName(t);
                if (accountErrors.fullName) setAccountErrors((prev) => ({ ...prev, fullName: '' }));
              }}
              error={accountErrors.fullName}
              isHindi={isHindi}
            />

            <TextField
              label={isHindi ? 'मोबाइल नंबर' : 'Mobile Number'}
              placeholder="9876543210"
              leadingIcon="call-outline"
              keyboardType="phone-pad"
              maxLength={10}
              value={mobile}
              onChangeText={(t) => {
                setMobile(t);
                if (accountErrors.mobile) setAccountErrors((prev) => ({ ...prev, mobile: '' }));
              }}
              error={accountErrors.mobile}
              isHindi={isHindi}
            />

            <TextField
              label={isHindi ? 'ईमेल (वैकल्पिक)' : 'Email (Optional)'}
              placeholder="name@example.com"
              leadingIcon="mail-outline"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
              isHindi={isHindi}
            />

            <TextField
              label={isHindi ? 'पासवर्ड' : 'Password'}
              placeholder="••••••••"
              leadingIcon="lock-closed-outline"
              isPassword={true}
              value={password}
              onChangeText={(t) => {
                setPassword(t);
                if (accountErrors.password) setAccountErrors((prev) => ({ ...prev, password: '' }));
              }}
              error={accountErrors.password}
              helper={isHindi ? 'कम से कम 6 अक्षर' : 'Minimum 6 characters'}
              isHindi={isHindi}
            />

            <Button
              title={isHindi ? 'आगे बढ़ें' : 'Continue'}
              onPress={handleNextStep}
              variant="primary"
              style={styles.nextBtn}
            />
          </View>
        </View>
      )}

      {/* STEP 1: Multi-Select Role Selection */}
      {currentStep === 1 && (
        <View style={styles.stepContainer}>
          <Text style={[styles.stepHeading, isHindi && styles.hindiHeading]}>
            {isHindi ? 'आपकी भूमिकाएं चुनें (बहु-चयन)' : 'Select Your Roles (Multi-Select)'}
          </Text>
          <Text style={[styles.stepSubheading, isHindi && styles.hindiText]}>
            {isHindi
              ? 'एक या अधिक भूमिकाएं चुनें जिनमें आप भाग लेना चाहते हैं (कम से कम एक आवश्यक)'
              : 'Choose one or more roles in Time Bank of India. At least one role is required.'}
          </Text>

          <View style={styles.roleCardsContainer}>
            {/* Volunteer Card */}
            <TouchableOpacity
              style={[
                styles.roleSelectCard,
                selectedRoles.includes('volunteer') && styles.roleSelectCardActive,
              ]}
              onPress={() => toggleRole('volunteer')}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selectedRoles.includes('volunteer') }}
              activeOpacity={0.85}
            >
              <View style={[styles.roleIconWrap, { backgroundColor: colors.primaryLight }]}>
                <Ionicons name="heart-outline" size={26} color={colors.primary} />
              </View>
              <View style={styles.roleCardTextWrap}>
                <Text style={[styles.roleCardTitle, isHindi && styles.hindiHeading]}>
                  {isHindi ? 'स्वयंसेवक' : 'Volunteer'}
                </Text>
                <Text style={[styles.roleCardDesc, isHindi && styles.hindiText]}>
                  {isHindi
                    ? 'वरिष्ठ नागरिकों की मदद करें, घंटे अर्जित करें और एक दयालु समुदाय बनाएं।'
                    : 'Offer companionship, hospital visits, or tech support to seniors and earn time credits.'}
                </Text>
              </View>
              <View style={styles.checkboxStatusCol}>
                <View
                  style={[
                    styles.checkSquare,
                    selectedRoles.includes('volunteer') && styles.checkSquareActive,
                  ]}
                >
                  {selectedRoles.includes('volunteer') && (
                    <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                  )}
                </View>
                <Text
                  style={[
                    styles.checkStatusText,
                    selectedRoles.includes('volunteer')
                      ? styles.checkStatusTextActive
                      : styles.checkStatusTextInactive,
                  ]}
                >
                  {selectedRoles.includes('volunteer')
                    ? isHindi ? 'चयनित' : 'Selected'
                    : isHindi ? 'जोड़ें' : 'Add'}
                </Text>
              </View>
            </TouchableOpacity>

            {/* Senior Citizen Card */}
            <TouchableOpacity
              style={[
                styles.roleSelectCard,
                selectedRoles.includes('senior') && styles.roleSelectCardActive,
              ]}
              onPress={() => toggleRole('senior')}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selectedRoles.includes('senior') }}
              activeOpacity={0.85}
            >
              <View style={[styles.roleIconWrap, { backgroundColor: colors.accentLight }]}>
                <Ionicons name="people-outline" size={26} color={colors.accentDark} />
              </View>
              <View style={styles.roleCardTextWrap}>
                <Text style={[styles.roleCardTitle, isHindi && styles.hindiHeading]}>
                  {isHindi ? 'वरिष्ठ नागरिक' : 'Senior Citizen'}
                </Text>
                <Text style={[styles.roleCardDesc, isHindi && styles.hindiText]}>
                  {isHindi
                    ? 'अपनी दैनिक ज़रूरतों, अस्पताल जाने या घर की बातचीत के लिए सहयोग पाएं।'
                    : 'Request verified assistance with hospital visits, digital tasks, and daily errands.'}
                </Text>
              </View>
              <View style={styles.checkboxStatusCol}>
                <View
                  style={[
                    styles.checkSquare,
                    selectedRoles.includes('senior') && styles.checkSquareActive,
                  ]}
                >
                  {selectedRoles.includes('senior') && (
                    <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                  )}
                </View>
                <Text
                  style={[
                    styles.checkStatusText,
                    selectedRoles.includes('senior')
                      ? styles.checkStatusTextActive
                      : styles.checkStatusTextInactive,
                  ]}
                >
                  {selectedRoles.includes('senior')
                    ? isHindi ? 'चयनित' : 'Selected'
                    : isHindi ? 'जोड़ें' : 'Add'}
                </Text>
              </View>
            </TouchableOpacity>

            {/* Family Member Card */}
            <TouchableOpacity
              style={[
                styles.roleSelectCard,
                selectedRoles.includes('family') && styles.roleSelectCardActive,
              ]}
              onPress={() => toggleRole('family')}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selectedRoles.includes('family') }}
              activeOpacity={0.85}
            >
              <View style={[styles.roleIconWrap, { backgroundColor: colors.infoLight }]}>
                <Ionicons name="shield-checkmark-outline" size={26} color={colors.info} />
              </View>
              <View style={styles.roleCardTextWrap}>
                <Text style={[styles.roleCardTitle, isHindi && styles.hindiHeading]}>
                  {isHindi ? 'परिवार के सदस्य' : 'Family Member'}
                </Text>
                <Text style={[styles.roleCardDesc, isHindi && styles.hindiText]}>
                  {isHindi
                    ? 'दूर रहकर भी अपने वरिष्ठ परिजनों की देखभाल और यात्राओं पर नज़र रखें।'
                    : 'Coordinate care, schedule requests, and monitor visit logs for your elder family members.'}
                </Text>
              </View>
              <View style={styles.checkboxStatusCol}>
                <View
                  style={[
                    styles.checkSquare,
                    selectedRoles.includes('family') && styles.checkSquareActive,
                  ]}
                >
                  {selectedRoles.includes('family') && (
                    <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                  )}
                </View>
                <Text
                  style={[
                    styles.checkStatusText,
                    selectedRoles.includes('family')
                      ? styles.checkStatusTextActive
                      : styles.checkStatusTextInactive,
                  ]}
                >
                  {selectedRoles.includes('family')
                    ? isHindi ? 'चयनित' : 'Selected'
                    : isHindi ? 'जोड़ें' : 'Add'}
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          <Button
            title={isHindi ? 'आगे बढ़ें' : 'Continue'}
            onPress={handleNextStep}
            variant="primary"
            style={styles.nextBtn}
          />
        </View>
      )}

      {/* STEP 2: Details by Role & Pincode */}
      {currentStep === 2 && (
        <View style={styles.stepContainer}>
          <Text style={[styles.stepHeading, isHindi && styles.hindiHeading]}>
            {isHindi ? 'अतिरिक्त विवरण' : 'Role & Location Details'}
          </Text>
          <Text style={[styles.stepSubheading, isHindi && styles.hindiText]}>
            {selectedRole === 'volunteer'
              ? isHindi ? 'स्वयंसेवक के रूप में अपनी उपलब्धता और पिनकोड बताएं' : 'Set your volunteering availability and pincode'
              : selectedRole === 'senior'
              ? isHindi ? 'वरिष्ठ नागरिक सहायता एवं स्थान का विवरण' : 'Details for elder care and local unit'
              : isHindi ? 'परिजन एवं स्थान का विवरण' : 'Details of the elder to link and local unit'}
          </Text>

          <View style={styles.formCard}>
            {/* 6-Digit Pincode Field */}
            <TextField
              label={t('verification.pincodeLabel') || (isHindi ? 'पिनकोड (6 अंक)' : '6-Digit Pincode')}
              placeholder={t('verification.pincodePlaceholder') || '302017'}
              keyboardType="number-pad"
              maxLength={6}
              leadingIcon="location-outline"
              value={pincode}
              onChangeText={handlePincodeChange}
              error={detailsError}
              helper={isLookingUpPin ? (isHindi ? 'इकाई खोजी जा रही है...' : 'Finding your unit...') : undefined}
              isHindi={isHindi}
            />

            {/* Locality Dropdown / Chips and Unit */}
            {pincodeResult && (
              <View style={styles.localityContainer}>
                <Text style={[styles.chipsLabel, isHindi && styles.hindiText]}>
                  {t('verification.localityLabel') || (isHindi ? 'इलाका / क्षेत्र' : 'Locality / Area')}:
                </Text>
                <View style={styles.localityChipsWrap}>
                  {pincodeResult.localities.map((loc) => {
                    const isSelected = selectedLocality === loc;
                    return (
                      <TouchableOpacity
                        key={loc}
                        onPress={() => setSelectedLocality(loc)}
                        style={[
                          styles.localityChip,
                          isSelected && styles.localityChipActive,
                        ]}
                        activeOpacity={0.8}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: isSelected }}
                      >
                        <Text
                          style={[
                            styles.localityChipText,
                            isSelected && styles.localityChipTextActive,
                          ]}
                        >
                          {loc}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Derived Unit preview */}
                <View style={styles.unitBanner}>
                  <Ionicons name="business-outline" size={16} color={colors.primary} />
                  <Text style={[styles.unitBannerText, isHindi && styles.hindiText]}>
                    {t('verification.yourUnit', { unit: pincodeResult.unit.name }) ||
                      (isHindi ? `आपकी इकाई: ${pincodeResult.unit.name} (नमूना)` : `Your unit: ${pincodeResult.unit.name} (sample)`)}
                  </Text>
                </View>
              </View>
            )}

            {/* If Volunteer */}
            {selectedRole === 'volunteer' && (
              <>
                <Text style={[styles.chipsLabel, isHindi && styles.hindiText]}>
                  {isHindi ? 'उपलब्धता:' : 'Availability:'}
                </Text>
                <View style={styles.chipsRow}>
                  {['Weekdays', 'Weekends', 'Mornings', 'Evenings'].map((item) => (
                    <TouchableOpacity
                      key={item}
                      onPress={() => toggleAvailability(item)}
                      style={[
                        styles.availChip,
                        volunteerAvailability.includes(item) && styles.availChipActive,
                      ]}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.availChipText,
                          volunteerAvailability.includes(item) && styles.availChipTextActive,
                        ]}
                      >
                        {item}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.infoNoticeBox}>
                  <Ionicons name="information-circle-outline" size={18} color={colors.primary} />
                  <Text style={[styles.infoNoticeText, isHindi && styles.hindiText]}>
                    {isHindi
                      ? 'सुरक्षा नीति: स्थानीय इकाई प्रशासक आपकी प्रोफ़ाइल की समीक्षा और सत्यापन करेगा। ऐप में कोई आधार/आईडी नंबर एकत्र नहीं किया जाता है।'
                      : 'Safety Notice: Your local Unit Admin reviews and verifies volunteer profiles. No national ID numbers are collected in the app.'}
                  </Text>
                </View>
              </>
            )}

            {/* If Senior */}
            {selectedRole === 'senior' && (
              <>
                <TextField
                  label={isHindi ? 'आपातकालीन संपर्क नाम' : 'Emergency Contact Name'}
                  placeholder={isHindi ? 'उदा. संजय शर्मा' : 'e.g. Sanjay Sharma'}
                  leadingIcon="person-outline"
                  value={emergencyContactName}
                  onChangeText={setEmergencyContactName}
                  isHindi={isHindi}
                />

                <TextField
                  label={isHindi ? 'आपातकालीन संपर्क फोन' : 'Emergency Contact Phone'}
                  placeholder="9876500001"
                  leadingIcon="call-outline"
                  keyboardType="phone-pad"
                  maxLength={10}
                  value={emergencyContactPhone}
                  onChangeText={setEmergencyContactPhone}
                  isHindi={isHindi}
                />
              </>
            )}

            {/* If Family Member */}
            {selectedRole === 'family' && (
              <>
                <TextField
                  label={isHindi ? 'वरिष्ठ परिजन का नाम' : "Senior's Full Name"}
                  placeholder={isHindi ? 'उदा. आशा देवी' : 'e.g. Asha Devi'}
                  leadingIcon="person-outline"
                  value={familyParentName}
                  onChangeText={setFamilyParentName}
                  isHindi={isHindi}
                />

                <TextField
                  label={isHindi ? 'वरिष्ठ परिजन का फोन' : "Senior's Registered Phone"}
                  placeholder="9876543210"
                  leadingIcon="call-outline"
                  keyboardType="phone-pad"
                  maxLength={10}
                  value={familyParentPhone}
                  onChangeText={setFamilyParentPhone}
                  isHindi={isHindi}
                />

                <View style={styles.infoNoticeBox}>
                  <Ionicons name="lock-closed-outline" size={18} color={colors.accentDark} />
                  <Text style={[styles.infoNoticeText, isHindi && styles.hindiText]}>
                    {isHindi
                      ? 'डीपीडीपी सहमति: लिंक अनुरोध सक्रिय होने के लिए वरिष्ठ परिजन की मोबाइल से स्वीकृति आवश्यक होगी।'
                      : "Consent requirement: The senior citizen must approve this linking request on their app before visit logs are shared."}
                  </Text>
                </View>
              </>
            )}

            <Button
              title={isHindi ? 'आगे बढ़ें' : 'Continue'}
              onPress={handleNextStep}
              variant="primary"
              style={styles.nextBtn}
            />
          </View>
        </View>
      )}

      {/* STEP 4: Consent & DPDP Notice */}
      {currentStep === 4 && (
        <View style={styles.stepContainer}>
          <Text style={[styles.stepHeading, isHindi && styles.hindiHeading]}>
            {isHindi ? 'सहमति एवं गोपनीयता' : 'Consent & Privacy'}
          </Text>
          <Text style={[styles.stepSubheading, isHindi && styles.hindiText]}>
            {isHindi
              ? 'भारत के डिजिटल व्यक्तिगत डेटा संरक्षण अधिनियम, 2023 के अनुपालन में'
              : "In compliance with India's Digital Personal Data Protection (DPDP) Act, 2023"}
          </Text>

          <View style={styles.formCard}>
            {/* DPDP Box */}
            <View style={styles.dpdpNoticeBox}>
              <View style={styles.dpdpHeader}>
                <Ionicons name="shield-checkmark" size={20} color={colors.primary} />
                <Text style={styles.dpdpBadgeText}>DPDP ACT COMPLIANT</Text>
              </View>
              <Text style={[styles.dpdpBodyText, isHindi && styles.hindiText]}>
                {isHindi
                  ? 'टाइम बैंक ऑफ इंडिया आपके डेटा की गोपनीयता का सम्मान करता है। आपका फोन नंबर, पता और स्थान केवल सक्रिय सेवा यात्रा के दौरान साझा किए जाते हैं।'
                  : 'Time Bank of India ensures your data privacy. Your contact details, address, and live location are used exclusively during active volunteer visits.'}
              </Text>
            </View>

            {/* Checkbox 1: Terms & Privacy (Required) */}
            <TouchableOpacity
              style={styles.checkboxRow}
              onPress={() => setConsentTerms(!consentTerms)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: consentTerms }}
              activeOpacity={0.8}
            >
              <View style={[styles.checkboxBox, consentTerms && styles.checkboxBoxChecked]}>
                {consentTerms && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
              </View>
              <Text style={[styles.checkboxLabel, isHindi && styles.hindiText]}>
                {isHindi
                  ? 'मैं टाइम बैंक ऑफ इंडिया के नियमों, सुरक्षा दिशानिर्देशों और गोपनीयता नीति को स्वीकार करता/करती हूँ।'
                  : 'I agree to Time Bank of India Terms of Service, Community Safety Guidelines, and Privacy Policy.'}
              </Text>
            </TouchableOpacity>

            {/* Checkbox 2: Optional for Seniors */}
            {selectedRole === 'senior' && (
              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() => setConsentFamilyVisibility(!consentFamilyVisibility)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: consentFamilyVisibility }}
                activeOpacity={0.8}
              >
                <View style={[styles.checkboxBox, consentFamilyVisibility && styles.checkboxBoxChecked]}>
                  {consentFamilyVisibility && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
                </View>
                <Text style={[styles.checkboxLabel, isHindi && styles.hindiText]}>
                  {isHindi
                    ? 'मेरे पंजीकृत परिवार के सदस्यों को मेरी यात्राएं और स्वयंसेवक विवरण देखने की अनुमति दें।'
                    : 'Allow my registered family members to see my visit status and volunteer details.'}
                </Text>
              </TouchableOpacity>
            )}

            {consentError ? <Text style={styles.errorText}>{consentError}</Text> : null}

            <Button
              title={isHindi ? 'खाता बनाएं' : 'Create Account'}
              onPress={handleNextStep}
              variant="primary"
              style={styles.nextBtn}
            />
          </View>
        </View>
      )}

      {/* STEP 5: Success & Confirmation */}
      {currentStep === 5 && (
        <View style={styles.successContainer}>
          <View style={styles.successIconWrap}>
            <Ionicons name="checkmark-circle" size={68} color={colors.success} />
          </View>

          <Text style={[styles.successTitle, isHindi && styles.hindiHeading]}>
            {t('verification.finishTitle') || (isHindi ? 'खाता सफलतापूर्वक बना!' : 'Registration Complete!')}
          </Text>

          <Text style={[styles.successSubtitle, isHindi && styles.hindiText]}>
            {t('verification.finishSubtext') ||
              (isHindi
                ? `स्वागत है, ${fullName || 'साथी'}! टाइम बैंक ऑफ इंडिया परिवार में आपका स्वागत है।`
                : `Welcome, ${fullName || 'Friend'}! Your profile has been created with Time Bank of India.`)}
          </Text>

          {/* Volunteer Status Badge */}
          {selectedRoles.includes('volunteer') && (
            <View style={styles.pendingBadgeWrap}>
              <Badge
                label={isHindi ? 'इकाई प्रशासक द्वारा अनुमोदन लंबित' : 'Pending approval by your unit admin'}
                variant="warning"
                isHindi={isHindi}
              />
              <Text style={[styles.demoNoteText, isHindi && styles.hindiText]}>
                {isHindi
                  ? '(डेमो के उद्देश्य से आप अभी जारी रख सकते हैं)'
                  : '(For this demo, you can proceed directly to volunteer home)'}
              </Text>
            </View>
          )}

          {/* Optional Quick PIN Setup Card */}
          <View style={styles.pinCard}>
            <View style={styles.pinCardHeader}>
              <Ionicons name="keypad-outline" size={20} color={colors.primary} />
              <Text style={[styles.pinCardTitle, isHindi && styles.hindiHeading]}>
                {isHindi ? 'त्वरित 4-अंकीय पिन सेट करें' : 'Set Quick 4-Digit PIN (Optional)'}
              </Text>
            </View>
            <Text style={[styles.pinCardDesc, isHindi && styles.hindiText]}>
              {isHindi
                ? 'त्वरित लॉगिन के लिए एक 4-अंकीय पिन बनाएं। इसे बाद में प्रोफ़ाइल > सुरक्षा से भी सेट किया जा सकता है।'
                : 'Create a 4-digit PIN for instant access. You can also set or change it later in Profile > Security.'}
            </Text>

            <View style={styles.pinInputsRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.pinInputLabel}>{isHindi ? '4-अंकीय पिन' : '4-Digit PIN'}</Text>
                <TextInput
                  value={finishPin}
                  onChangeText={(val: string) => {
                    setFinishPin(val.replace(/\D/g, '').slice(0, 4));
                    if (finishPinError) setFinishPinError('');
                  }}
                  keyboardType="number-pad"
                  maxLength={4}
                  secureTextEntry={!showFinishPin}
                  placeholder="••••"
                  placeholderTextColor={colors.textMuted}
                  style={styles.pinInputBox}
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.pinInputLabel}>{isHindi ? 'पिन की पुष्टि करें' : 'Confirm PIN'}</Text>
                <TextInput
                  value={finishConfirmPin}
                  onChangeText={(val: string) => {
                    setFinishConfirmPin(val.replace(/\D/g, '').slice(0, 4));
                    if (finishPinError) setFinishPinError('');
                  }}
                  keyboardType="number-pad"
                  maxLength={4}
                  secureTextEntry={!showFinishPin}
                  placeholder="••••"
                  placeholderTextColor={colors.textMuted}
                  style={styles.pinInputBox}
                />
              </View>
            </View>

            <TouchableOpacity
              onPress={() => setShowFinishPin(!showFinishPin)}
              style={styles.showPinFinishBtn}
            >
              <Ionicons name={showFinishPin ? 'eye-off-outline' : 'eye-outline'} size={16} color={colors.primary} />
              <Text style={[styles.showPinFinishText, isHindi && styles.hindiText]}>
                {showFinishPin ? (isHindi ? 'पिन छिपाएं' : 'Hide PIN') : (isHindi ? 'पिन दिखाएं' : 'Show PIN')}
              </Text>
            </TouchableOpacity>

            {finishPinError ? <Text style={styles.errorText}>{finishPinError}</Text> : null}

            {finishPin.length === 4 ? (
              <Button
                title={isHindi ? 'पिन सहेजें और ऐप में जाएं' : 'Save PIN & Go to App'}
                onPress={handleSavePinAndFinish}
                loading={isSettingPin}
                variant="primary"
                style={{ marginTop: spacing.sm }}
              />
            ) : null}
          </View>

          <Button
            title={
              finishPin.length === 4
                ? (isHindi ? 'पिन छोड़ें और ऐप में जाएं' : 'Skip PIN & Go to App')
                : (t('verification.goToApp') || (isHindi ? 'ऐप में जारी रखें' : 'Go to App'))
            }
            onPress={() => handleCompleteRegistration()}
            variant={finishPin.length === 4 ? 'outline' : 'primary'}
            style={styles.continueToAppBtn}
          />
        </View>
      )}

      {/* Toast feedback */}
      {toastMessage && (
        <Toast message={toastMessage} onHide={() => setToastMessage(null)} />
      )}
    </Screen>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xxl,
    maxWidth: 540,
    width: '100%',
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  headerTitle: {
    fontFamily: fontNames.sansBold,
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  logoSection: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  officialLogo: {
    width: 92,
    height: 92,
  },
  trustSubtitle: {
    fontFamily: fontNames.sansSemiBold,
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: 4,
  },
  stepContainer: {
    marginTop: spacing.xs,
  },
  stepHeading: {
    fontFamily: fontNames.sansBold,
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  stepSubheading: {
    fontFamily: fontNames.sansRegular,
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
    marginBottom: spacing.md,
  },
  hindiHeading: {
    fontFamily: fontNames.devanagariBold,
    fontSize: 22,
    lineHeight: 30,
  },
  hindiText: {
    fontFamily: fontNames.devanagariRegular,
    fontSize: 13,
    lineHeight: 20,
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
  roleCardsContainer: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  roleSelectCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  roleSelectCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySubtle,
  },
  roleIconWrap: {
    width: 48,
    height: 48,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleCardTextWrap: {
    flex: 1,
  },
  roleCardTitle: {
    fontFamily: fontNames.sansBold,
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  roleCardDesc: {
    fontFamily: fontNames.sansRegular,
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: radii.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  nextBtn: {
    height: 54,
    marginTop: spacing.sm,
  },
  chipsLabel: {
    fontFamily: fontNames.sansSemiBold,
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.md,
  },
  availChip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceWarm,
  },
  availChipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  availChipText: {
    fontFamily: fontNames.sansSemiBold,
    fontSize: 12,
    color: colors.textSecondary,
  },
  availChipTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  infoNoticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.surfaceWarm,
    borderRadius: radii.control,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
    marginVertical: spacing.sm,
  },
  infoNoticeText: {
    flex: 1,
    fontFamily: fontNames.sansRegular,
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  dpdpNoticeBox: {
    backgroundColor: colors.primaryLight,
    borderRadius: radii.control,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.primaryLight,
    marginBottom: spacing.md,
  },
  dpdpHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  dpdpBadgeText: {
    fontFamily: fontNames.sansBold,
    fontSize: 11,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 0.5,
  },
  dpdpBodyText: {
    fontFamily: fontNames.sansRegular,
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: spacing.md,
  },
  checkboxBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.borderDark,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    backgroundColor: colors.surface,
  },
  checkboxBoxChecked: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  checkboxLabel: {
    flex: 1,
    fontFamily: fontNames.sansRegular,
    fontSize: 13,
    color: colors.textPrimary,
    lineHeight: 19,
  },
  errorText: {
    fontFamily: fontNames.sansMedium,
    fontSize: 12,
    color: colors.danger,
    marginBottom: spacing.sm,
  },
  successContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
  },
  successIconWrap: {
    marginBottom: spacing.md,
  },
  successTitle: {
    fontFamily: fontNames.sansBold,
    fontSize: 24,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: 8,
  },
  successSubtitle: {
    fontFamily: fontNames.sansRegular,
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 20,
    marginBottom: spacing.lg,
  },
  pendingBadgeWrap: {
    alignItems: 'center',
    gap: 6,
    marginBottom: spacing.xl,
  },
  demoNoteText: {
    fontFamily: fontNames.sansRegular,
    fontSize: 11,
    color: colors.textMuted,
  },
  continueToAppBtn: {
    width: '100%',
    height: 54,
  },
  unitBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight + '25',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radii.md,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.primary + '35',
  },
  unitBannerText: {
    fontFamily: fontNames.sansSemiBold,
    fontSize: 13,
    color: colors.primary,
    marginLeft: spacing.xs,
    flex: 1,
  },
  localityContainer: {
    marginBottom: spacing.sm,
  },
  localityChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
    marginBottom: 8,
  },
  localityChip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#FFFFFF',
  },
  localityChipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight + '30',
  },
  localityChipText: {
    fontFamily: fontNames.sansMedium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  checkboxStatusCol: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minWidth: 54,
  },
  checkSquare: {
    width: 24,
    height: 24,
    borderRadius: radii.xs,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  checkSquareActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  checkStatusText: {
    fontFamily: fontNames.sansSemiBold,
    fontSize: 10,
    fontWeight: '700',
  },
  checkStatusTextActive: {
    color: colors.primary,
  },
  checkStatusTextInactive: {
    color: colors.textMuted,
  },
  pinCard: {
    backgroundColor: colors.surfaceWarm,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.md,
    width: '100%',
    marginBottom: spacing.lg,
  },
  pinCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  pinCardTitle: {
    fontFamily: fontNames.sansBold,
    fontSize: 14,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  pinCardDesc: {
    fontFamily: fontNames.sansRegular,
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
    lineHeight: 18,
  },
  pinInputsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  pinInputLabel: {
    fontFamily: fontNames.sansSemiBold,
    fontSize: 11,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  pinInputBox: {
    height: 44,
    backgroundColor: '#FFFFFF',
    borderRadius: radii.control,
    borderWidth: 1.5,
    borderColor: colors.border,
    textAlign: 'center',
    fontFamily: fontNames.sansBold,
    fontSize: 18,
    color: colors.textPrimary,
  },
  showPinFinishBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-end',
    marginTop: 2,
    marginBottom: 4,
  },
  showPinFinishText: {
    fontFamily: fontNames.sansMedium,
    fontSize: 11,
    color: colors.primary,
  },
  localityChipTextActive: {
    fontFamily: fontNames.sansSemiBold,
    color: colors.primary,
  },
});
