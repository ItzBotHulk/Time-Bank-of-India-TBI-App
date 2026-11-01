import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors, radii, spacing, typography, scaleFontSize } from '../theme';
import { fontNames } from '../theme/fonts';
import { useTranslation } from '../i18n';
import { useAppStore } from '../store';
import { VerificationRecord, VerificationStatus } from '../types';
import { tbiApi } from '../services/tbiApi';
import { Badge } from './Badge';
import { Button } from './Button';

export interface VerificationCardProps {
  userId?: string;
  onVerifyPress: () => void;
  onResubmitPress?: (reason?: string) => void;
  style?: ViewStyle;
}

export const VerificationCard: React.FC<VerificationCardProps> = ({
  userId,
  onVerifyPress,
  onResubmitPress,
  style,
}) => {
  const { t, language } = useTranslation();
  const isHindi = language === 'hi';
  const currentUser = useAppStore((state) => state.currentUser);
  const currentRole = useAppStore((state) => state.currentRole);
  const textScale = useAppStore((state) => state.textScale);

  const activeUserId = userId || currentUser?.id || 'u-vol-1';

  const [verification, setVerification] = useState<VerificationRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const isMounted = useRef(true);

  const fetchVerification = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const data = await tbiApi.getVerification(activeUserId);
      if (isMounted.current) {
        setVerification(data);
      }
    } catch (err) {
      console.warn('[VerificationCard] fetch error:', err);
    } finally {
      if (isMounted.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [activeUserId]);

  useEffect(() => {
    isMounted.current = true;
    fetchVerification();

    // Polling every 10 seconds while focused/mounted
    const interval = setInterval(() => {
      fetchVerification(true);
    }, 10000);

    return () => {
      isMounted.current = false;
      clearInterval(interval);
    };
  }, [fetchVerification]);

  const handleManualRefresh = () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {}
    setRefreshing(true);
    fetchVerification();
  };

  const status: VerificationStatus = verification?.status || 'not_started';
  const isVolunteer = currentRole === 'volunteer';

  return (
    <View style={[styles.card, style]}>
      {/* Header Row */}
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <View style={styles.iconCircle}>
            <Ionicons
              name={
                status === 'verified'
                  ? 'shield-checkmark'
                  : status === 'needs_resubmission'
                  ? 'alert-circle'
                  : status === 'in_review'
                  ? 'time'
                  : status === 'rejected'
                  ? 'close-circle'
                  : 'shield-outline'
              }
              size={18}
              color={
                status === 'verified'
                  ? colors.success
                  : status === 'needs_resubmission'
                  ? colors.warning
                  : status === 'in_review'
                  ? colors.primary
                  : status === 'rejected'
                  ? colors.danger
                  : colors.textSecondary
              }
            />
          </View>
          <Text style={[styles.title, { fontSize: scaleFontSize(typography.sizes.body, textScale) }]}>
            {t('verification.title')}
          </Text>
        </View>

        <View style={styles.badgeRow}>
          {status === 'verified' && (
            <Badge
              label={t('verification.statusVerified')}
              variant="success"
              showDot
              isHindi={isHindi}
            />
          )}
          {status === 'in_review' && (
            <Badge
              label={t('verification.statusInReview')}
              variant="info"
              showDot
              isHindi={isHindi}
            />
          )}
          {status === 'needs_resubmission' && (
            <Badge
              label={t('verification.statusNeedsResubmission')}
              variant="warning"
              showDot
              isHindi={isHindi}
            />
          )}
          {status === 'rejected' && (
            <Badge
              label={t('verification.statusRejected')}
              variant="danger"
              showDot
              isHindi={isHindi}
            />
          )}
          {status === 'not_started' && (
            <Badge
              label={t('verification.statusNotStarted')}
              variant="neutral"
              showDot={false}
              isHindi={isHindi}
            />
          )}

          <TouchableOpacity
            onPress={handleManualRefresh}
            style={styles.refreshBtn}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={language === 'hi' ? 'ताज़ा करें' : 'Refresh verification status'}>
            {refreshing ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Ionicons name="refresh-outline" size={16} color={colors.textSecondary} />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Body Content based on status */}
      <View style={styles.body}>
        {loading && !verification ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={[styles.loadingText, { fontSize: scaleFontSize(13, textScale) }]}>
              {t('common.loading')}
            </Text>
          </View>
        ) : (
          <>
            {status === 'not_started' && (
              <View>
                <Text style={[styles.description, { fontSize: scaleFontSize(13, textScale) }]}>
                  {isVolunteer
                    ? t('verification.volunteerVerificationRequired')
                    : t('verification.subtitle')}
                </Text>
                <Button
                  title={t('verification.verifyNow')}
                  variant="primary"
                  onPress={() => {
                    try {
                      Haptics.selectionAsync();
                    } catch {}
                    onVerifyPress();
                  }}
                  style={styles.actionBtn}
                  accessibilityLabel={t('verification.verifyNow')}
                />
              </View>
            )}

            {status === 'in_review' && (
              <View style={styles.inReviewBanner}>
                <Ionicons name="information-circle-outline" size={18} color={colors.primary} style={{ marginRight: 6 }} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.bannerText, { fontSize: scaleFontSize(13, textScale) }]}>
                    {isVolunteer
                      ? t('verification.inReviewVolunteer')
                      : t('verification.inReviewSenior')}
                  </Text>
                </View>
              </View>
            )}

            {status === 'needs_resubmission' && (
              <View>
                {/* Admin reason alert */}
                <View style={styles.reasonBox}>
                  <Text style={[styles.reasonTitle, { fontSize: scaleFontSize(12, textScale) }]}>
                    {t('verification.adminReasonTitle')}:
                  </Text>
                  <Text style={[styles.reasonText, { fontSize: scaleFontSize(13, textScale) }]}>
                    {verification?.decisionReason || 'Additional documents or clearer photos required.'}
                  </Text>
                </View>

                <Button
                  title={t('verification.resubmitDocuments')}
                  variant="outline"
                  onPress={() => {
                    try {
                      Haptics.selectionAsync();
                    } catch {}
                    if (onResubmitPress) {
                      onResubmitPress(verification?.decisionReason);
                    } else {
                      onVerifyPress();
                    }
                  }}
                  style={styles.actionBtn}
                  accessibilityLabel={t('verification.resubmitDocuments')}
                />
              </View>
            )}

            {status === 'rejected' && (
              <View>
                <View style={[styles.reasonBox, styles.rejectedBox]}>
                  <Text style={[styles.reasonTitle, { color: colors.danger, fontSize: scaleFontSize(12, textScale) }]}>
                    {t('verification.adminReasonTitle')}:
                  </Text>
                  <Text style={[styles.reasonText, { fontSize: scaleFontSize(13, textScale) }]}>
                    {verification?.decisionReason || 'Verification rejected by unit administrator.'}
                  </Text>
                </View>
                <Button
                  title={t('verification.reapply')}
                  variant="outline"
                  onPress={() => {
                    try {
                      Haptics.selectionAsync();
                    } catch {}
                    onVerifyPress();
                  }}
                  style={styles.actionBtn}
                  accessibilityLabel={t('verification.reapply')}
                />
              </View>
            )}

            {status === 'verified' && (
              <View style={styles.verifiedRow}>
                <Ionicons name="checkmark-circle" size={16} color={colors.success} style={{ marginRight: 6 }} />
                <Text style={[styles.verifiedText, { fontSize: scaleFontSize(13, textScale) }]}>
                  {isHindi
                    ? 'आपकी पहचान टीबीआई ट्रस्ट द्वारा सत्यापित है।'
                    : 'Your identity is verified by TBI Trust.'}
                </Text>
              </View>
            )}
          </>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 28,
    height: 28,
    borderRadius: radii.full,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.xs,
  },
  title: {
    fontFamily: fontNames.sansSemiBold,
    color: colors.textPrimary,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  refreshBtn: {
    padding: 4,
    marginLeft: spacing.xs,
  },
  body: {
    marginTop: spacing.xs,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  loadingText: {
    marginLeft: spacing.xs,
    fontFamily: fontNames.sansRegular,
    color: colors.textSecondary,
  },
  description: {
    fontFamily: fontNames.sansRegular,
    color: colors.textSecondary,
    lineHeight: 18,
    marginBottom: spacing.sm,
  },
  actionBtn: {
    marginTop: spacing.xs,
  },
  inReviewBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.primaryLight + '20',
    padding: spacing.sm,
    borderRadius: radii.sm,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
  },
  bannerText: {
    fontFamily: fontNames.sansMedium,
    color: colors.textPrimary,
    lineHeight: 18,
  },
  reasonBox: {
    backgroundColor: '#FEF3C7',
    padding: spacing.sm,
    borderRadius: radii.sm,
    borderLeftWidth: 3,
    borderLeftColor: colors.warning,
    marginBottom: spacing.sm,
  },
  rejectedBox: {
    backgroundColor: '#FEE2E2',
    borderLeftColor: colors.danger,
  },
  reasonTitle: {
    fontFamily: fontNames.sansSemiBold,
    color: '#92400E',
    marginBottom: 2,
  },
  reasonText: {
    fontFamily: fontNames.sansRegular,
    color: colors.textPrimary,
    lineHeight: 18,
  },
  verifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 2,
  },
  verifiedText: {
    fontFamily: fontNames.sansMedium,
    color: colors.success,
  },
});
