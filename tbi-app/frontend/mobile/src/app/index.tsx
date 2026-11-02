import React, { useState, useEffect } from 'react';
import { View, StyleSheet, SafeAreaView, Platform } from 'react-native';
import { colors, spacing } from '../theme';
import { useTranslation } from '../i18n';
import { useAppStore } from '../store';
import {
  Header,
  NavigationTabBar,
  RoleSwitcherModal,
  WelcomeSplashScreen,
  LanguageSelectScreen,
  LoginScreen,
  RegisterScreen,
  RoleSelectionScreen,
  VolunteerHomeScreen,
  SeniorSimpleHomeScreen,
  VisitScreen,
  WalletScreen,
  NearbyRequestsScreen,
  SosScreen,
  NotificationsScreen,
  ProfileSettingsScreen,
  DonateScreen,
  FamilyHomeScreen,
  MapScreen,
  ArrivalScreen,
  VerificationScreen,
  TrustedCircleScreen,
  ImpactScreen,
  VoiceSettingsScreen,
  Toast,
  TabKey,
} from '../components';
import { formatNameDisplay } from '../utils';

type AuthStep = 'welcome' | 'language_select' | 'login' | 'register' | 'role_select' | 'authenticated';

function getUrlParam(key: string): string | null {
  if (typeof window !== 'undefined' && window.location?.search) {
    const params = new URLSearchParams(window.location.search);
    return params.get(key);
  }
  return null;
}

