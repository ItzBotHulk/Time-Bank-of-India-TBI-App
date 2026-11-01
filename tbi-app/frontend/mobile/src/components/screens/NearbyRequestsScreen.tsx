import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  Platform,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, spacing, typography, scaleFontSize } from '../../theme';
import { useTranslation } from '../../i18n';
import { useAppStore } from '../../store';
import { HelpRequest, ServiceType } from '../../types';
import { tbiApi } from '../../services/tbiApi';
import { visitFlowService } from '../../services/visitFlowService';
import { localMockStore } from '../../services/localMockStore';
import {
  formatDateTimeDisplay,
  formatApproximateAreaDisplay,
} from '../../utils';
import { Card } from '../Card';
import { Chip } from '../Chip';
import { Button } from '../Button';
import { Toast } from '../Toast';
import { EmptyState } from '../EmptyState';
import { BottomSheet } from '../BottomSheet';
import { ScreenHeader } from '../ScreenHeader';

export interface NearbyRequestsScreenProps {
  onBack?: () => void;
  onNavigateToVisit?: (visitId: string) => void;
  onNavigateToMap?: (visitId: string) => void;
  onOpenVerification?: (reason?: string) => void;
}

type FilterType = 'all' | 'under2km' | ServiceType;

export const NearbyRequestsScreen: React.FC<NearbyRequestsScreenProps> = ({
  onBack,
  onNavigateToVisit,
  onNavigateToMap,
  onOpenVerification,
}) => {
  const insets = useSafeAreaInsets();
  const TAB_BAR_HEIGHT = 80;
  const bottomPadding = insets.bottom + TAB_BAR_HEIGHT + spacing.md;

  const { t, language } = useTranslation();
  const textScale = useAppStore((state) => state.textScale);
  const currentUser = useAppStore((state) => state.currentUser);

  const [requests, setRequests] = useState<HelpRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [toastMsg, setToastMsg] = useState('');
  const [selectedReqForModal, setSelectedReqForModal] = useState<HelpRequest | null>(null);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [showGatingSheet, setShowGatingSheet] = useState(false);

  const loadRequests = async () => {
    try {
      const data = await tbiApi.getRequests();
      // Keep only open/pending requests
      const openRequests = data.filter(
        (r) => r.status === 'pending'
      );
      setRequests(openRequests);
    } catch {
      // Offline fallback: load pending requests from localMockStore
      const mockReqs = localMockStore.getRequests().filter((r) => r.status === 'pending');
      setRequests(mockReqs);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    loadRequests();
  };

  const getServiceLabel = (service: ServiceType): string => {
    const isHindi = language === 'hi';
    switch (service) {
      case 'hospital_visit':
        return isHindi ? 'अस्पताल यात्रा' : 'Hospital visit';
      case 'company':
        return isHindi ? 'साथ बिताएँ' : 'Company visit';
      case 'tech_help':
        return isHindi ? 'कॉल का अनुरोध' : 'Request Call';
      case 'errands':
      default:
        return isHindi ? 'दैनिक काम' : 'Errands';
    }
  };

  const handleAccept = async (req: HelpRequest) => {
    if (acceptingId) return; // Prevent double taps
    setAcceptingId(req.id);
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch {
        // Haptics optional
      }
    }

    try {
      // Use visitFlowService.accept per Stage 8C-2 requirements
      const visit = await visitFlowService.accept(req.id, currentUser?.id || 'u-vol-1');
      setSelectedReqForModal(null);
      setToastMsg(
        language === 'hi'
          ? 'अनुरोध स्वीकार कर लिया गया! रूट मैप खोला जा रहा है...'
          : 'Request accepted! Opening route map...'
      );
      // Remove accepted request from list
      setRequests((prev) => prev.filter((r) => r.id !== req.id));

      setTimeout(() => {
        setToastMsg('');
        if (onNavigateToMap) {
          onNavigateToMap(visit.id);
        } else if (onNavigateToVisit) {
          onNavigateToVisit(visit.id);
        }
      }, 800);
    } catch (err: any) {
      if (
        err?.code === 'VERIFICATION_REQUIRED' ||
        err?.errorCode === 'VERIFICATION_REQUIRED' ||
        err?.message?.includes('VERIFICATION_REQUIRED') ||
        err?.message?.includes('Verification required') ||
        err?.message?.includes('verified')
      ) {
        setSelectedReqForModal(null);
        setShowGatingSheet(true);
      } else {
        setToastMsg(
          err.message ||
          (language === 'hi'
            ? 'स्वीकार करने में त्रुटि। कृपया पुनः प्रयास करें।'
            : 'Failed to accept request. Please try again.')
        );
        setTimeout(() => setToastMsg(''), 2000);
      }
    } finally {
      setAcceptingId(null);
    }
  };

  // Filter requests
  const filteredRequests = requests.filter((r) => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'under2km') {
      const distance = r.distanceKm ?? 2.0;
      return distance <= 2.0;
    }
    return r.service === activeFilter;
  });

  return (
    <View style={styles.container}>
      {/* Shared Screen Header when opened as sub-view */}
      {onBack && (
        <ScreenHeader
          title={t('requests.screenTitle')}
          onBack={onBack}
        />
      )}

      {/* Horizontal Filter Chips */}
      <View style={styles.filtersContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersScroll}>
          <Chip
            label={t('requests.filterAll')}
            selected={activeFilter === 'all'}
            onPress={() => setActiveFilter('all')}
          />
          <Chip
            label={t('requests.filterUnder2km')}
            selected={activeFilter === 'under2km'}
            onPress={() => setActiveFilter('under2km')}
          />
          <Chip
            label={t('requests.filterHospital')}
            selected={activeFilter === 'hospital_visit'}
            onPress={() => setActiveFilter('hospital_visit')}
          />
          <Chip
            label={t('requests.filterCompany')}
            selected={activeFilter === 'company'}
            onPress={() => setActiveFilter('company')}
          />
          <Chip
            label={t('requests.filterErrands')}
            selected={activeFilter === 'errands'}
            onPress={() => setActiveFilter('errands')}
          />
          <Chip
            label={t('requests.filterTechHelp')}
            selected={activeFilter === 'tech_help'}
            onPress={() => setActiveFilter('tech_help')}
          />
        </ScrollView>
      </View>

      {/* Requests List */}
      <ScrollView
        contentContainerStyle={[styles.listContainer, { paddingBottom: bottomPadding }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />
        }>
        {filteredRequests.length === 0 ? (
          <EmptyState
            title={t('requests.emptyTitle')}
            description={t('requests.emptyDesc')}
            actionTitle={t('requests.filterAll')}
            onActionPress={() => setActiveFilter('all')}
          />
        ) : (
          filteredRequests.map((req) => {
            const distance = req.distanceKm ?? 2.0;
            const formattedWhen = formatDateTimeDisplay(req.date, req.time, language);
            const approxArea = formatApproximateAreaDisplay(req.location, distance, language, req.approximateArea);

            return (
              <Card key={req.id} style={styles.requestCard}>
                <View style={styles.cardHeader}>
                  <View style={styles.badgeWrapper}>
                    <View style={styles.serviceBadge}>
                      <Text style={styles.serviceBadgeText}>
                        {getServiceLabel(req.service)}
                      </Text>
                    </View>
                    <View style={styles.privacyAreaBadge}>
                      <Ionicons name="lock-closed" size={10} color={colors.textSecondary} style={{ marginRight: 3 }} />
                      <Text style={styles.privacyAreaText}>
                        {t('requests.approxBadge')}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.hoursEstimate}>
                    2 {t('home.hours')}
                  </Text>
                </View>

                {/* Privacy Rule: Senior Citizen title before accept, no full address */}
                <Text style={[styles.seniorName, { fontSize: scaleFontSize(typography.sizes.titleSm, textScale) }]}>
                  {language === 'hi' ? 'वरिष्ठ नागरिक' : 'Senior Citizen'}
                </Text>

                {/* Privacy Rule: Approximate area and distance only before acceptance */}
                <View style={styles.locationRow}>
                  <Ionicons name="location-outline" size={14} color={colors.textSecondary} style={{ marginRight: 4 }} />
                  <Text style={styles.locationText}>
                    {approxArea}
                  </Text>
                </View>

                {/* When / Date time display */}
                <View style={styles.timeRow}>
                  <Ionicons name="calendar-outline" size={14} color={colors.textPrimary} style={{ marginRight: spacing.xs }} />
                  <Text style={[styles.timeText, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
                    {formattedWhen}
                  </Text>
                </View>

                {req.notes ? (
                  <Text style={[styles.notesText, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
                    "{req.notes}"
                  </Text>
                ) : null}

                <View style={styles.actionRow}>
                  <Button
                    title={t('home.accept')}
                    variant="primary"
                    disabled={!!acceptingId}
                    loading={acceptingId === req.id}
                    onPress={() => setSelectedReqForModal(req)}
                    style={styles.acceptButton}
                    accessibilityLabel={t('home.accept')}
                  />
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>

      {/* Confirmation BottomSheet for Accepting Request */}
      <BottomSheet
        visible={!!selectedReqForModal}
        onClose={() => setSelectedReqForModal(null)}
        title={t('requests.modalTitle')}>
        {selectedReqForModal && (
          <View style={styles.modalBody}>
            <Text style={styles.modalQuestion}>
              {t('requests.modalQuestion')}
            </Text>

            <View style={styles.modalDetailBox}>
              <Text style={styles.modalDetailRow}>
                <Text style={styles.modalDetailLabel}>{t('requests.serviceLabel')} </Text>
                {getServiceLabel(selectedReqForModal.service)}
              </Text>
              <Text style={styles.modalDetailRow}>
                <Text style={styles.modalDetailLabel}>{t('requests.whenLabel')} </Text>
                {formatDateTimeDisplay(selectedReqForModal.date, selectedReqForModal.time, language)}
              </Text>
              <Text style={styles.modalDetailRow}>
                <Text style={styles.modalDetailLabel}>{t('requests.approxAreaLabel')} </Text>
                {formatApproximateAreaDisplay(
                  selectedReqForModal.location,
                  selectedReqForModal.distanceKm,
                  language,
                  selectedReqForModal.approximateArea
                )}
              </Text>
              <View style={styles.modalPrivacyNotice}>
                <View style={styles.privacyNoticeRow}>
                  <Ionicons name="lock-closed" size={13} color={colors.primary} style={{ marginRight: 4, marginTop: 1 }} />
                  <Text style={styles.modalPrivacyNoticeText}>
                    {t('requests.modalPrivacyNotice')}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.modalBtnRow}>
              <Button
                title={t('common.cancel')}
                variant="outline"
                disabled={!!acceptingId}
                onPress={() => setSelectedReqForModal(null)}
                style={styles.modalCancelBtn}
              />
              <Button
                title={t('common.confirm')}
                variant="primary"
                disabled={!!acceptingId}
                loading={acceptingId === selectedReqForModal.id}
                onPress={() => handleAccept(selectedReqForModal)}
                style={styles.modalConfirmBtn}
              />
            </View>
          </View>
        )}
      </BottomSheet>

      {/* Verification Required Gating BottomSheet */}
      <BottomSheet
        visible={showGatingSheet}
        onClose={() => setShowGatingSheet(false)}
        title={t('verification.gatingTitle')}
      >
        <View style={styles.gatingSheetContent}>
          <View style={styles.gatingIconCircle}>
            <Ionicons name="shield-checkmark" size={36} color={colors.primary} />
          </View>
          <Text
            style={[
              styles.gatingSheetDesc,
              { fontSize: scaleFontSize(typography.sizes.body, textScale) },
            ]}
          >
            {t('verification.gatingDesc')}
          </Text>
          <View style={{ height: spacing.md }} />
          <Button
            title={t('verification.verifyNow')}
            variant="primary"
            onPress={() => {
              setShowGatingSheet(false);
              if (onOpenVerification) {
                onOpenVerification();
              }
            }}
            accessibilityLabel={t('verification.verifyNow')}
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
  filtersContainer: {
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderColor: colors.cardBorder,
  },
  filtersScroll: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  listContainer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: 110,
    gap: spacing.md,
  },
  requestCard: {
    padding: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  badgeWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  serviceBadge: {
    backgroundColor: colors.primarySubtle,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.round,
  },
  serviceBadgeText: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 12,
  },
  distanceText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  hoursEstimate: {
    color: colors.accent,
    fontWeight: '800',
    fontSize: 13,
  },
  seniorName: {
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: spacing.xs,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  locationText: {
    color: colors.textSecondary,
    fontSize: 13,
    flexShrink: 1,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
    backgroundColor: colors.background,
    padding: spacing.xs,
    borderRadius: radii.sm,
  },
  timeText: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  notesText: {
    color: colors.textSecondary,
    fontStyle: 'italic',
    marginTop: spacing.sm,
    lineHeight: 18,
  },
  actionRow: {
    marginTop: spacing.md,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  acceptButton: {
    minWidth: 120,
    paddingVertical: spacing.sm,
  },
  modalBody: {
    paddingVertical: spacing.sm,
  },
  modalQuestion: {
    fontSize: 16,
    color: colors.textPrimary,
    lineHeight: 22,
    marginBottom: spacing.md,
  },
  modalDetailBox: {
    backgroundColor: colors.background,
    padding: spacing.md,
    borderRadius: radii.md,
    gap: spacing.xs,
    marginBottom: spacing.lg,
  },
  modalDetailRow: {
    fontSize: 14,
    color: colors.textPrimary,
  },
  modalDetailLabel: {
    fontWeight: '700',
    color: colors.textSecondary,
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  modalCancelBtn: {
    flex: 1,
  },
  modalConfirmBtn: {
    flex: 1,
  },
  privacyAreaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECEFF1',
    borderRadius: radii.sm,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    marginLeft: spacing.xs,
  },
  privacyAreaText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  modalPrivacyNotice: {
    marginTop: spacing.xs,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
  },
  privacyNoticeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  modalPrivacyNoticeText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '600',
    lineHeight: 16,
    flex: 1,
  },
  gatingSheetContent: {
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  gatingIconCircle: {
    width: 64,
    height: 64,
    borderRadius: radii.full,
    backgroundColor: colors.primaryLight + '30',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  gatingSheetDesc: {
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: spacing.sm,
  },
});
