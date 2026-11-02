import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { colors, radii, spacing, typography, scaleFontSize } from '../theme';
import { useTranslation } from '../i18n';
import { useAppStore } from '../store';

export interface LocationSharingChipProps {
  style?: object;
}

export const LocationSharingChip: React.FC<LocationSharingChipProps> = ({ style }) => {
  const { t } = useTranslation();
  const textScale = useAppStore((state) => state.textScale);
  const [showInfoSheet, setShowInfoSheet] = useState(false);

  return (
    <>
      <TouchableOpacity
        style={[styles.chip, style]}
        onPress={() => setShowInfoSheet(true)}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={t('liveSharing.chipAria')}
        accessibilityHint="Opens location sharing safety details"
      >
        <View style={styles.pulseDot} />
        <Ionicons name="navigate" size={12} color={colors.primary} style={{ marginRight: 4 }} />
        <Text
          style={[
            styles.chipText,
            { fontSize: scaleFontSize(12, textScale) },
          ]}
          numberOfLines={1}
        >
          {t('liveSharing.chipLabel')}
        </Text>
      </TouchableOpacity>

      <BottomSheet
        visible={showInfoSheet}
        onClose={() => setShowInfoSheet(false)}
        title={t('liveSharing.sheetTitle')}
      >
        <View style={styles.sheetContent}>
          <View style={styles.iconHeader}>
            <View style={styles.largeIconCircle}>
              <Ionicons name="shield-checkmark" size={28} color={colors.primary} />
            </View>
            <Text style={styles.sheetBadge}>{t('liveSharing.simulatedTag')}</Text>
          </View>

          <Text style={styles.sheetNotice}>
            {t('liveSharing.activeNotice')}
          </Text>

          <View style={styles.bulletList}>
            <View style={styles.bulletRow}>
              <Ionicons name="checkmark-circle-outline" size={16} color={colors.primary} />
              <Text style={styles.bulletText}>{t('liveSharing.stopNotice')}</Text>
            </View>
            <View style={styles.bulletRow}>
              <Ionicons name="lock-closed-outline" size={16} color={colors.primary} />
              <Text style={styles.bulletText}>
                Held strictly in memory per visit. No location trail or background history.
              </Text>
            </View>
            <View style={styles.bulletRow}>
              <Ionicons name="people-outline" size={16} color={colors.primary} />
              <Text style={styles.bulletText}>
                Visible only to designated unit administrators in your unit.
              </Text>
            </View>
          </View>

          <Button
            title={t('liveSharing.close')}
            variant="outline"
            onPress={() => setShowInfoSheet(false)}
            style={{ marginTop: spacing.md }}
          />
        </View>
      </BottomSheet>
    </>
  );
};

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primarySubtle,
    borderWidth: 1,
    borderColor: 'rgba(29, 115, 115, 0.25)',
    paddingVertical: 5,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.round,
    alignSelf: 'flex-start',
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
    marginRight: 6,
  },
  chipText: {
    color: colors.primaryDark,
    fontWeight: '600',
  },
  sheetContent: {
    paddingTop: spacing.xs,
  },
  iconHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  largeIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primarySubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
    backgroundColor: colors.cardBorder,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.sm,
  },
  sheetNotice: {
    fontSize: 14,
    color: colors.textPrimary,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  bulletList: {
    gap: spacing.sm,
    backgroundColor: colors.background,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
  },
  bulletText: {
    fontSize: 12,
    color: colors.textSecondary,
    flex: 1,
    lineHeight: 18,
  },
});
