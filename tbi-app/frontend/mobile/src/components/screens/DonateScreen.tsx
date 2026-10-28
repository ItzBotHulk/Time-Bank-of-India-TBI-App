import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Platform,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, spacing, typography, scaleFontSize, shadows } from '../../theme';
import { useTranslation } from '../../i18n';
import { useAppStore } from '../../store';
import { tbiApi } from '../../services/tbiApi';
import { formatNameDisplay } from '../../utils';
import { Card } from '../Card';
import { Button } from '../Button';
import { BottomSheet } from '../BottomSheet';
import { Toast } from '../Toast';
import { ScreenHeader } from '../ScreenHeader';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface DonateScreenProps {
  onBack?: () => void;
  onDonateSuccess?: (receiptNo: string) => void;
}

export const DonateScreen: React.FC<DonateScreenProps> = ({ onBack, onDonateSuccess }) => {
  const insets = useSafeAreaInsets();
  const TAB_BAR_HEIGHT = 80;
  const bottomPadding = insets.bottom + TAB_BAR_HEIGHT + spacing.md;

  const { t, language } = useTranslation();
  const textScale = useAppStore((state) => state.textScale);
  const currentUser = useAppStore((state) => state.currentUser);

  const [selectedAmount, setSelectedAmount] = useState<number>(1000);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'netbanking'>('upi');
  const [donorName, setDonorName] = useState<string>(currentUser?.name || 'Vikram Devi');
  const [panNumber, setPanNumber] = useState<string>('ABCDE1234F');
  const [showPan, setShowPan] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string>('');
  const [receiptModal, setReceiptModal] = useState<{
    receiptNo: string;
    amount: number;
    createdAt: string;
  } | null>(null);

  const amountPresets = [500, 1000, 2500, 5000];

  const effectiveAmount = customAmount ? parseFloat(customAmount) || 0 : selectedAmount;
  const customNum = customAmount ? parseInt(customAmount, 10) : 0;
  const isCustomTooLow = !!customAmount && customNum < 100;

  const handleSelectPreset = (amount: number) => {
    setSelectedAmount(amount);
    setCustomAmount('');
    if (Platform.OS !== 'web') {
      try {
        Haptics.selectionAsync();
      } catch {
        // Haptics fallback
      }
    }
  };

  const handleCustomAmountChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '');
    setCustomAmount(cleaned);
    if (cleaned) {
      setSelectedAmount(0);
    } else {
      setSelectedAmount(1000);
    }
  };

  const handleClearCustomAmount = () => {
    setCustomAmount('');
    setSelectedAmount(1000);
  };

  const handleDonate = async () => {
    if (effectiveAmount < 100) {
      setToastMsg(t('donate.minAmountToast'));
      setTimeout(() => setToastMsg(''), 2500);
      return;
    }

    setLoading(true);
    if (Platform.OS !== 'web') {
      try {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch {
        // Haptics fallback
      }
    }

    try {
      const result = await tbiApi.createDonation({
        amount: effectiveAmount,
        method: paymentMethod,
        donorName: donorName || 'Generous Supporter',
      });

      setReceiptModal({
        receiptNo: result.receiptNo,
        amount: effectiveAmount,
        createdAt: result.createdAt,
      });

      if (onDonateSuccess) {
        onDonateSuccess(result.receiptNo);
      }
    } catch {
      // Mock fallback
      const mockReceipt = `TBI-80G-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      setReceiptModal({
        receiptNo: mockReceipt,
        amount: effectiveAmount,
        createdAt: new Date().toISOString(),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Shared Screen Header if opened as sub-view */}
      {onBack && (
        <ScreenHeader
          title={t('donate.title')}
          onBack={onBack}
        />
      )}

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: bottomPadding }]}
        showsVerticalScrollIndicator={false}>
        {/* 1. Header Card (Figma Screen 5) */}
        <View style={styles.headerBox}>
          {!onBack && (
            <Text style={[styles.mainTitle, { fontSize: scaleFontSize(typography.sizes.headline, textScale) }]}>
              {t('donate.title')}
            </Text>
          )}
          <Text style={[styles.subtext, { fontSize: scaleFontSize(typography.sizes.body, textScale) }]}>
            {t('donate.subtext')}
          </Text>
          <View style={styles.mockBadgeContainer}>
            <Text style={styles.mockBadgeText}>
              {t('donate.mockGatewayNotice')}
            </Text>
          </View>
        </View>

        {/* 2. Amount Selection Card (Presets + Custom Amount clearly separated) */}
        <Card style={styles.amountCard}>
          {/* Section 1: Choose Donation Amount */}
          <View style={styles.amountSectionHeader}>
            <Text style={[styles.cardSectionTitle, { fontSize: scaleFontSize(typography.sizes.titleSm, textScale) }]}>
              {t('donate.chooseAmount')}
            </Text>
            <Text style={styles.sectionSubtitle}>
              {language === 'hi'
                ? 'वरिष्ठ नागरिक सेवा के लिए पूर्वनिर्धारित राशि चुनें'
                : 'Choose a preset amount to support senior citizens'}
            </Text>
          </View>

          <View style={styles.presetGrid}>
            {amountPresets.map((amt) => {
              const isSelected = selectedAmount === amt && !customAmount;
              return (
                <TouchableOpacity
                  key={amt}
                  onPress={() => handleSelectPreset(amt)}
                  style={[styles.presetChip, isSelected && styles.presetChipSelected]}
                  accessible={true}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: isSelected }}
                  accessibilityLabel={`Donate ₹${amt.toLocaleString('en-IN')}`}
                  activeOpacity={0.8}>
                  <View style={styles.presetInner}>
                    <Ionicons
                      name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                      size={18}
                      color={isSelected ? colors.primary : colors.textMuted}
                      style={{ marginRight: 6 }}
                    />
                    <Text style={[styles.presetText, isSelected && styles.presetTextSelected]}>
                      ₹{amt.toLocaleString('en-IN')}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Clean Section Divider */}
          <View style={styles.amountDivider} />

          {/* Section 2: Enter Custom Amount (Positioned below presets with clear spacing) */}
          <View style={styles.customSection}>
            <View style={styles.customHeaderRow}>
              <Text style={styles.customLabel}>
                {language === 'hi' ? 'या अपनी पसंद की राशि दर्ज करें' : 'Or Enter Custom Amount'}
              </Text>
              <Text style={styles.customMinNote}>
                {language === 'hi' ? '(न्यूनतम ₹100)' : '(Min. ₹100)'}
              </Text>
            </View>

            <View style={[
              styles.customAmountBox,
              !!customAmount && styles.customAmountBoxActive,
              isCustomTooLow && styles.customAmountBoxError,
            ]}>
              <Text style={[
                styles.currencySymbol,
                !!customAmount && styles.currencySymbolActive,
              ]}>₹</Text>
              <TextInput
                value={customAmount}
                onChangeText={handleCustomAmountChange}
                placeholder={language === 'hi' ? 'उदा. 1500' : 'e.g. 1500'}
                placeholderTextColor={colors.textMuted}
                keyboardType="numeric"
                style={styles.customAmountInput}
                accessibilityLabel={language === 'hi' ? 'कस्टम दान राशि दर्ज करें' : 'Enter custom donation amount'}
              />
              {!!customAmount && (
                <TouchableOpacity
                  onPress={handleClearCustomAmount}
                  style={styles.clearBtn}
                  accessibilityRole="button"
                  accessibilityLabel="Clear custom amount">
                  <Ionicons name="close-circle" size={20} color={colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            {/* Validation Error if Custom Amount < 100 */}
            {isCustomTooLow && (
              <View style={styles.amountWarningRow}>
                <Ionicons name="alert-circle" size={14} color={colors.danger} style={{ marginRight: 4 }} />
                <Text style={styles.amountWarningText}>
                  {language === 'hi'
                    ? 'न्यूनतम दान राशि ₹100 होनी चाहिए (80G रसीद हेतु)।'
                    : 'Minimum donation amount is ₹100 (for 80G receipt eligibility).'}
                </Text>
              </View>
            )}
          </View>

          {/* Section 3: Real-Time Total & 80G Exemption Summary */}
          <View style={styles.summaryCallout}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>
                {language === 'hi' ? 'कुल दान राशि:' : 'Selected Total:'}
              </Text>
              <Text style={styles.summaryAmount}>
                ₹{effectiveAmount.toLocaleString('en-IN')}
              </Text>
            </View>
            <View style={styles.summaryTaxRow}>
              <Ionicons name="shield-checkmark" size={14} color={colors.primary} style={{ marginRight: 4 }} />
              <Text style={styles.summaryTaxText}>
                {language === 'hi'
                  ? `धारा 80G कर छूट: ₹${(effectiveAmount * 0.5).toLocaleString('en-IN')} (50%)`
                  : `Sec 80G Tax Exemption: ₹${(effectiveAmount * 0.5).toLocaleString('en-IN')} (50%)`}
              </Text>
            </View>
          </View>
        </Card>

        {/* 3. 80G Tax Exemption Benefit Banner */}
        <Card style={styles.taxBenefitCard}>
          <View style={styles.taxIconRow}>
            <View style={styles.taxIconBadge}>
              <Ionicons name="receipt-outline" size={22} color={colors.primary} />
            </View>
            <View style={styles.taxTextCol}>
              <Text style={styles.taxBenefitTitle}>
                {language === 'hi' ? '50% आयकर छूट (धारा 80G)' : '50% Tax Deduction under Section 80G'}
              </Text>
              <Text style={styles.taxBenefitSub}>
                {language === 'hi'
                  ? 'टीबीआई ट्रस्ट को दिया गया दान भारतीय आयकर अधिनियम के तहत 50% छूट हेतु मान्य है। पैन: AAAAT0000A'
                  : 'Eligible for 50% deduction under Section 80G of the Indian IT Act. PAN: AAAAT0000A'}
              </Text>
            </View>
          </View>

          {/* Donor details for receipt generation */}
          <View style={styles.donorDetailsRow}>
            <View style={styles.donorInputGroup}>
              <Text style={styles.inputLabel}>{language === 'hi' ? 'दाता का नाम' : 'Donor Name'}</Text>
              <TextInput
                value={donorName}
                onChangeText={setDonorName}
                style={styles.textInput}
                placeholder="Full Legal Name"
                placeholderTextColor={colors.textLight}
              />
            </View>
            <View style={styles.donorInputGroup}>
              <Text style={styles.inputLabel}>{language === 'hi' ? 'पैन नंबर' : 'PAN Card'}</Text>
              <View style={styles.panInputWrapper}>
                <TextInput
                  value={panNumber}
                  onChangeText={(text) => setPanNumber(text.toUpperCase())}
                  autoCapitalize="characters"
                  maxLength={10}
                  secureTextEntry={!showPan}
                  style={styles.panTextInput}
                  placeholder="ABCDE1234F"
                  placeholderTextColor={colors.textLight}
                />
                <TouchableOpacity
                  onPress={() => setShowPan(!showPan)}
                  style={styles.panToggleBtn}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={
                    showPan
                      ? (language === 'hi' ? 'पैन छिपाएँ' : 'Hide PAN')
                      : (language === 'hi' ? 'पैन दिखाएँ' : 'Show PAN')
                  }>
                  <Ionicons
                    name={showPan ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Card>

        {/* 4. Payment Method Selector (Figma Screen 5) */}
        <Card style={styles.methodCard}>
          <Text style={[styles.cardSectionTitle, { fontSize: scaleFontSize(typography.sizes.titleSm, textScale) }]}>
            {t('donate.payWith')}
          </Text>

          {/* UPI */}
          <TouchableOpacity
            onPress={() => setPaymentMethod('upi')}
            style={[styles.methodRow, paymentMethod === 'upi' && styles.methodRowActive]}
            accessible={true}
            accessibilityRole="radio"
            accessibilityState={{ checked: paymentMethod === 'upi' }}>
            <View style={styles.radio}>
              {paymentMethod === 'upi' && <View style={styles.radioDot} />}
            </View>
            <View style={styles.methodInfo}>
              <Text style={styles.methodTitle}>{t('donate.upi')}</Text>
              <Text style={styles.methodSub}>Instant UPI via QR / App</Text>
            </View>
          </TouchableOpacity>

          {/* Card */}
          <TouchableOpacity
            onPress={() => setPaymentMethod('card')}
            style={[styles.methodRow, paymentMethod === 'card' && styles.methodRowActive]}
            accessible={true}
            accessibilityRole="radio"
            accessibilityState={{ checked: paymentMethod === 'card' }}>
            <View style={styles.radio}>
              {paymentMethod === 'card' && <View style={styles.radioDot} />}
            </View>
            <View style={styles.methodInfo}>
              <Text style={styles.methodTitle}>{t('donate.card')}</Text>
              <Text style={styles.methodSub}>Visa, Mastercard, RuPay</Text>
            </View>
          </TouchableOpacity>
        </Card>

        {/* Primary Donate Action Button */}
        <Button
          title={
            language === 'hi'
              ? `₹${effectiveAmount.toLocaleString('en-IN')} दान करें`
              : `Donate ₹${effectiveAmount.toLocaleString('en-IN')}`
          }
          variant="primary"
          disabled={effectiveAmount < 100 || loading}
          onPress={handleDonate}
          loading={loading}
          style={styles.donateBtn}
        />
      </ScrollView>

      {/* 5. 80G Tax Receipt Modal (Generated on Completion) */}
      <BottomSheet
        visible={!!receiptModal}
        onClose={() => setReceiptModal(null)}
        title={t('donate.successTitle')}>
        {receiptModal && (
          <View style={styles.receiptContainer}>
            <View style={styles.checkCircle}>
              <Ionicons name="checkmark-circle" size={44} color={colors.primary} />
            </View>

            <Text style={styles.receiptThanks}>
              {language === 'hi'
                ? 'वरिष्ठ नागरिकों की सेवा में आपके योगदान के लिए हार्दिक आभार!'
                : 'Thank you for empowering Indian seniors through Time Bank of India!'}
            </Text>

            {/* Official Looking 80G Receipt Card */}
            <View style={styles.receiptPaper}>
              <View style={styles.receiptHeader}>
                <Text style={styles.trustBadge}>TIME BANK OF INDIA TRUST</Text>
                <Text style={styles.receiptLabel}>FORM 10BE • 80G TAX RECEIPT</Text>
              </View>

              <View style={styles.receiptDivider} />

              <View style={styles.receiptRow}>
                <Text style={styles.receiptField}>{language === 'hi' ? 'रसीद संख्या:' : 'Receipt No:'}</Text>
                <Text style={styles.receiptValueBold}>{receiptModal.receiptNo}</Text>
              </View>

              <View style={styles.receiptRow}>
                <Text style={styles.receiptField}>{language === 'hi' ? 'दाता का नाम:' : 'Donor Name:'}</Text>
                <Text style={styles.receiptValue}>{formatNameDisplay(donorName, language)}</Text>
              </View>

              <View style={styles.receiptRow}>
                <Text style={styles.receiptField}>{language === 'hi' ? 'दान राशि:' : 'Amount Paid:'}</Text>
                <Text style={styles.receiptAmount}>₹{receiptModal.amount.toLocaleString('en-IN')}</Text>
              </View>

              <View style={styles.receiptRow}>
                <Text style={styles.receiptField}>{language === 'hi' ? 'कर छूट योग्य राशि:' : 'Eligible 80G Exemption:'}</Text>
                <Text style={styles.receiptExempt}>₹{(receiptModal.amount * 0.5).toLocaleString('en-IN')} (50%)</Text>
              </View>

              <View style={styles.receiptRow}>
                <Text style={styles.receiptField}>{language === 'hi' ? 'भुगतान विधि:' : 'Payment Mode:'}</Text>
                <Text style={styles.receiptValue}>{paymentMethod.toUpperCase()} (Mock)</Text>
              </View>

              <View style={styles.receiptRow}>
                <Text style={styles.receiptField}>{language === 'hi' ? 'दिनांक:' : 'Date:'}</Text>
                <Text style={styles.receiptValue}>{new Date(receiptModal.createdAt).toLocaleDateString()}</Text>
              </View>

              <View style={styles.receiptDivider} />

              <Text style={styles.receiptDisclaimer}>
                Issued under Section 80G(5)(vi) of the Income Tax Act, 1961. Unique Doc ID: {receiptModal.receiptNo}.
              </Text>
            </View>

            <View style={styles.receiptActions}>
              <Button
                title={language === 'hi' ? 'रसीद डाउनलोड करें (PDF मॉक)' : 'Download Receipt (PDF Mock)'}
                variant="outline"
                onPress={() => {
                  setToastMsg(
                    language === 'hi'
                      ? 'रसीद आपके ईमेल पर भेज दी गई है (डेमो)'
                      : 'Mock Receipt PDF dispatched to your email.'
                  );
                  setTimeout(() => setToastMsg(''), 2000);
                }}
              />
              <Button
                title={t('common.done')}
                variant="primary"
                onPress={() => setReceiptModal(null)}
              />
            </View>
          </View>
        )}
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
  headerBox: {
    paddingVertical: spacing.xs,
  },
  mainTitle: {
    color: colors.textPrimary,
    fontWeight: '800',
    marginBottom: spacing.xs,
  },
  subtext: {
    color: colors.textSecondary,
    lineHeight: 22,
    marginBottom: spacing.sm,
  },
  mockBadgeContainer: {
    backgroundColor: colors.dangerLight,
    borderColor: colors.dangerBorder,
    borderWidth: 1,
    borderRadius: radii.sm,
    paddingVertical: 4,
    paddingHorizontal: spacing.sm,
    alignSelf: 'flex-start',
  },
  mockBadgeText: {
    color: colors.danger,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 0.5,
  },
  amountCard: {
    padding: spacing.lg,
    borderRadius: radii.xl,
    overflow: 'visible',
  },
  amountSectionHeader: {
    marginBottom: spacing.sm,
  },
  cardSectionTitle: {
    fontWeight: '800',
    color: colors.textPrimary,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  presetChip: {
    width: '48%',
    minHeight: 56,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    backgroundColor: colors.surfaceWarm,
    justifyContent: 'center',
  },
  presetChipSelected: {
    borderColor: colors.primary,
    borderWidth: 2,
    backgroundColor: colors.primarySubtle,
    ...shadows.sm,
  },
  presetInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  presetTextSelected: {
    color: colors.primary,
    fontWeight: '800',
  },
  amountDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
  customSection: {
    marginBottom: spacing.md,
  },
  customHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  customLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  customMinNote: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
  },
  customAmountBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surfaceWarm,
    minHeight: 56,
  },
  customAmountBoxActive: {
    borderColor: colors.primary,
    borderWidth: 2,
    backgroundColor: colors.surface,
  },
  customAmountBoxError: {
    borderColor: colors.danger,
    borderWidth: 2,
    backgroundColor: '#FFF5F5',
  },
  currencySymbol: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textMuted,
    marginRight: spacing.xs,
  },
  currencySymbolActive: {
    color: colors.primary,
    fontWeight: '800',
  },
  customAmountInput: {
    flex: 1,
    paddingVertical: spacing.sm,
    fontSize: 17,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  clearBtn: {
    padding: 4,
  },
  amountWarningRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    paddingHorizontal: 2,
  },
  amountWarningText: {
    fontSize: 12,
    color: colors.danger,
    fontWeight: '600',
  },
  summaryCallout: {
    backgroundColor: colors.primarySubtle,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  summaryAmount: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  summaryTaxRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryTaxText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  taxBenefitCard: {
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: '#F0F9F8',
    borderColor: colors.primaryLight,
    borderWidth: 1,
  },
  taxIconRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  taxIconBadge: {
    paddingTop: 2,
  },
  taxTextCol: {
    flex: 1,
  },
  taxBenefitTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primary,
    marginBottom: 2,
  },
  taxBenefitSub: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  donorDetailsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    borderTopWidth: 1,
    borderColor: '#D2ECE7',
    paddingTop: spacing.md,
  },
  donorInputGroup: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 4,
  },
  textInput: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    fontSize: 13,
    backgroundColor: colors.surface,
    color: colors.textPrimary,
    fontWeight: '600',
    minHeight: 48,
  },
  panInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
  },
  panTextInput: {
    flex: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    fontSize: 13,
    backgroundColor: colors.surface,
    color: colors.textPrimary,
    fontWeight: '600',
    minHeight: 48,
  },
  panToggleBtn: {
    paddingHorizontal: spacing.sm,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  methodCard: {
    padding: spacing.lg,
    borderRadius: radii.lg,
    gap: spacing.sm,
  },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    backgroundColor: colors.surface,
    minHeight: 56,
  },
  methodRowActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySubtle,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  methodInfo: {
    flex: 1,
  },
  methodTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  methodSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  donateBtn: {
    marginTop: spacing.sm,
    minHeight: 56,
  },
  receiptContainer: {
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  checkCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primarySubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  receiptThanks: {
    fontSize: 15,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.md,
    lineHeight: 22,
    fontWeight: '600',
  },
  receiptPaper: {
    width: '100%',
    backgroundColor: colors.surface,
    borderColor: colors.cardBorder,
    borderWidth: 1.5,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
    ...shadows.sm,
  },
  receiptHeader: {
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  trustBadge: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 0.5,
  },
  receiptLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textSecondary,
    marginTop: 2,
  },
  receiptDivider: {
    height: 1,
    backgroundColor: colors.cardBorder,
    marginVertical: spacing.sm,
  },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  receiptField: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  receiptValue: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  receiptValueBold: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  receiptAmount: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primary,
  },
  receiptExempt: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.accent,
  },
  receiptDisclaimer: {
    fontSize: 9,
    color: colors.textSecondary,
    fontStyle: 'italic',
    textAlign: 'center',
    lineHeight: 13,
  },
  receiptActions: {
    width: '100%',
    gap: spacing.sm,
  },
});
