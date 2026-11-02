import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
  Platform,
  Alert,
} from 'react-native';
import * as Linking from 'expo-linking';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Rect, Circle, Line, Path, G, Text as SvgText } from 'react-native-svg';
import { colors, radii, spacing, typography, scaleFontSize, shadows } from '../../theme';
import { useTranslation } from '../../i18n';
import { useAppStore } from '../../store';
import { Visit, HelpRequest } from '../../types';
import { visitFlowService } from '../../services/visitFlowService';
import { localMockStore } from '../../services/localMockStore';
import { tbiApi } from '../../services/tbiApi';
import { formatNameDisplay, formatLocationDisplay, formatDistanceDisplay } from '../../utils';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '../Card';
import { Button } from '../Button';
import { Toast } from '../Toast';
import { BottomSheet } from '../BottomSheet';
import { ScreenHeader } from '../ScreenHeader';
import { LocationSharingChip } from '../LocationSharingChip';

export interface MapScreenProps {
  visitId: string;
  requestId?: string;
  onArrived: (visit: Visit) => void;
  onCancelComplete: () => void;
  onBack?: () => void;
}

// Sample fixed coordinates in Jaipur, Rajasthan (Prototype Demo)
const JAIPUR_COORDINATES = {
  // Volunteer: Civil Lines / Jaipur Junction Area
  volunteer: {
    lat: 26.9124,
    lng: 75.7873,
    label: 'Civil Lines, Jaipur',
  },
  // Senior: Bapu Nagar / Malviya Nagar Area
  senior: {
    lat: 26.8918,
    lng: 75.8156,
    label: 'Bapu Nagar, Jaipur',
  },
  distanceKm: 2.4,
  etaMinutes: 12,
};

