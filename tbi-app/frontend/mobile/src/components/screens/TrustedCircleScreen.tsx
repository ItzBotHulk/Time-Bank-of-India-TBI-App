import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Switch,
  Modal,
  Platform,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, spacing, typography, scaleFontSize, accessibility } from '../../theme';
import { useTranslation } from '../../i18n';
import { useAppStore } from '../../store';
import { EmergencyContact } from '../../types';
import { tbiApi } from '../../services/tbiApi';
import { ScreenHeader } from '../ScreenHeader';
import { Button } from '../Button';
import { TextField } from '../TextField';
import { Badge } from '../Badge';
import { Toast } from '../Toast';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface TrustedCircleScreenProps {
  onBack: () => void;
}

export const TrustedCircleScreen: React.FC<TrustedCircleScreenProps> = ({ onBack }) => {
  const insets = useSafeAreaInsets();
  const bottomPadding = insets.bottom + spacing.xl;
  const { t, language } = useTranslation();
  const textScale = useAppStore((state) => state.textScale);
  const currentUser = useAppStore((state) => state.currentUser);
  const setCurrentUser = useAppStore((state) => state.setCurrentUser);
  const seniorConsent = useAppStore((state) => state.seniorConsentShareVisitsWithFamily);

  const [contacts, setContacts] = useState<EmergencyContact[]>(currentUser?.emergencyContacts || []);
  const [loading, setLoading] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [toastType, setToastType] = useState<'info' | 'success' | 'error'>('info');

  // Add Contact Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newRelation, setNewRelation] = useState<'family' | 'neighbour' | 'friend'>('family');
  const [newSosAlerts, setNewSosAlerts] = useState(true);
  const [newSeeVisitStatus, setNewSeeVisitStatus] = useState(false);
  const [formError, setFormError] = useState('');

  // Remove Confirmation Modal State
  const [contactToRemove, setContactToRemove] = useState<EmergencyContact | null>(null);

  const isFull = contacts.length >= 10;

  const showToast = (msg: string, type: 'info' | 'success' | 'error' = 'info') => {
    setToastMsg(msg);
    setToastType(type);
    setTimeout(() => setToastMsg(''), 3000);
  };

  const loadCircle = useCallback(async () => {
    if (!currentUser) return;
    try {
      setLoading(true);
      const res = await tbiApi.getTrustedCircle(currentUser.id);
      if (res && res.contacts) {
        setContacts(res.contacts);
        if (currentUser) {
          setCurrentUser({ ...currentUser, emergencyContacts: res.contacts });
        }
      }
    } catch {
      // Use local state fallback
      if (currentUser?.emergencyContacts) {
        setContacts(currentUser.emergencyContacts);
      }
    } finally {
      setLoading(false);
    }
  }, [currentUser, setCurrentUser]);

  useEffect(() => {
    loadCircle();
  }, [loadCircle]);

  const handleOpenAddModal = () => {
    if (isFull) {
      showToast(t('trustedCircle.fullBanner'), 'error');
      return;
    }
    setNewName('');
    setNewPhone('');
    setNewRelation('family');
    setNewSosAlerts(true);
    setNewSeeVisitStatus(false);
    setFormError('');
    setShowAddModal(true);
  };

  const handleSaveContact = async () => {
    if (!newName.trim()) {
      setFormError(t('trustedCircle.nameLabel') + ' is required');
      return;
    }
    const cleanDigits = newPhone.replace(/\D/g, '');
    if (cleanDigits.length < 10) {
      setFormError(t('trustedCircle.phoneLabel') + ' must be 10 digits');
      return;
    }

    if (newSeeVisitStatus && !seniorConsent) {
      setFormError(t('trustedCircle.consentRequiredNote'));
      return;
    }

    try {
      if (Platform.OS !== 'web') {
        try {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        } catch {}
      }

      setLoading(true);
      const formattedPhone = newPhone.startsWith('+91') ? newPhone.trim() : `+91 ${cleanDigits.slice(-10)}`;
      const res = await tbiApi.addTrustedContact(currentUser?.id || 'u-sen-1', {
        name: newName.trim(),
        phone: formattedPhone,
        relation: newRelation,
        receiveSosAlerts: newSosAlerts,
        seeVisitStatus: newSeeVisitStatus,
        inviteStatus: 'pending',
      });

      setContacts(res.contacts);
      if (currentUser) {
        setCurrentUser({ ...currentUser, emergencyContacts: res.contacts });
      }
      setShowAddModal(false);
      showToast(t('trustedCircle.contactAddedToast'), 'success');
    } catch (err: any) {
      setFormError(err.message || 'Failed to add contact');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleSos = async (contact: EmergencyContact, value: boolean) => {
    try {
      if (Platform.OS !== 'web') {
        try {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        } catch {}
      }
      const contactId = contact.id || contact.phone;
      const res = await tbiApi.updateTrustedContact(currentUser?.id || 'u-sen-1', contactId, {
        receiveSosAlerts: value,
      });
      setContacts(res.contacts);
      if (currentUser) {
        setCurrentUser({ ...currentUser, emergencyContacts: res.contacts });
      }
      showToast(t('trustedCircle.contactUpdatedToast'), 'info');
    } catch (err: any) {
      showToast(err.message || 'Update failed', 'error');
    }
  };

  const handleToggleVisitStatus = async (contact: EmergencyContact, value: boolean) => {
    if (value && !seniorConsent) {
      showToast(t('trustedCircle.consentRequiredNote'), 'error');
      return;
    }

    try {
      if (Platform.OS !== 'web') {
        try {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        } catch {}
      }
      const contactId = contact.id || contact.phone;
      const res = await tbiApi.updateTrustedContact(currentUser?.id || 'u-sen-1', contactId, {
        seeVisitStatus: value,
      });
      setContacts(res.contacts);
      if (currentUser) {
        setCurrentUser({ ...currentUser, emergencyContacts: res.contacts });
      }
      showToast(t('trustedCircle.contactUpdatedToast'), 'info');
    } catch (err: any) {
      showToast(err.message || 'Update failed', 'error');
    }
  };

  const handleToggleInviteStatus = async (contact: EmergencyContact) => {
    try {
      const nextStatus = contact.inviteStatus === 'accepted' ? 'pending' : 'accepted';
      const contactId = contact.id || contact.phone;
      const res = await tbiApi.updateTrustedContact(currentUser?.id || 'u-sen-1', contactId, {
        inviteStatus: nextStatus,
      });
      setContacts(res.contacts);
      if (currentUser) {
        setCurrentUser({ ...currentUser, emergencyContacts: res.contacts });
      }
      showToast(t('trustedCircle.contactUpdatedToast'), 'info');
    } catch (err: any) {
      showToast(err.message || 'Update failed', 'error');
    }
  };

  const handleConfirmRemove = async () => {
    if (!contactToRemove) return;
    try {
      if (Platform.OS !== 'web') {
        try {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } catch {}
      }
      const contactId = contactToRemove.id || contactToRemove.phone;
      const res = await tbiApi.removeTrustedContact(currentUser?.id || 'u-sen-1', contactId);
      setContacts(res.contacts);
      if (currentUser) {
        setCurrentUser({ ...currentUser, emergencyContacts: res.contacts });
      }
      setContactToRemove(null);
      showToast(t('trustedCircle.contactRemovedToast'), 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to remove contact', 'error');
    }
  };

  const formatMaskedPhone = (phone: string) => {
    const clean = phone.replace(/\D/g, '');
    if (clean.length >= 10) {
      return `+91 ${clean.slice(0, 2)}••• ••${clean.slice(-4)}`;
    }
    return phone;
  };

  const getRelationIcon = (relation: string) => {
    switch (relation.toLowerCase()) {
      case 'family':
        return 'people-outline';
      case 'neighbour':
        return 'home-outline';
      default:
        return 'heart-outline';
    }
  };

  const getRelationLabel = (relation: string) => {
    switch (relation.toLowerCase()) {
      case 'family':
        return t('trustedCircle.relationFamily');
      case 'neighbour':
        return t('trustedCircle.relationNeighbour');
      default:
        return t('trustedCircle.relationFriend');
    }
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title={t('trustedCircle.title')} onBack={onBack} alignTitle="center" />

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: bottomPadding }]}
        showsVerticalScrollIndicator={false}>
        {/* Summary Card with Counter Badge */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <View style={styles.iconCircle}>
              <Ionicons name="shield-checkmark" size={24} color={colors.primary} />
            </View>
            <View style={styles.summaryTextGroup}>
              <Text style={[styles.summaryTitle, { fontSize: scaleFontSize(typography.sizes.titleSm, textScale) }]}>
                {t('trustedCircle.title')}
              </Text>
              <Text style={[styles.summarySubtitle, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
                {t('trustedCircle.subtitle')}
              </Text>
            </View>
            <View style={styles.countBadgeWrapper}>
              <Badge
                label={t('trustedCircle.countBadge', { count: contacts.length, max: 10 })}
                variant={isFull ? 'warning' : 'info'}
                showDot={false}
              />
            </View>
          </View>

          {/* Full Banner Notice when at 10-person limit */}
          {isFull && (
            <View style={styles.fullBanner}>
              <Ionicons name="alert-circle" size={18} color={colors.warning} style={{ marginRight: spacing.xs }} />
              <Text style={[styles.fullBannerText, { fontSize: scaleFontSize(typography.sizes.caption, textScale) }]}>
                {t('trustedCircle.fullBanner')}
              </Text>
            </View>
          )}

          {/* Add Contact Button */}
          <Button
            title={t('trustedCircle.addContact')}
            variant={isFull ? 'outline' : 'primary'}
            onPress={handleOpenAddModal}
            disabled={isFull}
            style={styles.addBtn}
          />
        </View>

        {/* Contact List */}
        <View style={styles.listSection}>
          <Text style={[styles.sectionHeading, { fontSize: scaleFontSize(typography.sizes.body, textScale) }]}>
            {t('trustedCircle.contactsRegistered', { count: contacts.length })}
          </Text>

          {contacts.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="people-outline" size={48} color={colors.textLight} />
              <Text style={[styles.emptyTitle, { fontSize: scaleFontSize(typography.sizes.body, textScale) }]}>
                {t('trustedCircle.emptyTitle')}
              </Text>
              <Text style={[styles.emptyDesc, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
                {t('trustedCircle.emptyDesc')}
              </Text>
            </View>
          ) : (
            contacts.map((contact, idx) => {
              const contactKey = contact.id || `contact-${idx}`;
              const isSosAlertsOn = contact.receiveSosAlerts !== false;
              const isSeeVisitStatusOn = !!contact.seeVisitStatus;
              const isAccepted = contact.inviteStatus === 'accepted';

              return (
                <View key={contactKey} style={styles.contactCard}>
                  {/* Card Header Row */}
                  <View style={styles.cardHeaderRow}>
                    <View style={styles.contactAvatar}>
                      <Ionicons
                        name={getRelationIcon(contact.relation) as any}
                        size={20}
                        color={colors.primary}
                      />
                    </View>
                    <View style={styles.contactDetails}>
                      <View style={styles.nameRow}>
                        <Text style={[styles.contactName, { fontSize: scaleFontSize(typography.sizes.body, textScale) }]}>
                          {contact.name}
                        </Text>
                        <Badge label={getRelationLabel(contact.relation)} variant="neutral" showDot={false} />
                      </View>
                      <Text style={[styles.contactPhone, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
                        {formatMaskedPhone(contact.phone)}
                      </Text>
                    </View>

                    {/* Invite Status Pill */}
                    <TouchableOpacity
                      onPress={() => handleToggleInviteStatus(contact)}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityLabel={`Invite status: ${isAccepted ? 'accepted' : 'pending'}`}>
                      <Badge
                        label={isAccepted ? t('trustedCircle.inviteAccepted') : t('trustedCircle.invitePending')}
                        variant={isAccepted ? 'success' : 'warning'}
                        showDot={true}
                      />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.cardDivider} />

                  {/* Toggle 1: Receive SOS Alerts */}
                  <View style={styles.toggleRow}>
                    <View style={styles.toggleTextCol}>
                      <View style={styles.toggleTitleRow}>
                        <Ionicons name="megaphone-outline" size={16} color={colors.danger} style={{ marginRight: 6 }} />
                        <Text style={[styles.toggleTitle, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
                          {t('trustedCircle.toggleSosAlerts')}
                        </Text>
                      </View>
                      <Text style={[styles.toggleDesc, { fontSize: scaleFontSize(typography.sizes.caption, textScale) }]}>
                        {t('trustedCircle.toggleSosAlertsDesc')}
                      </Text>
                    </View>
                    <Switch
                      value={isSosAlertsOn}
                      onValueChange={(val) => handleToggleSos(contact, val)}
                      trackColor={{ false: colors.cardBorder, true: colors.danger }}
                    />
                  </View>

                  {/* Toggle 2: See Visit Status (Requires Senior Consent) */}
                  <View style={styles.toggleRow}>
                    <View style={styles.toggleTextCol}>
                      <View style={styles.toggleTitleRow}>
                        <Ionicons name="eye-outline" size={16} color={colors.primary} style={{ marginRight: 6 }} />
                        <Text style={[styles.toggleTitle, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
                          {t('trustedCircle.toggleVisitStatus')}
                        </Text>
                      </View>
                      <Text style={[styles.toggleDesc, { fontSize: scaleFontSize(typography.sizes.caption, textScale) }]}>
                        {t('trustedCircle.toggleVisitStatusDesc')}
                      </Text>
                      {!seniorConsent && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                          <Ionicons name="alert-circle-outline" size={13} color={colors.warning} style={{ marginRight: 4 }} />
                          <Text style={[styles.consentWarningText, { fontSize: scaleFontSize(11, textScale), marginTop: 0, flex: 1 }]}>
                            {t('trustedCircle.consentRequiredNote')}
                          </Text>
                        </View>
                      )}
                    </View>
                    <Switch
                      value={isSeeVisitStatusOn}
                      onValueChange={(val) => handleToggleVisitStatus(contact, val)}
                      trackColor={{ false: colors.cardBorder, true: colors.primary }}
                    />
                  </View>

                  {/* Card Actions Footer */}
                  <View style={styles.cardActionFooter}>
                    <TouchableOpacity
                      onPress={() => setContactToRemove(contact)}
                      style={styles.removeBtn}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${contact.name}`}>
                      <Ionicons name="trash-outline" size={16} color={colors.danger} style={{ marginRight: 4 }} />
                      <Text style={[styles.removeBtnText, { fontSize: scaleFontSize(typography.sizes.caption, textScale) }]}>
                        {t('trustedCircle.removeContact')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* Privacy Note */}
        <View style={styles.privacyCard}>
          <Ionicons name="lock-closed-outline" size={18} color={colors.textSecondary} style={{ marginRight: spacing.xs }} />
          <Text style={[styles.privacyText, { fontSize: scaleFontSize(typography.sizes.caption, textScale) }]}>
            {t('trustedCircle.privacyNote')}
          </Text>
        </View>
      </ScrollView>

      {/* Add Contact Modal */}
      <Modal
        visible={showAddModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { fontSize: scaleFontSize(typography.sizes.titleSm, textScale) }]}>
                {t('trustedCircle.addContactModalTitle')}
              </Text>
              <TouchableOpacity
                onPress={() => setShowAddModal(false)}
                style={styles.modalCloseBtn}
                accessible={true}
                accessibilityRole="button">
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {formError ? (
              <View style={styles.formErrorBox}>
                <Ionicons name="alert-circle" size={16} color={colors.danger} style={{ marginRight: 4 }} />
                <Text style={styles.formErrorText}>{formError}</Text>
              </View>
            ) : null}

            <TextField
              label={t('trustedCircle.nameLabel')}
              placeholder={t('trustedCircle.namePlaceholder')}
              value={newName}
              onChangeText={setNewName}
              containerStyle={styles.inputField}
            />

            <TextField
              label={t('trustedCircle.phoneLabel')}
              placeholder={t('trustedCircle.phonePlaceholder')}
              value={newPhone}
              onChangeText={setNewPhone}
              keyboardType="phone-pad"
              containerStyle={styles.inputField}
            />

            {/* Relationship Chips */}
            <Text style={[styles.fieldLabel, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
              {t('trustedCircle.relationLabel')}
            </Text>
            <View style={styles.relationRow}>
              {(['family', 'neighbour', 'friend'] as const).map((rel) => {
                const isSelected = newRelation === rel;
                return (
                  <TouchableOpacity
                    key={rel}
                    onPress={() => setNewRelation(rel)}
                    style={[styles.relationChip, isSelected && styles.relationChipActive]}
                    accessible={true}
                    accessibilityRole="button">
                    <Ionicons
                      name={getRelationIcon(rel) as any}
                      size={16}
                      color={isSelected ? colors.textInverse : colors.primary}
                      style={{ marginRight: 4 }}
                    />
                    <Text style={[styles.relationChipText, isSelected && styles.relationChipTextActive]}>
                      {getRelationLabel(rel)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Toggle Switches in Add Form */}
            <View style={styles.modalToggleRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalToggleLabel}>{t('trustedCircle.toggleSosAlerts')}</Text>
                <Text style={styles.modalToggleSub}>{t('trustedCircle.toggleSosAlertsDesc')}</Text>
              </View>
              <Switch
                value={newSosAlerts}
                onValueChange={setNewSosAlerts}
                trackColor={{ false: colors.cardBorder, true: colors.danger }}
              />
            </View>

            <View style={styles.modalToggleRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalToggleLabel}>{t('trustedCircle.toggleVisitStatus')}</Text>
                <Text style={styles.modalToggleSub}>{t('trustedCircle.toggleVisitStatusDesc')}</Text>
              </View>
              <Switch
                value={newSeeVisitStatus}
                onValueChange={(val) => {
                  if (val && !seniorConsent) {
                    setFormError(t('trustedCircle.consentRequiredNote'));
                    return;
                  }
                  setNewSeeVisitStatus(val);
                }}
                trackColor={{ false: colors.cardBorder, true: colors.primary }}
              />
            </View>

            <View style={styles.modalButtonRow}>
              <Button
                title={t('trustedCircle.cancel')}
                variant="outline"
                onPress={() => setShowAddModal(false)}
                style={styles.modalActionBtn}
              />
              <Button
                title={t('trustedCircle.addContact')}
                variant="primary"
                onPress={handleSaveContact}
                loading={loading}
                style={styles.modalActionBtn}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Remove Confirmation Modal */}
      <Modal
        visible={!!contactToRemove}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setContactToRemove(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.confirmModalContainer}>
            <View style={styles.warningIconCircle}>
              <Ionicons name="trash-outline" size={28} color={colors.danger} />
            </View>
            <Text style={[styles.confirmTitle, { fontSize: scaleFontSize(typography.sizes.titleSm, textScale) }]}>
              {t('trustedCircle.removeConfirmTitle')}
            </Text>
            <Text style={[styles.confirmMessage, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
              {contactToRemove ? t('trustedCircle.removeConfirmMsg', { name: contactToRemove.name }) : ''}
            </Text>

            <View style={styles.confirmButtonRow}>
              <Button
                title={t('trustedCircle.cancel')}
                variant="outline"
                onPress={() => setContactToRemove(null)}
                style={styles.confirmBtn}
              />
              <Button
                title={t('trustedCircle.confirmRemove')}
                variant="danger"
                onPress={handleConfirmRemove}
                loading={loading}
                style={styles.confirmBtn}
              />
            </View>
          </View>
        </View>
      </Modal>

      <Toast visible={!!toastMsg} message={toastMsg} type={toastType} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    gap: spacing.md,
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radii.xl,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    gap: spacing.sm,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryTextGroup: {
    flex: 1,
  },
  summaryTitle: {
    fontWeight: '800',
    color: colors.textPrimary,
  },
  summarySubtitle: {
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 18,
  },
  countBadgeWrapper: {
    alignSelf: 'flex-start',
  },
  fullBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: radii.md,
    padding: spacing.sm,
  },
  fullBannerText: {
    color: '#92400E',
    fontWeight: '600',
    flex: 1,
  },
  addBtn: {
    marginTop: spacing.xs,
  },
  listSection: {
    gap: spacing.sm,
  },
  sectionHeading: {
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radii.lg,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderLight,
    gap: spacing.xs,
  },
  emptyTitle: {
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: spacing.sm,
  },
  emptyDesc: {
    color: colors.textSecondary,
    textAlign: 'center',
  },
  contactCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    gap: spacing.sm,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  contactAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactDetails: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  contactName: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  contactPhone: {
    color: colors.textSecondary,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    marginTop: 2,
  },
  cardDivider: {
    height: 1,
    backgroundColor: colors.borderLight,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  toggleTextCol: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  toggleTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  toggleTitle: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  toggleDesc: {
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  consentWarningText: {
    color: colors.warning,
    fontWeight: '600',
    marginTop: 4,
  },
  cardActionFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingTop: spacing.xs,
  },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
  removeBtnText: {
    color: colors.danger,
    fontWeight: '700',
  },
  privacyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  privacyText: {
    color: colors.textSecondary,
    flex: 1,
    lineHeight: 16,
  },
  // Add Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    padding: spacing.md,
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: radii.xl,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  modalTitle: {
    fontWeight: '800',
    color: colors.textPrimary,
  },
  modalCloseBtn: {
    minHeight: accessibility.minTapTargetSize,
    minWidth: accessibility.minTapTargetSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: radii.sm,
    padding: spacing.xs,
  },
  formErrorText: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  inputField: {
    marginBottom: spacing.xs,
  },
  fieldLabel: {
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: spacing.xs,
  },
  relationRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  relationChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: accessibility.minTapTargetSize,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: '#FFFFFF',
  },
  relationChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  relationChipText: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 13,
  },
  relationChipTextActive: {
    color: colors.textInverse,
  },
  modalToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  modalToggleLabel: {
    fontWeight: '700',
    color: colors.textPrimary,
    fontSize: 13,
  },
  modalToggleSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  modalButtonRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  modalActionBtn: {
    flex: 1,
  },
  // Confirm Modal Styles
  confirmModalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: radii.xl,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  warningIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  confirmTitle: {
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  confirmMessage: {
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: spacing.sm,
  },
  confirmButtonRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    width: '100%',
  },
  confirmBtn: {
    flex: 1,
  },
});
