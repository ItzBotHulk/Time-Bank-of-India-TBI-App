import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors, radii, spacing, typography } from '../../theme';
import { fontNames } from '../../theme/fonts';
import { useTranslation } from '../../i18n';
import { useAppStore } from '../../store';
import { UserRole } from '../../types';
import { Button } from '../Button';
import { BackButton } from '../BackButton';
import { Screen } from '../Screen';

export interface RoleSelectionScreenProps {
  onContinue: () => void;
  onBack?: () => void;
}

export const RoleSelectionScreen: React.FC<RoleSelectionScreenProps> = ({
  onContinue,
  onBack,
}) => {
  const insets = useSafeAreaInsets();
  const { t, language } = useTranslation();
  const isHindi = language === 'hi';

  const currentRole = useAppStore((state) => state.currentRole);
  const setCurrentRole = useAppStore((state) => state.setCurrentRole);
  const setCurrentUser = useAppStore((state) => state.setCurrentUser);

  const [selectedRole, setSelectedRole] = useState<UserRole>(currentRole || 'volunteer');

  const handleSelect = (role: UserRole) => {
    setSelectedRole(role);
    try {
      Haptics.selectionAsync();
    } catch {
      // Haptics optional
    }
  };

  const handleContinue = () => {
    setCurrentRole(selectedRole);
    if (selectedRole === 'senior') {
      setCurrentUser({
        id: 'u-sen-1',
        name: 'Asha Devi',
        phone: '+91 98111 22334',
        role: 'senior',
        language: 'hi',
        unitId: 'unit-jaipur-1',
        status: 'active',
        emergencyContacts: [{ name: 'Vikram Devi', phone: '+91 98222 33445', relation: 'Son' }],
      });
    } else if (selectedRole === 'family') {
      setCurrentUser({
        id: 'u-fam-1',
        name: 'Vikram Devi',
        phone: '+91 98222 33445',
        role: 'family',
        language: 'en',
        unitId: 'unit-jaipur-1',
        status: 'active',
        emergencyContacts: [],
      });
    } else {
      setCurrentUser({
        id: 'u-vol-1',
        name: 'Riya Sharma',
        phone: '+91 98765 43210',
        role: 'volunteer',
        language: 'en',
        unitId: 'unit-jaipur-1',
        status: 'active',
        emergencyContacts: [{ name: 'Sanjay Sharma', phone: '+91 98765 00001', relation: 'Father' }],
      });
    }
    onContinue();
  };

  return (
    <Screen
      backgroundColor={colors.background}
      header={
        onBack ? (
          <View style={[styles.topHeader, { paddingTop: insets.top + spacing.xs }]}>
            <BackButton onPress={onBack} />
          </View>
        ) : null
      }
      footer={
        <Button
          title={isHindi ? 'जारी रखें (Continue)' : 'Continue'}
          onPress={handleContinue}
          variant="primary"
          style={styles.continueBtn}
        />
      }
      contentContainerStyle={[
        styles.container,
        !onBack && { paddingTop: insets.top + spacing.md },
      ]}
    >
      {/* Headings */}
      <View style={styles.titleSection}>
        <Text
          style={[styles.mainHeading, isHindi && styles.hindiHeading]}
          maxFontSizeMultiplier={1.3}
        >
          {isHindi ? 'आप कौन हैं?' : 'Who are you?'}
        </Text>
        <Text
          style={[styles.subHeading, isHindi && styles.hindiSubHeading]}
          maxFontSizeMultiplier={1.2}
        >
          {isHindi
            ? 'आरंभ करने के लिए अपनी भूमिका चुनें'
            : 'Choose your role to get started with Time Bank'}
        </Text>
      </View>

      {/* Three Tall Cards */}
      <View style={styles.cardsList}>
        {/* Card 1: Volunteer */}
        <TouchableOpacity
          style={[
            styles.roleCard,
            selectedRole === 'volunteer' && styles.roleCardSelected,
          ]}
          onPress={() => handleSelect('volunteer')}
          accessibilityRole="radio"
          accessibilityState={{ checked: selectedRole === 'volunteer' }}
          accessibilityLabel={isHindi ? 'स्वयंसेवक' : 'Volunteer'}
          activeOpacity={0.88}
        >
          <View style={[styles.iconCircle, { backgroundColor: colors.primaryLight }]}>
            <Ionicons name="heart-outline" size={32} color={colors.primary} />
          </View>

          <View style={styles.cardContent}>
            <View style={styles.titleRow}>
              <Text style={[styles.cardTitle, isHindi && styles.hindiHeading]}>
                {isHindi ? 'स्वयंसेवक' : 'Volunteer'}
              </Text>
              <View
                style={[
                  styles.checkCircle,
                  selectedRole === 'volunteer' && styles.checkCircleActive,
                ]}
              >
                {selectedRole === 'volunteer' && (
                  <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                )}
              </View>
            </View>

            <Text style={[styles.cardDesc, isHindi && styles.hindiText]}>
              {isHindi
                ? 'वरिष्ठ नागरिकों को सहायता दें, समय बैंक में घंटे जमा करें और एक दयालु भारत का निर्माण करें।'
                : 'Offer companionship, errands, and hospital visits to earn audited time credits in your community.'}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Card 2: Senior Citizen */}
        <TouchableOpacity
          style={[
            styles.roleCard,
            selectedRole === 'senior' && styles.roleCardSelected,
          ]}
          onPress={() => handleSelect('senior')}
          accessibilityRole="radio"
          accessibilityState={{ checked: selectedRole === 'senior' }}
          accessibilityLabel={isHindi ? 'वरिष्ठ नागरिक' : 'Senior Citizen'}
          activeOpacity={0.88}
        >
          <View style={[styles.iconCircle, { backgroundColor: colors.accentLight }]}>
            <Ionicons name="people-outline" size={32} color={colors.accentDark} />
          </View>

          <View style={styles.cardContent}>
            <View style={styles.titleRow}>
              <Text style={[styles.cardTitle, isHindi && styles.hindiHeading]}>
                {isHindi ? 'वरिष्ठ नागरिक' : 'Senior Citizen'}
              </Text>
              <View
                style={[
                  styles.checkCircle,
                  selectedRole === 'senior' && styles.checkCircleActive,
                ]}
              >
                {selectedRole === 'senior' && (
                  <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                )}
              </View>
            </View>

            <Text style={[styles.cardDesc, isHindi && styles.hindiText]}>
              {isHindi
                ? 'अस्पताल जाने, दवा लाने, या सहायता कॉल के लिए अपने मोहल्ले के सत्यापित स्वयंसेवकों से जुड़ें।'
                : 'Request friendly assistance for medical visits, phone call support, and everyday care with dignity.'}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Card 3: Family Member */}
        <TouchableOpacity
          style={[
            styles.roleCard,
            selectedRole === 'family' && styles.roleCardSelected,
          ]}
          onPress={() => handleSelect('family')}
          accessibilityRole="radio"
          accessibilityState={{ checked: selectedRole === 'family' }}
          accessibilityLabel={isHindi ? 'परिवार के सदस्य' : 'Family Member'}
          activeOpacity={0.88}
        >
          <View style={[styles.iconCircle, { backgroundColor: colors.infoLight }]}>
            <Ionicons name="shield-checkmark-outline" size={32} color={colors.info} />
          </View>

          <View style={styles.cardContent}>
            <View style={styles.titleRow}>
              <Text style={[styles.cardTitle, isHindi && styles.hindiHeading]}>
                {isHindi ? 'परिवार के सदस्य' : 'Family Member'}
              </Text>
              <View
                style={[
                  styles.checkCircle,
                  selectedRole === 'family' && styles.checkCircleActive,
                ]}
              >
                {selectedRole === 'family' && (
                  <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                )}
              </View>
            </View>

            <Text style={[styles.cardDesc, isHindi && styles.hindiText]}>
              {isHindi
                ? 'अपने बुज़ुर्ग परिजनों की देखभाल की योजना बनाएं और सेवा यात्राओं की वास्तविक स्थिति देखें।'
                : 'Monitor care, schedule service requests, and view verified visit updates for your elders.'}
            </Text>
          </View>
        </TouchableOpacity>
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.lg,
  },
  topHeader: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xs,
  },
  titleSection: {
    marginBottom: spacing.lg,
    marginTop: spacing.xs,
  },
  mainHeading: {
    fontFamily: fontNames.sansBold,
    fontSize: 28,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  hindiHeading: {
    fontFamily: fontNames.devanagariBold,
    fontSize: 26,
    lineHeight: 34,
  },
  subHeading: {
    fontFamily: fontNames.sansRegular,
    fontSize: 15,
    color: colors.textSecondary,
    marginTop: 6,
  },
  hindiSubHeading: {
    fontFamily: fontNames.devanagariRegular,
    fontSize: 15,
    lineHeight: 22,
  },
  cardsList: {
    gap: spacing.md,
  },
  roleCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  roleCardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySubtle,
    shadowOpacity: 0.08,
  },
  iconCircle: {
    width: 54,
    height: 54,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  cardContent: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  cardTitle: {
    fontFamily: fontNames.sansBold,
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: radii.full,
    borderWidth: 1.5,
    borderColor: colors.borderDark,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  checkCircleActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  cardDesc: {
    fontFamily: fontNames.sansRegular,
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 19,
  },
  hindiText: {
    fontFamily: fontNames.devanagariRegular,
    fontSize: 13,
    lineHeight: 20,
  },
  continueBtn: {
    height: 54,
  },
});
