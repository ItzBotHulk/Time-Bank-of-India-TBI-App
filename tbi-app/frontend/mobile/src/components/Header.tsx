import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { colors, radii, spacing, typography, scaleFontSize } from '../theme';
import { useAppStore } from '../store';
import { useTranslation } from '../i18n';

import { Ionicons } from '@expo/vector-icons';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface HeaderProps {
  greeting?: string;
  name?: string;
  title?: string;
  subtitle?: string;
  showLanguageToggle?: boolean;
  showRoleBadge?: boolean;
  onAvatarPress?: () => void;
  onNotificationPress?: () => void;
  onSosPress?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  greeting,
  name,
  title,
  subtitle,
  showLanguageToggle = true,
  showRoleBadge = true,
  onAvatarPress,
  onNotificationPress,
  onSosPress,
}) => {
  const insets = useSafeAreaInsets();
  const topPadding = Math.max(insets.top, Platform.OS === 'android' ? 24 : 0) + 20;

  const { t, language, setLanguage } = useTranslation();
  const currentUser = useAppStore((state) => state.currentUser);
  const currentRole = useAppStore((state) => state.currentRole);
  const textScale = useAppStore((state) => state.textScale);
  const userName = name || currentUser?.name || 'Riya';
  const initial = userName.charAt(0).toUpperCase();

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'hi' : 'en');
  };

  return (
    <View style={[styles.container, { paddingTop: topPadding }]}>

      <View style={styles.contentRow}>
        <View style={styles.textContainer}>
          {greeting && (
            <Text style={[styles.greeting, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
              {greeting}
            </Text>
          )}
          <Text style={[styles.mainTitle, { fontSize: scaleFontSize(typography.sizes.titleLg, textScale) }]}>
            {title || userName}
          </Text>
          {subtitle && (
            <Text style={[styles.subtitle, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
              {subtitle}
            </Text>
          )}
        </View>

        <View style={styles.actionsContainer}>
          {/* Quick SOS Trigger for Senior */}
          {onSosPress && (
            <TouchableOpacity
              onPress={onSosPress}
              style={styles.sosPill}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Emergency SOS Screen">
              <Ionicons name="alert-circle" size={16} color="#DC2626" style={{ marginRight: 4 }} />
              <Text style={styles.sosPillText}>SOS</Text>
            </TouchableOpacity>
          )}

          {/* In-App Notifications Bell */}
          {onNotificationPress && (
            <TouchableOpacity
              onPress={onNotificationPress}
              style={styles.iconButton}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Notifications">
              <Ionicons name="notifications-outline" size={20} color={colors.textPrimary} />
              <View style={styles.badgeDot} />
            </TouchableOpacity>
          )}

          {showLanguageToggle && (
            <TouchableOpacity
              onPress={toggleLanguage}
              style={styles.langPill}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={`Switch language to ${language === 'en' ? 'Hindi' : 'English'}`}>
              <Text style={styles.langText}>
                {language === 'en' ? 'हिंदी' : 'EN'}
              </Text>
            </TouchableOpacity>
          )}

          {showRoleBadge && (
            <TouchableOpacity
              onPress={onAvatarPress}
              style={styles.avatar}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={`User avatar ${userName}`}>
              <Text style={styles.avatarText}>{initial}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    backgroundColor: colors.background,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  textContainer: {
    flex: 1,
    marginRight: spacing.md,
  },
  greeting: {
    color: colors.textSecondary,
    marginBottom: 2,
    fontWeight: '500',
  },
  mainTitle: {
    color: colors.textPrimary,
    fontWeight: '800',
  },
  subtitle: {
    color: colors.textSecondary,
    marginTop: 2,
  },
  actionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  langPill: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.round,
  },
  langText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: radii.round,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.textInverse,
    fontWeight: '800',
    fontSize: 18,
  },
  sosPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    borderWidth: 1.5,
    borderColor: '#EF4444',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.round,
  },
  sosPillText: {
    color: '#DC2626',
    fontWeight: '800',
    fontSize: 12,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: radii.round,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellIcon: {
    fontSize: 16,
  },
  badgeDot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.danger,
    borderWidth: 1,
    borderColor: colors.surface,
  },
});
