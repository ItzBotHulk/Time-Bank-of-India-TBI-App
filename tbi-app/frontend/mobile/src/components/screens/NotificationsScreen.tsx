import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { colors, radii, spacing, typography, scaleFontSize } from '../../theme';
import { useTranslation } from '../../i18n';
import { useAppStore } from '../../store';
import { ScreenHeader } from '../ScreenHeader';
import { EmptyState } from '../EmptyState';
import { AppNotification } from '../../types';
import { apiFetch } from '../../services/apiClient';
import { formatDescriptionDisplay } from '../../utils';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface NotificationsScreenProps {
  onBack?: () => void;
}

export const NotificationsScreen: React.FC<NotificationsScreenProps> = ({ onBack }) => {
  const insets = useSafeAreaInsets();
  const bottomPadding = insets.bottom + spacing.xl;
  const { t, language } = useTranslation();
  const textScale = useAppStore((state) => state.textScale);
  const currentUser = useAppStore((state) => state.currentUser);

  const [notifications, setNotifications] = useState<AppNotification[]>([
    {
      id: 'notif-1',
      userId: 'u-vol-1',
      title: language === 'hi' ? 'विज़िट की पुष्टि हुई' : 'Visit Confirmed',
      body:
        language === 'hi'
          ? 'आशा देवी ने शनिवार, शाम 4:00 बजे की आपकी विज़िट स्वीकार कर ली है।'
          : 'Asha Devi confirmed your visit for Saturday, 4:00 PM.',
      read: false,
      createdAt: '2026-10-26T12:00:00.000Z',
    },
    {
      id: 'notif-2',
      userId: 'u-vol-1',
      title: language === 'hi' ? '+2 घंटे क्रेडिट किए गए' : '+2 Hours Credited',
      body:
        language === 'hi'
          ? 'आशा देवी के साथ विज़िट के लिए 2 समय क्रेडिट आपके वॉलेट में जोड़ दिए गए हैं।'
          : '2 time credits for your visit with Asha Devi were added to your wallet.',
      read: true,
      createdAt: '2026-10-12T18:05:00.000Z',
    },
    {
      id: 'notif-3',
      userId: 'u-vol-1',
      title: language === 'hi' ? 'नया अनुरोध पास में है' : 'Nearby Request Available',
      body:
        language === 'hi'
          ? 'आर. कुमार को कल सुबह 10 बजे एसएमएस अस्पताल जाने के लिए साथी की आवश्यकता है।'
          : 'R. Kumar needs accompaniment to SMS Hospital tomorrow at 10 AM.',
      read: false,
      createdAt: '2026-10-27T08:00:00.000Z',
    },
  ]);

  const [refreshing, setRefreshing] = useState(false);

  const loadNotifications = async () => {
    try {
      const res = await apiFetch<AppNotification[]>(
        `/notifications?userId=${currentUser?.id || 'u-vol-1'}`
      );
      if (res.data && res.data.length > 0) {
        setNotifications(res.data);
      }
    } catch {
      // Keep initial notifications
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadNotifications();
    setRefreshing(false);
  };

  const handleMarkAsRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    try {
      await apiFetch(`/notifications/${id}/read`, { method: 'PATCH' });
    } catch {
      // Handled locally
    }
  };

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={t('notifications.title')}
        onBack={onBack}
        alignTitle="center"
        rightAction={
          notifications.length > 0 ? (
            <TouchableOpacity
              onPress={handleMarkAllRead}
              style={styles.markAllBtn}
              accessibilityRole="button"
              accessibilityLabel={t('notifications.markAllRead')}>
              <Text style={styles.markAllText}>{t('notifications.markAllRead')}</Text>
            </TouchableOpacity>
          ) : undefined
        }
      />

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: bottomPadding }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }>
        {notifications.length > 0 ? (
          notifications.map((notif) => (
            <TouchableOpacity
              key={notif.id}
              activeOpacity={0.8}
              onPress={() => handleMarkAsRead(notif.id)}
              style={[
                styles.notifItem,
                !notif.read && styles.notifItemUnread,
              ]}>
              <View style={styles.itemHeader}>
                <View style={styles.titleWithDot}>
                  {!notif.read && <View style={styles.unreadDot} />}
                  <Text
                    style={[
                      styles.notifTitle,
                      {
                        fontWeight: notif.read ? '600' : '700',
                        fontSize: scaleFontSize(typography.sizes.body, textScale),
                      },
                    ]}>
                    {formatDescriptionDisplay(notif.title, language)}
                  </Text>
                </View>
                <Text style={styles.timeText}>
                  {new Date(notif.createdAt).toLocaleDateString()}
                </Text>
              </View>

              <Text
                style={[
                  styles.notifBody,
                  { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) },
                ]}>
                {formatDescriptionDisplay(notif.body, language)}
              </Text>
            </TouchableOpacity>
          ))
        ) : (
          <EmptyState
            title={t('notifications.noNotifications')}
            description={t('notifications.noNotificationsDesc')}
          />
        )}
      </ScrollView>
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
    paddingTop: spacing.sm,
    paddingBottom: 40,
    gap: spacing.sm,
  },
  markAllBtn: {
    paddingHorizontal: spacing.sm,
    minHeight: 48,
    justifyContent: 'center',
  },
  markAllText: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 13,
  },
  notifItem: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  notifItemUnread: {
    backgroundColor: colors.primarySubtle,
    borderColor: colors.primary,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  titleWithDot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent,
  },
  notifTitle: {
    color: colors.textPrimary,
  },
  timeText: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  notifBody: {
    color: colors.textSecondary,
    lineHeight: 20,
  },
});
