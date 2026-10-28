import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, radii, spacing, typography, scaleFontSize } from '../theme';
import { useTranslation } from '../i18n';
import { useAppStore } from '../store';
import { UserRole } from '../types';
import { BottomSheet } from './BottomSheet';

export interface RoleSwitcherModalProps {
  visible: boolean;
  onClose: () => void;
  onRoleChanged?: (role: UserRole) => void;
}

export const RoleSwitcherModal: React.FC<RoleSwitcherModalProps> = ({
  visible,
  onClose,
  onRoleChanged,
}) => {
  const { t, language } = useTranslation();
  const currentRole = useAppStore((state) => state.currentRole);
  const setCurrentRole = useAppStore((state) => state.setCurrentRole);
  const setCurrentUser = useAppStore((state) => state.setCurrentUser);
  const textScale = useAppStore((state) => state.textScale);

  const selectRole = (role: UserRole) => {
    setCurrentRole(role);
    if (role === 'senior') {
      setCurrentUser({
        id: 'u-sen-1',
        name: 'Asha Devi',
        phone: '+91 98111 22334',
        role: 'senior',
        language: 'hi',
        unitId: 'unit-jaipur-1',
        status: 'active',
        consentShareVisitsWithFamily: true,
        emergencyContacts: [{ name: 'Vikram Devi', phone: '+91 98222 33445', relation: 'Son' }],
      });
    } else if (role === 'family') {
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

    if (onRoleChanged) onRoleChanged(role);
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} title={t('common.switchRole')}>
      <View style={styles.container}>
        <Text style={[styles.hint, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
          {language === 'hi'
            ? 'डेमो के लिए नीचे दी गई भूमिकाओं में से एक चुनें:'
            : 'For Thursday competition demo: switch roles instantaneously to demonstrate all perspectives.'}
        </Text>

        <TouchableOpacity
          onPress={() => selectRole('volunteer')}
          style={[styles.roleCard, currentRole === 'volunteer' && styles.roleCardActive]}>
          <View style={styles.badgeAmber}>
            <Text style={styles.badgeText}>R</Text>
          </View>
          <View style={styles.roleInfo}>
            <Text style={styles.roleTitle}>{t('auth.roleVolunteer')}</Text>
            <Text style={styles.roleSubtitle}>
              {language === 'hi'
                ? 'रिया शर्मा • 12 घंटे सहेजे गए • जयपुर'
                : 'Riya Sharma • 12 Hrs Saved • Jaipur'}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => selectRole('senior')}
          style={[styles.roleCard, currentRole === 'senior' && styles.roleCardActive]}>
          <View style={styles.badgeTeal}>
            <Text style={styles.badgeText}>A</Text>
          </View>
          <View style={styles.roleInfo}>
            <Text style={styles.roleTitle}>{t('auth.roleSenior')}</Text>
            <Text style={styles.roleSubtitle}>
              {language === 'hi'
                ? 'आशा देवी • उच्च कंट्रास्ट 56dp इंटरफेस'
                : 'Asha Devi • High-Contrast Large 56dp UI'}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => selectRole('family')}
          style={[styles.roleCard, currentRole === 'family' && styles.roleCardActive]}>
          <View style={styles.badgeBlue}>
            <Text style={styles.badgeText}>V</Text>
          </View>
          <View style={styles.roleInfo}>
            <Text style={styles.roleTitle}>{t('auth.roleFamily')}</Text>
            <Text style={styles.roleSubtitle}>
              {language === 'hi'
                ? 'विक्रम देवी (आशा देवी के पुत्र) • दूरस्थ ट्रैकिंग'
                : "Vikram Devi (Asha Devi's Son) • Remote Tracking"}
            </Text>
          </View>
        </TouchableOpacity>
      </View>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },
  hint: {
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    backgroundColor: colors.surface,
    gap: spacing.md,
  },
  roleCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySubtle,
  },
  badgeAmber: {
    width: 40,
    height: 40,
    borderRadius: radii.round,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeTeal: {
    width: 40,
    height: 40,
    borderRadius: radii.round,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeBlue: {
    width: 40,
    height: 40,
    borderRadius: radii.round,
    backgroundColor: '#3B82F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: colors.textInverse,
    fontWeight: '800',
    fontSize: 16,
  },
  roleInfo: {
    flex: 1,
  },
  roleTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  roleSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
