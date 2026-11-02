import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { colors, radii, spacing, typography, scaleFontSize } from '../theme';
import { fontNames } from '../theme/fonts';
import { useAppStore } from '../store';
import { useTranslation } from '../i18n';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ReadAloudButton } from './ReadAloudButton';

export interface HeaderProps {
  greeting?: string;
  name?: string;
  title?: string;
  subtitle?: string;
  showLanguageToggle?: boolean;
  showRoleBadge?: boolean;
  getTextForReadAloud?: () => string;
  onAvatarPress?: () => void;
  onRoleSwitchPress?: () => void;
  onNotificationPress?: () => void;
  onSosPress?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  greeting,
  name,
  title,
  subtitle,
  showLanguageToggle = false,
  showRoleBadge = true,
  getTextForReadAloud,
  onAvatarPress,
  onRoleSwitchPress,
  onNotificationPress,
  onSosPress,
}) => {
  const insets = useSafeAreaInsets();
  const topPadding = Math.max(insets.top, Platform.OS === 'android' ? 24 : 0) + 16;

  const { t, language } = useTranslation();
  const currentUser = useAppStore((state) => state.currentUser);
  const currentRole = useAppStore((state) => state.currentRole);
  const textScale = useAppStore((state) => state.textScale);
  const userName = name || currentUser?.name || 'Riya';
  const initial = userName.charAt(0).toUpperCase();

  const roleLabel =
    currentRole === 'senior'
      ? (language === 'hi' ? 'वरिष्ठ नागरिक' : 'Senior')
      : currentRole === 'family'
      ? (language === 'hi' ? 'परिवार' : 'Family')
      : (language === 'hi' ? 'स्वयंसेवक' : 'Volunteer');

  const defaultReadAloud = (): string => {
    if (getTextForReadAloud) return getTextForReadAloud();
    const isHi = language === 'hi';
    if (currentRole === 'senior') {
      return isHi
        ? 'नमस्ते आशा देवी। समय बैंक ऑफ़ इंडिया में आपका स्वागत है। सहायता के लिए नीचे दी गई सेवाओं में से चुनें।'
        : 'Namaste Asha Devi. Welcome to Time Bank of India. To request help, select from the services below.';
    }
    if (currentRole === 'family') {
      return isHi
        ? 'नमस्ते विक्रम। परिवार देखभाल डैशबोर्ड। सक्रिय सहायता और विज़िट्स की निगरानी यहाँ करें।'
        : 'Namaste Vikram. Family care dashboard. Monitor your family member visits and activity here.';
    }
    return isHi
      ? `नमस्ते ${userName}। आपके पास 12 घंटे का समय क्रेडिट शेष है। सहायता अनुरोध देखने के लिए अनुरोध टैब पर जाएँ।`
      : `Namaste ${userName}. You have 12 hours balance. Check requests tab for nearby assistance requests.`;
  };

  return (
    <View style={[styles.container, { paddingTop: topPadding }]}>
      <View style={styles.contentRow}>
        {/* Left: Greeting & Name with Role Pill */}
        <View style={styles.textContainer}>
          {greeting && (
            <Text style={[styles.greeting, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
              {greeting}
            </Text>
          )}
          <Text
            numberOfLines={1}
            style={[styles.mainTitle, { fontSize: scaleFontSize(typography.sizes.titleLg, textScale) }]}
          >
            {title || userName}
          </Text>

          {/* Active Role Chip: 48dp minimum touch target */}
          <View style={styles.roleChipRow}>
            <TouchableOpacity
              onPress={onRoleSwitchPress || onAvatarPress}
              style={styles.activeRoleChip}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={`Active role: ${roleLabel}. Tap to switch role.`}
              activeOpacity={0.75}
            >
              <Ionicons name="swap-horizontal" size={14} color={colors.primary} style={{ marginRight: 4 }} />
              <Text
                numberOfLines={1}
                style={[
                  styles.activeRoleChipText,
                  { fontSize: scaleFontSize(12, textScale) },
                ]}
              >
                {roleLabel}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Right: Header Actions (48dp Touch Targets) */}
        <View style={styles.actionsContainer}>
          {/* Exactly ONE 48dp Listen icon button */}
          <ReadAloudButton
            getText={defaultReadAloud}
            variant="icon"
            style={styles.listenButton}
          />

          {/* Quick SOS Trigger for Senior if active */}
          {onSosPress && (
            <TouchableOpacity
              onPress={onSosPress}
              style={styles.sosButton}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Emergency SOS Screen">
              <Ionicons name="alert-circle" size={18} color="#DC2626" />
              <Text style={styles.sosButtonText}>SOS</Text>
            </TouchableOpacity>
          )}

          {/* In-App Notifications Bell (48x48dp target) */}
          {onNotificationPress && (
            <TouchableOpacity
              onPress={onNotificationPress}
              style={styles.iconButton}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Notifications">
              <Ionicons name="notifications-outline" size={22} color={colors.textPrimary} />
              <View style={styles.badgeDot} />
            </TouchableOpacity>
          )}

          {/* User Avatar (48x48dp target) */}
          {showRoleBadge && (
            <TouchableOpacity
              onPress={onAvatarPress || onRoleSwitchPress}
              style={styles.avatar}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={`User menu for ${userName}. Tap to view roles and settings.`}>
              <Text style={styles.avatarText}>{initial}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

export const AppHeader = Header;

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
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
    marginRight: spacing.sm,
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
    color: colors.textMuted,
    marginLeft: 4,
    flexShrink: 1,
  },
  roleChipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  activeRoleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight + '40',
    borderWidth: 1,
    borderColor: colors.primary + '50',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.full,
    minHeight: 28,
  },
  activeRoleChipText: {
    fontFamily: fontNames.sansBold,
    fontWeight: '700',
    color: colors.primary,
  },
  actionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  listenButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.textInverse,
    fontWeight: '800',
    fontSize: 18,
  },
  sosButton: {
    minWidth: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FEE2E2',
    borderWidth: 1.5,
    borderColor: '#EF4444',
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  sosButtonText: {
    color: '#DC2626',
    fontWeight: '800',
    fontSize: 12,
  },
  iconButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badgeDot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.danger,
    borderWidth: 1,
    borderColor: colors.surface,
  },
});
