import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { radii, spacing } from '../theme';
import { isMockModeActive, setDataSourceMode } from '../services/apiClient';
import { useAppStore } from '../store';

import { useTranslation } from '../i18n';

export const OfflineBanner: React.FC = () => {
  const { t } = useTranslation();
  const isMock = isMockModeActive();
  const setIsMockMode = useAppStore((state) => state.setIsMockMode);

  if (!isMock) return null;

  const handleToggle = () => {
    const nextMode = 'backend';
    setDataSourceMode(nextMode);
    setIsMockMode(false);
  };

  return (
    <View style={styles.banner}>
      <Text style={styles.text}>
        {t('common.offlineDemo')}
      </Text>
      <TouchableOpacity
        onPress={handleToggle}
        style={styles.retryBtn}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={t('common.retryLive')}>
        <Text style={styles.retryText}>{t('common.retryLive')}</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    backgroundColor: '#FEF3C7',
    borderBottomWidth: 1,
    borderBottomColor: '#F59E0B',
    paddingVertical: 6,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  text: {
    color: '#92400E',
    fontSize: 12,
    fontWeight: '700',
  },
  retryBtn: {
    backgroundColor: '#F59E0B',
    paddingVertical: 3,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.sm,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
});