export default function AppEntry() {
  const { t, language } = useTranslation();
  const currentRole = useAppStore((state) => state.currentRole);
  const currentUser = useAppStore((state) => state.currentUser);

  const initialAuth = (getUrlParam('auth') as AuthStep) || 'authenticated';
  const initialScreen = getUrlParam('screen');
  const initialTab = (getUrlParam('tab') as TabKey) || 'home';
  const initialRole = getUrlParam('role');
  const initialLang = getUrlParam('lang');

  const [authStep, setAuthStep] = useState<AuthStep>(initialAuth);
  const [activeTab, setActiveTab] = useState<TabKey>(initialTab);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [activeVisitId, setActiveVisitId] = useState<string | null>(initialScreen === 'visit' ? 'vis-1' : null);
  const [activeMapVisitId, setActiveMapVisitId] = useState<string | null>(initialScreen === 'map' ? 'vis-1' : null);
  const [activeArrivalVisitId, setActiveArrivalVisitId] = useState<string | null>(initialScreen === 'arrival' ? 'vis-1' : null);
  const [showNotifications, setShowNotifications] = useState(initialScreen === 'notifications');
  const [showSos, setShowSos] = useState(initialScreen === 'sos');
  const [isRequestsPushed, setIsRequestsPushed] = useState(false);
  const [isDonatePushed, setIsDonatePushed] = useState(false);
  const [showVerification, setShowVerification] = useState(initialScreen === 'verification');
  const [showTrustedCircle, setShowTrustedCircle] = useState(initialScreen === 'trusted_circle');
  const [showImpact, setShowImpact] = useState(initialScreen === 'impact');
  const [showVoiceSettings, setShowVoiceSettings] = useState(initialScreen === 'voice');
  const [verificationInitialReason, setVerificationInitialReason] = useState<string | undefined>(undefined);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Apply role or language from URL parameters if provided (for QA harness & testing)
  useEffect(() => {
    if (initialRole && (initialRole === 'senior' || initialRole === 'volunteer' || initialRole === 'family')) {
      useAppStore.getState().setCurrentRole(initialRole);
    }
    if (initialLang && (initialLang === 'en' || initialLang === 'hi')) {
      useAppStore.getState().setLanguage(initialLang);
    }
  }, [initialRole, initialLang]);

  const isVisitActive = !!activeVisitId || !!activeMapVisitId || !!activeArrivalVisitId;

  const handleRoleSwitchPress = () => {
    if (isVisitActive) {
      setToastMessage(
        language === 'hi'
          ? 'यात्रा जारी रहने के दौरान भूमिका नहीं बदली जा सकती। कृपया पहले सक्रिय यात्रा को पूरा करें या रद्द करें।'
          : 'Cannot switch roles while a visit is in progress. Please complete or cancel the active visit before switching.'
      );
      return;
    }
    setShowRoleModal(true);
  };

  const handleOpenVerification = (reason?: string) => {
    setVerificationInitialReason(reason);
    setShowVerification(true);
  };

  // 1. Welcome / Intro Splash Flow (Showcase Screen 1)
  if (authStep === 'welcome' || authStep === 'language_select') {
    return (
      <WelcomeSplashScreen
        onContinue={() => setAuthStep('login')}
        onRegister={() => setAuthStep('register')}
      />
    );
  }

  // 2. Login Flow (Showcase Screen 2)
  if (authStep === 'login') {
    return (
      <LoginScreen
        onLoginSuccess={() => setAuthStep('authenticated')}
        onNavigateToRegister={() => setAuthStep('register')}
      />
    );
  }

  // 3. Multi-Step Registration Flow
  if (authStep === 'register') {
    return (
      <RegisterScreen
        onBackToLogin={() => setAuthStep('login')}
        onRegisterSuccess={() => setAuthStep('authenticated')}
      />
    );
  }

  // 4. Role Selection Flow (Showcase Screen 3)
  if (authStep === 'role_select') {
    return (
      <RoleSelectionScreen
        onContinue={() => setAuthStep('authenticated')}
        onBack={() => setAuthStep('login')}
      />
    );
  }

  // Render content based on active role and tab
  const renderTabContent = () => {
    // 1. Overlay screens (Verification, Notifications & SOS)
    if (showVerification) {
      return (
        <VerificationScreen
          initialReason={verificationInitialReason}
          onBack={() => {
            setShowVerification(false);
            setVerificationInitialReason(undefined);
          }}
          onSuccess={() => {
            setShowVerification(false);
            setVerificationInitialReason(undefined);
          }}
          onSkip={() => {
            setShowVerification(false);
            setVerificationInitialReason(undefined);
          }}
        />
      );
    }

    if (showTrustedCircle) {
      return (
        <TrustedCircleScreen
          onBack={() => setShowTrustedCircle(false)}
        />
      );
    }

    if (showImpact) {
      return (
        <ImpactScreen
          onBack={() => setShowImpact(false)}
        />
      );
    }

    if (showVoiceSettings) {
      return (
        <VoiceSettingsScreen
          onBack={() => setShowVoiceSettings(false)}
        />
      );
    }

    if (showNotifications) {
      return (
        <NotificationsScreen
          onBack={() => setShowNotifications(false)}
          onOpenVerification={handleOpenVerification}
        />
      );
    }

    if (showSos || activeTab === 'sos') {
      return (
        <SosScreen
          onBack={() => {
            setShowSos(false);
            setActiveTab('home');
          }}
        />
      );
    }

    // 2. Map Screen (Stage 8C-2 Navigation Route)
    if (activeMapVisitId) {
      return (
        <MapScreen
          visitId={activeMapVisitId}
          onArrived={(arrivedVisit) => {
            setActiveMapVisitId(null);
            setActiveArrivalVisitId(arrivedVisit.id);
          }}
          onCancelComplete={() => {
            setActiveMapVisitId(null);
            setActiveTab('home');
          }}
          onBack={() => setActiveMapVisitId(null)}
        />
      );
    }

    // 3. Arrival & OTP Verification Screen (Stage 8C-3)
    if (activeArrivalVisitId) {
      return (
        <ArrivalScreen
          visitId={activeArrivalVisitId}
          onVerified={(verifiedVisit) => {
            setActiveArrivalVisitId(null);
            setActiveVisitId(verifiedVisit.id);
          }}
          onBack={() => {
            const currentId = activeArrivalVisitId;
            setActiveArrivalVisitId(null);
            setActiveMapVisitId(currentId);
          }}
        />
      );
    }

    // 4. Active in-progress or upcoming visit (Figma Screen 3)
    if (activeVisitId) {
      return (
        <VisitScreen
          visitId={activeVisitId}
          onCheckoutComplete={() => {
            setActiveVisitId(null);
            setActiveTab('wallet');
          }}
          onBack={() => setActiveVisitId(null)}
          onOpenSos={() => setShowSos(true)}
          onCancelComplete={() => {
            setActiveVisitId(null);
            setActiveTab('home');
          }}
        />
      );
    }

    // 5. Tab-based screens across roles
    if (activeTab === 'profile') {
      return (
        <ProfileSettingsScreen
          onLogout={() => {
            setAuthStep('welcome');
          }}
          onOpenRoleModal={() => setShowRoleModal(true)}
          onOpenVerification={handleOpenVerification}
          onOpenTrustedCircle={() => setShowTrustedCircle(true)}
          onOpenImpact={() => setShowImpact(true)}
          onOpenVoiceSettings={() => setShowVoiceSettings(true)}
        />
      );
    }

    if (activeTab === 'donate') {
      return (
        <DonateScreen
          onBack={
            isDonatePushed
              ? () => {
                  setIsDonatePushed(false);
                  setActiveTab('home');
                }
              : undefined
          }
        />
      );
    }

    // 6. Senior Simple Mode (Figma Screen 2)
    if (currentRole === 'senior') {
      if (activeTab === 'visits') {
        return (
          <VisitScreen
            visitId="vis-1"
            onCheckoutComplete={() => setActiveTab('home')}
            onBack={() => setActiveTab('home')}
            onOpenSos={() => setShowSos(true)}
            onCancelComplete={() => setActiveTab('home')}
          />
        );
      }
      return (
        <SeniorSimpleHomeScreen
          onRequestSentSuccess={() => {
            // Handled via toast in screen
          }}
          onOpenVerification={handleOpenVerification}
        />
      );
    }

    // 7. Faraway Family Member View
    if (currentRole === 'family') {
      if (activeTab === 'visits') {
        return (
          <VisitScreen
            visitId="vis-1"
            onCheckoutComplete={() => setActiveTab('home')}
            onBack={() => setActiveTab('home')}
            onOpenSos={() => setShowSos(true)}
            onCancelComplete={() => setActiveTab('home')}
          />
        );
      }
      return (
        <FamilyHomeScreen
          onNavigateToDonate={() => {
            setIsDonatePushed(true);
            setActiveTab('donate');
          }}
          onNavigateToVisit={(id) => setActiveVisitId(id || 'vis-1')}
          onRequestHelpForParent={() => {
            useAppStore.getState().setCurrentRole('senior');
          }}
        />
      );
    }

    // 8. Volunteer Views
    switch (activeTab) {
      case 'wallet':
        // Figma Screen 4: Time credit wallet
        return <WalletScreen onOpenImpact={() => setShowImpact(true)} />;

      case 'requests':
        // Figma Screen 9: Full nearby requests list
        return (
          <NearbyRequestsScreen
            onNavigateToMap={(id) => {
              setActiveMapVisitId(id || 'vis-1');
            }}
            onNavigateToVisit={(id) => {
              setActiveVisitId(id || 'vis-1');
            }}
            onOpenVerification={handleOpenVerification}
            onBack={
              isRequestsPushed
                ? () => {
                    setIsRequestsPushed(false);
                    setActiveTab('home');
                  }
                : undefined
            }
          />
        );

      case 'visits':
        return (
          <VisitScreen
            visitId="vis-1"
            onCheckoutComplete={() => {
              setActiveVisitId(null);
              setActiveTab('wallet');
            }}
            onBack={() => setActiveTab('home')}
            onOpenSos={() => setShowSos(true)}
            onCancelComplete={() => setActiveTab('home')}
          />
        );

      case 'home':
      default:
        // Figma Screens 1 & 6: Volunteer Home
        return (
          <VolunteerHomeScreen
            onNavigateToVisit={(id) => setActiveVisitId(id || 'vis-1')}
            onNavigateToMap={(id) => setActiveMapVisitId(id || 'vis-1')}
            onNavigateToArrival={(id) => setActiveArrivalVisitId(id || 'vis-1')}
            onNavigateToWallet={() => setActiveTab('wallet')}
            onNavigateToRequests={() => {
              setIsRequestsPushed(true);
              setActiveTab('requests');
            }}
            onOpenVerification={handleOpenVerification}
            onNavigateToAskHelp={() => {
              // Quick demo helper to showcase Senior Simple Mode
              useAppStore.getState().setCurrentRole('senior');
            }}
          />
        );
    }
  };

  const isHeaderHidden =
    showVerification ||
    showTrustedCircle ||
    showImpact ||
    showVoiceSettings ||
    showNotifications ||
    showSos ||
    !!activeVisitId ||
    !!activeMapVisitId ||
    !!activeArrivalVisitId ||
    isRequestsPushed ||
    isDonatePushed;

  const isTabBarHidden =
    showVerification ||
    showTrustedCircle ||
    showImpact ||
    showVoiceSettings ||
    showNotifications ||
    showSos ||
    !!activeVisitId ||
    !!activeArrivalVisitId;

  return (
    <View style={styles.safeArea}>
      {/* Screen Header with quick role switcher, language pill, SOS badge, & Notifications (Shown on root tab screens ONLY) */}
      {!isHeaderHidden && (
        <Header
          greeting={t('home.namaste')}
          name={
            formatNameDisplay(
              currentRole === 'senior'
                ? 'Asha Devi'
                : currentRole === 'family'
                ? 'Vikram Sharma'
                : currentUser?.name || 'Riya Sharma',
              language
            )
          }
          subtitle={
            currentRole === 'senior'
              ? language === 'hi'
                ? 'वरिष्ठ नागरिक (सरल मोड)'
                : 'Senior Citizen (Simple Mode)'
              : currentRole === 'family'
              ? language === 'hi'
                ? 'परिवार सदस्य देखभाल'
                : 'Family Member Care'
              : language === 'hi'
              ? 'सत्यापित स्वयंसेवक • जयपुर'
              : 'Verified Volunteer • Jaipur'
          }
          onRoleSwitchPress={handleRoleSwitchPress}
          onAvatarPress={handleRoleSwitchPress}
          onNotificationPress={() => setShowNotifications(true)}
        />
      )}

      {/* Main Active Screen */}
      <View style={styles.content}>{renderTabContent()}</View>

      {/* Role-Based Bottom Navigation Bar */}
      {!isTabBarHidden && (
        <NavigationTabBar
          activeTab={activeTab}
          onTabChange={(tab) => {
            setActiveVisitId(null);
            setActiveMapVisitId(null);
            setShowNotifications(false);
            setShowSos(false);
            setIsRequestsPushed(false);
            setIsDonatePushed(false);
            setActiveTab(tab);
          }}
        />
      )}

      {/* Modal for Switching Demo Roles */}
      <RoleSwitcherModal
        visible={showRoleModal}
        onClose={() => setShowRoleModal(false)}
        onRoleChanged={() => {
          setActiveVisitId(null);
          setShowNotifications(false);
          setShowSos(false);
          setIsRequestsPushed(false);
          setIsDonatePushed(false);
          setActiveTab('home');
        }}
      />

      {/* Toast notifications */}
      {toastMessage && (
        <Toast
          message={toastMessage}
          onHide={() => setToastMessage(null)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
  },
});
