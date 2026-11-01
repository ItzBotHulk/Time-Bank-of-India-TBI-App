import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Switch,
  TouchableOpacity,
  Alert,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, spacing, typography, scaleFontSize, accessibility } from '../../theme';
import { fontNames } from '../../theme/fonts';
import { useTranslation } from '../../i18n';
import { useAppStore } from '../../store';
import { Card } from '../Card';
import { Button } from '../Button';
import { BottomSheet } from '../BottomSheet';
import { VerificationCard } from '../VerificationCard';
import { Toast } from '../Toast';
import { formatNameDisplay, formatLocationDisplay } from '../../utils';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tbiApi } from '../../services/tbiApi';
import { UserRole } from '../../types';

export interface ProfileSettingsScreenProps {
  onLogout?: () => void;
  onOpenRoleModal?: () => void;
  onOpenVerification?: (reason?: string) => void;
  onOpenTrustedCircle?: () => void;
  onOpenImpact?: () => void;
  onOpenVoiceSettings?: () => void;
}

export const ProfileSettingsScreen: React.FC<ProfileSettingsScreenProps> = ({
  onLogout,
  onOpenRoleModal,
  onOpenVerification,
  onOpenTrustedCircle,
  onOpenImpact,
  onOpenVoiceSettings,
}) => {
  const insets = useSafeAreaInsets();
  const TAB_BAR_HEIGHT = 80;
  const bottomPadding = insets.bottom + TAB_BAR_HEIGHT + spacing.md;

  const { t, language, setLanguage } = useTranslation();
  const isHindi = language === 'hi';
  const currentUser = useAppStore((state) => state.currentUser);
  const currentRole = useAppStore((state) => state.currentRole);
  const textScale = useAppStore((state) => state.textScale);
  const setTextScale = useAppStore((state) => state.setTextScale);

  const seniorConsent = useAppStore((state) => state.seniorConsentShareVisitsWithFamily);
  const setSeniorConsent = useAppStore((state) => state.setSeniorConsentShareVisitsWithFamily);
  const setCurrentUser = useAppStore((state) => state.setCurrentUser);
  const setCurrentRole = useAppStore((state) => state.setCurrentRole);

  const [shareConsent, setShareConsent] = useState(seniorConsent);
  const [locationConsent, setLocationConsent] = useState(true);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Quick PIN & Multi-role state
  const [showPinModal, setShowPinModal] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPinText, setShowPinText] = useState(false);
  const [pinModalError, setPinModalError] = useState('');
  const [isSavingPin, setIsSavingPin] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const userRoles: UserRole[] =
    currentUser?.roles && currentUser.roles.length > 0
      ? currentUser.roles
      : [currentUser?.role || currentRole];

  const availableRolesToAdd: UserRole[] = (['senior', 'volunteer', 'family'] as UserRole[]).filter(
    (r) => !userRoles.includes(r)
  );

  const handleAddRole = async (role: UserRole) => {
    if (!currentUser?.id) return;
    try {
      const updatedUser = await tbiApi.addRole(currentUser.id, role);
      setCurrentUser(updatedUser);
      const roleName =
        role === 'volunteer'
          ? (language === 'hi' ? 'स्वयंसेवक' : 'Volunteer')
          : role === 'senior'
          ? (language === 'hi' ? 'वरिष्ठ नागरिक' : 'Senior')
          : (language === 'hi' ? 'परिवार' : 'Family');

      setToastMessage(
        language === 'hi' ? `${roleName} भूमिका जोड़ी गई` : `Added ${roleName} role`
      );

      // If volunteer added, prompt verification if not yet verified
      if (role === 'volunteer') {
        const ver = await tbiApi.getVerification(currentUser.id);
        if (ver.status !== 'verified') {
          Alert.alert(
            language === 'hi' ? 'सत्यापन आवश्यक है' : 'Verification Required',
            t('profile.volunteerVerificationPrompt') ||
              'Verification is required to accept requests. Would you like to verify your identity now?',
            [
              { text: language === 'hi' ? 'बाद में' : 'Later', style: 'cancel' },
              {
                text: language === 'hi' ? 'अभी सत्यापित करें' : 'Verify Now',
                onPress: () => onOpenVerification && onOpenVerification(),
              },
            ]
          );
        }
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to add role');
    }
  };

  const handleRemoveRole = (role: UserRole) => {
    if (userRoles.length <= 1) {
      Alert.alert(
        language === 'hi' ? 'भूमिका नहीं हटाई जा सकती' : 'Cannot Remove Role',
        t('profile.lastRoleCannotBeRemoved') ||
          'At least one role is required. The last role cannot be removed.'
      );
      return;
    }

    const roleName =
      role === 'volunteer'
        ? (language === 'hi' ? 'स्वयंसेवक' : 'Volunteer')
        : role === 'senior'
        ? (language === 'hi' ? 'वरिष्ठ नागरिक' : 'Senior')
        : (language === 'hi' ? 'परिवार' : 'Family');

    Alert.alert(
      language === 'hi' ? 'भूमिका हटाएं' : 'Remove Role',
      t('profile.removeRoleConfirm', { role: roleName }) ||
        `Are you sure you want to remove the ${roleName} role?`,
      [
        { text: language === 'hi' ? 'रद्द करें' : 'Cancel', style: 'cancel' },
        {
          text: language === 'hi' ? 'हटाएं' : 'Remove',
          style: 'destructive',
          onPress: async () => {
            if (!currentUser?.id) return;
            try {
              const updated = await tbiApi.removeRole(currentUser.id, role);
              setCurrentUser(updated);
              if (currentRole === role) {
                const nextActive = updated.activeRole || updated.roles?.[0] || 'volunteer';
                setCurrentRole(nextActive);
              }
              setToastMessage(
                language === 'hi' ? `${roleName} भूमिका हटा दी गई` : `Removed ${roleName} role`
              );
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Failed to remove role');
            }
          },
        },
      ]
    );
  };

  const handleSavePin = async () => {
    if (newPin.length !== 4) {
      setPinModalError(language === 'hi' ? 'पिन 4 अंकों का होना चाहिए' : 'PIN must be exactly 4 digits');
      return;
    }
    if (newPin !== confirmPin) {
      setPinModalError(language === 'hi' ? 'पिन मेल नहीं खाते' : 'PINs do not match');
      return;
    }
    if (!currentUser?.id) return;

    setIsSavingPin(true);
    setPinModalError('');
    try {
      await tbiApi.setPin(currentUser.id, newPin);
      setCurrentUser({ ...currentUser, hasPin: true });
      setShowPinModal(false);
      setNewPin('');
      setConfirmPin('');
      setToastMessage(language === 'hi' ? 'त्वरित पिन सफलतापूर्वक सेट किया गया' : 'Quick PIN saved successfully');
    } catch (err: any) {
      setPinModalError(err.message || 'Failed to save PIN');
    } finally {
      setIsSavingPin(false);
    }
  };

  const handleRemovePin = () => {
    Alert.alert(
      language === 'hi' ? 'त्वरित पिन हटाएं' : 'Remove Quick PIN',
      t('profile.removePinConfirm') ||
        'Are you sure you want to remove your Quick PIN? You will need to log in with Phone OTP.',
      [
        { text: language === 'hi' ? 'रद्द करें' : 'Cancel', style: 'cancel' },
        {
          text: language === 'hi' ? 'हटाएं' : 'Remove',
          style: 'destructive',
          onPress: async () => {
            if (!currentUser?.id) return;
            try {
              await tbiApi.removePin(currentUser.id);
              setCurrentUser({ ...currentUser, hasPin: false });
              setToastMessage(
                t('profile.pinRemovedSuccess') || 'Quick PIN removed successfully'
              );
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Failed to remove PIN');
            }
          },
        },
      ]
    );
  };

  const handleTextScaleChange = (scale: number) => {
    setTextScale(scale);
  };

  const handleToggleConsent = (val: boolean) => {
    setShareConsent(val);
    setSeniorConsent(val);
    if (currentUser?.id) {
      tbiApi.updateConsent(currentUser.id, val).catch(() => {});
    }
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

        {/* Identity Verification Card */}
        <VerificationCard
          onVerifyPress={() => onOpenVerification && onOpenVerification()}
          onResubmitPress={(reason) => onOpenVerification && onOpenVerification(reason)}
          style={{ marginTop: spacing.md }}
        />

        {/* My Roles Section */}
        <View style={styles.groupedSection}>
          <Text style={[styles.sectionTitle, { fontSize: scaleFontSize(typography.sizes.titleSm, textScale) }]}>
            {t('profile.myRoles') || (language === 'hi' ? 'मेरी भूमिकाएं' : 'My Roles')}
          </Text>

          {userRoles.map((role) => {
            const isActive = currentRole === role;
            const roleName =
              role === 'volunteer'
                ? (language === 'hi' ? 'स्वयंसेवक' : 'Volunteer')
                : role === 'senior'
                ? (language === 'hi' ? 'वरिष्ठ नागरिक' : 'Senior Citizen')
                : (language === 'hi' ? 'परिवार सदस्य' : 'Family Member');

            return (
              <View key={role} style={styles.roleRow}>
                <View style={styles.roleRowLeft}>
                  <Ionicons
                    name={
                      role === 'volunteer'
                        ? 'heart-outline'
                        : role === 'senior'
                        ? 'people-outline'
                        : 'shield-checkmark-outline'
                    }
                    size={20}
                    color={isActive ? colors.primary : colors.textSecondary}
                    style={{ marginRight: 8 }}
                  />
                  <Text style={[styles.roleRowName, isHindi && styles.hindiHeading]}>
                    {roleName}
                  </Text>
                  {isActive && (
                    <View style={styles.activeRolePill}>
                      <Text style={styles.activeRolePillText}>
                        {t('profile.activeBadge') || (language === 'hi' ? 'सक्रिय' : 'Active')}
                      </Text>
                    </View>
                  )}
                </View>

                {/* Remove role button (enabled only when user has > 1 role) */}
                {userRoles.length > 1 && !isActive && (
                  <TouchableOpacity
                    onPress={() => handleRemoveRole(role)}
                    style={styles.removeRoleBtn}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${roleName} role`}
                  >
                    <Ionicons name="trash-outline" size={16} color={colors.danger} />
                  </TouchableOpacity>
                )}
              </View>
            );
          })}

          {/* Add Role Buttons */}
          {availableRolesToAdd.length > 0 && (
            <View style={styles.addRoleSection}>
              <Text style={styles.addRolePrompt}>
                {language === 'hi' ? '+ अन्य भूमिका जोड़ें:' : '+ Add another role:'}
              </Text>
              <View style={styles.addRoleChipsRow}>
                {availableRolesToAdd.map((role) => (
                  <TouchableOpacity
                    key={role}
                    onPress={() => handleAddRole(role)}
                    style={styles.addRoleChip}
                    accessibilityRole="button"
                  >
                    <Ionicons name="add-circle-outline" size={14} color={colors.primary} />
                    <Text style={styles.addRoleChipText}>
                      {role === 'volunteer'
                        ? (language === 'hi' ? 'स्वयंसेवक' : 'Volunteer')
                        : role === 'senior'
                        ? (language === 'hi' ? 'वरिष्ठ नागरिक' : 'Senior')
                        : (language === 'hi' ? 'परिवार' : 'Family')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </View>

        {/* Security & Quick PIN Section */}
        <View style={styles.groupedSection}>
          <Text style={[styles.sectionTitle, { fontSize: scaleFontSize(typography.sizes.titleSm, textScale) }]}>
            {t('profile.securityTitle') || (language === 'hi' ? 'सुरक्षा और त्वरित पिन' : 'Security & Quick PIN')}
          </Text>

          <View style={styles.securityStatusRow}>
            <View style={styles.securityIconWrap}>
              <Ionicons
                name={currentUser?.hasPin ? 'keypad' : 'keypad-outline'}
                size={22}
                color={currentUser?.hasPin ? colors.success : colors.textMuted}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.securityStatusTitle}>
                {currentUser?.hasPin
                  ? (t('profile.pinStatusEnabled') || (language === 'hi' ? '4-अंकीय त्वरित पिन सक्रिय' : '4-Digit Quick PIN enabled'))
                  : (t('profile.pinStatusDisabled') || (language === 'hi' ? 'त्वरित पिन सेट नहीं है' : 'Quick PIN not set'))}
              </Text>
              <Text style={styles.securityStatusDesc}>
                {currentUser?.hasPin
                  ? (language === 'hi' ? 'त्वरित लॉगिन के लिए सेट है' : 'Configured for instant sign-in')
                  : (language === 'hi' ? 'OTP के बिना त्वरित लॉगिन के लिए पिन सेट करें' : 'Set a PIN to sign in without OTP')}
              </Text>
            </View>
          </View>

          <View style={styles.securityActionsRow}>
            {currentUser?.hasPin ? (
              <>
                <Button
                  title={t('profile.changePin') || (language === 'hi' ? 'पिन बदलें' : 'Change PIN')}
                  variant="outline"
                  onPress={() => {
                    setPinModalError('');
                    setNewPin('');
                    setConfirmPin('');
                    setShowPinModal(true);
                  }}
                  style={{ flex: 1 }}
                />
                <Button
                  title={t('profile.removePin') || (language === 'hi' ? 'पिन हटाएं' : 'Remove PIN')}
                  variant="ghost"
                  textStyle={{ color: colors.danger }}
                  onPress={handleRemovePin}
                  style={{ flex: 1 }}
                />
              </>
            ) : (
              <Button
                title={t('profile.setPin') || (language === 'hi' ? 'त्वरित पिन सेट करें' : 'Set Quick PIN')}
                variant="primary"
                onPress={() => {
                  setPinModalError('');
                  setNewPin('');
                  setConfirmPin('');
                  setShowPinModal(true);
                }}
                style={{ width: '100%' }}
              />
            )}
          </View>

          <Text style={styles.pinWeakNoticeText}>
            {t('profile.pinWeakNotice')}
          </Text>
        </View>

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
                  हिन्दी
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

        {/* 2B. My Impact (Stage 13-2) */}
        {onOpenImpact && (
          <TouchableOpacity
            style={styles.impactRow}
            onPress={onOpenImpact}
            accessibilityRole="button"
            accessibilityLabel={t('profile.myImpact')}>
            <View style={styles.impactIconCircle}>
              <Ionicons name="ribbon-outline" size={22} color={colors.primary} />
            </View>
            <View style={styles.impactTextCol}>
              <Text style={[styles.impactTitle, { fontSize: scaleFontSize(typography.sizes.body, textScale) }]}>
                {t('profile.myImpact')}
              </Text>
              <Text style={[styles.impactSubtitle, { fontSize: scaleFontSize(typography.sizes.caption, textScale) }]}>
                {t('profile.myImpactSubtitle')}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        )}

        {/* 2C. Voice & Read Aloud (Stage 13-3) */}
        {onOpenVoiceSettings && (
          <TouchableOpacity
            style={styles.impactRow}
            onPress={onOpenVoiceSettings}
            accessibilityRole="button"
            accessibilityLabel={language === 'hi' ? 'आवाज़ और वाचन' : 'Voice & Read Aloud'}>
            <View style={[styles.impactIconCircle, { backgroundColor: '#F0F9F4' }]}>
              <Ionicons name="volume-high-outline" size={22} color={colors.primary} />
            </View>
            <View style={styles.impactTextCol}>
              <Text style={[styles.impactTitle, { fontSize: scaleFontSize(typography.sizes.body, textScale) }]}>
                {language === 'hi' ? 'आवाज़ और वाचन' : 'Voice & Read Aloud'}
              </Text>
              <Text style={[styles.impactSubtitle, { fontSize: scaleFontSize(typography.sizes.caption, textScale) }]}>
                {language === 'hi'
                  ? 'बोलने की गति और आवाज़ जांच'
                  : 'Speech speed, voice check & setup'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        )}

        {/* 3. Trusted Circle (Stage 12-6) */}
        <View style={styles.groupedSection}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xs }}>
            <Text style={[styles.sectionTitle, { fontSize: scaleFontSize(typography.sizes.titleSm, textScale), marginBottom: 0 }]}>
              {t('trustedCircle.title')}
            </Text>
            <View style={{ backgroundColor: colors.primaryLight, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>
                {(currentUser?.emergencyContacts || []).length} / 10
              </Text>
            </View>
          </View>
          <Text style={{ fontSize: 13, color: colors.textSecondary, marginBottom: spacing.sm, lineHeight: 18 }}>
            {t('trustedCircle.subtitle')}
          </Text>

          {/* Contact Preview List */}
          {(currentUser?.emergencyContacts || []).slice(0, 3).map((c, idx) => (
            <View key={c.id || idx} style={styles.contactItem}>
              <View>
                <Text style={styles.contactName}>
                  {c.name} ({c.relation === 'family' ? t('trustedCircle.relationFamily') : c.relation === 'neighbour' ? t('trustedCircle.relationNeighbour') : t('trustedCircle.relationFriend')})
                </Text>
                <Text style={styles.contactPhone}>{c.phone}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                {c.receiveSosAlerts !== false && (
                  <View style={{ backgroundColor: '#FEE2E2', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 }}>
                    <Text style={{ fontSize: 10, fontWeight: '700', color: colors.danger }}>SOS</Text>
                  </View>
                )}
                <Text style={styles.primaryContactLabel}>{idx === 0 ? t('profile.primaryContact') : t('trustedCircle.inviteAccepted')}</Text>
              </View>
            </View>
          ))}

          {onOpenTrustedCircle && (
            <Button
              title={t('trustedCircle.manageCircle')}
              variant="outline"
              onPress={onOpenTrustedCircle}
              style={{ marginTop: spacing.sm }}
            />
          )}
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

      {/* Set / Change PIN Modal */}
      <BottomSheet
        visible={showPinModal}
        onClose={() => setShowPinModal(false)}
        title={currentUser?.hasPin ? (t('profile.changePin') || 'Change PIN') : (t('profile.setPin') || 'Set Quick PIN')}
      >
        <View style={styles.modalContent}>
          <Text style={styles.modalBody}>
            {language === 'hi'
              ? 'त्वरित और सुरक्षित लॉगिन के लिए 4-अंकीय पिन दर्ज करें:'
              : 'Enter a 4-digit PIN for fast and secure access:'}
          </Text>

          <View style={styles.pinModalInputsRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.pinFieldLabel}>{language === 'hi' ? '4-अंकीय पिन' : '4-Digit PIN'}</Text>
              <TextInput
                value={newPin}
                onChangeText={(t) => {
                  setNewPin(t.replace(/\D/g, '').slice(0, 4));
                  if (pinModalError) setPinModalError('');
                }}
                keyboardType="number-pad"
                maxLength={4}
                secureTextEntry={!showPinText}
                placeholder="••••"
                placeholderTextColor={colors.textMuted}
                style={styles.pinModalInput}
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.pinFieldLabel}>{language === 'hi' ? 'पिन की पुष्टि करें' : 'Confirm PIN'}</Text>
              <TextInput
                value={confirmPin}
                onChangeText={(t) => {
                  setConfirmPin(t.replace(/\D/g, '').slice(0, 4));
                  if (pinModalError) setPinModalError('');
                }}
                keyboardType="number-pad"
                maxLength={4}
                secureTextEntry={!showPinText}
                placeholder="••••"
                placeholderTextColor={colors.textMuted}
                style={styles.pinModalInput}
              />
            </View>
          </View>

          <TouchableOpacity
            onPress={() => setShowPinText(!showPinText)}
            style={styles.showPinModalToggle}
          >
            <Ionicons name={showPinText ? 'eye-off-outline' : 'eye-outline'} size={16} color={colors.primary} />
            <Text style={styles.showPinModalText}>
              {showPinText ? (language === 'hi' ? 'पिन छिपाएं' : 'Hide PIN') : (language === 'hi' ? 'पिन दिखाएं' : 'Show PIN')}
            </Text>
          </TouchableOpacity>

          {pinModalError ? <Text style={styles.pinModalError}>{pinModalError}</Text> : null}

          <Button
            title={language === 'hi' ? 'पिन सहेजें' : 'Save PIN'}
            onPress={handleSavePin}
            loading={isSavingPin}
            variant="primary"
            style={{ marginTop: spacing.md }}
          />
        </View>
      </BottomSheet>

      {/* Toast Notification */}
      {toastMessage && (
        <Toast
          message={toastMessage}
          onHide={() => setToastMessage(null)}
        />
      )}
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
  roleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  roleRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  roleRowName: {
    fontFamily: fontNames.sansBold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  activeRolePill: {
    backgroundColor: colors.primaryLight + '35',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.round,
    marginLeft: 8,
    borderWidth: 1,
    borderColor: colors.primary + '50',
  },
  activeRolePillText: {
    fontFamily: fontNames.sansBold,
    fontSize: 10,
    color: colors.primary,
  },
  removeRoleBtn: {
    padding: 6,
    borderRadius: radii.sm,
    backgroundColor: '#FEE2E2',
  },
  addRoleSection: {
    marginTop: spacing.sm,
  },
  addRolePrompt: {
    fontFamily: fontNames.sansSemiBold,
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 6,
  },
  addRoleChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  addRoleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radii.round,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  addRoleChipText: {
    fontFamily: fontNames.sansSemiBold,
    fontSize: 12,
    color: colors.primary,
  },
  securityStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  securityIconWrap: {
    width: 40,
    height: 40,
    borderRadius: radii.round,
    backgroundColor: colors.surfaceWarm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  securityStatusTitle: {
    fontFamily: fontNames.sansBold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  securityStatusDesc: {
    fontFamily: fontNames.sansRegular,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  securityActionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  pinWeakNoticeText: {
    fontFamily: fontNames.sansRegular,
    fontSize: 11,
    color: colors.textMuted,
    marginTop: spacing.xs,
    lineHeight: 16,
  },
  pinModalInputsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginVertical: spacing.sm,
  },
  pinFieldLabel: {
    fontFamily: fontNames.sansSemiBold,
    fontSize: 12,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  pinModalInput: {
    height: 48,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.control,
    backgroundColor: '#FFFFFF',
    textAlign: 'center',
    fontFamily: fontNames.sansBold,
    fontSize: 20,
    color: colors.textPrimary,
  },
  showPinModalToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-end',
    marginTop: 2,
    marginBottom: 6,
  },
  showPinModalText: {
    fontFamily: fontNames.sansMedium,
    fontSize: 12,
    color: colors.primary,
  },
  pinModalError: {
    fontFamily: fontNames.sansMedium,
    fontSize: 12,
    color: colors.danger,
    marginTop: 2,
  },
  hindiHeading: {
    fontFamily: fontNames.devanagariBold,
  },
  impactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  impactIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FEF3C7',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  impactTextCol: {
    flex: 1,
  },
  impactTitle: {
    fontFamily: fontNames.sansBold,
    color: colors.textPrimary,
  },
  impactSubtitle: {
    fontFamily: fontNames.sansRegular,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
