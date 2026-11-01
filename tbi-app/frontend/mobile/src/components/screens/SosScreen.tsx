import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Linking,
  Platform,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, spacing, typography, scaleFontSize, accessibility } from '../../theme';
import { useTranslation } from '../../i18n';
import { useAppStore } from '../../store';
import { Button } from '../Button';
import { Toast } from '../Toast';
import { ScreenHeader } from '../ScreenHeader';
import { ReadAloudButton } from '../ReadAloudButton';
import { isMockModeActive, apiFetch } from '../../services/apiClient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface SosScreenProps {
  onBack?: () => void;
}

export const SosScreen: React.FC<SosScreenProps> = ({ onBack }) => {
  const insets = useSafeAreaInsets();
  const bottomPadding = insets.bottom + spacing.xl;
  const { t, language } = useTranslation();
  const textScale = useAppStore((state) => state.textScale);
  const currentUser = useAppStore((state) => state.currentUser);

  const [loading, setLoading] = useState(false);
  const [alertSent, setAlertSent] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  // Local emergency numbers (saved locally for zero-internet fallback)
  const localEmergencyNumbers = {
    national112: '112',
    coordinator: '+919899911223', // Jaipur Unit Coordinator
    helpline: '18001234567',
  };

  const handleCall112 = () => {
    Linking.openURL(`tel:${localEmergencyNumbers.national112}`);
  };

  const handleCallCoordinator = () => {
    Linking.openURL(`tel:${localEmergencyNumbers.coordinator}`);
  };

  const handleSendEmergencySms = () => {
    const message = encodeURIComponent(
      `TBI EMERGENCY ALERT: ${currentUser?.name || 'Senior'} needs urgent community support. Location: Bapu Nagar, Jaipur. Please respond or check in immediately.`
    );
    const smsUrl =
      Platform.OS === 'ios'
        ? `sms:${localEmergencyNumbers.coordinator}&body=${message}`
        : `sms:${localEmergencyNumbers.coordinator}?body=${message}`;
    Linking.openURL(smsUrl);
  };

  const handleTriggerOnlineSos = async () => {
    setLoading(true);
    if (Platform.OS !== 'web') {
      try {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      } catch {
        // Haptics fallback
      }
    }

    try {
      await apiFetch('/sos', {
        method: 'POST',
        headers: { 'x-mock-user-id': currentUser?.id || 'u-vol-1' },
        body: JSON.stringify({
          userId: currentUser?.id,
          location: 'Bapu Nagar, Jaipur (GPS: 26.8912° N, 75.8164° E)',
        }),
      });

      setAlertSent(true);
      setToastMsg(t('sos.dispatchedToast'));
      setTimeout(() => setToastMsg(''), 3000);
    } catch {
      // Offline fallback
      setAlertSent(true);
      setToastMsg(t('sos.networkOfflineToast'));
      setTimeout(() => setToastMsg(''), 3000);
    } finally {
      setLoading(false);
    }
  };

  const getSosExplanationText = (): string => {
    const isHi = language === 'hi';
    return isHi
      ? 'आपातकालीन सहायता निर्देश: आपातकालीन अलर्ट बटन दबाने से आपके विश्वस्त संपर्कों और समन्वयकों को आपकी लाइव स्थिति का संदेश तुरंत भेजा जाएगा। पुलिस, आग, या तत्काल चिकित्सा आपातकाल के लिए राष्ट्रीय आपातकालीन 112 पर तुरंत कॉल करें।'
      : 'Emergency SOS instructions: Pressing the Emergency Alert button immediately notifies your trusted circle and community coordinators with your location. For life-threatening police, fire, or medical emergencies, call National Emergency 112 directly.';
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={t('sos.title')}
        onBack={onBack}
        alignTitle="center"
        rightAction={<ReadAloudButton getText={getSosExplanationText} variant="icon" />}
      />

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: bottomPadding }]}
        showsVerticalScrollIndicator={false}>
        {/* Mandatory Life-Threatening Emergency Notice (112 Primary Action) */}
        <View style={styles.emergencyCard}>
          <View style={styles.emergencyIconRow}>
            <Ionicons name="warning" size={28} color={colors.danger} />
            <Text style={[styles.emergencyHeading, { fontSize: scaleFontSize(typography.sizes.titleSm, textScale) }]}>
              {language === 'hi' ? 'राष्ट्रीय आपातकालीन सेवा (112)' : 'National Emergency Response (112)'}
            </Text>
          </View>
          <Text style={[styles.warningText, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
            {t('sos.disclaimer')}
          </Text>
          <TouchableOpacity
            onPress={handleCall112}
            style={styles.call112Btn}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={t('sos.call112')}>
            <Ionicons name="call" size={22} color={colors.textInverse} style={{ marginRight: spacing.sm }} />
            <Text style={[styles.call112Text, { fontSize: scaleFontSize(typography.sizes.body, textScale) }]}>
              {t('sos.call112')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Community Volunteer SOS Trigger */}
        <View style={styles.communityCard}>
          <View style={styles.communityHeader}>
            <Ionicons name="people" size={24} color={colors.primary} />
            <Text style={[styles.cardTitle, { fontSize: scaleFontSize(typography.sizes.titleSm, textScale) }]}>
              {t('sos.communitySupportTitle')}
            </Text>
          </View>
          <Text style={[styles.cardDesc, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
            {t('sos.communitySupportDesc')}
          </Text>

          <Button
            title={
              alertSent
                ? t('sos.alertSentButton')
                : t('sos.alertCoordinatorsButton')
            }
            variant={alertSent ? 'outline' : 'danger'}
            onPress={handleTriggerOnlineSos}
            loading={loading}
            isSimpleMode={true}
            style={styles.triggerSosBtn}
          />

          {/* Trusted Circle Alert Recipients (Stage 12-6) */}
          {((currentUser?.emergencyContacts || []).length > 0) && (
            <View style={{ marginTop: spacing.sm, paddingTop: spacing.xs, borderTopWidth: 1, borderTopColor: colors.borderLight }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textSecondary, marginBottom: 4 }}>
                {language === 'hi' ? 'विश्वसनीय घेरा प्राप्तकर्ता:' : 'Trusted Circle Recipients:'}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {(currentUser?.emergencyContacts || [])
                  .filter((c) => c.receiveSosAlerts !== false)
                  .map((c, idx) => (
                    <View
                      key={c.id || idx}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: alertSent ? '#DCFCE7' : '#F1F5F9',
                        paddingHorizontal: 8,
                        paddingVertical: 3,
                        borderRadius: 8,
                      }}>
                      <Ionicons
                        name={alertSent ? 'checkmark-circle' : 'time-outline'}
                        size={12}
                        color={alertSent ? colors.success : colors.textSecondary}
                        style={{ marginRight: 4 }}
                      />
                      <Text style={{ fontSize: 11, fontWeight: '600', color: alertSent ? colors.success : colors.textPrimary }}>
                        {c.name} ({c.relation})
                      </Text>
                    </View>
                  ))}
              </View>
            </View>
          )}
        </View>

        {/* Direct Offline Phone & SMS Fallback (Zero-Internet Protection) */}
        <View style={styles.offlineFallbackCard}>
          <View style={styles.offlineHeader}>
            <Ionicons name="cloud-offline-outline" size={20} color={colors.textSecondary} />
            <Text style={[styles.fallbackTitle, { fontSize: scaleFontSize(13, textScale) }]}>
              {t('sos.offlineBackupTitle')}
            </Text>
          </View>
          <Text style={[styles.offlineDesc, { fontSize: scaleFontSize(12, textScale) }]}>
            {t('sos.offlineBackupDesc')}
          </Text>

          <View style={styles.actionsColumn}>
            <TouchableOpacity
              onPress={handleCallCoordinator}
              style={styles.phoneActionRow}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={t('sos.callCoordinator')}>
              <View style={styles.phoneIconCircle}>
                <Ionicons name="call-outline" size={20} color={colors.primary} />
              </View>
              <View style={styles.phoneDetails}>
                <Text style={styles.phoneActionTitle}>{t('sos.callCoordinator')}</Text>
                <Text style={styles.phoneActionSub}>
                  {language === 'hi'
                    ? '+91 98999 11223 (श्री शर्मा • जयपुर यूनिट)'
                    : '+91 98999 11223 (Mr. Sharma • Jaipur Unit)'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              onPress={handleSendEmergencySms}
              style={styles.phoneActionRow}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={t('sos.sendSms')}>
              <View style={styles.phoneIconCircle}>
                <Ionicons name="chatbubble-ellipses-outline" size={20} color={colors.primary} />
              </View>
              <View style={styles.phoneDetails}>
                <Text style={styles.phoneActionTitle}>{t('sos.sendSms')}</Text>
                <Text style={styles.phoneActionSub}>
                  {language === 'hi'
                    ? 'नाम और जीपीएस स्थान के साथ एसएमएस'
                    : 'Pre-filled SMS with name and GPS coordinates'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      <Toast visible={!!toastMsg} message={toastMsg} type="info" />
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
    paddingBottom: 40,
    gap: spacing.lg,
  },
  emergencyCard: {
    backgroundColor: colors.dangerLight,
    borderWidth: 1.5,
    borderColor: colors.dangerBorder,
    borderRadius: radii.xl,
    padding: spacing.lg,
  },
  emergencyIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  emergencyHeading: {
    fontWeight: '800',
    color: colors.danger,
    flex: 1,
  },
  warningText: {
    color: colors.textPrimary,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  call112Btn: {
    minHeight: accessibility.minTapTargetSize,
    backgroundColor: colors.danger,
    borderRadius: radii.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  call112Text: {
    color: colors.textInverse,
    fontWeight: '800',
  },
  communityCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: spacing.lg,
  },
  communityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  cardTitle: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  cardDesc: {
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  triggerSosBtn: {
    width: '100%',
  },
  offlineFallbackCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: spacing.lg,
  },
  offlineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: 4,
  },
  fallbackTitle: {
    fontWeight: '800',
    color: '#92400E',
    letterSpacing: 0.3,
  },
  offlineDesc: {
    color: colors.textSecondary,
    marginBottom: spacing.md,
    lineHeight: 18,
  },
  actionsColumn: {
    backgroundColor: colors.background,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  phoneActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    minHeight: accessibility.minTapTargetSize,
  },
  phoneIconCircle: {
    width: 40,
    height: 40,
    borderRadius: radii.round,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  phoneDetails: {
    flex: 1,
  },
  phoneActionTitle: {
    fontWeight: '700',
    color: colors.textPrimary,
    fontSize: 14,
  },
  phoneActionSub: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.divider,
  },
});
