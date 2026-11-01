import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, spacing, typography, scaleFontSize } from '../theme';
import { fontNames } from '../theme/fonts';
import { useTranslation } from '../i18n';
import { useAppStore } from '../store';
import { UserRole, User } from '../types';
import { BottomSheet } from './BottomSheet';
import { Badge } from './Badge';
import { tbiApi } from '../services/tbiApi';

export interface RoleSwitcherModalProps {
  visible: boolean;
  onClose: () => void;
  onRoleChanged?: (role: UserRole) => void;
}

interface PersonaOption {
  id: string;
  name: string;
  role: UserRole;
  roles: UserRole[];
  phone: string;
  unitId: string;
  pincode: string;
  locality: string;
  language: 'en' | 'hi';
  verificationBadge: string;
  badgeVariant: 'success' | 'warning' | 'info' | 'danger';
  initials: string;
  badgeColor: string;
}

export const RoleSwitcherModal: React.FC<RoleSwitcherModalProps> = ({
  visible,
  onClose,
  onRoleChanged,
}) => {
  const { t, language } = useTranslation();
  const isHindi = language === 'hi';

  const currentRole = useAppStore((state) => state.currentRole);
  const currentUser = useAppStore((state) => state.currentUser);
  const setCurrentRole = useAppStore((state) => state.setCurrentRole);
  const setCurrentUser = useAppStore((state) => state.setCurrentUser);
  const textScale = useAppStore((state) => state.textScale);

  const [showPersonas, setShowPersonas] = useState(false);

  // User's own multi-roles
  const userRoles: UserRole[] =
    currentUser?.roles && currentUser.roles.length > 0
      ? currentUser.roles
      : [currentUser?.role || currentRole];

  const roleDetails: Record<
    UserRole,
    { title: string; desc: string; icon: keyof typeof Ionicons.glyphMap; color: string }
  > = {
    volunteer: {
      title: isHindi ? 'स्वयंसेवक' : 'Volunteer',
      desc: isHindi
        ? 'पड़ोस के वरिष्ठ नागरिकों की सहायता करें और समय क्रेडिट अर्जित करें।'
        : 'Accept nearby requests, accompany seniors, and earn time credits.',
      icon: 'heart-outline',
      color: colors.primary,
    },
    senior: {
      title: isHindi ? 'वरिष्ठ नागरिक' : 'Senior Citizen',
      desc: isHindi
        ? 'दैनिक कार्यों, अस्पताल या बातचीत के लिए सत्यापित सहायता प्राप्त करें।'
        : 'Request verified assistance with hospital visits and daily errands.',
      icon: 'people-outline',
      color: colors.accentDark,
    },
    family: {
      title: isHindi ? 'परिवार के सदस्य' : 'Family Member',
      desc: isHindi
        ? 'दूर रहकर भी माता-पिता की देखभाल और यात्राओं पर नज़र रखें।'
        : 'Coordinate care, schedule visits, and review doorstep verification.',
      icon: 'shield-checkmark-outline',
      color: colors.info,
    },
    unit_admin: {
      title: 'Unit Admin',
      desc: 'Unit Administration',
      icon: 'briefcase-outline',
      color: colors.textPrimary,
    },
    trust_admin: {
      title: 'Trust Admin',
      desc: 'Central Trust Administration',
      icon: 'shield-outline',
      color: colors.textPrimary,
    },
  };

  const handleSwitchUserRole = async (newRole: UserRole) => {
    if (newRole === currentRole) {
      onClose();
      return;
    }

    try {
      if (currentUser?.id) {
        await tbiApi.switchActiveRole(currentUser.id, newRole);
      }
    } catch {
      // Handled via local mock fallback
    }

    setCurrentRole(newRole);
    if (currentUser) {
      setCurrentUser({
        ...currentUser,
        activeRole: newRole,
        role: newRole,
      });
    }

    if (onRoleChanged) onRoleChanged(newRole);
    onClose();
  };

  const personas: PersonaOption[] = [
    {
      id: 'u-dual-1',
      name: 'Kailash Chand',
      role: 'senior',
      roles: ['senior', 'volunteer'],
      phone: '+91 98333 44556',
      unitId: 'unit-jaipur-1',
      pincode: '302015',
      locality: 'Bapu Nagar',
      language: 'hi',
      verificationBadge: isHindi ? 'दोहरी भूमिका • सत्यापित' : 'Dual Role • Verified',
      badgeVariant: 'success',
      initials: 'K',
      badgeColor: '#059669',
    },
    {
      id: 'u-vol-1',
      name: 'Riya Sharma',
      role: 'volunteer',
      roles: ['volunteer'],
      phone: '+91 98765 43210',
      unitId: 'unit-jaipur-1',
      pincode: '302017',
      locality: 'Malviya Nagar',
      language: 'en',
      verificationBadge: isHindi ? 'सत्यापित' : 'Verified',
      badgeVariant: 'success',
      initials: 'R',
      badgeColor: colors.accent,
    },
    {
      id: 'u-vol-ravi',
      name: 'Ravi Kumar',
      role: 'volunteer',
      roles: ['volunteer'],
      phone: '+91 98333 44556',
      unitId: 'unit-jaipur-1',
      pincode: '302017',
      locality: 'Malviya Nagar',
      language: 'hi',
      verificationBadge: isHindi ? 'पुनः जमा आवश्यक' : 'Needs Resubmission',
      badgeVariant: 'warning',
      initials: 'R',
      badgeColor: '#D97706',
    },
    {
      id: 'u-sen-1',
      name: 'Asha Devi',
      role: 'senior',
      roles: ['senior'],
      phone: '+91 98111 22334',
      unitId: 'unit-jaipur-1',
      pincode: '302017',
      locality: 'Malviya Nagar',
      language: 'hi',
      verificationBadge: isHindi ? 'सत्यापित' : 'Verified',
      badgeVariant: 'success',
      initials: 'A',
      badgeColor: colors.primary,
    },
    {
      id: 'u-fam-1',
      name: 'Vikram Devi',
      role: 'family',
      roles: ['family'],
      phone: '+91 98222 33445',
      unitId: 'unit-jaipur-1',
      pincode: '302017',
      locality: 'Malviya Nagar',
      language: 'en',
      verificationBadge: isHindi ? 'पारिवारिक सदस्य' : 'Family Member',
      badgeVariant: 'info',
      initials: 'V',
      badgeColor: '#3B82F6',
    },
  ];

  const handleSelectPersona = (p: PersonaOption) => {
    setCurrentRole(p.role);
    setCurrentUser({
      id: p.id,
      name: p.name,
      phone: p.phone,
      role: p.role,
      roles: p.roles,
      activeRole: p.role,
      language: p.language,
      unitId: p.unitId,
      pincode: p.pincode,
      locality: p.locality,
      status: 'active',
      consentShareVisitsWithFamily: p.role === 'senior',
      emergencyContacts: [],
    });

    if (onRoleChanged) onRoleChanged(p.role);
    onClose();
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={t('roleSwitcher.switchRoleTitle') || (isHindi ? 'सक्रिय भूमिका बदलें' : 'Switch Active Role')}
    >
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Section 1: User's Account Roles */}
        <Text style={[styles.sectionTitle, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
          {t('roleSwitcher.yourRoles') || (isHindi ? 'आपके खाते की भूमिकाएं:' : 'Your Account Roles:')}
        </Text>

        {userRoles.map((role) => {
          const isActive = currentRole === role;
          const info = roleDetails[role] || roleDetails.volunteer;

          return (
            <TouchableOpacity
              key={role}
              onPress={() => handleSwitchUserRole(role)}
              style={[styles.userRoleCard, isActive && styles.userRoleCardActive]}
              accessibilityRole="button"
              accessibilityLabel={`${info.title}. ${isActive ? 'Active role' : 'Tap to switch'}`}
              activeOpacity={0.8}
            >
              <View style={[styles.roleIconWrap, { backgroundColor: info.color + '20' }]}>
                <Ionicons name={info.icon} size={22} color={info.color} />
              </View>

              <View style={styles.roleTextWrap}>
                <View style={styles.titleRow}>
                  <Text style={[styles.roleTitle, isHindi && styles.hindiHeading]}>
                    {info.title}
                  </Text>
                  {isActive && (
                    <View style={styles.activePill}>
                      <Ionicons name="checkmark-circle" size={14} color="#FFFFFF" style={{ marginRight: 4 }} />
                      <Text style={styles.activePillText}>
                        {isHindi ? 'सक्रिय' : 'Active'}
                      </Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.roleDesc, isHindi && styles.hindiText]} numberOfLines={2}>
                  {info.desc}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}

        {/* Collapsible Section: Demo Personas for testing */}
        <TouchableOpacity
          onPress={() => setShowPersonas(!showPersonas)}
          style={styles.personaToggleBtn}
          accessibilityRole="button"
        >
          <Text style={styles.personaToggleText}>
            {isHindi ? 'डेमो खाता बदलें' : 'Switch Demo Account'}
          </Text>
          <Ionicons
            name={showPersonas ? 'chevron-up-outline' : 'chevron-down-outline'}
            size={16}
            color={colors.primary}
          />
        </TouchableOpacity>

        {showPersonas && (
          <View style={styles.personasList}>
            {personas.map((persona) => {
              const isActive = currentUser?.id === persona.id;
              return (
                <TouchableOpacity
                  key={persona.id}
                  onPress={() => handleSelectPersona(persona)}
                  style={[styles.personaCard, isActive && styles.personaCardActive]}
                  activeOpacity={0.8}
                >
                  <View style={[styles.avatarBadge, { backgroundColor: persona.badgeColor }]}>
                    <Text style={styles.badgeText}>{persona.initials}</Text>
                  </View>
                  <View style={styles.personaInfo}>
                    <View style={styles.titleRow}>
                      <Text style={styles.personaName}>{persona.name}</Text>
                      <Badge
                        label={persona.verificationBadge}
                        variant={persona.badgeVariant}
                        isHindi={isHindi}
                      />
                    </View>
                    <Text style={styles.personaSubtitle}>
                      {persona.roles.join(' + ')} • {persona.locality}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    paddingBottom: spacing.lg,
  },
  sectionTitle: {
    fontFamily: fontNames.sansSemiBold,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
    fontSize: 13,
  },
  userRoleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: spacing.md,
    marginBottom: 4,
  },
  userRoleCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySubtle,
  },
  roleIconWrap: {
    width: 44,
    height: 44,
    borderRadius: radii.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleTextWrap: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  roleTitle: {
    fontFamily: fontNames.sansBold,
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  roleDesc: {
    fontFamily: fontNames.sansRegular,
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.round,
  },
  activePillText: {
    fontFamily: fontNames.sansBold,
    fontSize: 11,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  personaToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    marginTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  personaToggleText: {
    fontFamily: fontNames.sansSemiBold,
    fontSize: 12,
    color: colors.primary,
  },
  personasList: {
    gap: 8,
    marginTop: 4,
  },
  personaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: 10,
  },
  personaCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySubtle,
  },
  avatarBadge: {
    width: 36,
    height: 36,
    borderRadius: radii.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  personaInfo: {
    flex: 1,
  },
  personaName: {
    fontFamily: fontNames.sansBold,
    fontSize: 13,
    color: colors.textPrimary,
  },
  personaSubtitle: {
    fontFamily: fontNames.sansRegular,
    fontSize: 11,
    color: colors.textSecondary,
  },
  hindiHeading: {
    fontFamily: fontNames.devanagariBold,
  },
  hindiText: {
    fontFamily: fontNames.devanagariRegular,
  },
});
