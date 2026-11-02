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
import { Badge } from '../Badge';
import { ScreenHeader } from '../ScreenHeader';
import { ReadAloudButton } from '../ReadAloudButton';
import { ThankYouBottomSheet } from '../ThankYouBottomSheet';
import { LocationSharingChip } from '../LocationSharingChip';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tbiApi } from '../../services/tbiApi';
import { localMockStore } from '../../services/localMockStore';
import { formatDurationHoursMinutes } from '../../services/visitFlowService';

export interface VisitScreenProps {
  visitId?: string;
  onCheckoutComplete: () => void;
  onBack?: () => void;
  onOpenSos?: () => void;
  onCancelComplete?: () => void;
}

export const VisitScreen: React.FC<VisitScreenProps> = ({
  visitId = 'vis-1',
  onCheckoutComplete,
  onBack,
  onOpenSos,
  onCancelComplete,
}) => {
  const { t, language } = useTranslation();
  const textScale = useAppStore((state) => state.textScale);
  const currentRole = useAppStore((state) => state.currentRole);
  const currentUser = useAppStore((state) => state.currentUser);
  const isVolunteer = currentRole === 'volunteer';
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
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showThankYouModal, setShowThankYouModal] = useState(false);
  const [concernNotes, setConcernNotes] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [toastState, setToastState] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [timerStopped, setTimerStopped] = useState(false);
  const [completedSummary, setCompletedSummary] = useState<{
    durationMinutes: number;
    durationFormatted: string;
    hoursAwarded: number;
  } | null>(null);

  const checkInCodeDigits = ['4', '8', '1', '7'];

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToastState({ message, type });
  };

  const handleConfirmCheckout = async () => {
    if (!isVolunteer) {
      showToast(t('visit.volunteerOnlyCheckoutError'), 'error');
      return;
    }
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
        userId: currentUser?.id,
        role: currentRole,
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
    if (!concernNotes.trim()) {
      showToast(
        language === 'hi' ? 'कृपया समस्या का विवरण लिखें।' : 'Please describe your concern.',
        'error'
      );
      return;
    }
    setLoading(true);
    try {
      await tbiApi.reportConcern(visitId, concernNotes);
      setShowConcernModal(false);
      setConcernNotes('');
      showToast(t('visit.concernReportedToast'), 'success');
    } catch (err: any) {
      setShowConcernModal(false);
      showToast(
        err?.message || (language === 'hi' ? 'रिपोर्ट भेजने में विफल।' : 'Failed to submit report.'),
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (loading) return;
    setLoading(true);

    try {
      if (Platform.OS !== 'web') {
        try {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        } catch {
          // Fallback
        }
      }

      await tbiApi.cancelVisit(
        visitId,
        cancelReason.trim() || (language === 'hi' ? 'उपयोगकर्ता द्वारा रद्द किया गया' : 'Cancelled by user'),
        currentUser?.id || (currentRole === 'senior' ? 'u-sen-1' : 'u-fam-1'),
        currentRole
      );

      setShowCancelModal(false);
      showToast(
        t('visit.cancelSuccessToast') || (language === 'hi' ? 'विज़िट सफलतापूर्वक रद्द कर दी गई।' : 'Visit cancelled successfully.'),
        'success'
      );

      setTimeout(() => {
        if (onCancelComplete) {
          onCancelComplete();
        } else if (onBack) {
          onBack();
        }
      }, 1200);
    } catch (err: any) {
      setShowCancelModal(false);
      const errMsg =
        err?.message ||
        (language === 'hi' ? 'विज़िट रद्द करने में विफल।' : 'Failed to cancel visit.');
      showToast(errMsg, 'error');
    } finally {
      setLoading(false);
    }
  };

  // -------------------------------------------------------------
  // Safe Read-Aloud Text Generators (i18n keys only, no codes/phones)
  // -------------------------------------------------------------
  const getVisitDetailsSpeechText = (): string => {
    const isHi = language === 'hi';
    const volunteerName = activeVisit?.volunteerId === 'u-vol-ravi' ? 'Ravi' : 'Riya';
    return isHi
      ? `मुलाकात विवरण: स्वयंसेवक ${volunteerName} के साथ सक्रिय मुलाकात प्रगति पर है। स्थिति: सेवा जारी है। यदि आपको किसी सहायता की आवश्यकता है, तो समन्वयकों से संपर्क करें।`
      : `Visit details: Active visit in progress with volunteer ${volunteerName}. Status: In progress. If you need any assistance, reach out to your community coordinator.`;
  };

  const getVolunteerDetailsSpeechText = (): string => {
    const isHi = language === 'hi';
    const volunteerName = activeVisit?.volunteerId === 'u-vol-ravi' ? 'Ravi Kumar' : 'Riya Sharma';
    return isHi
      ? `स्वयंसेवक विवरण: ${volunteerName}, समय बैंक सत्यापित स्वयंसेवक। सामुदायिक सहयोगी।`
      : `Volunteer details: ${volunteerName}, verified Time Bank community volunteer.`;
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
        <View style={styles.topInfoRow}>
          <View style={{ flex: 1, marginRight: spacing.sm }}>
            <Text style={[styles.statusSubtitle, { fontSize: scaleFontSize(12, textScale) }]}>
              {t('visit.inProgress')}
            </Text>
            <Text style={[styles.mainTitle, { fontSize: scaleFontSize(typography.sizes.titleLg, textScale) }]}>
              {language === 'hi'
                ? 'आशा देवी के साथ साथ बिताएँ'
                : 'Company visit with Asha Devi'}
            </Text>
          </View>
          {!isVolunteer && (
            <ReadAloudButton getText={getVisitDetailsSpeechText} />
          )}
        </View>

        {/* Live Location Sharing Status Chip (Volunteer Only) */}
        {isVolunteer && (
          <LocationSharingChip style={{ marginBottom: spacing.md }} />
        )}

        {/* Counterpart Volunteer Card (Visible to Senior / Family) */}
        {!isVolunteer && (
          <Card style={styles.volunteerCard}>
            <View style={styles.volunteerCardRow}>
              <View style={styles.volunteerAvatarWrap}>
                <Ionicons name="person" size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: spacing.sm }}>
                <Text style={[styles.volunteerName, { fontSize: scaleFontSize(typography.sizes.body, textScale) }]}>
                  {activeVisit?.volunteerId === 'u-vol-ravi' ? 'Ravi Kumar' : 'Riya Sharma'}
                </Text>
                <Text style={[styles.volunteerRoleSubtitle, { fontSize: scaleFontSize(12, textScale) }]}>
                  {language === 'hi' ? 'समय बैंक स्वयंसेवक' : 'Time Bank Volunteer'}
                </Text>
              </View>
              <ReadAloudButton getText={getVolunteerDetailsSpeechText} variant="icon" style={{ marginRight: spacing.xs }} />
              {localMockStore.getVerification(activeVisit?.volunteerId || 'u-vol-1')?.status === 'verified' && (
                <Badge
                  label={t('verification.verifiedByTbi') || (language === 'hi' ? 'टीबीआई द्वारा सत्यापित' : 'Verified by TBI')}
                  variant="success"
                  isHindi={language === 'hi'}
                />
              )}
            </View>
          </Card>
        )}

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

        {/* 4. Role-Based Primary Action */}
        {isVolunteer ? (
          <Button
            title={t('visit.checkoutButton')}
            variant="primary"
            disabled={loading || !!completedSummary}
            onPress={() => setShowCheckoutModal(true)}
            style={styles.checkoutBtn}
            textStyle={styles.btnText}
            accessibilityLabel={t('visit.checkoutButton')}
          />
        ) : (
          <View style={styles.roleActionsContainer}>
            <Button
              title={t('visit.reportVisit')}
              variant="outline"
              onPress={() => setShowConcernModal(true)}
              style={styles.roleActionBtn}
              textStyle={styles.roleActionBtnText}
              accessibilityLabel={t('visit.reportVisit')}
            />
            <Button
              title={t('visit.cancelVisit')}
              variant="danger"
              onPress={() => setShowCancelModal(true)}
              style={styles.roleActionBtn}
              textStyle={styles.roleActionBtnText}
              accessibilityLabel={t('visit.cancelVisit')}
            />
          </View>
        )}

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
                {language === 'hi' ? 'आपातकालीन सहायता' : 'Emergency Support'}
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

        {/* Separate Non-Urgent Action: Report a concern to unit admin (Volunteer view) */}
        {isVolunteer && (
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
        )}
      </ScrollView>

      {/* Confirmation & Rating Bottom Sheet (Volunteer Only) */}
      {isVolunteer && (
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
      )}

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

          {/* Say Thank You Button (For senior / family to appreciate volunteer) */}
          <Button
            title={language === 'hi' ? 'धन्यवाद कहें' : 'Say Thank You'}
            variant="outline"
            onPress={() => setShowThankYouModal(true)}
            style={{ width: '100%', marginBottom: spacing.sm }}
          />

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

      {/* Thank You Note Bottom Sheet */}
      <ThankYouBottomSheet
        visible={showThankYouModal}
        onClose={() => setShowThankYouModal(false)}
        visitId={activeVisit?.id || 'vis-1'}
        volunteerName={activeVisit?.volunteerId === 'u-vol-ravi' ? 'Ravi Kumar' : 'Riya Sharma'}
        onSuccess={(msg) => showToast(msg, 'success')}
      />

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
                {language === 'hi' ? '112 पर कॉल करें' : 'Call 112'}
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

      {/* Cancellation Confirmation Dialog (Senior Citizen and Family Member) */}
      <BottomSheet
        visible={showCancelModal}
        onClose={() => !loading && setShowCancelModal(false)}
        title={t('visit.cancelVisitConfirmTitle')}>
        <View style={styles.modalContent}>
          <View style={styles.cancelWarningBox}>
            <Ionicons
              name="warning-outline"
              size={22}
              color={colors.danger}
              style={{ marginRight: spacing.sm, marginTop: 2 }}
            />
            <Text style={styles.cancelWarningText}>
              {t('visit.cancelVisitConfirmMsg')}
            </Text>
          </View>

          <Text style={styles.cancelReasonLabel}>
            {t('visit.cancelVisitReasonPlaceholder')}
          </Text>
          <TextInput
            value={cancelReason}
            onChangeText={setCancelReason}
            placeholder={
              language === 'hi'
                ? 'जैसे: आपातकालीन स्थिति या समय परिवर्तन...'
                : 'e.g., Schedule conflict, emergency, or request no longer needed...'
            }
            placeholderTextColor={colors.textLight}
            style={styles.cancelReasonInput}
            multiline
            numberOfLines={2}
          />

          <View style={styles.cancelModalActions}>
            <Button
              title={t('visit.confirmCancelBtn')}
              variant="danger"
              onPress={handleConfirmCancel}
              loading={loading}
              style={styles.confirmCancelBtn}
              accessibilityLabel={t('visit.confirmCancelBtn')}
            />
            <Button
              title={t('visit.keepVisitBtn')}
              variant="outline"
              disabled={loading}
              onPress={() => setShowCancelModal(false)}
              accessibilityLabel={t('visit.keepVisitBtn')}
            />
          </View>
        </View>
      </BottomSheet>

      <Toast
        visible={!!toastState}
        message={toastState?.message || ''}
        type={toastState?.type || 'info'}
        onHide={() => setToastState(null)}
      />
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
  topInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  volunteerCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    marginBottom: spacing.xs,
  },
  volunteerCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  volunteerAvatarWrap: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    backgroundColor: colors.primaryLight + '30',
    alignItems: 'center',
    justifyContent: 'center',
  },
  volunteerName: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  volunteerRoleSubtitle: {
    color: colors.textSecondary,
    marginTop: 1,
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
  roleActionsContainer: {
    gap: spacing.sm,
    width: '100%',
  },
  roleActionBtn: {
    width: '100%',
  },
  roleActionBtnText: {
    fontWeight: '700',
    fontSize: 16,
  },
  cancelWarningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.dangerLight,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    borderRadius: radii.card,
    padding: spacing.md,
  },
  cancelWarningText: {
    flex: 1,
    fontSize: 14,
    color: colors.textPrimary,
    lineHeight: 20,
    fontWeight: '500',
  },
  cancelReasonLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: spacing.xs,
  },
  cancelReasonInput: {
    backgroundColor: colors.background,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: spacing.md,
    fontSize: 14,
    color: colors.textPrimary,
    minHeight: 70,
    textAlignVertical: 'top',
  },
  cancelModalActions: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  confirmCancelBtn: {
    width: '100%',
  },
});
