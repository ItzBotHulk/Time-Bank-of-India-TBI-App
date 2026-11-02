import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radii, spacing, typography, scaleFontSize } from '../../theme';
import { fontNames } from '../../theme/fonts';
import { useTranslation } from '../../i18n';
import { useAppStore } from '../../store';
import { Button } from '../Button';
import { Card } from '../Card';
import { Toast } from '../Toast';
import { Badge } from '../Badge';
import { Skeleton } from '../Skeleton';
import { EmptyState } from '../EmptyState';
import { SectionHeader } from '../SectionHeader';
import { BottomSheet } from '../BottomSheet';
import { VerificationCard } from '../VerificationCard';
import { LocationConsentSheet } from '../LocationConsentSheet';
import { tbiApi } from '../../services/tbiApi';
import { visitFlowService } from '../../services/visitFlowService';
import { localMockStore } from '../../services/localMockStore';
import { HelpRequest, WalletSummary } from '../../types';
import {
  formatDateTimeDisplay,
  formatApproximateAreaDisplay,
} from '../../utils';

export interface VolunteerHomeScreenProps {
  onNavigateToVisit: (visitId?: string) => void;
  onNavigateToMap?: (visitId?: string) => void;
  onNavigateToArrival?: (visitId?: string) => void;
  onNavigateToWallet: () => void;
  onNavigateToAskHelp: () => void;
  onNavigateToRequests?: () => void;
  onOpenVerification?: (reason?: string) => void;
}

type VolunteerTab = 'available' | 'my_tasks' | 'history';

