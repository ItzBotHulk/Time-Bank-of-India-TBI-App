import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Platform,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, spacing, typography, scaleFontSize } from '../../theme';
import { useTranslation } from '../../i18n';
import { useAppStore } from '../../store';
import { Card } from '../Card';
import { CreditRing } from '../CreditRing';
import { ListItem } from '../ListItem';
import { Button } from '../Button';
import { BottomSheet } from '../BottomSheet';
import { Toast } from '../Toast';
import { EmptyState } from '../EmptyState';
import { tbiApi } from '../../services/tbiApi';
import { WalletSummary } from '../../types';
import { formatDescriptionDisplay, formatNameDisplay } from '../../utils';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface WalletScreenProps {
  onOpenImpact?: () => void;
}

export const WalletScreen: React.FC<WalletScreenProps> = ({ onOpenImpact }) => {
  const insets = useSafeAreaInsets();
  const TAB_BAR_HEIGHT = 80;
  const bottomPadding = insets.bottom + TAB_BAR_HEIGHT + spacing.md;

  const { t, language } = useTranslation();
  const textScale = useAppStore((state) => state.textScale);
  const currentUser = useAppStore((state) => state.currentUser);

  const [wallet, setWallet] = useState<WalletSummary>({
    balanceHours: 12,
    earnedHours: 18,
    spentHours: 6,
    entries: [
      {
        id: 'cred-1',
        userId: 'u-vol-1',
        hours: 2,
        type: 'earned',
        description: 'Company visit · Asha Devi · 12 Oct',
        createdAt: '2026-10-12T18:00:00.000Z',
      },
      {
        id: 'cred-2',
        userId: 'u-vol-1',
        hours: 3,
        type: 'earned',
        description: 'Hospital visit · R. Kumar · 8 Oct',
        createdAt: '2026-10-08T12:30:00.000Z',
      },
      {
        id: 'cred-3',
        userId: 'u-vol-1',
        hours: -1,
        type: 'spent',
        description: 'Help for my mother · Request Call · 2 Oct',
        createdAt: '2026-10-02T11:00:00.000Z',
      },
    ],
  });

  const [refreshing, setRefreshing] = useState(false);
  const [showGiftModal, setShowGiftModal] = useState(false);
  const [giftHours, setGiftHours] = useState(1);
  const [giftRecipient, setGiftRecipient] = useState('Asha Devi');
  const [loading, setLoading] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const loadWallet = async () => {
    try {
      const data = await tbiApi.getWallet(currentUser?.id || 'u-vol-1');
      setWallet(data);
    } catch {
      // Fallback
    }
  };

  useEffect(() => {
    loadWallet();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadWallet();
    setRefreshing(false);
  };

  const handleSendGift = async () => {
    if (wallet.balanceHours < giftHours) {
      setToastMsg(t('wallet.insufficientBalance'));
      setTimeout(() => setToastMsg(''), 2000);
      return;
    }

    setLoading(true);
    try {
      if (Platform.OS !== 'web') {
        try {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } catch {
          // Fallback
        }
      }

      await tbiApi.giftCredits(
        currentUser?.id || 'u-vol-1',
        'u-sen-1',
        giftHours,
        `Gift to ${giftRecipient}`
      );

      setShowGiftModal(false);
      setToastMsg(t('wallet.giftSuccess'));
      setTimeout(() => setToastMsg(''), 2000);
      loadWallet();
    } catch {
      setShowGiftModal(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: bottomPadding }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}>
        {/* Title & View Impact Link */}
        <View style={styles.titleRow}>
          <Text style={[styles.mainTitle, { fontSize: scaleFontSize(typography.sizes.headline, textScale) }]}>
            {t('wallet.title')}
          </Text>
          {onOpenImpact && (
            <TouchableOpacity
              onPress={onOpenImpact}
              accessibilityRole="button"
              accessibilityLabel={t('wallet.viewImpact')}
              style={styles.viewImpactLink}>
              <Ionicons name="ribbon-outline" size={16} color={colors.primary} style={{ marginRight: 4 }} />
              <Text style={styles.viewImpactText}>{t('wallet.viewImpact')}</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* 1. Circular Progress Credit Ring (Figma Screen 4) */}
        <CreditRing
          balanceHours={wallet.balanceHours}
          label={t('wallet.hoursSaved')}
          size={210}
        />

        {/* 2. EARNED and USED Cards Row (Figma Screen 4) */}
        <View style={styles.metricsRow}>
          <Card style={styles.metricCard}>
            <Text style={[styles.metricLabel, { fontSize: scaleFontSize(12, textScale) }]}>
              {t('wallet.earned')}
            </Text>
            <Text style={[styles.metricValue, { fontSize: scaleFontSize(typography.sizes.titleLg, textScale) }]}>
              {wallet.earnedHours} {t('home.hours')}
            </Text>
          </Card>

          <Card style={styles.metricCard}>
            <Text style={[styles.metricLabel, { fontSize: scaleFontSize(12, textScale) }]}>
              {t('wallet.used')}
            </Text>
            <Text style={[styles.metricValue, { fontSize: scaleFontSize(typography.sizes.titleLg, textScale) }]}>
              {wallet.spentHours} {t('home.hours')}
            </Text>
          </Card>
        </View>

        {/* 3. History Section (Figma Screen 4) */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { fontSize: scaleFontSize(typography.sizes.titleMd, textScale) }]}>
            {t('wallet.history')}
          </Text>
        </View>

        {wallet.entries.length === 0 ? (
          <EmptyState
            title={language === 'hi' ? 'कोई लेन-देन नहीं' : 'No Transactions Yet'}
            description={
              language === 'hi'
                ? 'सेवा विज़िट पूरी होने पर अर्जित क्रेडिट यहां दिखेंगे।'
                : 'Completed service visits will display earned hours here.'
            }
          />
        ) : (
          wallet.entries.map((entry) => {
            const isNegative = entry.hours < 0;
            let badgeText = entry.durationDisplay;
            if (!badgeText) {
              if (entry.minutes !== undefined) {
                const totalMins = Math.abs(Math.round(entry.minutes));
                const hrs = Math.floor(totalMins / 60);
                const mins = totalMins % 60;
                const pad = (n: number) => n.toString().padStart(2, '0');
                badgeText = `${isNegative ? '-' : '+'}${hrs}h ${pad(mins)}m`;
              } else {
                const hrs = Math.abs(entry.hours);
                badgeText = `${isNegative ? '-' : '+'}${hrs}h 00m`;
              }
            }

            const formattedDesc = formatDescriptionDisplay(entry.description, language);
            const parts = formattedDesc.split('·');
            const title = parts[0]?.trim() || (language === 'hi' ? 'सेवा विज़िट' : 'Service Visit');
            const subtitle = parts.slice(1).join('·').trim() || new Date(entry.createdAt).toLocaleDateString();

            return (
              <ListItem
                key={entry.id}
                title={title}
                subtitle={subtitle}
                badgeValue={badgeText}
                badgeColor={isNegative ? colors.danger : colors.primary}
              />
            );
          })
        )}

        {/* 4. Gift Credits Button (Figma Screen 4) */}
        <Button
          title={t('wallet.giftCredits')}
          variant="outline"
          onPress={() => setShowGiftModal(true)}
          style={styles.giftButton}
          textStyle={styles.giftBtnText}
        />
      </ScrollView>

      {/* Gift Credits Modal */}
      <BottomSheet
        visible={showGiftModal}
        onClose={() => setShowGiftModal(false)}
        title={t('wallet.giftModalTitle')}>
        <View style={styles.modalContent}>
          <Text style={styles.modalSub}>
            {t('wallet.giftSubtitle')}
          </Text>

          <Text style={styles.inputPrompt}>{t('wallet.recipientLabel')}</Text>
          <View style={styles.recipientsRow}>
            {(language === 'hi'
              ? ['आशा देवी (जयपुर)', 'आर. कुमार (जयपुर)']
              : ['Asha Devi (Jaipur)', 'R. Kumar (Jaipur)']
            ).map((name) => (
              <TouchableOpacity
                key={name}
                onPress={() => setGiftRecipient(name)}
                accessible={true}
                accessibilityRole="radio"
                accessibilityState={{ checked: giftRecipient === name }}
                accessibilityLabel={name}
                style={[styles.recipientChip, giftRecipient === name && styles.recipientChipActive]}>
                <Text style={[styles.recipientText, giftRecipient === name && styles.recipientTextActive]}>
                  {name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.inputPrompt}>{t('wallet.hoursToGift')}</Text>
          <View style={styles.hoursRow}>
            {[1, 2, 3].map((hr) => (
              <TouchableOpacity
                key={hr}
                onPress={() => setGiftHours(hr)}
                accessible={true}
                accessibilityRole="radio"
                accessibilityState={{ checked: giftHours === hr }}
                accessibilityLabel={`${hr} ${t('home.hours')}`}
                style={[styles.hourBox, giftHours === hr && styles.hourBoxActive]}>
                <Text style={[styles.hourText, giftHours === hr && styles.hourTextActive]}>
                  {hr} {t('home.hours')}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Button
            title={`${t('wallet.giftConfirm')} (${giftHours} ${language === 'hi' ? 'घंटे' : 'hrs'})`}
            variant="primary"
            onPress={handleSendGift}
            loading={loading}
            style={styles.confirmGiftBtn}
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
    paddingTop: spacing.xs,
    paddingBottom: 110,
    gap: spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  mainTitle: {
    fontWeight: '800',
    color: colors.textPrimary,
  },
  viewImpactLink: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  viewImpactText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400E',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  metricCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  metricLabel: {
    color: colors.textSecondary,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  metricValue: {
    fontWeight: '800',
    color: colors.textPrimary,
  },
  sectionHeader: {
    marginTop: spacing.sm,
    marginBottom: spacing.xxs,
  },
  sectionTitle: {
    fontWeight: '800',
    color: colors.textPrimary,
  },
  giftButton: {
    minHeight: 56,
    borderRadius: radii.xl,
    backgroundColor: colors.surface,
    borderColor: colors.primary,
    marginTop: spacing.xs,
  },
  giftBtnText: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '700',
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
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: spacing.xs,
  },
  recipientsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  recipientChip: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    backgroundColor: colors.surface,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  recipientChipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySubtle,
  },
  recipientText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  recipientTextActive: {
    color: colors.primary,
    fontWeight: '800',
  },
  hoursRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  hourBox: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    minHeight: 56,
  },
  hourBoxActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySubtle,
  },
  hourText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  hourTextActive: {
    color: colors.primary,
    fontWeight: '800',
  },
  confirmGiftBtn: {
    marginTop: spacing.sm,
  },
});
