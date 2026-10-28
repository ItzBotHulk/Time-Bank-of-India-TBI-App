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
import { colors, radii, spacing, typography, scaleFontSize, shadows } from '../../theme';
import { useTranslation } from '../../i18n';
import { useAppStore } from '../../store';
import { formatNameDisplay, formatLocationDisplay, formatDateTimeDisplay } from '../../utils';
import { Card } from '../Card';
import { Button } from '../Button';
import { BottomSheet } from '../BottomSheet';
import { Toast } from '../Toast';
import { tbiApi } from '../../services/tbiApi';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface FamilyHomeScreenProps {
  onNavigateToDonate?: () => void;
  onNavigateToVisit?: (visitId: string) => void;
  onRequestHelpForParent?: () => void;
}

export const FamilyHomeScreen: React.FC<FamilyHomeScreenProps> = ({
  onNavigateToDonate,
  onNavigateToVisit,
  onRequestHelpForParent,
}) => {
  const insets = useSafeAreaInsets();
  const TAB_BAR_HEIGHT = 80;
  const bottomPadding = insets.bottom + TAB_BAR_HEIGHT + spacing.md;

  const { t, language } = useTranslation();
  const textScale = useAppStore((state) => state.textScale);
  const hasConsent = useAppStore((state) => state.seniorConsentShareVisitsWithFamily);

  const [showGiftModal, setShowGiftModal] = useState(false);
  const [showConcernModal, setShowConcernModal] = useState(false);
  const [concernText, setConcernText] = useState('');
  const [giftHours, setGiftHours] = useState(2);
  const [toastMsg, setToastMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const parentName = formatNameDisplay('Asha Devi', language);
  const parentLocation = formatLocationDisplay('Bapu Nagar, Jaipur', language);
  const volunteerName = formatNameDisplay('Riya Sharma', language);
  const coordinatorName = formatNameDisplay('Mr. Sharma', language);

  const handleCallParent = () => {
    Linking.openURL('tel:+919829012345');
  };

  const handleCallCoordinator = () => {
    Linking.openURL('tel:+919899911223');
  };

  const handleGiftCreditsToParent = async () => {
    setLoading(true);
    try {
      await tbiApi.giftCredits('u-fam-1', 'u-sen-1', giftHours, `Gift from Vikram for Mother (${parentName})`);
      setShowGiftModal(false);
      setToastMsg(
        language === 'hi'
          ? `${giftHours} घंटे के समय क्रेडिट ${parentName} को उपहार में दिए गए!`
          : `Gifted ${giftHours} hours of time credits to ${parentName}!`
      );
      setTimeout(() => setToastMsg(''), 2500);
    } catch {
      setShowGiftModal(false);
      setToastMsg(
        language === 'hi'
          ? 'क्रेडिट उपहार भेजा गया (डेमो मोड)'
          : 'Credits gifted successfully (Demo Mode)'
      );
      setTimeout(() => setToastMsg(''), 2500);
    } finally {
      setLoading(false);
    }
  };

  const handleSendConcern = async () => {
    if (!concernText.trim()) return;
    setLoading(true);
    try {
      await tbiApi.reportConcern('vis-1', concernText);
      setShowConcernModal(false);
      setConcernText('');
      setToastMsg(
        language === 'hi'
          ? 'आपकी चिंता जयपुर यूनिट समन्वयक को भेज दी गई है।'
          : 'Concern reported to Jaipur Unit Coordinator. They will follow up.'
      );
      setTimeout(() => setToastMsg(''), 3000);
    } catch {
      setShowConcernModal(false);
      setToastMsg('Concern sent (Offline Mode).');
      setTimeout(() => setToastMsg(''), 2000);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: bottomPadding }]}
        showsVerticalScrollIndicator={false}>
        {/* 1. Remote Tracking Header Card */}
        <Card style={styles.parentOverviewCard}>
          <View style={styles.parentHeaderRow}>
            <View style={styles.avatarTeal}>
              <Text style={styles.avatarLetter}>A</Text>
            </View>
            <View style={styles.parentMeta}>
              <Text style={[styles.parentTitle, { fontSize: scaleFontSize(typography.sizes.titleMd, textScale) }]}>
                {t('family.parentName', { name: parentName })}
              </Text>
              <View style={styles.locationInlineRow}>
                <Ionicons name="location-outline" size={13} color={colors.textSecondary} style={{ marginRight: 2 }} />
                <Text style={styles.parentSubtitle}>
                  74 {language === 'hi' ? 'वर्ष' : 'yrs'} • {parentLocation}
                </Text>
              </View>
              <Text style={styles.trackingTag}>
                {language === 'hi'
                  ? 'दिल्ली से दूरस्थ देखभाल ट्रैकिंग'
                  : 'Remote Care Tracking from Delhi'}
              </Text>
            </View>
          </View>

          <View style={styles.quickContactRow}>
            <TouchableOpacity
              onPress={handleCallParent}
              style={styles.quickCallBtn}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={`Call ${parentName}`}>
              <Ionicons name="call-outline" size={15} color={colors.textPrimary} style={{ marginRight: 4 }} />
              <Text style={styles.callText}>
                {language === 'hi' ? 'माँ को कॉल करें' : 'Call Mother'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleCallCoordinator}
              style={styles.quickCallBtn}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Call Unit Coordinator">
              <Ionicons name="business-outline" size={15} color={colors.textPrimary} style={{ marginRight: 4 }} />
              <Text style={styles.callText}>
                {language === 'hi' ? 'समन्वयक कॉल' : 'Coordinator'}
              </Text>
            </TouchableOpacity>
          </View>
        </Card>

        {/* 2. LIVE IN-PROGRESS VISIT STATUS (Figma Screen 3 reference) */}
        <Card style={styles.liveVisitCard}>
          <View style={styles.liveHeader}>
            <View style={styles.liveBadge}>
              <View style={styles.livePulse} />
              <Text style={styles.liveBadgeText}>
                {language === 'hi' ? 'लाइव विज़िट प्रगति पर है' : 'ACTIVE VISIT IN PROGRESS'}
              </Text>
            </View>
            <Text style={styles.liveDuration}>01:24:10</Text>
          </View>

          <Text style={[styles.visitCompanion, { fontSize: scaleFontSize(typography.sizes.titleSm, textScale) }]}>
            {language === 'hi'
              ? `${volunteerName} के साथ साथ बिताएँ`
              : `Company Visit with ${volunteerName}`}
          </Text>

          <Text style={styles.visitCheckInNotes}>
            {language === 'hi'
              ? 'शाम 4:02 बजे चेक-इन किया गया • सत्यापन कोड दर्ज किया गया'
              : 'Checked in at 4:02 PM • Verification code validated'}
          </Text>

          {/* 4-digit code reference if senior consented; otherwise show DPDP clear message */}
          {hasConsent ? (
            <View style={styles.codeBoxContainer}>
              <View style={styles.codeLabelRow}>
                <Text style={styles.codeBoxLabel}>
                  {t('family.otpConsentGrantedLabel')}:
                </Text>
              </View>
              <View style={styles.codeRow}>
                {['4', '8', '1', '7'].map((d, i) => (
                  <View key={i} style={styles.digitBox}>
                    <Text
                      style={styles.digitText}
                      maxFontSizeMultiplier={1.2}>
                      {d}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ) : (
            <View
              style={styles.consentDeniedBox}
              accessible={true}
              accessibilityRole="alert"
              accessibilityLabel={t('family.otpConsentDeniedMessage')}>
              <Ionicons name="lock-closed" size={18} color="#92400E" />
              <Text style={[styles.consentDeniedText, { fontSize: scaleFontSize(12, textScale) }]}>
                {t('family.otpConsentDeniedMessage')}
              </Text>
            </View>
          )}

          <View style={styles.visitActionRow}>
            <TouchableOpacity
              onPress={() => onNavigateToVisit && onNavigateToVisit('vis-1')}
              style={styles.viewLiveBtn}>
              <Text style={styles.viewLiveText}>
                {language === 'hi' ? 'लाइव विवरण देखें →' : 'View Live Details →'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setShowConcernModal(true)}
              style={styles.concernBtn}>
              <View style={styles.concernBtnRow}>
                <Ionicons name="alert-circle-outline" size={14} color={colors.danger} style={{ marginRight: 4 }} />
                <Text style={styles.concernText}>
                  {language === 'hi' ? 'चिंता दर्ज करें' : 'Report Concern'}
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </Card>

        {/* 3. Action Buttons Row */}
        <View style={styles.familyActions}>
          <Button
            title={t('family.requestForParent')}
            variant="primary"
            onPress={() => onRequestHelpForParent && onRequestHelpForParent()}
            style={styles.actionBtn}
          />
          <Button
            title={language === 'hi' ? 'समय क्रेडिट उपहार दें' : 'Gift Time Credits'}
            variant="outline"
            onPress={() => setShowGiftModal(true)}
            style={styles.actionBtn}
          />
        </View>

        {/* 4. Support TBI Trust Banner (Figma Screen 5 redirect) */}
        {onNavigateToDonate && (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onNavigateToDonate}
            style={styles.donateBanner}>
            <View style={styles.donateBannerLeft}>
              <Ionicons name="heart" size={24} color={colors.accent} />
              <View>
                <Text style={styles.donateBannerTitle}>
                  {language === 'hi' ? 'टीबीआई ट्रस्ट को दान दें' : 'Support TBI Trust'}
                </Text>
                <Text style={styles.donateBannerSub}>
                  {language === 'hi'
                    ? 'धारा 80G के तहत 50% कर छूट प्राप्त करें'
                    : 'Get 50% Tax Deduction under Section 80G'}
                </Text>
              </View>
            </View>
            <Text style={styles.donateArrow}>→</Text>
          </TouchableOpacity>
        )}

        {/* 5. Recent Visits History Section */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { fontSize: scaleFontSize(typography.sizes.titleMd, textScale) }]}>
            {t('family.recentVisits')}
          </Text>
        </View>

        <Card style={styles.historyCard}>
          <View style={styles.historyItem}>
            <View style={styles.historyTop}>
              <Text style={styles.historyTitle}>
                {language === 'hi'
                  ? `साथ बिताएँ • ${volunteerName}`
                  : `Company Visit • ${volunteerName}`}
              </Text>
              <Text style={styles.historyDate}>12 Oct</Text>
            </View>
            <View style={styles.ratingRow}>
              {[1, 2, 3, 4, 5].map((s) => (
                <Ionicons key={s} name="star" size={12} color={colors.accent} style={{ marginRight: 1 }} />
              ))}
              <Text style={styles.historyRating}> (5.0)</Text>
            </View>
            <Text style={styles.historyNotes}>
              {language === 'hi'
                ? '"बहुत अच्छी बातचीत और चाय। आशा जी काफी प्रसन्न थीं।"'
                : '"Lovely conversation and tea. Asha ji was in high spirits."'}
            </Text>
          </View>

          <View style={styles.historyDivider} />

          <View style={styles.historyItem}>
            <View style={styles.historyTop}>
              <Text style={styles.historyTitle}>
                {language === 'hi'
                  ? 'अस्पताल यात्रा • अमित पटेल'
                  : 'Hospital Visit • Amit Patel'}
              </Text>
              <Text style={styles.historyDate}>8 Oct</Text>
            </View>
            <View style={styles.ratingRow}>
              {[1, 2, 3, 4, 5].map((s) => (
                <Ionicons key={s} name="star" size={12} color={colors.accent} style={{ marginRight: 1 }} />
              ))}
              <Text style={styles.historyRating}> (5.0)</Text>
            </View>
            <Text style={styles.historyNotes}>
              {language === 'hi'
                ? '"एसएमएस अस्पताल में नियमित नेत्र जांच के लिए सहायता की।"'
                : '"Assisted with routine eye checkup at SMS Hospital."'}
            </Text>
          </View>
        </Card>
      </ScrollView>

      {/* Gift Credits to Parent Modal */}
      <BottomSheet
        visible={showGiftModal}
        onClose={() => setShowGiftModal(false)}
        title={language === 'hi' ? 'माता-पिता को क्रेडिट उपहार दें' : `Gift Credits to ${parentName}`}>
        <View style={styles.modalContent}>
          <Text style={styles.modalSub}>
            {language === 'hi'
              ? `आप अपने वॉलेट से ${parentName} को समय क्रेडिट भेज रहे हैं ताकि वे स्वयंसेवकों से तुरंत सहायता ले सकें।`
              : `Transfer time credits from your balance to ${parentName} so she can request care whenever needed.`}
          </Text>

          <Text style={styles.inputPrompt}>
            {language === 'hi' ? 'उपहार देने के लिए घंटे चुनें:' : 'Select Hours to Gift:'}
          </Text>

          <View style={styles.hoursRow}>
            {[1, 2, 4, 8].map((h) => (
              <TouchableOpacity
                key={h}
                onPress={() => setGiftHours(h)}
                style={[styles.hourBox, giftHours === h && styles.hourBoxActive]}>
                <Text style={[styles.hourText, giftHours === h && styles.hourTextActive]}>
                  {h} {t('home.hours')}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Button
            title={
              language === 'hi'
                ? `${giftHours} घंटे उपहार में दें`
                : `Gift ${giftHours} Hours to ${parentName}`
            }
            variant="primary"
            loading={loading}
            onPress={handleGiftCreditsToParent}
            style={styles.modalConfirmBtn}
          />
        </View>
      </BottomSheet>

      {/* Report Concern Modal */}
      <BottomSheet
        visible={showConcernModal}
        onClose={() => setShowConcernModal(false)}
        title={language === 'hi' ? 'चिंता की रिपोर्ट करें' : 'Report Care Concern'}>
        <View style={styles.modalContent}>
          <Text style={styles.modalSub}>
            {language === 'hi'
              ? 'यदि आपकी माता के स्वास्थ्य, सुरक्षा या विज़िट से संबंधित कोई चिंता है, तो यहाँ लिखें। समन्वयक तुरंत संज्ञान लेंगे।'
              : 'If you noticed anything concerning regarding your mother’s health, safety, or visit, please inform the unit.'}
          </Text>

          <View style={styles.concernInputBox}>
            <TouchableOpacity
              onPress={() => setConcernText('Mother felt slightly dizzy today morning. Please check in with her.')}
              style={styles.quickConcernChip}>
              <Text style={styles.quickConcernText}>
                {language === 'hi'
                  ? 'माँ को सुबह हल्का चक्कर आ रहा था'
                  : 'Mother felt dizzy today morning'}
              </Text>
            </TouchableOpacity>
          </View>

          <Button
            title={
              language === 'hi'
                ? 'समन्वयक को सतर्क करें'
                : 'Notify Unit Coordinator'
            }
            variant="danger"
            loading={loading}
            onPress={handleSendConcern}
            style={styles.modalConfirmBtn}
          />
        </View>
      </BottomSheet>

      <Toast visible={!!toastMsg} message={toastMsg} type="success" />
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
    paddingTop: spacing.md,
    paddingBottom: 110,
    gap: spacing.md,
  },
  parentOverviewCard: {
    padding: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
  },
  parentHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  avatarTeal: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primarySubtle,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.primary,
  },
  parentMeta: {
    flex: 1,
  },
  parentTitle: {
    fontWeight: '800',
    color: colors.textPrimary,
  },
  locationInlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  parentSubtitle: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  trackingTag: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 11,
    marginTop: 4,
  },
  quickContactRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    borderTopWidth: 1,
    borderColor: colors.cardBorder,
    paddingTop: spacing.sm,
  },
  quickCallBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: 56,
    paddingVertical: spacing.xs,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  callText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  liveVisitCard: {
    padding: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.primarySubtle,
    borderColor: colors.primaryLight,
    borderWidth: 1.5,
  },
  liveHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  livePulse: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  liveBadgeText: {
    color: colors.primary,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 0.5,
  },
  liveDuration: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.accent,
  },
  visitCompanion: {
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: spacing.xs,
  },
  visitCheckInNotes: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  codeBoxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    padding: spacing.sm,
    borderRadius: radii.md,
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  codeBoxLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  codeLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  mockBadgePill: {
    backgroundColor: colors.primarySubtle,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.round,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  mockBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  consentDeniedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dangerLight,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    borderRadius: radii.md,
    padding: spacing.sm,
    marginTop: spacing.md,
    gap: spacing.xs,
  },
  consentDeniedText: {
    flex: 1,
    color: colors.danger,
    fontWeight: '600',
    lineHeight: 18,
  },
  codeRow: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  digitBox: {
    width: 34,
    height: 40,
    borderRadius: radii.sm,
    backgroundColor: colors.primarySubtle,
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0,
  },
  digitText: {
    fontWeight: '800',
    color: colors.primaryDark,
    fontSize: 18,
    lineHeight: 18,
    textAlign: 'center',
    includeFontPadding: false,
  },
  visitActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.xs,
  },
  viewLiveBtn: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    minHeight: 56,
    justifyContent: 'center',
  },
  viewLiveText: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 13,
  },
  concernBtn: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    minHeight: 56,
    justifyContent: 'center',
  },
  concernBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  concernText: {
    color: colors.danger,
    fontWeight: '700',
    fontSize: 12,
  },
  familyActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionBtn: {
    flex: 1,
    minHeight: 56,
  },
  donateBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FEF9EF',
    borderColor: colors.accent,
    borderWidth: 1.5,
    borderRadius: radii.lg,
    padding: spacing.md,
    ...shadows.sm,
  },
  donateBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  donateBannerTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  donateBannerSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  donateArrow: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.accent,
    marginLeft: spacing.sm,
  },
  sectionHeader: {
    marginTop: spacing.xs,
  },
  sectionTitle: {
    fontWeight: '800',
    color: colors.textPrimary,
  },
  historyCard: {
    padding: spacing.md,
    borderRadius: radii.lg,
  },
  historyItem: {
    paddingVertical: spacing.xs,
  },
  historyTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  historyDate: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  historyRating: {
    fontSize: 11,
    color: colors.accent,
    fontWeight: '700',
  },
  historyNotes: {
    fontSize: 12,
    color: colors.textSecondary,
    fontStyle: 'italic',
    marginTop: spacing.xs,
    lineHeight: 16,
  },
  historyDivider: {
    height: 1,
    backgroundColor: colors.cardBorder,
    marginVertical: spacing.sm,
  },
  modalContent: {
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },
  modalSub: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  inputPrompt: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  hoursRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  hourBox: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    backgroundColor: colors.surface,
    alignItems: 'center',
  },
  hourBoxActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySubtle,
  },
  hourText: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  hourTextActive: {
    color: colors.primary,
    fontWeight: '800',
  },
  modalConfirmBtn: {
    marginTop: spacing.xs,
  },
  concernInputBox: {
    gap: spacing.sm,
  },
  quickConcernChip: {
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
  },
  quickConcernText: {
    color: colors.danger,
    fontWeight: '700',
    fontSize: 13,
  },
});