export const VolunteerHomeScreen: React.FC<VolunteerHomeScreenProps> = ({
  onNavigateToVisit,
  onNavigateToMap,
  onNavigateToArrival,
  onNavigateToWallet,
  onNavigateToAskHelp,
  onNavigateToRequests,
  onOpenVerification,
}) => {
  const insets = useSafeAreaInsets();
  const TAB_BAR_HEIGHT = 84;
  const bottomPadding = insets.bottom + TAB_BAR_HEIGHT + spacing.md;

  const { t, language } = useTranslation();
  const isHindi = language === 'hi';
  const currentUser = useAppStore((state) => state.currentUser);
  const textScale = useAppStore((state) => state.textScale);

  const [wallet, setWallet] = useState<WalletSummary>({
    balanceHours: 12,
    earnedHours: 18,
    spentHours: 6,
    entries: [],
  });
  const [requests, setRequests] = useState<HelpRequest[]>([]);
  const [activeTab, setActiveTab] = useState<VolunteerTab>('available');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [isAccepting, setIsAccepting] = useState(false);
  const [showGatingSheet, setShowGatingSheet] = useState(false);
  const [pendingAcceptReq, setPendingAcceptReq] = useState<{ id: string; title: string; area?: string } | null>(null);

  const loadData = async () => {
    try {
      const [walletData, reqData] = await Promise.all([
        tbiApi.getWallet(currentUser?.id || 'u-vol-1'),
        tbiApi.getRequests({ status: 'pending' }),
      ]);
      setWallet(walletData);
      setRequests(reqData);
    } catch {
      // Offline fallback: load mock wallet and pending requests from localMockStore
      const mockWallet = localMockStore.getWallet();
      const mockReqs = localMockStore.getRequests().filter((r) => r.status === 'pending');
      setWallet(mockWallet);
      setRequests(mockReqs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleTabChange = (tab: VolunteerTab) => {
    try {
      Haptics.selectionAsync();
    } catch {
      // Haptics optional
    }
    setActiveTab(tab);
  };

  const handleAcceptRequest = async (requestId: string, serviceTitle: string) => {
    if (isAccepting) return; // Prevent double taps
    setIsAccepting(true);
    try {
      Haptics.selectionAsync();
    } catch {
      // Haptics optional
    }
    try {
      const visit = await visitFlowService.accept(requestId, currentUser?.id || 'u-vol-1');
      setToastMsg(
        isHindi
          ? `${serviceTitle} अनुरोध स्वीकार किया गया!`
          : `Accepted ${serviceTitle} request!`
      );
      setTimeout(() => {
        setToastMsg('');
        if (onNavigateToMap) {
          onNavigateToMap(visit.id);
        } else {
          onNavigateToVisit(visit.id);
        }
      }, 700);
      loadData();
    } catch (err: any) {
      if (
        err?.code === 'VERIFICATION_REQUIRED' ||
        err?.errorCode === 'VERIFICATION_REQUIRED' ||
        err?.message?.includes('VERIFICATION_REQUIRED') ||
        err?.message?.includes('Verification required') ||
        err?.message?.includes('verified')
      ) {
        setShowGatingSheet(true);
      } else {
        setToastMsg(isHindi ? 'अनुरोध स्वीकार करने में विफल' : 'Failed to accept request');
        setTimeout(() => setToastMsg(''), 2000);
      }
    } finally {
      setIsAccepting(false);
      setPendingAcceptReq(null);
    }
  };

  const activeVisit = localMockStore.getActiveVisit();

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: bottomPadding }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {/* Status Verification Card */}
        <VerificationCard
          onVerifyPress={() => onOpenVerification && onOpenVerification()}
          onResubmitPress={(reason) => onOpenVerification && onOpenVerification(reason)}
          style={{ marginBottom: spacing.md }}
        />

        {/* 1. Deep Teal Hero Card for Time Credits */}
        <TouchableOpacity
          activeOpacity={0.92}
          onPress={onNavigateToWallet}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={isHindi ? 'टाइम बैंक वॉलेट खोलें' : 'Open time credits wallet'}
        >
          <Card variant="teal" style={styles.tealCard}>
            <View style={styles.tealCardHeader}>
              <View style={styles.tealBadge}>
                <Ionicons name="time-outline" size={14} color="#FFFFFF" />
                <Text style={styles.tealBadgeText}>
                  {isHindi ? 'समय क्रेडिट लेजर' : 'TIME CREDITS LEDGER'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="rgba(255,255,255,0.7)" />
            </View>

            <View style={styles.creditsRow}>
              <Text style={styles.creditsValue}>
                {wallet.balanceHours}
              </Text>
              <Text style={styles.creditsUnit}>
                {isHindi ? 'घंटे उपलब्ध' : 'hours balance'}
              </Text>
            </View>

            <View style={styles.tealFooterRow}>
              <Text style={styles.creditsEarned}>
                {isHindi ? 'इस महीने +4 घंटे अर्जित' : '+4 hours earned this month'}
              </Text>
              <View style={styles.walletLinkWrap}>
                <Text style={styles.walletLinkText}>
                  {isHindi ? 'वॉलेट देखें' : 'View wallet'}
                </Text>
                <Ionicons name="arrow-forward" size={12} color="#FEF3C7" />
              </View>
            </View>
          </Card>
        </TouchableOpacity>

        {/* 2. Side-by-side Actions (Ask for Help outline, Offer Help amber) */}
        <View style={styles.actionsRow}>
          <Button
            title={isHindi ? 'मदद मांगें' : 'Ask for Help'}
            variant="outline"
            onPress={onNavigateToAskHelp}
            style={styles.actionButton}
          />
          <Button
            title={isHindi ? 'मदद की पेशकश' : 'Offer Help'}
            variant="accent"
            onPress={() => (onNavigateToRequests ? onNavigateToRequests() : loadData())}
            style={styles.actionButton}
          />
        </View>

        {/* 3. UPCOMING VISIT Row */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={() => {
            if (activeVisit?.status === 'arrived' && onNavigateToArrival) {
              onNavigateToArrival(activeVisit.id);
            } else if (activeVisit?.status === 'in_progress') {
              onNavigateToVisit(activeVisit.id);
            } else if (activeVisit && (activeVisit.status === 'accepted' || activeVisit.status === 'on_the_way') && onNavigateToMap) {
              onNavigateToMap(activeVisit.id);
            } else {
              onNavigateToVisit('vis-1');
            }
          }}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={isHindi ? 'आगामी यात्रा विवरण खोलें' : 'Open upcoming visit details'}
        >
          <Card style={styles.upcomingCard}>
            <View style={styles.upcomingHeader}>
              <Badge
                label={
                  activeVisit?.status === 'accepted'
                    ? (isHindi ? 'स्वीकृत विज़िट' : 'Assigned Visit')
                    : activeVisit?.status === 'on_the_way'
                    ? (isHindi ? 'रास्ते में हैं' : 'On the Way')
                    : activeVisit?.status === 'arrived'
                    ? (isHindi ? 'पहुँच गए हैं' : 'Arrived')
                    : activeVisit?.status === 'in_progress'
                    ? (isHindi ? 'विज़िट जारी है' : 'Visit in Progress')
                    : (isHindi ? 'आगामी यात्रा' : 'Upcoming visit')
                }
                variant={activeVisit?.status === 'on_the_way' ? 'teal' : 'amber'}
                isHindi={isHindi}
              />
              <Text style={styles.upcomingDistance}>1.2 km away</Text>
            </View>

            <Text style={[styles.upcomingTitle, isHindi && styles.hindiHeading]}>
              {isHindi ? 'शनि, शाम 4:00 • साथ समय बिताना' : 'Sat, 4:00 PM · Company visit'}
            </Text>

            <View style={styles.upcomingFooter}>
              <View style={styles.seniorInfo}>
                <View style={styles.seniorAvatarCircle}>
                  <Text style={styles.seniorAvatarText}>A</Text>
                </View>
                <Text style={[styles.seniorName, isHindi && styles.hindiText]}>
                  Asha Devi · Malviya Nagar
                </Text>
              </View>
              <View style={styles.startBtnWrap}>
                <Text style={styles.startBtnText}>
                  {activeVisit?.status === 'accepted'
                    ? (isHindi ? 'रास्ते में निकलें' : 'On the Way')
                    : activeVisit?.status === 'on_the_way'
                    ? (isHindi ? 'मैं पहुँच गया हूँ' : "I've Arrived")
                    : activeVisit?.status === 'arrived'
                    ? (isHindi ? 'ओटीपी दर्ज करें' : 'Enter OTP')
                    : activeVisit?.status === 'in_progress'
                    ? (isHindi ? 'विज़िट देखें' : 'View Visit')
                    : (isHindi ? 'शुरू करें' : 'Open')}
                </Text>
                <Ionicons name="chevron-forward" size={14} color={colors.primary} />
              </View>
            </View>
          </Card>
        </TouchableOpacity>

        {/* 4. Volunteer Segmented Tabs: Available, My Tasks, History */}
        <View style={styles.segmentedContainer}>
          <TouchableOpacity
            style={[styles.segmentBtn, activeTab === 'available' && styles.segmentBtnActive]}
            onPress={() => handleTabChange('available')}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.segmentText,
                activeTab === 'available' ? styles.segmentTextActive : styles.segmentTextInactive,
                isHindi && styles.hindiTabText,
              ]}
            >
              {isHindi ? `उपलब्ध (${requests.length})` : `Available (${requests.length})`}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.segmentBtn, activeTab === 'my_tasks' && styles.segmentBtnActive]}
            onPress={() => handleTabChange('my_tasks')}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.segmentText,
                activeTab === 'my_tasks' ? styles.segmentTextActive : styles.segmentTextInactive,
                isHindi && styles.hindiTabText,
              ]}
            >
              {isHindi ? 'सक्रिय सेवा' : 'My Visits'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.segmentBtn, activeTab === 'history' && styles.segmentBtnActive]}
            onPress={() => handleTabChange('history')}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.segmentText,
                activeTab === 'history' ? styles.segmentTextActive : styles.segmentTextInactive,
                isHindi && styles.hindiTabText,
              ]}
            >
              {isHindi ? 'इतिहास' : 'History'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* 5. TAB CONTENT: Available Requests */}
        {activeTab === 'available' && (
          <View style={styles.tabContent}>
            <SectionHeader
              title={isHindi ? 'नजदीकी सेवा अनुरोध' : 'Nearby Requests'}
              actionText={onNavigateToRequests ? (isHindi ? `सभी देखें (${requests.length})` : `View all (${requests.length})`) : undefined}
              onAction={onNavigateToRequests}
              isHindi={isHindi}
            />

            {loading ? (
              <View style={styles.skeletonWrap}>
                <Skeleton height={74} borderRadius={radii.card} style={{ marginBottom: 10 }} />
                <Skeleton height={74} borderRadius={radii.card} style={{ marginBottom: 10 }} />
              </View>
            ) : requests.length > 0 ? (
              requests.map((req) => {
                const displayTitle =
                  req.service === 'hospital_visit'
                    ? isHindi ? 'अस्पताल यात्रा' : 'Hospital visit'
                    : req.service === 'tech_help'
                    ? isHindi ? 'कॉल का अनुरोध' : 'Request Call'
                    : req.service === 'company'
                    ? isHindi ? 'साथ बिताएँ' : 'Company visit'
                    : isHindi ? 'दैनिक काम' : 'Errands';

                const whenFormatted = formatDateTimeDisplay(req.date, req.time, language);
                const approxArea = formatApproximateAreaDisplay(
                  req.location,
                  req.distanceKm,
                  language,
                  req.approximateArea
                );

                return (
                  <View key={req.id} style={styles.requestCard}>
                    <View style={styles.requestCardLeft}>
                      <View style={styles.requestIconBadge}>
                        <Ionicons
                          name={
                            req.service === 'hospital_visit'
                              ? 'medkit-outline'
                              : req.service === 'tech_help'
                              ? 'call-outline'
                              : 'people-outline'
                          }
                          size={20}
                          color={colors.primary}
                        />
                      </View>
                      <View style={styles.requestCardText}>
                        <Text style={[styles.requestTitle, isHindi && styles.hindiHeading]} numberOfLines={1}>
                          {displayTitle}
                        </Text>
                        <Text style={[styles.requestMeta, isHindi && styles.hindiText]} numberOfLines={1}>
                          {approxArea} · {whenFormatted}
                        </Text>
                      </View>
                    </View>

                    <TouchableOpacity
                      style={styles.acceptPill}
                      onPress={() =>
                        setPendingAcceptReq({
                          id: req.id,
                          title: displayTitle,
                          area: req.approximateArea || req.location,
                        })
                      }
                      disabled={isAccepting}
                      activeOpacity={0.8}
                      accessibilityRole="button"
                      accessibilityLabel={`${isHindi ? 'स्वीकार करें' : 'Accept'} ${displayTitle}`}
                    >
                      <Text style={styles.acceptPillText}>
                        {isHindi ? 'स्वीकारें' : 'Accept'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              })
            ) : (
              <EmptyState
                icon="checkmark-done-circle-outline"
                title={isHindi ? 'कोई लंबित अनुरोध नहीं' : 'All Caught Up'}
                description={
                  isHindi
                    ? 'वर्तमान में आपके क्षेत्र में कोई लंबित अनुरोध नहीं हैं।'
                    : 'There are no pending requests right now in your unit area.'
                }
              />
            )}
          </View>
        )}

        {/* 6. TAB CONTENT: My Tasks */}
        {activeTab === 'my_tasks' && (
          <View style={styles.tabContent}>
            <SectionHeader
              title={isHindi ? 'सक्रिय सेवा' : 'Active Assigned Visits'}
              isHindi={isHindi}
            />

            {activeVisit ? (
              <View style={styles.taskCard}>
                <View style={styles.taskHeader}>
                  <Badge
                    label={isHindi ? 'सक्रिय यात्रा' : 'Active Visit'}
                    variant="teal"
                    isHindi={isHindi}
                  />
                  <Text style={styles.taskCode}>Code: {activeVisit.code || '4817'}</Text>
                </View>

                <Text style={[styles.taskTitle, isHindi && styles.hindiHeading]}>
                  Company Visit · Asha Devi
                </Text>
                <Text style={styles.taskLocation}>
                  Bapu Nagar, Jaipur · 1.2 km away
                </Text>

                <Button
                  title={
                    activeVisit.status === 'arrived'
                      ? (isHindi ? 'चेक-इन कोड दर्ज करें' : 'Enter Check-in Code')
                      : (isHindi ? 'नक्शा / आगमन स्क्रीन खोलें' : 'Open Navigation Map')
                  }
                  onPress={() => {
                    if (activeVisit.status === 'arrived' && onNavigateToArrival) {
                      onNavigateToArrival(activeVisit.id);
                    } else if (onNavigateToMap) {
                      onNavigateToMap(activeVisit.id);
                    } else {
                      onNavigateToVisit(activeVisit.id);
                    }
                  }}
                  variant="primary"
                  style={{ height: 48, marginTop: 12 }}
                />
              </View>
            ) : (
              <EmptyState
                icon="calendar-outline"
                title={isHindi ? 'कोई सक्रिय सेवा नहीं' : 'No Active Visits'}
                description={
                  isHindi
                    ? 'उपलब्ध टैब से अनुरोध स्वीकार करें और सेवा शुरू करें।'
                    : 'Accept a nearby request from the Available tab to start a service visit.'
                }
              />
            )}
          </View>
        )}

        {/* 7. TAB CONTENT: History */}
        {activeTab === 'history' && (
          <View style={styles.tabContent}>
            <SectionHeader
              title={isHindi ? 'हाल की पूर्ण सेवा' : 'Recent Completed Service'}
              isHindi={isHindi}
            />

            <View style={styles.historyCard}>
              <View style={styles.historyTop}>
                <Text style={styles.historyService}>Hospital Accompaniment</Text>
                <Text style={styles.historyCredits}>+3h 00m</Text>
              </View>
              <Text style={styles.historySenior}>Senior: R. Kumar · SMS Hospital</Text>
              <View style={styles.historyBottom}>
                <Text style={styles.historyDate}>08 Oct 2026</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                  <Ionicons name="star" size={12} color={colors.accentDark} />
                  <Text style={styles.historyRating}>4.9</Text>
                </View>
              </View>
            </View>

            <View style={styles.historyCard}>
              <View style={styles.historyTop}>
                <Text style={styles.historyService}>Company & Tea Visit</Text>
                <Text style={styles.historyCredits}>+2h 00m</Text>
              </View>
              <Text style={styles.historySenior}>Senior: Asha Devi · Malviya Nagar</Text>
              <View style={styles.historyBottom}>
                <Text style={styles.historyDate}>12 Oct 2026</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                  <Ionicons name="star" size={12} color={colors.accentDark} />
                  <Text style={styles.historyRating}>5.0</Text>
                </View>
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Location Sharing Consent BottomSheet */}
      <LocationConsentSheet
        visible={!!pendingAcceptReq}
        onClose={() => setPendingAcceptReq(null)}
        requestTitle={pendingAcceptReq?.title}
        approximateArea={pendingAcceptReq?.area}
        loading={isAccepting}
        onConfirm={() => {
          if (pendingAcceptReq) {
            handleAcceptRequest(pendingAcceptReq.id, pendingAcceptReq.title);
          }
        }}
      />

      {/* Gating BottomSheet for Unverified Volunteer */}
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
              isHindi && styles.hindiText,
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

      {/* Toast Feedback */}
      {toastMsg ? <Toast message={toastMsg} onHide={() => setToastMsg('')} /> : null}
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
  },
  tealCard: {
    borderRadius: radii.hero,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  tealCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  tealBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.full,
  },
  tealBadgeText: {
    fontFamily: fontNames.sansBold,
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  creditsRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginVertical: 4,
  },
  creditsValue: {
    fontFamily: fontNames.sansBold,
    fontSize: 42,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -1,
    lineHeight: 48,
  },
  creditsUnit: {
    fontFamily: fontNames.sansMedium,
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.85)',
  },
  tealFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.18)',
  },
  creditsEarned: {
    fontFamily: fontNames.sansRegular,
    fontSize: 12,
    color: '#FEF3C7',
    fontWeight: '500',
  },
  walletLinkWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  walletLinkText: {
    fontFamily: fontNames.sansBold,
    fontSize: 12,
    color: '#FEF3C7',
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  actionButton: {
    flex: 1,
    minHeight: 52,
  },
  upcomingCard: {
    borderRadius: radii.card,
    padding: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: colors.surface,
  },
  upcomingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  upcomingDistance: {
    fontFamily: fontNames.sansMedium,
    fontSize: 12,
    color: colors.textMuted,
  },
  upcomingTitle: {
    fontFamily: fontNames.sansBold,
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  upcomingFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  seniorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  seniorAvatarCircle: {
    width: 24,
    height: 24,
    borderRadius: radii.full,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seniorAvatarText: {
    fontFamily: fontNames.sansBold,
    fontSize: 11,
    color: colors.accentDark,
    fontWeight: '700',
  },
  seniorName: {
    fontFamily: fontNames.sansRegular,
    fontSize: 13,
    color: colors.textSecondary,
  },
  startBtnWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  startBtnText: {
    fontFamily: fontNames.sansBold,
    fontSize: 13,
    color: colors.primary,
    fontWeight: '700',
  },
  segmentedContainer: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceWarm,
    borderRadius: radii.full,
    padding: 3,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: {
    backgroundColor: colors.surface,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  segmentText: {
    fontFamily: fontNames.sansSemiBold,
    fontSize: 12,
    fontWeight: '600',
  },
  segmentTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  segmentTextInactive: {
    color: colors.textSecondary,
  },
  hindiTabText: {
    fontFamily: fontNames.devanagariSemiBold,
    fontSize: 12,
  },
  tabContent: {
    marginTop: 4,
  },
  skeletonWrap: {
    marginTop: 6,
  },
  requestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.xs,
    gap: spacing.sm,
  },
  requestCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  requestIconBadge: {
    width: 38,
    height: 38,
    borderRadius: radii.control,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  requestCardText: {
    flex: 1,
  },
  requestTitle: {
    fontFamily: fontNames.sansBold,
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  requestMeta: {
    fontFamily: fontNames.sansRegular,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  acceptPill: {
    backgroundColor: colors.primary,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acceptPillText: {
    fontFamily: fontNames.sansBold,
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  taskCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 6,
  },
  taskHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  taskCode: {
    fontFamily: fontNames.sansBold,
    fontSize: 12,
    color: colors.primary,
  },
  taskTitle: {
    fontFamily: fontNames.sansBold,
    fontSize: 16,
    color: colors.textPrimary,
  },
  taskLocation: {
    fontFamily: fontNames.sansRegular,
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  historyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.xs,
  },
  historyTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  historyService: {
    fontFamily: fontNames.sansBold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  historyCredits: {
    fontFamily: fontNames.sansBold,
    fontSize: 14,
    color: colors.primary,
    fontWeight: '700',
  },
  historySenior: {
    fontFamily: fontNames.sansRegular,
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  historyBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  historyDate: {
    fontFamily: fontNames.sansRegular,
    fontSize: 12,
    color: colors.textMuted,
  },
  historyRating: {
    fontFamily: fontNames.sansBold,
    fontSize: 12,
    color: colors.accentDark,
  },
  hindiHeading: {
    fontFamily: fontNames.devanagariBold,
  },
  hindiText: {
    fontFamily: fontNames.devanagariRegular,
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
    fontFamily: fontNames.sansRegular,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: spacing.sm,
  },
});
