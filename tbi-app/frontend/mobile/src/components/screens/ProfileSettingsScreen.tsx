import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Switch,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { colors, radii, spacing, typography, scaleFontSize, accessibility } from '../../theme';
import { useTranslation } from '../../i18n';
import { useAppStore } from '../../store';
import { Card } from '../Card';
import { Button } from '../Button';
import { BottomSheet } from '../BottomSheet';
import { formatNameDisplay, formatLocationDisplay } from '../../utils';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface ProfileSettingsScreenProps {
  onLogout?: () => void;
  onOpenRoleModal?: () => void;
}

export const ProfileSettingsScreen: React.FC<ProfileSettingsScreenProps> = ({
  onLogout,
  onOpenRoleModal,
}) => {
  const insets = useSafeAreaInsets();
  const TAB_BAR_HEIGHT = 80;
  const bottomPadding = insets.bottom + TAB_BAR_HEIGHT + spacing.md;

  const { t, language, setLanguage } = useTranslation();
  const currentUser = useAppStore((state) => state.currentUser);
  const currentRole = useAppStore((state) => state.currentRole);
  const textScale = useAppStore((state) => state.textScale);
  const setTextScale = useAppStore((state) => state.setTextScale);

  const seniorConsent = useAppStore((state) => state.seniorConsentShareVisitsWithFamily);
  const setSeniorConsent = useAppStore((state) => state.setSeniorConsentShareVisitsWithFamily);

  const [shareConsent, setShareConsent] = useState(seniorConsent);
  const [locationConsent, setLocationConsent] = useState(true);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const handleTextScaleChange = (scale: number) => {
    setTextScale(scale);
  };

  const handleToggleConsent = (val: boolean) => {
    setShareConsent(val);
    setSeniorConsent(val);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: bottomPadding }]}
        showsVerticalScrollIndicator={false}>
        {/* Profile Card */}
        <Card style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarLetter}>
              {currentUser?.name ? currentUser.name.charAt(0) : 'R'}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={[styles.name, { fontSize: scaleFontSize(typography.sizes.titleMd, textScale) }]}>
              {formatNameDisplay(currentUser?.name || 'Riya Sharma', language)}
            </Text>
            <Text style={styles.phone}>{currentUser?.phone || '+91 98765 43210'}</Text>
            <View style={styles.badgeRow}>
              <View style={styles.roleBadge}>
                <Text style={styles.roleBadgeText}>
                  {currentRole === 'senior'
                    ? t('profile.roleSeniorCitizen')
                    : currentRole === 'family'
                    ? t('profile.roleFamilyMember')
                    : t('profile.roleActiveVolunteer')}
                </Text>
              </View>
              <Text style={styles.unitText}>{t('profile.unitJaipur')}</Text>
            </View>
          </View>
        </Card>

        {/* Preferences Section: Group Language & Text Size */}
        <View style={styles.groupedSection}>
          {/* 1. Language Setting */}
          <View style={styles.settingBlock}>
            <Text style={[styles.sectionTitle, { fontSize: scaleFontSize(typography.sizes.titleSm, textScale) }]}>
              {t('profile.language')}
            </Text>
            <View style={styles.pillRow}>
              <TouchableOpacity
                onPress={() => setLanguage('en')}
                style={[styles.pillBtn, language === 'en' && styles.pillBtnActive]}>
                <Text style={[styles.pillBtnText, language === 'en' && styles.pillBtnTextActive]}>
                  English
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setLanguage('hi')}
                style={[styles.pillBtn, language === 'hi' && styles.pillBtnActive]}>
                <Text style={[styles.pillBtnText, language === 'hi' && styles.pillBtnTextActive]}>
                  हिंदी (Hindi)
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.sectionDivider} />

          {/* 2. Text Size Setting (App-Wide Scaling) */}
          <View style={styles.settingBlock}>
            <Text style={[styles.sectionTitle, { fontSize: scaleFontSize(typography.sizes.titleSm, textScale) }]}>
              {t('profile.textSize')}
            </Text>
            <View style={styles.pillRow}>
              <TouchableOpacity
                onPress={() => handleTextScaleChange(1.0)}
                style={[styles.pillBtn, textScale === 1.0 && styles.pillBtnActive]}>
                <Text style={[styles.pillBtnText, textScale === 1.0 && styles.pillBtnTextActive]}>
                  {t('profile.textSizeNormal')} (1.0x)
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleTextScaleChange(1.25)}
                style={[styles.pillBtn, textScale === 1.25 && styles.pillBtnActive]}>
                <Text style={[styles.pillBtnText, textScale === 1.25 && styles.pillBtnTextActive]}>
                  {t('profile.textSizeLarge')} (1.25x)
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleTextScaleChange(1.5)}
                style={[styles.pillBtn, textScale === 1.5 && styles.pillBtnActive]}>
                <Text style={[styles.pillBtnText, textScale === 1.5 && styles.pillBtnTextActive]}>
                  {t('profile.textSizeXL')} (1.5x)
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* 3. Emergency Contacts */}
        <View style={styles.groupedSection}>
          <Text style={[styles.sectionTitle, { fontSize: scaleFontSize(typography.sizes.titleSm, textScale) }]}>
            {t('profile.emergencyContacts')}
          </Text>
          <View style={styles.contactItem}>
            <View>
              <Text style={styles.contactName}>
                {formatNameDisplay('Sanjay Sharma', language)} ({t('profile.emergencyContactRelationFather')})
              </Text>
              <Text style={styles.contactPhone}>+91 98765 00001</Text>
            </View>
            <Text style={styles.primaryContactLabel}>{t('profile.primaryContact')}</Text>
          </View>
        </View>

        {/* 4. DPDP Act 2023 Privacy & Consent */}
        <View style={styles.groupedSection}>
          <Text style={[styles.sectionTitle, { fontSize: scaleFontSize(typography.sizes.titleSm, textScale) }]}>
            {t('profile.consentHeading')}
          </Text>
          <Text style={styles.dpdpNotice}>
            {t('profile.dpdpCompliance')}
          </Text>

          <View style={styles.switchRow}>
            <Text style={[styles.switchLabel, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
              {t('profile.consentFamily')}
            </Text>
            <Switch
              value={shareConsent}
              onValueChange={handleToggleConsent}
              trackColor={{ false: colors.cardBorder, true: colors.primary }}
            />
          </View>

          <View style={styles.switchRow}>
            <Text style={[styles.switchLabel, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
              {t('profile.consentGps')}
            </Text>
            <Switch
              value={locationConsent}
              onValueChange={setLocationConsent}
              trackColor={{ false: colors.cardBorder, true: colors.primary }}
            />
          </View>

          <TouchableOpacity
            onPress={() => setShowDeleteModal(true)}
            style={styles.deleteLink}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={t('profile.requestDelete')}>
            <Text style={styles.deleteLinkText}>{t('profile.requestDelete')}</Text>
          </TouchableOpacity>
        </View>

        {/* 5. Switch Role / Log Out */}
        <View style={styles.footerButtons}>
          {onOpenRoleModal && (
            <Button
              title={t('common.switchRole')}
              variant="outline"
              onPress={onOpenRoleModal}
            />
          )}
          {onLogout && (
            <Button
              title={t('profile.logoutTest')}
              variant="ghost"
              onPress={onLogout}
              textStyle={{ color: colors.danger }}
            />
          )}
        </View>
      </ScrollView>

      {/* DPDP Deletion Request Modal */}
      <BottomSheet
        visible={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title={t('profile.requestDelete')}>
        <View style={styles.modalContent}>
          <Text style={styles.modalBody}>
            {t('profile.erasureNotice')}
          </Text>
          <Text style={styles.mockNotice}>
            {t('profile.erasureDemoNotice')}
          </Text>
          <Button
            title={t('profile.submitErasure')}
            variant="danger"
            onPress={() => {
              setShowDeleteModal(false);
              Alert.alert(t('profile.erasureSuccessTitle'), t('profile.erasureSuccessMsg'));
            }}
          />
        </View>
      </BottomSheet>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: 110,
    gap: spacing.md,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    borderRadius: radii.xl,
    padding: spacing.xl,
    backgroundColor: colors.surface,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.textInverse,
  },
  profileInfo: {
    flex: 1,
  },
  name: {
    fontWeight: '800',
    color: colors.textPrimary,
  },
  phone: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 6,
  },
  roleBadge: {
    backgroundColor: colors.primarySubtle,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  roleBadgeText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  unitText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  groupedSection: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  settingBlock: {
    paddingVertical: spacing.xs,
  },
  sectionDivider: {
    height: 1,
    backgroundColor: colors.cardBorder,
    marginVertical: spacing.md,
  },
  sectionTitle: {
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  pillRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  pillBtn: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    backgroundColor: colors.background,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pillBtnActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySubtle,
  },
  pillBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  pillBtnTextActive: {
    color: colors.primary,
  },
  contactItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.background,
    borderRadius: radii.lg,
  },
  contactName: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  contactPhone: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  primaryContactLabel: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 12,
  },
  dpdpNotice: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
    gap: spacing.md,
    minHeight: 56,
  },
  switchLabel: {
    flex: 1,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  deleteLink: {
    marginTop: spacing.md,
    alignSelf: 'flex-start',
    minHeight: 48,
    justifyContent: 'center',
  },
  deleteLinkText: {
    color: colors.danger,
    fontWeight: '700',
    fontSize: 13,
    textDecorationLine: 'underline',
  },
  footerButtons: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  modalContent: {
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },
  modalBody: {
    color: colors.textPrimary,
    lineHeight: 22,
    fontSize: 14,
  },
  mockNotice: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: '700',
  },
});