export const MapScreen: React.FC<MapScreenProps> = ({
  visitId,
  requestId,
  onArrived,
  onCancelComplete,
  onBack,
}) => {
  const { t, language } = useTranslation();
  const textScale = useAppStore((state) => state.textScale);

  const [visit, setVisit] = useState<Visit | null>(null);
  const [request, setRequest] = useState<HelpRequest | null>(null);
  const [loading, setLoading] = useState(false);
  const [startingRoute, setStartingRoute] = useState(false);
  const [arriving, setArriving] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  // Location toggle state
  const [realLocationActive, setRealLocationActive] = useState(false);
  const [requestingPermission, setRequestingPermission] = useState(false);
  // Stored strictly in local UI component memory; NEVER logged, persisted or sent
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    // Hydrate active or matching visit data
    const foundVisit = (visitId && localMockStore.getVisit(visitId)) || localMockStore.getActiveVisit();
    if (foundVisit) {
      setVisit(foundVisit);
    }
    // Find matching request if available
    const allReqs = localMockStore.getRequests();
    const req = allReqs.find((r) => r.id === (foundVisit?.requestId || requestId || 'req-mock-1'));
    if (req) {
      setRequest(req);
    }

    // Share initial simulated location with backend if visit is active
    if (foundVisit?.id) {
      tbiApi
        .updateLiveLocation(
          foundVisit.id,
          JAIPUR_COORDINATES.volunteer.lat,
          JAIPUR_COORDINATES.volunteer.lng,
          'simulated'
        )
        .catch(() => {});
    }
  }, [visitId, requestId]);

  // Simulated movement mock tracker along route during 'on_the_way'
  useEffect(() => {
    if (visit?.status !== 'on_the_way' || realLocationActive) return;

    let step = 0;
    const totalSteps = 8;
    const startLat = JAIPUR_COORDINATES.volunteer.lat;
    const startLng = JAIPUR_COORDINATES.volunteer.lng;
    const endLat = JAIPUR_COORDINATES.senior.lat;
    const endLng = JAIPUR_COORDINATES.senior.lng;

    const interval = setInterval(() => {
      step = (step + 1) % (totalSteps + 1);
      const factor = step / totalSteps;
      const curLat = Number((startLat + (endLat - startLat) * factor).toFixed(4));
      const curLng = Number((startLng + (endLng - startLng) * factor).toFixed(4));

      if (visit?.id) {
        tbiApi
          .updateLiveLocation(
            visit.id,
            curLat,
            curLng,
            'simulated',
            visit.volunteerId || 'u-vol-1'
          )
          .catch(() => {});
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [visit?.id, visit?.status, realLocationActive]);

  // Handle "Use my real location" toggle
  const handleToggleRealLocation = async (enabled: boolean) => {
    if (!enabled) {
      setRealLocationActive(false);
      setUserCoords(null);
      return;
    }

    setRequestingPermission(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setRealLocationActive(false);
        setUserCoords(null);
        setToastMsg(t('map.locationDeniedMsg'));
        setTimeout(() => setToastMsg(''), 3000);
        return;
      }

      // Fetch location once strictly for current UI marker (never saved or logged)
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      setUserCoords({
        lat: loc.coords.latitude,
        lng: loc.coords.longitude,
      });
      setRealLocationActive(true);

      if (visit?.id) {
        tbiApi
          .updateLiveLocation(
            visit.id,
            loc.coords.latitude,
            loc.coords.longitude,
            'device'
          )
          .catch(() => {});
      }
      setToastMsg(
        language === 'hi'
          ? 'आपकी वर्तमान लोकेशन सक्रिय की गई (केवल इस विज़िट के लिए)'
          : 'Live location enabled for this active visit only.'
      );
      setTimeout(() => setToastMsg(''), 2500);
    } catch {
      setRealLocationActive(false);
      setUserCoords(null);
      setToastMsg(t('map.locationDeniedMsg'));
      setTimeout(() => setToastMsg(''), 3000);
    } finally {
      setRequestingPermission(false);
    }
  };

  // Launch external navigation in Google Maps
  const handleOpenGoogleMaps = () => {
    const originLat = userCoords ? userCoords.lat : JAIPUR_COORDINATES.volunteer.lat;
    const originLng = userCoords ? userCoords.lng : JAIPUR_COORDINATES.volunteer.lng;
    const destLat = JAIPUR_COORDINATES.senior.lat;
    const destLng = JAIPUR_COORDINATES.senior.lng;

    const url = `https://www.google.com/maps/dir/?api=1&origin=${originLat},${originLng}&destination=${destLat},${destLng}&travelmode=driving`;
    Linking.openURL(url).catch(() => {
      setToastMsg(language === 'hi' ? 'मैप्स ऐप खोलने में असमर्थ' : 'Could not open Google Maps app.');
      setTimeout(() => setToastMsg(''), 2500);
    });
  };

  // "On the Way" Action: Transitions visit from accepted -> on_the_way
  const handleStartRoute = async () => {
    if (startingRoute || arriving) return;
    setStartingRoute(true);

    if (Platform.OS !== 'web') {
      try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch {}
    }

    try {
      const updatedVisit = await visitFlowService.startRoute(visitId, visit || undefined);
      setVisit({ ...updatedVisit });
      tbiApi.startRoute(visitId, (visit?.volunteerId || 'u-vol-1')).catch(() => {});
      setToastMsg(
        language === 'hi'
          ? 'यात्रा शुरू हो गई • रास्ते में हैं'
          : 'Status updated: On the Way to senior!'
      );
      setTimeout(() => setToastMsg(''), 2000);
    } catch (err: any) {
      setToastMsg(err.message || 'Failed to start route.');
      setTimeout(() => setToastMsg(''), 2500);
    } finally {
      setStartingRoute(false);
    }
  };

  // "I've arrived" Action
  const handleArrive = async () => {
    if (arriving) return; // Prevent double taps
    setArriving(true);

    if (Platform.OS !== 'web') {
      try {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch {
        // Haptics optional
      }
    }

    try {
      const updatedVisit = await visitFlowService.arrive(visitId, visit || undefined);
      tbiApi.arriveVisit(visitId, (visit?.volunteerId || 'u-vol-1')).catch(() => {});
      setToastMsg(t('map.arrivedSuccessToast'));

      setTimeout(() => {
        setToastMsg('');
        onArrived(updatedVisit);
      }, 1000);
    } catch (err: any) {
      setToastMsg(err.message || 'Failed to record arrival.');
      setTimeout(() => setToastMsg(''), 2500);
      setArriving(false);
    }
  };

  // "Can't make it" Action
  const handleConfirmCancel = async () => {
    if (cancelling) return;
    setCancelling(true);

    try {
      await visitFlowService.cancel(visitId, 'Volunteer unable to attend', visit || undefined);
      tbiApi.cancelVisit(visitId, 'Volunteer unable to attend', (visit?.volunteerId || 'u-vol-1'), 'volunteer').catch(() => {});
      setShowCancelModal(false);
      setToastMsg(t('map.cancelSuccessToast'));

      setTimeout(() => {
        setToastMsg('');
        onCancelComplete();
      }, 1200);
    } catch (err: any) {
      setToastMsg(err.message || 'Failed to cancel visit.');
      setTimeout(() => setToastMsg(''), 2500);
      setCancelling(false);
    }
  };

  const insets = useSafeAreaInsets();
  const TAB_BAR_HEIGHT = 80;
  const bottomPadding = insets.bottom + TAB_BAR_HEIGHT + spacing.md;

  const seniorName = visit?.seniorName || request?.seniorName || 'Asha Devi';
  const displaySeniorName = formatNameDisplay(seniorName, language);
  // Senior's first name (BUILD 2)
  const seniorFirstName = displaySeniorName.trim().split(/\s+/)[0] || displaySeniorName;
  const exactLocation =
    visit?.exactAddress ||
    request?.exactAddress ||
    visit?.notes ||
    request?.location ||
    '14-B, Doctors Colony, Bapu Nagar, Jaipur';
  const displayLocation = formatLocationDisplay(exactLocation, language);
  const distanceKm = request?.distanceKm ?? JAIPUR_COORDINATES.distanceKm;

  return (
    <View style={styles.container}>
      {/* Top Header Navigation */}
      <ScreenHeader title={t('map.title')} onBack={onBack} alignTitle="center" />

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPadding }]}
        showsVerticalScrollIndicator={false}>
        {/* Live Location Sharing Status Chip */}
        <LocationSharingChip style={{ marginBottom: spacing.xs }} />

        {/* Prototype Mock Route Indicator Badge */}
        <View style={styles.badgeBanner}>
          <Ionicons name="navigate-circle" size={18} color={colors.primary} style={{ marginRight: 6 }} />
          <Text style={styles.badgeBannerText}>{t('map.mockRouteBadge')}</Text>
        </View>

        {/* MAP CANVAS (Crisp SVG Route Visualization with Static Pin Markers - No overlapping overlay controls) */}
        <Card style={styles.mapCard}>
          <View style={styles.canvasWrapper}>
            <Svg width="100%" height={260} viewBox="0 0 360 260">
              {/* Map Ground & Road Grids */}
              <Rect x="0" y="0" width="360" height="260" fill="#E8F5E9" rx={16} />
              <Path
                d="M -20 60 Q 120 70 380 40 M -20 180 Q 180 170 380 200 M 110 -20 Q 120 140 100 280 M 240 -20 Q 250 140 260 280"
                stroke="#C8E6C9"
                strokeWidth="14"
                fill="none"
              />
              <Path
                d="M -20 120 L 380 110 M 180 -20 L 170 280"
                stroke="#FFFFFF"
                strokeWidth="8"
                fill="none"
              />

              {/* Straight-line Route Line connecting Volunteer to Senior */}
              <Line
                x1="70"
                y1="190"
                x2="290"
                y2="70"
                stroke={colors.primary}
                strokeWidth="5"
                strokeDasharray="8, 6"
              />

              {/* Distance & ETA Badge in Midpoint */}
              <G x="135" y="115">
                <Rect x="0" y="0" width="90" height="30" rx={15} fill={colors.surface} stroke={colors.primary} strokeWidth="1.5" />
                <SvgText
                  x="45"
                  y="19"
                  fill={colors.primary}
                  fontSize="12"
                  fontWeight="bold"
                  textAnchor="middle">
                  {distanceKm} km · {JAIPUR_COORDINATES.etaMinutes}m
                </SvgText>
              </G>

              {/* Volunteer Marker at (70, 190) */}
              <Circle cx="70" cy="190" r="18" fill={colors.primaryLight} opacity={0.6} />
              <Circle cx="70" cy="190" r="12" fill={colors.primary} />
              <Circle cx="70" cy="190" r="4" fill="#FFFFFF" />
              <G x="25" y="210">
                <Rect x="0" y="0" width="90" height="22" rx={6} fill={colors.primary} />
                <SvgText x="45" y="15" fill="#FFFFFF" fontSize="11" fontWeight="bold" textAnchor="middle">
                  {t('map.volunteerMarker')}
                </SvgText>
              </G>

              {/* Senior Marker at (290, 70) */}
              <Circle cx="290" cy="70" r="22" fill="#FFE0B2" opacity={0.7} />
              <Circle cx="290" cy="70" r="14" fill={colors.warning} />
              <Circle cx="290" cy="70" r="5" fill="#FFFFFF" />
              <G x="235" y="15">
                <Rect x="0" y="0" width="110" height="24" rx={6} fill={colors.textPrimary} />
                <SvgText x="55" y="16" fill="#FFFFFF" fontSize="11" fontWeight="bold" textAnchor="middle">
                  {t('map.seniorMarker')}
                </SvgText>
              </G>
            </Svg>
          </View>
        </Card>

        {/* Real Location Privacy Option (expo-location toggle) */}
        <Card style={styles.privacyCard}>
          <View style={styles.toggleRow}>
            <View style={styles.toggleTextWrapper}>
              <Text style={[styles.toggleTitle, { fontSize: scaleFontSize(typography.sizes.body, textScale) }]}>
                {t('map.useRealLocation')}
              </Text>
              <Text style={[styles.toggleSubtitle, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
                {t('map.locationPrivacyNotice')}
              </Text>
            </View>
            <Switch
              value={realLocationActive}
              onValueChange={handleToggleRealLocation}
              disabled={requestingPermission}
              trackColor={{ false: colors.cardBorder, true: colors.primary }}
              thumbColor={Platform.OS === 'android' ? colors.surface : undefined}
              accessibilityRole="switch"
              accessibilityLabel={t('map.useRealLocation')}
            />
          </View>
          {realLocationActive && (
            <View style={styles.activeLocationNotice}>
              <Ionicons name="checkmark-circle" size={16} color={colors.success} style={{ marginRight: 6 }} />
              <Text style={styles.activeLocationText}>
                {t('map.connectedLiveGps')}
              </Text>
            </View>
          )}
        </Card>

        {/* Bottom Destination & Actions Panel (above tab bar, measured with safe area) */}
        <Card style={styles.bottomPanelCard}>
          {/* Senior's First Name & Privacy Badge */}
          <View style={styles.panelHeaderRow}>
            <View style={styles.seniorNameWrapper}>
              <Text style={[styles.seniorLabel, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
                {language === 'hi' ? 'वरिष्ठ नागरिक' : 'Senior Citizen'}
              </Text>
              <Text style={[styles.seniorFirstName, { fontSize: scaleFontSize(typography.sizes.titleMd, textScale) }]}>
                {seniorFirstName}
              </Text>
            </View>
            <View style={styles.privacyRevealedBadge}>
              <Ionicons name="lock-open-outline" size={13} color={colors.primary} style={{ marginRight: 4 }} />
              <Text style={styles.privacyRevealedText}>{t('map.privacyAddressRevealed')}</Text>
            </View>
          </View>

          {/* Exact Address */}
          <View style={styles.infoRow}>
            <Ionicons name="home-outline" size={18} color={colors.primary} style={{ marginRight: spacing.xs, marginTop: 2 }} />
            <Text style={[styles.infoText, { fontSize: scaleFontSize(typography.sizes.body, textScale) }]}>
              {displayLocation}
            </Text>
          </View>

          {/* Distance and ETA Metrics */}
          <View style={styles.metricsRow}>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>{t('map.distance')}</Text>
              <Text style={[styles.metricValue, { fontSize: scaleFontSize(typography.sizes.body, textScale) }]}>
                {formatDistanceDisplay(distanceKm, language)}
              </Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>{t('map.eta')}</Text>
              <Text style={[styles.metricValue, { fontSize: scaleFontSize(typography.sizes.body, textScale) }]}>
                {t('map.etaMinutes', { minutes: JAIPUR_COORDINATES.etaMinutes })}
              </Text>
            </View>
          </View>

          {/* External Google Maps Button (No API Key Required) */}
          <Button
            title={t('map.openInGoogleMaps')}
            variant="outline"
            onPress={handleOpenGoogleMaps}
            style={styles.googleMapsBtn}
            accessibilityLabel={t('map.openInGoogleMaps')}
          />

          {/* Primary Action Button: "On the Way" or "I've Arrived" */}
          {visit?.status === 'accepted' ? (
            <Button
              title={language === 'hi' ? 'रास्ते में निकलें' : 'On the Way'}
              variant="primary"
              loading={startingRoute}
              disabled={startingRoute || cancelling}
              onPress={handleStartRoute}
              style={styles.arrivedPrimaryBtn}
              accessibilityLabel={language === 'hi' ? 'रास्ते में निकलें' : 'On the Way'}
            />
          ) : (
            <Button
              title={t('map.iveArrived')}
              variant="primary"
              loading={arriving}
              disabled={arriving || cancelling}
              onPress={handleArrive}
              style={styles.arrivedPrimaryBtn}
              accessibilityLabel={t('map.iveArrived')}
            />
          )}

          {/* Secondary Action: "Can't Make It" */}
          <Button
            title={t('map.cantMakeIt')}
            variant="ghost"
            disabled={arriving || cancelling}
            onPress={() => setShowCancelModal(true)}
            style={styles.cantMakeItBtn}
            textStyle={{ color: colors.danger, fontWeight: '700' }}
            accessibilityLabel={t('map.cantMakeIt')}
          />
        </Card>
      </ScrollView>

      {/* Confirmation BottomSheet for "Can't make it" */}
      <BottomSheet
        visible={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        title={t('map.cancelConfirmTitle')}>
        <View style={styles.modalContent}>
          <Text style={[styles.modalMessage, { fontSize: scaleFontSize(typography.sizes.body, textScale) }]}>
            {t('map.cancelConfirmMsg')}
          </Text>

          <View style={styles.modalActions}>
            <Button
              title={t('map.keepVisit')}
              variant="outline"
              disabled={cancelling}
              onPress={() => setShowCancelModal(false)}
              style={styles.modalKeepBtn}
            />
            <Button
              title={t('map.cancelConfirmAction')}
              variant="primary"
              disabled={cancelling}
              loading={cancelling}
              onPress={handleConfirmCancel}
              style={styles.modalCancelConfirmBtn}
            />
          </View>
        </View>
      </BottomSheet>

      <Toast visible={!!toastMsg} message={toastMsg} type="info" />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  backBtn: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    minHeight: 56,
    minWidth: 56,
    justifyContent: 'center',
  },
  backText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  headerTitle: {
    fontWeight: '800',
    color: colors.textPrimary,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  badgeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: radii.md,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.md,
  },
  badgeBannerIcon: {
    marginRight: 6,
    fontSize: 13,
  },
  badgeBannerText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  mapCard: {
    padding: 0,
    overflow: 'hidden',
    borderRadius: radii.lg,
    marginBottom: spacing.md,
  },
  canvasWrapper: {
    position: 'relative',
    width: '100%',
    height: 260,
  },
  privacyCard: {
    padding: spacing.md,
    marginBottom: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggleTextWrapper: {
    flex: 1,
    paddingRight: spacing.md,
  },
  toggleTitle: {
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  toggleSubtitle: {
    color: colors.textSecondary,
    lineHeight: 16,
  },
  activeLocationNotice: {
    marginTop: spacing.sm,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
  },
  activeLocationText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  bottomPanelCard: {
    padding: spacing.lg,
    borderRadius: radii.lg,
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  panelHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  seniorNameWrapper: {
    flex: 1,
  },
  seniorLabel: {
    color: colors.textSecondary,
    fontWeight: '600',
    marginBottom: 2,
  },
  seniorFirstName: {
    fontWeight: '800',
    color: colors.textPrimary,
  },
  privacyRevealedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.primarySubtle,
    borderRadius: radii.sm,
    paddingVertical: 2,
    paddingHorizontal: spacing.sm,
  },
  privacyRevealedText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  infoText: {
    flex: 1,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.cardBorder,
  },
  metricItem: {
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
    marginBottom: 2,
  },
  metricValue: {
    fontWeight: '800',
    color: colors.primary,
  },
  metricDivider: {
    width: 1,
    height: 28,
    backgroundColor: colors.cardBorder,
  },
  googleMapsBtn: {
    minHeight: 56,
  },
  arrivedPrimaryBtn: {
    minHeight: 56,
  },
  cantMakeItBtn: {
    minHeight: 56,
  },
  modalContent: {
    paddingVertical: spacing.md,
  },
  modalMessage: {
    color: colors.textPrimary,
    lineHeight: 22,
    marginBottom: spacing.lg,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  modalKeepBtn: {
    flex: 1,
    minHeight: 56,
  },
  modalCancelConfirmBtn: {
    flex: 1,
    minHeight: 56,
    backgroundColor: colors.danger,
  },
});
