import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { colors, radii, spacing, typography, scaleFontSize } from '../theme';
import { useTranslation } from '../i18n';
import { useAppStore } from '../store';

export interface LocationConsentSheetProps {
  visible: boolean;
  requestTitle?: string;
  approximateArea?: string;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export const LocationConsentSheet: React.FC<LocationConsentSheetProps> = ({
  visible,
  requestTitle,
  approximateArea,
  loading = false,
  onConfirm,
  onClose,
}) => {
  const { t } = useTranslation();
  const textScale = useAppStore((state) => state.textScale);

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={t('liveSharing.consentTitle')}
    >
      <View style={styles.container}>
        {requestTitle ? (
          <View style={styles.headerInfo}>
            <Text
              style={[
                styles.serviceTitle,
                { fontSize: scaleFontSize(typography.sizes.titleMd, textScale) },
              ]}
            >
              {requestTitle}
            </Text>
            {approximateArea ? (
              <View style={styles.areaRow}>
                <Ionicons name="location-outline" size={14} color={colors.textSecondary} />
                <Text
                  style={[
                    styles.areaText,
                    { fontSize: scaleFontSize(typography.sizes.caption, textScale) },
                  ]}
                >
                  {approximateArea}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}

        <Text
          style={[
            styles.subtitle,
            { fontSize: scaleFontSize(typography.sizes.body, textScale) },
          ]}
        >
          {t('liveSharing.consentSubtitle')}
        </Text>

        <View style={styles.detailsList}>
          {/* 1. What is shared */}
          <View style={styles.detailRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="navigate-outline" size={18} color={colors.primary} />
            </View>
            <View style={styles.detailTextCol}>
              <Text style={styles.detailTitle}>{t('liveSharing.whatIsSharedTitle')}</Text>
              <Text style={styles.detailDesc}>{t('liveSharing.whatIsSharedDesc')}</Text>
            </View>
          </View>

          {/* 2. Who sees it */}
          <View style={styles.detailRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="shield-checkmark-outline" size={18} color={colors.primary} />
            </View>
            <View style={styles.detailTextCol}>
              <Text style={styles.detailTitle}>{t('liveSharing.whoSeesItTitle')}</Text>
              <Text style={styles.detailDesc}>{t('liveSharing.whoSeesItDesc')}</Text>
            </View>
          </View>

          {/* 3. When it stops */}
          <View style={styles.detailRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="stopwatch-outline" size={18} color={colors.primary} />
            </View>
            <View style={styles.detailTextCol}>
              <Text style={styles.detailTitle}>{t('liveSharing.whenItStopsTitle')}</Text>
              <Text style={styles.detailDesc}>{t('liveSharing.whenItStopsDesc')}</Text>
            </View>
          </View>

          {/* 4. Why it matters */}
          <View style={styles.detailRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="heart-outline" size={18} color={colors.primary} />
            </View>
            <View style={styles.detailTextCol}>
              <Text style={styles.detailTitle}>{t('liveSharing.whyTitle')}</Text>
              <Text style={styles.detailDesc}>{t('liveSharing.whyDesc')}</Text>
            </View>
          </View>
        </View>

        <View style={styles.btnRow}>
          <Button
            title={t('liveSharing.cancel')}
            variant="outline"
            disabled={loading}
            onPress={onClose}
            style={styles.cancelBtn}
          />
          <Button
            title={t('liveSharing.agreeAndAccept')}
            variant="primary"
            loading={loading}
            disabled={loading}
            onPress={onConfirm}
            style={styles.confirmBtn}
          />
        </View>
      </View>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingTop: spacing.xs,
  },
  headerInfo: {
    marginBottom: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  serviceTitle: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  areaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  areaText: {
    color: colors.textSecondary,
  },
  subtitle: {
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  detailsList: {
    gap: spacing.md,
    backgroundColor: colors.background,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    marginBottom: spacing.lg,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primarySubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  detailTextCol: {
    flex: 1,
  },
  detailTitle: {
    fontWeight: '700',
    fontSize: 13,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  detailDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 16,
  },
  btnRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  cancelBtn: {
    flex: 1,
  },
  confirmBtn: {
    flex: 1.5,
  },
});
