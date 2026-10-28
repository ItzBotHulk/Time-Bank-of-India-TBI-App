import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors, radii, spacing, shadows } from '../theme';
import { fontNames } from '../theme/fonts';
import { useTranslation } from '../i18n';
import { useAppStore } from '../store';
import { UserRole } from '../types';

export type TabKey = 'home' | 'requests' | 'wallet' | 'profile' | 'visits' | 'sos' | 'donate';

export interface NavigationTabBarProps {
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
}

interface TabItemConfig {
  key: TabKey;
  labelKey: string;
  iconOutline: keyof typeof Ionicons.glyphMap;
  iconFilled: keyof typeof Ionicons.glyphMap;
}

export const NavigationTabBar: React.FC<NavigationTabBarProps> = ({
  activeTab,
  onTabChange,
}) => {
  const { t, language } = useTranslation();
  const currentRole = useAppStore((state) => state.currentRole);
  const insets = useSafeAreaInsets();
  const isHindi = language === 'hi';

  const getTabsForRole = (role: UserRole): TabItemConfig[] => {
    switch (role) {
      case 'senior':
        return [
          { key: 'home', labelKey: 'nav.home', iconOutline: 'home-outline', iconFilled: 'home' },
          { key: 'visits', labelKey: 'nav.visits', iconOutline: 'calendar-outline', iconFilled: 'calendar' },
          { key: 'profile', labelKey: 'nav.profile', iconOutline: 'person-outline', iconFilled: 'person' },
        ];
      case 'family':
        return [
          { key: 'home', labelKey: 'nav.home', iconOutline: 'home-outline', iconFilled: 'home' },
          { key: 'visits', labelKey: 'nav.visits', iconOutline: 'calendar-outline', iconFilled: 'calendar' },
          { key: 'donate', labelKey: 'donate.title', iconOutline: 'heart-outline', iconFilled: 'heart' },
          { key: 'profile', labelKey: 'nav.profile', iconOutline: 'person-outline', iconFilled: 'person' },
        ];
      case 'volunteer':
      default:
        return [
          { key: 'home', labelKey: 'nav.home', iconOutline: 'home-outline', iconFilled: 'home' },
          { key: 'requests', labelKey: 'nav.requests', iconOutline: 'list-outline', iconFilled: 'list' },
          { key: 'wallet', labelKey: 'nav.wallet', iconOutline: 'wallet-outline', iconFilled: 'wallet' },
          { key: 'profile', labelKey: 'nav.profile', iconOutline: 'person-outline', iconFilled: 'person' },
        ];
    }
  };

  const tabs = getTabsForRole(currentRole);

  const handleTabPress = (tabKey: TabKey) => {
    if (tabKey === activeTab) return;
    try {
      Haptics.selectionAsync();
    } catch {
      // Haptics fallback
    }
    onTabChange(tabKey);
  };

  return (
    <View
      style={[
        styles.container,
        {
          paddingBottom: Math.max(insets.bottom, 12),
        },
      ]}
    >
      <View style={styles.tabPill}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          const iconName = isActive ? tab.iconFilled : tab.iconOutline;

          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => handleTabPress(tab.key)}
              style={[styles.tabButton, isActive && styles.tabButtonActive]}
              accessible={true}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={t(tab.labelKey)}
              activeOpacity={0.8}
            >
              <Ionicons
                name={iconName}
                size={20}
                color={isActive ? colors.primary : colors.textMuted}
              />
              <Text
                style={[
                  styles.tabLabel,
                  isActive && styles.tabLabelActive,
                  isHindi && styles.hindiTabLabel,
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.15}
              >
                {t(tab.labelKey)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingTop: 6,
    backgroundColor: 'transparent',
    alignItems: 'center',
    pointerEvents: 'box-none',
  },
  tabPill: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 6,
    paddingHorizontal: 8,
    width: '100%',
    maxWidth: 440,
    justifyContent: 'space-around',
    alignItems: 'center',
    ...shadows.card,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 4,
    paddingHorizontal: 4,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    gap: 2,
  },
  tabButtonActive: {
    backgroundColor: colors.primarySubtle,
  },
  tabLabel: {
    fontFamily: fontNames.sansMedium,
    fontSize: 11,
    fontWeight: '500',
    color: colors.textSecondary,
    letterSpacing: 0.1,
  },
  tabLabelActive: {
    fontFamily: fontNames.sansBold,
    color: colors.primary,
    fontWeight: '700',
  },
  hindiTabLabel: {
    fontFamily: fontNames.devanagariMedium,
    fontSize: 11,
  },
});
