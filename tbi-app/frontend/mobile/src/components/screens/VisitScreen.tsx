import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Linking,
  Platform,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, spacing, typography, scaleFontSize, accessibility } from '../../theme';
import { useTranslation } from '../../i18n';
import { useAppStore } from '../../store';
import { Button } from '../Button';
import { Card } from '../Card';
import { Timer } from '../Timer';
import { BottomSheet } from '../BottomSheet';
import { Toast } from '../Toast';
import { ScreenHeader } from '../ScreenHeader';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tbiApi } from '../../services/tbiApi';
import { localMockStore } from '../../services/localMockStore';
import { formatDurationHoursMinutes } from '../../services/visitFlowService';

export interface VisitScreenProps {
  visitId?: string;
  onCheckoutComplete: () => void;
  onBack?: () => void;
  onOpenSos?: () => void;
}

export const VisitScreen: React.FC<VisitScreenProps> = ({
  visitId = 'vis-1',
  onCheckoutComplete,
  onBack,
  onOpenSos,
}) => {
  const { t, language } = useTranslation();
  const textScale = useAppStore((state) => state.textScale);
  const insets = useSafeAreaInsets();
  const TAB_BAR_HEIGHT = 84;
  const bottomScrollPadding = insets.bottom + TAB_BAR_HEIGHT + spacing.xl;

  const activeVisit = localMockStore.getActiveVisit();
  const checkInDate = activeVisit?.checkInAt ? new Date(activeVisit.checkInAt) : null;
  const formattedCheckIn = checkInDate
    ? checkInDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : language === 'hi'
    ? 'शाम 4:02 बजे'
    : '4:02 PM';

  const isVisitInProgress = activeVisit?.status === 'in_progress';

  const [notes, setNotes] = useState(language === 'hi' ? 'अच्छी बातचीत और चाय।' : 'Lovely conversation and tea.');
  const [rating, setRating] = useState(5);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [showConcernModal, setShowConcernModal] = useState(false);
  const [showSosModal, setShowSosModal] = useState(false);
  const [concernNotes, setConcernNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [timerStopped, setTimerStopped] = useState(false);
  const [completedSummary, setCompletedSummary] = useState<{
    durationMinutes: number;
    durationFormatted: string;
    hoursAwarded: number;
  } | null>(null);

  const checkInCodeDigits = ['4', '8', '1', '7'];

  const handleConfirmCheckout = async () => {
    if (loading || !!completedSummary) return; // Prevent double check-out
    setLoading(true);
    setTimerStopped(true); // Stop running timer

    try {
      if (Platform.OS !== 'web') {
        try {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } catch {
          // Fallback
        }
      }

      // Derive elapsed visit duration directly from checkInAt timestamp
      const elapsedMinutes = activeVisit?.checkInAt
        ? Math.max(1, Math.round((Date.now() - new Date(activeVisit.checkInAt).getTime()) / (1000 * 60)))
        : 2;
      const hoursAwarded = Math.max(1, Math.round(elapsedMinutes / 60));
      const durationFormatted = formatDurationHoursMinutes(elapsedMinutes);

      await tbiApi.checkoutVisit({
        visitId,
        notes,
        rating,
        durationMinutes: elapsedMinutes,
      });

      setShowCheckoutModal(false);
      setCompletedSummary({
        durationMinutes: elapsedMinutes,
        durationFormatted,
        hoursAwarded,
      });
    } catch {
      const elapsedMinutes = 2;
      const hoursAwarded = 1;
      const durationFormatted = formatDurationHoursMinutes(elapsedMinutes);

      setShowCheckoutModal(false);
      setCompletedSummary({
        durationMinutes: elapsedMinutes,
        durationFormatted,
        hoursAwarded,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleReportConcern = async () => {
    if (!concernNotes) return;
    setLoading(true);
    try {
      await tbiApi.reportConcern(visitId, concernNotes);
      setShowConcernModal(false);
      setToastMsg(t('visit.concernReportedToast'));
      setTimeout(() => setToastMsg(''), 2000);
    } catch {
      setShowConcernModal(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}>
      {onBack && (
        <ScreenHeader
          title={language === 'hi' ? 'सक्रिय विज़िट' : 'Active Visit'}
          onBack={onBack}
          alignTitle="center"
        />
      )}

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: bottomScrollPadding },
        ]}
        showsVerticalScrollIndicator={false}>
        {/* Visit Status Header */}
        <View style={styles.topInfo}>
          <Text style={[styles.statusSubtitle, { fontSize: scaleFontSize(12, textScale) }]}>
            {t('visit.inProgress')}
          </Text>
          <Text style={[styles.mainTitle, { fontSize: scaleFontSize(typography.sizes.titleLg, textScale) }]}>
            {language === 'hi'
              ? 'आशा देवी के साथ साथ बिताएँ'
              : 'Company visit with Asha Devi'}
          </Text>
        </View>

        {/* 1. Digital Running Timer Card: Driven by checkInAt start timestamp */}
        <Timer
          startTimestamp={activeVisit?.checkInAt}
          isRunning={!timerStopped && isVisitInProgress}
          initialSeconds={0}
          label={t('visit.timeSoFar')}
        />

        {/* 2. Check-in Code & Details Container */}
        <Card style={styles.detailsCard}>
          <View style={styles.codeRow}>
            <Text style={[styles.codeTitle, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
              {t('visit.codeTitle')}
            </Text>
            <View style={styles.codeDigitsRow}>
              {checkInCodeDigits.map((digit, idx) => (
                <View key={idx} style={styles.codeBox}>
                  <Text style={styles.codeDigit}>{digit}</Text>
                </View>
              ))}
            </View>
          </View>
          <View style={styles.divider} />
          <Text style={[styles.checkedInTime, { fontSize: scaleFontSize(13, textScale) }]}>
            {t('visit.checkedInAt', { time: formattedCheckIn })}
          </Text>
        </Card>

        {/* 3. Notes Section */}
        <Card style={styles.notesCard}>
          <Text style={[styles.notesTitle, { fontSize: scaleFontSize(typography.sizes.body, textScale) }]}>
            {t('visit.notesOptional')}
          </Text>
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder={t('visit.notesPlaceholder')}
            placeholderTextColor={colors.textLight}
            style={styles.notesInput}
            multiline
            numberOfLines={2}
          />
        </Card>

        {/* 4. Primary Action: Complete Visit (Protected against double check-out) */}
        <Button
          title={t('visit.checkoutButton')}
          variant="primary"
          disabled={loading || !!completedSummary}
          onPress={() => setShowCheckoutModal(true)}
          style={styles.checkoutBtn}
          textStyle={styles.btnText}
        />

        {/* SOS Button: Available ONLY after check-in (status === 'in_progress') */}
        {isVisitInProgress && (
          <View style={styles.sosContainer}>
            <TouchableOpacity
              onPress={() => {
                if (onOpenSos) {
                  onOpenSos();
                } else {
                  setShowSosModal(true);
                }
              }}
              style={styles.sosBtn}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Emergency SOS button">
              <Ionicons name="alert-circle" size={20} color={colors.danger} style={{ marginRight: 6 }} />
              <Text style={styles.sosBtnText}>
                {language === 'hi' ? 'आपातकालीन सहायता (SOS)' : 'Emergency Support (SOS)'}
              </Text>
            </TouchableOpacity>

            {/* Persistent Note: Serious emergencies need 112 */}
            <View style={styles.emergencyNoteBox}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: spacing.xs }}>
                <Ionicons name="warning-outline" size={16} color={colors.danger} style={{ marginRight: 6, marginTop: 2 }} />
                <Text style={styles.emergencyNoteText}>
                  {t('visit.nationalEmergencyNotice')}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => Linking.openURL('tel:112')}
                style={styles.call112InlineBtn}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Call 112">
                <Ionicons name="call" size={16} color={colors.textInverse} style={{ marginRight: 6 }} />
                <Text style={styles.call112InlineText}>{t('visit.call112Inline')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Separate Non-Urgent Action: Report a concern to unit admin */}
        <View style={styles.nonUrgentBox}>
          <View style={styles.nonUrgentHeaderRow}>
            <View style={styles.nonUrgentIconWrap}>
              <Ionicons name="help-buoy-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.nonUrgentTextCol}>
              <Text style={[styles.nonUrgentHeading, { fontSize: scaleFontSize(13, textScale) }]}>
                {t('visit.nonUrgentHeading')}
              </Text>
              <Text style={styles.nonUrgentSubtext}>
                {language === 'hi'
                  ? 'इकाई प्रशासक या समन्वयक को किसी भी असुविधा की सूचना दें।'
                  : 'Report any non-critical concern or feedback to your unit admin.'}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={() => setShowConcernModal(true)}
            style={styles.concernBtn}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={t('visit.reportConcernBtn')}
            activeOpacity={0.8}>
            <Ionicons name="clipboard-outline" size={18} color={colors.primary} style={{ marginRight: 8 }} />
            <Text style={styles.concernBtnText}>
              {t('visit.reportConcernBtn')}
            </Text>
            <Ionicons name="chevron-forward" size={16} color={colors.primary} />
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Confirmation & Rating Bottom Sheet */}
      <BottomSheet
        visible={showCheckoutModal}
        onClose={() => setShowCheckoutModal(false)}
        title={t('visit.confirmCheckout')}>
        <View style={styles.modalContent}>
          <Text style={styles.confirmMsg}>{t('visit.confirmCheckoutMsg')}</Text>

          <Text style={styles.ratingPrompt}>{t('visit.ratingTitle')}</Text>
          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map((star) => (
              <TouchableOpacity
                key={star}
                onPress={() => setRating(star)}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={`Rate ${star} stars`}
                style={styles.starTouch}>
                <Ionicons
                  name={rating >= star ? 'star' : 'star-outline'}
                  size={32}
                  color={colors.accent}
                />
              </TouchableOpacity>
            ))}
          </View>

          <Button
            title={t('visit.finishVisitHours')}
            variant="primary"
            onPress={handleConfirmCheckout}
            loading={loading}
            style={styles.finishBtn}
          />
        </View>
      </BottomSheet>

      {/* Visit Completion Screen with Real Duration and View Wallet Action */}
      <BottomSheet
        visible={!!completedSummary}
        onClose={onCheckoutComplete}
        title={language === 'hi' ? 'विज़िट संपन्न हुई' : 'Visit Completed'}>
        <View style={styles.completionContainer}>
          <View style={styles.successIconCircle}>
            <Ionicons name="checkmark-circle" size={56} color={colors.primary} />
          </View>
          <Text style={[styles.completionTitle, { fontSize: scaleFontSize(typography.sizes.titleMd, textScale) }]}>
            {language === 'hi' ? 'सेवा का समय दर्ज हो गया!' : 'Service Hours Credited!'}
          </Text>
          <Text style={styles.completionSubtitle}>
            {language === 'hi'
              ? 'आपकी विज़िट सफलतापूर्वक पूरी हो गई है और अर्जित समय आपके वॉलेट में जोड़ दिया गया है।'
              : 'Your service visit has finished and the earned time has been added to your wallet.'}
          </Text>

          <View style={styles.durationCard}>
            <Text style={styles.durationCardLabel}>
              {language === 'hi' ? 'कुल सेवा अवधि' : 'Total Service Duration'}
            </Text>
            <Text style={styles.durationCardValue}>
              {completedSummary?.durationFormatted}
            </Text>
            <Text style={styles.durationCardSub}>
              {language === 'hi'
                ? `आशा देवी के साथ समय बिताया • +${completedSummary?.hoursAwarded} क्रेडिट घंटे`
                : `Time with Asha Devi • +${completedSummary?.hoursAwarded} credit hours`}
            </Text>
          </View>

          <Button
            title={language === 'hi' ? 'वॉलेट देखें' : 'View wallet'}
            variant="primary"
            onPress={onCheckoutComplete}
            style={styles.viewWalletBtn}
            textStyle={styles.btnText}
            accessibilityLabel={language === 'hi' ? 'वॉलेट देखें' : 'View wallet'}
          />
        </View>
      </BottomSheet>

      {/* Non-Urgent Concern Modal (goes to unit admin) */}
      <BottomSheet
        visible={showConcernModal}
        onClose={() => setShowConcernModal(false)}
        title={t('visit.concernModalTitle')}>
        <View style={styles.modalContent}>
          <Text style={styles.concernDesc}>
            {t('visit.concernModalDesc')}
          </Text>
          <TextInput
            value={concernNotes}
            onChangeText={setConcernNotes}
            placeholder={t('visit.concernPlaceholder')}
            placeholderTextColor={colors.textLight}
            style={styles.concernInput}
            multiline
            numberOfLines={4}
          />
          <Button
            title={t('visit.sendCoordinatorBtn')}
            variant="primary"
            onPress={handleReportConcern}
            loading={loading}
          />
        </View>
      </BottomSheet>

      {/* Standalone Active Visit SOS Modal (with 112 note & hotlines) */}
      <BottomSheet
        visible={showSosModal}
        onClose={() => setShowSosModal(false)}
        title={t('visit.sosModalTitle')}>
        <View style={styles.modalContent}>
          <View style={styles.modal112Box}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: spacing.xs }}>
              <Ionicons name="warning" size={18} color={colors.danger} style={{ marginRight: 6 }} />
              <Text style={styles.modal112Text}>
                {language === 'hi'
                  ? 'गंभीर या जानलेवा आपात स्थिति के लिए तुरंत 112 डायल करें।'
                  : 'For serious life-threatening emergencies, call 112 immediately.'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => Linking.openURL('tel:112')}
              style={styles.call112Btn}>
              <Ionicons name="call" size={16} color={colors.textInverse} style={{ marginRight: 6 }} />
              <Text style={styles.call112BtnText}>
                {language === 'hi' ? '112 पर कॉल करें' : 'Call 112 (National Emergency)'}
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.concernDesc}>
            {t('visit.sosModalDesc')}
          </Text>

          <Button
            title={t('visit.callCoordinatorPhoneBtn')}
            variant="danger"
            onPress={() => Linking.openURL('tel:+919899911223')}
          />
        </View>
      </BottomSheet>

      <Toast visible={!!toastMsg} message={toastMsg} type="success" />
    </KeyboardAvoidingView>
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
  topInfo: {
    marginBottom: spacing.xs,
  },
  statusSubtitle: {
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 1,
    marginBottom: spacing.xxs,
  },
  mainTitle: {
    fontWeight: '800',
    color: colors.textPrimary,
  },
  detailsCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  codeTitle: {
    color: colors.textSecondary,
    fontWeight: '600',
    flex: 1,
  },
  codeDigitsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  codeBox: {
    width: 36,
    height: 42,
    borderRadius: radii.sm,
    backgroundColor: colors.primarySubtle,
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeDigit: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  divider: {
    height: 1,
    backgroundColor: colors.divider,
    marginVertical: spacing.md,
  },
  checkedInTime: {
    color: colors.textSecondary,
    textAlign: 'center',
  },
  notesCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  notesTitle: {
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  notesInput: {
    backgroundColor: colors.background,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: spacing.md,
    fontSize: 15,
    color: colors.textPrimary,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  checkoutBtn: {
    width: '100%',
  },
  btnText: {
    fontWeight: '800',
    fontSize: 16,
  },
  sosContainer: {
    marginTop: spacing.xs,
    gap: spacing.sm,
  },
  sosBtn: {
    backgroundColor: colors.dangerLight,
    borderWidth: 1.5,
    borderColor: colors.dangerBorder,
    borderRadius: radii.lg,
    minHeight: accessibility.minTapTargetSize,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  sosBtnText: {
    color: colors.danger,
    fontWeight: '800',
    fontSize: 15,
  },
  emergencyNoteBox: {
    backgroundColor: colors.dangerLight,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    padding: spacing.md,
  },
  emergencyNoteText: {
    color: colors.textPrimary,
    fontSize: 12,
    lineHeight: 18,
    flex: 1,
  },
  call112InlineBtn: {
    backgroundColor: colors.danger,
    borderRadius: radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginTop: spacing.xs,
    minHeight: 56,
  },
  call112InlineText: {
    color: colors.textInverse,
    fontWeight: '800',
    fontSize: 13,
  },
  nonUrgentBox: {
    marginTop: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  nonUrgentHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  nonUrgentIconWrap: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    backgroundColor: colors.primarySubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nonUrgentTextCol: {
    flex: 1,
  },
  nonUrgentHeading: {
    fontWeight: '800',
    color: colors.primaryDark,
    letterSpacing: 0.5,
  },
  nonUrgentSubtext: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  concernBtn: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    minHeight: accessibility.minTapTargetSize,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
  },
  concernBtnText: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
  },
  modalContent: {
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },
  confirmMsg: {
    fontSize: 15,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  ratingPrompt: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  starsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  starTouch: {
    padding: spacing.xs,
  },
  finishBtn: {
    marginTop: spacing.sm,
  },
  concernDesc: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  concernInput: {
    backgroundColor: colors.background,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: spacing.md,
    fontSize: 15,
    color: colors.textPrimary,
    minHeight: 90,
    textAlignVertical: 'top',
  },
  modal112Box: {
    backgroundColor: colors.dangerLight,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    padding: spacing.md,
  },
  modal112Text: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
    lineHeight: 18,
  },
  call112Btn: {
    backgroundColor: colors.danger,
    borderRadius: radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    marginTop: spacing.xs,
    minHeight: 44,
  },
  call112BtnText: {
    color: colors.textInverse,
    fontWeight: '800',
    fontSize: 14,
  },
  completionContainer: {
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  successIconCircle: {
    marginBottom: spacing.xs,
  },
  completionTitle: {
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.xxs,
  },
  completionSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  durationCard: {
    width: '100%',
    backgroundColor: colors.primarySubtle,
    borderWidth: 1.5,
    borderColor: colors.primaryLight,
    borderRadius: radii.lg,
    padding: spacing.md,
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  durationCardLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  durationCardValue: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.primaryDark,
    letterSpacing: 1,
    marginVertical: 2,
    fontVariant: ['tabular-nums'],
  },
  durationCardSub: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 2,
  },
  viewWalletBtn: {
    width: '100%',
    minHeight: 56,
  },
});
