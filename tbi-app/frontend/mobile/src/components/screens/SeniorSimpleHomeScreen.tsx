import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Linking,
  Platform,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, spacing, typography, scaleFontSize, accessibility } from '../../theme';
import { fontNames } from '../../theme/fonts';
import { useTranslation } from '../../i18n';
import { useAppStore } from '../../store';
import { ServiceType, Visit } from '../../types';
import { Button } from '../Button';
import { Toast } from '../Toast';
import { BottomSheet } from '../BottomSheet';
import { Badge } from '../Badge';
import { VerificationCard } from '../VerificationCard';
import { SpeakRequest } from '../SpeakRequest';
import { ReadAloudButton } from '../ReadAloudButton';
import { tbiApi } from '../../services/tbiApi';
import { localMockStore } from '../../services/localMockStore';
import { formatDateTimeDisplay, formatLocationDisplay, formatNameDisplay } from '../../utils';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface SeniorSimpleHomeScreenProps {
  onRequestSentSuccess?: () => void;
  onOpenVerification?: (reason?: string) => void;
}

export const SeniorSimpleHomeScreen: React.FC<SeniorSimpleHomeScreenProps> = ({
  onRequestSentSuccess,
  onOpenVerification,
}) => {
  const insets = useSafeAreaInsets();
  const TAB_BAR_HEIGHT = 80;
  const bottomPadding = insets.bottom + TAB_BAR_HEIGHT + spacing.md;

  const { t, language } = useTranslation();
  const isHindi = language === 'hi';
  const textScale = useAppStore((state) => state.textScale);
  const currentUser = useAppStore((state) => state.currentUser);

  const [activeVisit, setActiveVisit] = useState<Visit | undefined>(() => localMockStore.getActiveVisit());
  const [dismissedCancellation, setDismissedCancellation] = useState(false);

  const [selectedService, setSelectedService] = useState<ServiceType>('company');
  const [selectedWhen, setSelectedWhen] = useState('Tomorrow, 10:00 AM');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [showWhenModal, setShowWhenModal] = useState(false);

  // Sync active visit state from store periodically to catch volunteer on_the_way / arrived / cancelled
  useEffect(() => {
    const syncVisit = () => {
      setActiveVisit(localMockStore.getActiveVisit());
    };
    syncVisit();
    const interval = setInterval(syncVisit, 1500);
    return () => clearInterval(interval);
  }, []);

  const isVolunteerApproaching =
    activeVisit && (activeVisit.status === 'on_the_way' || activeVisit.status === 'arrived');
  const isCancelled =
    activeVisit && activeVisit.status === 'cancelled' && !dismissedCancellation;

  const services: Array<{
    id: ServiceType;
    labelKey: string;
    icon: keyof typeof Ionicons.glyphMap;
  }> = [
    { id: 'company', labelKey: 'seniorHome.company', icon: 'people' },
    { id: 'errands', labelKey: 'seniorHome.errands', icon: 'bag-handle' },
    { id: 'hospital_visit', labelKey: 'seniorHome.hospitalVisit', icon: 'medkit' },
    { id: 'tech_help', labelKey: 'seniorHome.techHelp', icon: 'call' },
  ];

  const handleSelectService = (id: ServiceType) => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.selectionAsync();
      } catch {
        // Haptics optional
      }
    }
    setSelectedService(id);
  };

  const handleSendRequest = async () => {
    setLoading(true);
    try {
      await tbiApi.createRequest({
        seniorId: currentUser?.id || 'u-sen-1',
        service: selectedService,
        date: selectedWhen.split(',')[0].trim(),
        time: selectedWhen.split(',')[1]?.trim() || '10:00 AM',
        location: 'Bapu Nagar, Jaipur',
        notes: notes.trim() || undefined,
      });

      setToastMsg(t('seniorHome.requestSent'));
      setTimeout(() => {
        setToastMsg('');
        if (onRequestSentSuccess) onRequestSentSuccess();
      }, 1500);
    } catch {
      setToastMsg(
        language === 'hi'
          ? 'अनुरोध सफलतापूर्वक भेजा गया (ऑफ़लाइन मोड)।'
          : 'Request submitted successfully (Offline mode).'
      );
      setTimeout(() => setToastMsg(''), 1500);
    } finally {
      setLoading(false);
    }
  };

  const handleCallAdmin = () => {
    Linking.openURL('tel:+919899911223');
  };

  const otpCode = activeVisit?.checkInCode || '4817';

  // -------------------------------------------------------------
  // Safe Read-Aloud Text Generators (i18n keys only, no codes/phones)
  // -------------------------------------------------------------
  const getHomeText = (): string => {
    const isHi = language === 'hi';
    const title = t('seniorHome.title');
    const subtitle = t('seniorHome.subtitle');
    const askHelpGuide = isHi
      ? 'सहायता मांगने के लिए नीचे दी गई सेवाओं में से चुनें, जैसे टहलने में साथ, किराने का सामान, या बातचीत। आपातकालीन सहायता के लिए लाल एसओएस बटन का उपयोग करें।'
      : 'To ask for help, choose from the services below such as walking companion, groceries, or conversation. For urgent assistance, use the red Emergency SOS button.';
    const statusNote = isVolunteerApproaching
      ? isHi
        ? 'आपके पास एक सक्रिय अनुरोध है: स्वयंसेवक आपकी ओर आ रहे हैं।'
        : 'You have an active request: A volunteer is on the way.'
      : '';
    return `${title}. ${subtitle}. ${askHelpGuide} ${statusNote}`.trim();
  };

  const getRequestStatusText = (): string => {
    const isHi = language === 'hi';
    const statusText = activeVisit?.status === 'arrived'
      ? t('seniorHome.volunteerArrived')
      : t('seniorHome.volunteerOnTheWay');
    const volunteerName = activeVisit?.volunteerId === 'u-vol-ravi' ? 'Ravi' : 'Riya';
    return isHi
      ? `अनुरोध की स्थिति: ${statusText}। आपके स्वयंसेवक ${volunteerName} हैं। जब वे पहुंचे, तो उनकी तस्वीर और नाम की पुष्टि करें।`
      : `Request status: ${statusText}. Your volunteer is ${volunteerName}. When they arrive, please verify their photo and name.`;
  };

  const getAskForHelpText = (): string => {
    const isHi = language === 'hi';
    return isHi
      ? 'सहायता मांगें: पहला कदम, जिस सहायता की आवश्यकता है उसे चुनें। दूसरा कदम, समय चुनें। तीसरा कदम, अनुरोध भेजें बटन दबाएं।'
      : 'Ask for help: Step 1, select the kind of assistance you need. Step 2, select the time. Step 3, tap Send Request to connect with a verified volunteer.';
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: bottomPadding }]}
        showsVerticalScrollIndicator={false}>
        {/* Title & Plain Language Subtitle with ReadAloudButton */}
        <View style={styles.titleWithListenRow}>
          <View style={{ flex: 1, marginRight: spacing.sm }}>
            <Text style={[styles.mainTitle, { fontSize: scaleFontSize(typography.sizes.headline, textScale) }]}>
              {t('seniorHome.title')}
            </Text>
            <Text style={[styles.subtitle, { fontSize: scaleFontSize(accessibility.seniorBodyMinSize, textScale) }]}>
              {t('seniorHome.subtitle')}
            </Text>
          </View>
          <ReadAloudButton getText={getHomeText} style={{ alignSelf: 'flex-start', marginTop: spacing.xs }} />
        </View>

        {/* Verification Status Card */}
        <VerificationCard
          onVerifyPress={() => onOpenVerification && onOpenVerification()}
          onResubmitPress={(reason) => onOpenVerification && onOpenVerification(reason)}
          style={{ marginBottom: spacing.md }}
        />

        {/* 1. SENIOR VISIT CODE CARD: Shown ONLY while volunteer is on the way or arrived.
            Hides once visit is in_progress, completed, or cancelled. */}
        {isVolunteerApproaching && (
          <View
            style={styles.visitCodeCard}
            accessible={true}
            accessibilityRole="summary"
            accessibilityLabel={`${t('seniorHome.yourVisitCode')}: ${otpCode.split('').join(' ')}. ${t('seniorHome.shareOnlyWithVolunteer')}`}>
            {/* Status Pill & Demo Mock Badge with ReadAloud */}
            <View style={styles.visitHeaderRow}>
              <View
                style={[
                  styles.statusPill,
                  activeVisit?.status === 'arrived' ? styles.statusPillArrived : styles.statusPillOnWay,
                ]}>
                <Ionicons
                  name={activeVisit?.status === 'arrived' ? 'home-outline' : 'navigate-outline'}
                  size={14}
                  color={colors.textPrimary}
                  style={{ marginRight: 4 }}
                />
                <Text style={styles.statusPillText}>
                  {activeVisit?.status === 'arrived'
                    ? t('seniorHome.volunteerArrived')
                    : t('seniorHome.volunteerOnTheWay')}
                </Text>
              </View>
              <ReadAloudButton getText={getRequestStatusText} style={{ marginLeft: 'auto' }} />
            </View>

            {/* Title in Plain Language */}
            <Text style={[styles.visitCodeHeading, { fontSize: scaleFontSize(22, textScale) }]}>
              {t('seniorHome.yourVisitCode')}
            </Text>

            {/* VERY LARGE DIGIT DISPLAY (40-48pt) */}
            <View style={styles.digitsContainer}>
              {otpCode.split('').map((d, index) => (
                <View key={index} style={styles.digitBoxSenior}>
                  <Text
                    style={[styles.digitTextSenior, { fontSize: scaleFontSize(42, textScale) }]}
                    maxFontSizeMultiplier={1.2}>
                    {d}
                  </Text>
                </View>
              ))}
            </View>

            {/* Volunteer Details & TBI Verification Badge */}
            <View style={styles.volunteerDetailsBox}>
              <View style={styles.volunteerDetailsLeft}>
                <Ionicons name="person-circle-outline" size={32} color={colors.primary} />
                <View style={{ marginLeft: spacing.xs }}>
                  <Text style={styles.volunteerDetailsName}>
                    {activeVisit?.volunteerId === 'u-vol-ravi' ? 'Ravi Kumar' : 'Riya Sharma'}
                  </Text>
                  <Text style={styles.volunteerDetailsRole}>
                    {language === 'hi' ? 'समय बैंक स्वयंसेवक' : 'Time Bank Volunteer'}
                  </Text>
                </View>
              </View>
              {localMockStore.getVerification(activeVisit?.volunteerId || 'u-vol-1')?.status === 'verified' && (
                <Badge
                  label={t('verification.verifiedByTbi') || (language === 'hi' ? 'टीबीआई द्वारा सत्यापित' : 'Verified by TBI')}
                  variant="success"
                  isHindi={language === 'hi'}
                />
              )}
            </View>

            {/* Prominent Security Notice */}
            <View style={styles.securityBox}>
              <Ionicons name="lock-closed" size={18} color="#991B1B" />
              <Text
                style={[
                  styles.securityText,
                  { fontSize: scaleFontSize(accessibility.seniorBodyMinSize, textScale) },
                ]}>
                {t('seniorHome.shareOnlyWithVolunteer')}
              </Text>
            </View>
          </View>
        )}

        {/* 2. CANCELLATION NOTIFICATION BANNER */}
        {isCancelled && (
          <View
            style={styles.cancelAlertCard}
            accessible={true}
            accessibilityRole="alert"
            accessibilityLabel={t('seniorHome.visitCancelledAlert')}>
            <View style={styles.cancelAlertContent}>
              <Ionicons name="information-circle" size={24} color="#92400E" />
              <View style={{ flex: 1 }}>
                <Text style={[styles.cancelAlertTitle, { fontSize: scaleFontSize(18, textScale) }]}>
                  {language === 'hi' ? 'विज़िट पुनर्निर्धारित' : 'Visit Rescheduled'}
                </Text>
                <Text style={[styles.cancelAlertText, { fontSize: scaleFontSize(16, textScale) }]}>
                  {t('seniorHome.visitCancelledAlert')}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={() => setDismissedCancellation(true)}
              style={styles.cancelDismissBtn}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={language === 'hi' ? 'सूचना हटाएं' : 'Dismiss notification'}>
              <Text style={styles.cancelDismissText}>
                {language === 'hi' ? 'समझ गए' : 'Dismiss'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Service Selection Header with ReadAloudButton */}
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionHeading, { fontSize: scaleFontSize(typography.sizes.titleSm, textScale) }]}>
            {isHindi ? 'सहायता चुनें' : 'Choose Service'}
          </Text>
          <ReadAloudButton getText={getAskForHelpText} />
        </View>

        {/* 2x2 Large High-Contrast Service Selection Grid */}
        <View style={styles.grid}>
          {services.map((item) => {
            const isSelected = selectedService === item.id;
            return (
              <TouchableOpacity
                key={item.id}
                onPress={() => handleSelectService(item.id)}
                activeOpacity={0.8}
                accessible={true}
                accessibilityRole="radio"
                accessibilityState={{ checked: isSelected }}
                accessibilityLabel={`${t(item.labelKey)} assistance`}
                style={[
                  styles.serviceCard,
                  isSelected && styles.serviceCardSelected,
                ]}>
                <View
                  style={[
                    styles.serviceIconContainer,
                    isSelected && styles.serviceIconContainerSelected,
                  ]}
                  accessible={false}
                >
                  <Ionicons
                    name={item.icon}
                    size={28}
                    color={isSelected ? '#FFFFFF' : colors.primary}
                  />
                </View>
                <Text
                  style={[
                    styles.serviceText,
                    isSelected && styles.serviceTextSelected,
                    { fontSize: scaleFontSize(18, textScale) },
                  ]}
                  numberOfLines={2}
                >
                  {t(item.labelKey)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* WHEN Selector Card */}
        <TouchableOpacity
          onPress={() => setShowWhenModal(true)}
          activeOpacity={0.85}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={`When: ${selectedWhen}. Tap to change time.`}
          style={styles.whenCard}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={[styles.whenLabel, { fontSize: scaleFontSize(12, textScale) }]}>
              {t('seniorHome.when')}
            </Text>
            <View style={styles.whenLocationRow}>
              <Ionicons name="location-outline" size={13} color={colors.primary} style={{ marginRight: 2 }} />
              <Text style={[styles.whenLabel, { fontSize: scaleFontSize(12, textScale), color: colors.primary }]}>
                {formatLocationDisplay('Bapu Nagar, Jaipur', language)}
              </Text>
            </View>
          </View>
          <Text style={[styles.whenValue, { fontSize: scaleFontSize(typography.sizes.titleSm, textScale) }]}>
            {formatDateTimeDisplay(
              selectedWhen.split(',')[0],
              selectedWhen.split(',')[1]?.trim(),
              language
            )}
          </Text>
        </TouchableOpacity>


        {/* Voice Input (Mock) & Notes Area */}
        <View style={styles.voiceSection}>
          <Text style={[styles.sectionLabel, { fontSize: scaleFontSize(14, textScale) }]}>
            {language === 'hi' ? 'अनुरोध विवरण' : 'Request Details'}
          </Text>

          {/* SpeakRequest: 56dp+ touch target, mock banner, 2-sec simulation */}
          <SpeakRequest
            onTranscriptReady={(transcript) => {
              setNotes(transcript);
            }}
          />

          {/* Editable TextInput: typing always stays available */}
          <View style={styles.notesBox}>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder={
                language === 'hi'
                  ? 'यहाँ अपनी ज़रूरत लिखें (टाइप करना हमेशा उपलब्ध है)...'
                  : 'Type your requirements here (typing always available)...'
              }
              placeholderTextColor={colors.textLight}
              multiline
              numberOfLines={2}
              style={[
                styles.notesInput,
                { fontSize: scaleFontSize(accessibility.seniorBodyMinSize, textScale) },
              ]}
              accessible={true}
              accessibilityLabel={language === 'hi' ? 'अनुरोध विवरण टेक्स्ट फ़ील्ड' : 'Request details text field'}
            />
            {notes.length > 0 && (
              <TouchableOpacity
                onPress={() => setNotes('')}
                style={styles.clearBtn}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Clear text">
                <View style={styles.clearBtnRow}>
                  <Ionicons name="close-circle-outline" size={14} color={colors.textLight} style={{ marginRight: 3 }} />
                  <Text style={styles.clearBtnText}>{t('common.clear')}</Text>
                </View>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Primary Action: Send Request (Min 56dp tap target) */}
        <Button
          title={t('seniorHome.sendRequest')}
          variant="primary"
          onPress={handleSendRequest}
          loading={loading}
          isSimpleMode={true}
          style={styles.sendButton}
        />

        {/* Secondary Action: Call Unit Admin */}
        <TouchableOpacity
          onPress={handleCallAdmin}
          style={styles.callLink}
          accessible={true}
          accessibilityRole="link"
          accessibilityLabel="Call my unit coordinator on phone">
          <Text style={[styles.callLinkText, { fontSize: scaleFontSize(accessibility.seniorBodyMinSize, textScale) }]}>
            {t('seniorHome.callAdmin')}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Date & Time Selection Modal */}
      <BottomSheet
        visible={showWhenModal}
        onClose={() => setShowWhenModal(false)}
        title={t('seniorHome.when')}>
        <View style={styles.whenOptions}>
          {[
            'Tomorrow, 10:00 AM',
            'Tomorrow, 4:00 PM',
            'Saturday, 11:00 AM',
            'Sunday, 3:00 PM',
          ].map((option) => (
            <TouchableOpacity
              key={option}
              onPress={() => {
                setSelectedWhen(option);
                setShowWhenModal(false);
              }}
              style={[styles.whenOptionItem, selectedWhen === option && styles.whenOptionSelected]}>
              <Text style={styles.whenOptionText}>
                {formatDateTimeDisplay(option.split(',')[0], option.split(',')[1]?.trim(), language)}
              </Text>
            </TouchableOpacity>

          ))}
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
  titleWithListenRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
    marginBottom: 4,
  },
  sectionHeading: {
    fontWeight: '800',
    color: colors.textPrimary,
  },
  mainTitle: {
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  subtitle: {
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xs,
    lineHeight: 24,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    justifyContent: 'space-between',
  },
  serviceCard: {
    width: '47.5%',
    minHeight: 136,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
  },
  serviceCardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySubtle,
    borderWidth: 2.5,
  },
  serviceIconContainer: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primarySubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  serviceIconContainerSelected: {
    backgroundColor: colors.primary,
  },
  serviceText: {
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
    lineHeight: 22,
  },
  serviceTextSelected: {
    color: colors.primary,
  },
  whenCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    marginTop: spacing.xs,
  },
  whenLabel: {
    color: colors.textSecondary,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  whenLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  whenValue: {
    color: colors.textPrimary,
    fontWeight: '800',
  },
  sendButton: {
    backgroundColor: colors.primary,
    minHeight: accessibility.minTapTargetSize,
    borderRadius: radii.xl,
    marginTop: spacing.xs,
  },
  voiceSection: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    padding: spacing.md,
    marginTop: spacing.xs,
  },
  sectionLabel: {
    fontWeight: '800',
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  notesBox: {
    marginTop: spacing.sm,
    backgroundColor: colors.background,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: spacing.sm,
  },
  notesInput: {
    color: colors.textPrimary,
    minHeight: 48,
    textAlignVertical: 'top',
  },
  clearBtn: {
    alignSelf: 'flex-end',
    paddingVertical: 4,
    paddingHorizontal: spacing.sm,
  },
  clearBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  clearBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textLight,
  },
  callLink: {
    alignSelf: 'center',
    padding: spacing.md,
    marginTop: spacing.xxs,
  },
  callLinkText: {
    color: colors.primary,
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
  whenOptions: {
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  whenOptionItem: {
    padding: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    backgroundColor: colors.surface,
  },
  whenOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySubtle,
  },
  whenOptionText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  // Senior Visit Code & Alert Styles
  visitCodeCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 2,
    borderColor: colors.primary,
    padding: spacing.lg,
    marginVertical: spacing.md,
    alignItems: 'center',
  },
  visitHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: spacing.sm,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.round,
  },
  statusPillOnWay: {
    backgroundColor: colors.primarySubtle,
  },
  statusPillArrived: {
    backgroundColor: colors.primarySubtle,
  },
  statusPillText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primary,
  },
  mockBadgePill: {
    backgroundColor: colors.primarySubtle,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.round,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  mockBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  visitCodeHeading: {
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  digitsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
    marginVertical: spacing.sm,
  },
  digitBoxSenior: {
    width: 64,
    height: 74,
    borderRadius: radii.lg,
    backgroundColor: colors.primarySubtle,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitTextSenior: {
    fontWeight: '900',
    color: colors.primary,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
    includeFontPadding: false,
  },
  securityBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dangerLight,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    borderRadius: radii.md,
    padding: spacing.md,
    marginTop: spacing.md,
    width: '100%',
    gap: spacing.sm,
  },
  securityText: {
    flex: 1,
    color: colors.danger,
    fontWeight: '700',
    lineHeight: 22,
  },
  cancelAlertCard: {
    backgroundColor: colors.dangerLight,
    borderWidth: 1.5,
    borderColor: colors.dangerBorder,
    borderRadius: radii.xl,
    padding: spacing.md,
    marginVertical: spacing.sm,
  },
  cancelAlertContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  cancelAlertTitle: {
    fontWeight: '800',
    color: colors.danger,
    marginBottom: 2,
  },
  cancelAlertText: {
    color: colors.textPrimary,
    fontWeight: '600',
    lineHeight: 20,
  },
  cancelDismissBtn: {
    marginTop: spacing.sm,
    alignSelf: 'flex-end',
    minHeight: 56,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
    borderRadius: radii.round,
    backgroundColor: colors.danger,
  },
  cancelDismissText: {
    color: colors.textInverse,
    fontWeight: '800',
    fontSize: 14,
  },
  volunteerDetailsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: radii.md,
    padding: spacing.sm,
    marginTop: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  volunteerDetailsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  volunteerDetailsName: {
    fontFamily: fontNames.sansBold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  volunteerDetailsRole: {
    fontFamily: fontNames.sansRegular,
    fontSize: 12,
    color: colors.textSecondary,
  },
});

