import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors, radii, spacing, typography } from '../../theme';
import { fontNames } from '../../theme/fonts';
import { useTranslation } from '../../i18n';
import { useAppStore } from '../../store';
import { UserRole } from '../../types';
import { Button } from '../Button';
import { TextField } from '../TextField';
import { ProgressSteps, StepItem } from '../ProgressSteps';
import { BackButton } from '../BackButton';
import { Chip } from '../Chip';
import { Badge } from '../Badge';
import { Screen } from '../Screen';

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

  // Step 2: Role
  const [selectedRole, setSelectedRole] = useState<UserRole>('volunteer');

  // Step 3: Details by Role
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

  const steps: StepItem[] = [
    { id: 'account', label: isHindi ? 'खाता' : 'Account' },
    { id: 'role', label: isHindi ? 'भूमिका' : 'Role' },
    { id: 'details', label: isHindi ? 'विवरण' : 'Details' },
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
      setCurrentStep(3);
    } else if (currentStep === 3) {
      if (!consentTerms) {
        setConsentError(isHindi ? 'कृपया जारी रखने के लिए नियम व गोपनीयता नीति स्वीकार करें' : 'Please accept terms & privacy policy');
        return;
      }
      setConsentError('');
      // Advance to Success screen (Step 4)
      setCurrentStep(4);
    }
  };

  const handleCompleteRegistration = () => {
    try {
      Haptics.selectionAsync();
    } catch {
      // Haptics optional
    }

    const newUser = {
      id: `u-${selectedRole}-new`,
      name: fullName.trim() || (selectedRole === 'senior' ? 'Asha Devi' : selectedRole === 'family' ? 'Vikram Devi' : 'Riya Sharma'),
      phone: `+91 ${mobile || '9876543210'}`,
      role: selectedRole,
      language: (isHindi ? 'hi' : 'en') as 'en' | 'hi',
      unitId: 'unit-jaipur-1',
      status: 'active' as const,
      emergencyContacts: emergencyContactName
        ? [{ name: emergencyContactName, phone: emergencyContactPhone || '+91 98765 00000', relation: 'Contact' }]
        : [],
    };

    setCurrentUser(newUser);
    setCurrentRole(selectedRole);
    onRegisterSuccess();
  };

  const toggleAvailability = (item: string) => {
    setVolunteerAvailability((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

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
          {isHindi ? 'पंजीकृत चैरिटेबल ट्रस्ट (REGD)' : 'Registered Charitable Trust (REGD)'}
        </Text>
      </View>

      {/* Progress Steps Header (Hidden on success screen) */}
      {currentStep < 4 && (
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
              title={isHindi ? 'आगे बढ़ें (Next)' : 'Continue'}
              onPress={handleNextStep}
              variant="primary"
              style={styles.nextBtn}
            />
          </View>
        </View>
      )}

      {/* STEP 1: Role Selection */}
      {currentStep === 1 && (
        <View style={styles.stepContainer}>
          <Text style={[styles.stepHeading, isHindi && styles.hindiHeading]}>
            {isHindi ? 'आपकी भूमिका क्या है?' : 'What is your role?'}
          </Text>
          <Text style={[styles.stepSubheading, isHindi && styles.hindiText]}>
            {isHindi ? 'वह भूमिका चुनें जिसके लिए आप पंजीकृत होना चाहते हैं' : 'Select how you would like to participate in Time Bank of India'}
          </Text>

          <View style={styles.roleCardsContainer}>
            {/* Volunteer Card */}
            <TouchableOpacity
              style={[
                styles.roleSelectCard,
                selectedRole === 'volunteer' && styles.roleSelectCardActive,
              ]}
              onPress={() => setSelectedRole('volunteer')}
              accessibilityRole="radio"
              accessibilityState={{ checked: selectedRole === 'volunteer' }}
              activeOpacity={0.85}
            >
              <View style={[styles.roleIconWrap, { backgroundColor: colors.primaryLight }]}>
                <Ionicons name="heart-outline" size={26} color={colors.primary} />
              </View>
              <View style={styles.roleCardTextWrap}>
                <Text style={[styles.roleCardTitle, isHindi && styles.hindiHeading]}>
                  {isHindi ? 'स्वयंसेवक (Volunteer)' : 'Volunteer'}
                </Text>
                <Text style={[styles.roleCardDesc, isHindi && styles.hindiText]}>
                  {isHindi
                    ? 'वरिष्ठ नागरिकों की मदद करें, घंटे अर्जित करें और एक दयालु समुदाय बनाएं।'
                    : 'Offer companionship, hospital visits, or tech support to seniors and earn time credits.'}
                </Text>
              </View>
              <View style={[styles.checkCircle, selectedRole === 'volunteer' && styles.checkCircleActive]}>
                {selectedRole === 'volunteer' && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
              </View>
            </TouchableOpacity>

            {/* Senior Citizen Card */}
            <TouchableOpacity
              style={[
                styles.roleSelectCard,
                selectedRole === 'senior' && styles.roleSelectCardActive,
              ]}
              onPress={() => setSelectedRole('senior')}
              accessibilityRole="radio"
              accessibilityState={{ checked: selectedRole === 'senior' }}
              activeOpacity={0.85}
            >
              <View style={[styles.roleIconWrap, { backgroundColor: colors.accentLight }]}>
                <Ionicons name="people-outline" size={26} color={colors.accentDark} />
              </View>
              <View style={styles.roleCardTextWrap}>
                <Text style={[styles.roleCardTitle, isHindi && styles.hindiHeading]}>
                  {isHindi ? 'वरिष्ठ नागरिक (Senior Citizen)' : 'Senior Citizen'}
                </Text>
                <Text style={[styles.roleCardDesc, isHindi && styles.hindiText]}>
                  {isHindi
                    ? 'अपनी दैनिक ज़रूरतों, अस्पताल जाने या घर की बातचीत के लिए सहयोग पाएं।'
                    : 'Request verified assistance with hospital visits, digital tasks, and daily errands.'}
                </Text>
              </View>
              <View style={[styles.checkCircle, selectedRole === 'senior' && styles.checkCircleActive]}>
                {selectedRole === 'senior' && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
              </View>
            </TouchableOpacity>

            {/* Family Member Card */}
            <TouchableOpacity
              style={[
                styles.roleSelectCard,
                selectedRole === 'family' && styles.roleSelectCardActive,
              ]}
              onPress={() => setSelectedRole('family')}
              accessibilityRole="radio"
              accessibilityState={{ checked: selectedRole === 'family' }}
              activeOpacity={0.85}
            >
              <View style={[styles.roleIconWrap, { backgroundColor: colors.infoLight }]}>
                <Ionicons name="shield-checkmark-outline" size={26} color={colors.info} />
              </View>
              <View style={styles.roleCardTextWrap}>
                <Text style={[styles.roleCardTitle, isHindi && styles.hindiHeading]}>
                  {isHindi ? 'परिवार के सदस्य (Family Member)' : 'Family Member'}
                </Text>
                <Text style={[styles.roleCardDesc, isHindi && styles.hindiText]}>
                  {isHindi
                    ? 'दूर रहकर भी अपने वरिष्ठ परिजनों की देखभाल और यात्राओं पर नज़र रखें।'
                    : 'Coordinate care, schedule requests, and monitor visit logs for your elder family members.'}
                </Text>
              </View>
              <View style={[styles.checkCircle, selectedRole === 'family' && styles.checkCircleActive]}>
                {selectedRole === 'family' && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
              </View>
            </TouchableOpacity>
          </View>

          <Button
            title={isHindi ? 'आगे बढ़ें (Next)' : 'Continue'}
            onPress={handleNextStep}
            variant="primary"
            style={styles.nextBtn}
          />
        </View>
      )}

      {/* STEP 2: Details by Role */}
      {currentStep === 2 && (
        <View style={styles.stepContainer}>
          <Text style={[styles.stepHeading, isHindi && styles.hindiHeading]}>
            {isHindi ? 'अतिरिक्त विवरण' : 'Role Details'}
          </Text>
          <Text style={[styles.stepSubheading, isHindi && styles.hindiText]}>
            {selectedRole === 'volunteer'
              ? isHindi ? 'स्वयंसेवक के रूप में अपनी उपलब्धता बताएं' : 'Set your volunteering availability and unit'
              : selectedRole === 'senior'
              ? isHindi ? 'वरिष्ठ नागरिक सहायता के लिए विवरण' : 'Details for elder care and support'
              : isHindi ? 'परिजन को जोड़ने का विवरण' : 'Details of the elder to link'}
          </Text>

          <View style={styles.formCard}>
            {/* If Volunteer */}
            {selectedRole === 'volunteer' && (
              <>
                <TextField
                  label={isHindi ? 'शहर / इकाई' : 'City / Unit'}
                  value={cityOrArea}
                  onChangeText={setCityOrArea}
                  leadingIcon="location-outline"
                  isHindi={isHindi}
                />

                <Text style={[styles.chipsLabel, isHindi && styles.hindiText]}>
                  {isHindi ? 'उपलब्धता (Availability):' : 'Availability:'}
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
                      ? 'सुरक्षा नीति: इकाई प्रशासक (Unit Admin) आपके प्रोफ़ाइल की समीक्षा और सत्यापन करेगा। ऐप में कोई आधार/आईडी नंबर एकत्र नहीं किया जाता है।'
                      : 'Safety Notice: Your local Unit Admin reviews and verifies volunteer profiles. No national ID numbers are collected in the app.'}
                  </Text>
                </View>
              </>
            )}

            {/* If Senior */}
            {selectedRole === 'senior' && (
              <>
                <TextField
                  label={isHindi ? 'इलाका / शहर' : 'Neighborhood / City'}
                  placeholder={isHindi ? 'उदा. मालवीय नगर, जयपुर' : 'e.g. Malviya Nagar, Jaipur'}
                  leadingIcon="location-outline"
                  value={cityOrArea}
                  onChangeText={setCityOrArea}
                  isHindi={isHindi}
                />

                <TextField
                  label={isHindi ? 'आपातकालीन संपर्क नाम' : 'Emergency Contact Name'}
                  placeholder={isHindi ? 'उदा. संजय शर्मा (पुत्र)' : 'e.g. Sanjay Sharma (Son)'}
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
              title={isHindi ? 'आगे बढ़ें (Next)' : 'Continue'}
              onPress={handleNextStep}
              variant="primary"
              style={styles.nextBtn}
            />
          </View>
        </View>
      )}

      {/* STEP 3: Consent & DPDP Notice */}
      {currentStep === 3 && (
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
              title={isHindi ? 'खाता बनाएं (Submit)' : 'Create Account'}
              onPress={handleNextStep}
              variant="primary"
              style={styles.nextBtn}
            />
          </View>
        </View>
      )}

      {/* STEP 4: Success & Confirmation */}
      {currentStep === 4 && (
        <View style={styles.successContainer}>
          <View style={styles.successIconWrap}>
            <Ionicons name="checkmark-circle" size={68} color={colors.success} />
          </View>

          <Text style={[styles.successTitle, isHindi && styles.hindiHeading]}>
            {isHindi ? 'खाता सफलतापूर्वक बना!' : 'Registration Complete!'}
          </Text>

          <Text style={[styles.successSubtitle, isHindi && styles.hindiText]}>
            {isHindi
              ? `स्वागत है, ${fullName || 'साथी'}! टाइम बैंक ऑफ इंडिया परिवार में आपका स्वागत है।`
              : `Welcome, ${fullName || 'Friend'}! Your account has been registered with Time Bank of India.`}
          </Text>

          {/* Volunteer Status Badge */}
          {selectedRole === 'volunteer' && (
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

          <Button
            title={isHindi ? 'ऐप में जारी रखें (Continue)' : 'Continue to App'}
            onPress={handleCompleteRegistration}
            variant="primary"
            style={styles.continueToAppBtn}
          />
        </View>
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
});
