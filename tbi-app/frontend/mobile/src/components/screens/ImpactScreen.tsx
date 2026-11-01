import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Share,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radii, spacing, typography, scaleFontSize } from '../../theme';
import { fontNames } from '../../theme/fonts';
import { useTranslation } from '../../i18n';
import { useAppStore } from '../../store';
import {
  UserImpactStats,
  EarnedBadge,
  NextBadge,
  VolunteerCertificate,
  VolunteerCertificateStatusResponse,
  CertificateRequest,
  ThankYouNote,
} from '../../types';
import { tbiApi } from '../../services/tbiApi';
import { BADGE_DEFINITIONS } from '../../constants/badges';

import { ScreenHeader } from '../ScreenHeader';
import { Card } from '../Card';
import { Button } from '../Button';
import { Badge } from '../Badge';
import { Toast } from '../Toast';
import { EmptyState } from '../EmptyState';
import { TbiLogo } from '../TbiLogo';
import { BottomSheet } from '../BottomSheet';

export interface ImpactScreenProps {
  onBack: () => void;
  overrideUserId?: string; // Optional prop to test different volunteers (e.g. 'u-vol-new')
}

export const ImpactScreen: React.FC<ImpactScreenProps> = ({ onBack, overrideUserId }) => {
  const insets = useSafeAreaInsets();
  const { t, language } = useTranslation();
  const textScale = useAppStore((state) => state.textScale);
  const currentUser = useAppStore((state) => state.currentUser);

  const [testUserOverride, setTestUserOverride] = useState<string | null>(overrideUserId || null);
  const activeUserId = testUserOverride || currentUser?.id || 'u-vol-1';
  const isHindi = language === 'hi';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<UserImpactStats | null>(null);
  const [badges, setBadges] = useState<{ earned: EarnedBadge[]; next: NextBadge | null }>({
    earned: [],
    next: null,
  });
  const [certStatus, setCertStatus] = useState<VolunteerCertificateStatusResponse | null>(null);
  const [certificate, setCertificate] = useState<VolunteerCertificate | null>(null);
  const [thankYouNotes, setThankYouNotes] = useState<ThankYouNote[]>([]);

  // Modals & UI states
  const [showShareModal, setShowShareModal] = useState(false);
  const [showCertModal, setShowCertModal] = useState(false);
  const [showRequestSheet, setShowRequestSheet] = useState(false);
  const [requestSubmitting, setRequestSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [sharingLoading, setSharingLoading] = useState(false);
  const [pdfGenerating, setPdfGenerating] = useState(false);

  const loadImpactData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [impactRes, badgeRes, certStatusRes, notesRes] = await Promise.all([
        tbiApi.getImpact(activeUserId),
        tbiApi.getBadges(activeUserId),
        tbiApi.getCertificateStatus(activeUserId),
        tbiApi.getThankYouNotes(activeUserId),
      ]);

      setStats(impactRes);
      setBadges(badgeRes);
      setCertStatus(certStatusRes);
      setCertificate(certStatusRes.certificate || null);
      setThankYouNotes(notesRes || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load impact information.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadImpactData();
  }, [activeUserId]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  const handleHideNote = async (noteId: string) => {
    try {
      await tbiApi.hideThankYouNote(noteId, activeUserId);
      setThankYouNotes((prev) => prev.filter((n) => n.id !== noteId));
      showToast(isHindi ? 'संदेश छिपा दिया गया' : 'Note hidden from your impact view');
    } catch {
      showToast(isHindi ? 'संदेश छिपाने में त्रुटि हुई' : 'Could not hide note');
    }
  };

  const handleConfirmCertificateRequest = async () => {
    if (requestSubmitting) return;
    try {
      try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch {}

      setRequestSubmitting(true);
      await tbiApi.requestCertificate(activeUserId);
      showToast(t('impact.requestSubmittedToast'));
      setShowRequestSheet(false);
      await loadImpactData();
    } catch (err: any) {
      showToast(err?.message || 'Could not submit certificate request.');
    } finally {
      setRequestSubmitting(false);
    }
  };

  // Helper to extract first name only (Privacy by Design)
  const getFirstName = (fullName?: string): string => {
    if (!fullName) return isHindi ? 'स्वयंसेवक' : 'Volunteer';
    return fullName.trim().split(' ')[0];
  };

  const volunteerFirstName = getFirstName(currentUser?.name || certificate?.volunteerName);

  // -------------------------------------------------------------
  // HTML Generator for A4 Printable Certificate (English & Hindi)
  // -------------------------------------------------------------
  const generateCertificateHtml = (cert: VolunteerCertificate): string => {
    const isHi = language === 'hi';
    const title = isHi ? 'सेवा प्रमाणपत्र' : 'Certificate of Service';
    const subtitle = isHi
      ? 'स्वैच्छिक बुजुर्ग देखभाल और सामुदायिक सेवा की मान्यता'
      : 'Recognition of Voluntary Elder Care & Community Service';
    const certifiesText = isHi ? 'यह प्रमाणित किया जाता है कि' : 'This certifies that';
    const bodyText = isHi
      ? `ने टाइमबैंक इंडिया के माध्यम से वरिष्ठ नागरिकों को <strong>${cert.hours} सत्यापित सेवा घंटे</strong> का बहुमूल्य समय और आत्मीय सहायता प्रदान की है।`
      : `has generously contributed <strong>${cert.hours} verified service hours</strong> of compassionate assistance to senior citizens through Timebank India.`;
    const periodLabel = isHi ? 'सेवा अवधि' : 'Service Period';
    const unitLabel = isHi ? 'स्थानीय इकाई' : 'Local Unit';
    const dateLabel = isHi ? 'जारी करने की तारीख' : 'Issue Date';
    const certNumLabel = isHi ? 'प्रमाणपत्र संख्या' : 'Certificate Number';
    const signatoryPlaceholder = cert.signatoryPlaceholder;
    const disclaimer = cert.disclaimer;

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <title>${title}</title>
        <style>
          @page {
            size: A4 portrait;
            margin: 20mm;
          }
          body {
            font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
            background: #FFFFFF;
            color: #1A1A1A;
            margin: 0;
            padding: 24px;
            box-sizing: border-box;
          }
          .cert-container {
            border: 8px double #0D5C3A;
            padding: 36px 28px;
            text-align: center;
            border-radius: 12px;
            background: #FAFAF9;
            min-height: 900px;
            box-sizing: border-box;
            position: relative;
          }
          .inner-border {
            border: 1px solid #D97706;
            padding: 24px 20px;
            border-radius: 8px;
          }
          .badge-banner {
            display: inline-block;
            background: #E8F5EF;
            color: #0D5C3A;
            font-size: 13px;
            font-weight: 700;
            padding: 4px 14px;
            border-radius: 999px;
            letter-spacing: 1px;
            text-transform: uppercase;
            margin-bottom: 12px;
          }
          h1 {
            color: #0D5C3A;
            font-size: 32px;
            margin: 6px 0 10px 0;
            letter-spacing: 0.5px;
          }
          .subtitle {
            color: #4B5563;
            font-size: 14px;
            margin: 0 0 28px 0;
            font-style: italic;
          }
          .certifies {
            color: #6B7280;
            font-size: 15px;
            margin-bottom: 8px;
          }
          .recipient-name {
            font-size: 30px;
            font-weight: 800;
            color: #0F172A;
            border-bottom: 2px solid #D97706;
            display: inline-block;
            padding: 4px 28px;
            margin-bottom: 20px;
          }
          .body-text {
            font-size: 16px;
            line-height: 1.6;
            color: #374151;
            max-width: 620px;
            margin: 0 auto 32px auto;
          }
          .details-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 16px;
            background: #FFFFFF;
            border: 1px solid #E5E7EB;
            border-radius: 8px;
            padding: 16px;
            max-width: 580px;
            margin: 0 auto 36px auto;
            text-align: left;
          }
          .detail-item {
            font-size: 13px;
          }
          .detail-label {
            color: #6B7280;
            margin-bottom: 2px;
          }
          .detail-value {
            font-weight: 700;
            color: #111827;
          }
          .sign-area {
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
            margin-top: 48px;
            padding: 0 20px;
          }
          .seal-col {
            text-align: center;
          }
          .seal-box {
            width: 80px;
            height: 80px;
            border-radius: 50%;
            border: 2px dashed #0D5C3A;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #0D5C3A;
            font-size: 10px;
            font-weight: 700;
            margin: 0 auto 6px auto;
          }
          .sign-col {
            text-align: center;
            width: 240px;
          }
          .sign-line {
            border-top: 1px solid #4B5563;
            padding-top: 6px;
            font-size: 12px;
            color: #374151;
            font-weight: 600;
          }
          .sign-placeholder {
            font-size: 11px;
            color: #9CA3AF;
            font-style: italic;
            margin-bottom: 8px;
          }
          .disclaimer {
            margin-top: 36px;
            font-size: 11px;
            color: #9CA3AF;
            font-style: italic;
          }
        </style>
      </head>
      <body>
        <div class="cert-container">
          <div class="inner-border">
            <div class="badge-banner">TIMEBANK INDIA (TBI)</div>
            <h1>${title}</h1>
            <div class="subtitle">${subtitle}</div>

            <div class="certifies">${certifiesText}</div>
            <div class="recipient-name">${cert.volunteerName}</div>

            <div class="body-text">${bodyText}</div>

            <div class="details-grid">
              <div class="detail-item">
                <div class="detail-label">${periodLabel}</div>
                <div class="detail-value">${cert.period}</div>
              </div>
              <div class="detail-item">
                <div class="detail-label">${unitLabel}</div>
                <div class="detail-value">${cert.unit}</div>
              </div>
              <div class="detail-item">
                <div class="detail-label">${dateLabel}</div>
                <div class="detail-value">${cert.issueDate}</div>
              </div>
              <div class="detail-item">
                <div class="detail-label">${certNumLabel}</div>
                <div class="detail-value">${cert.certificateNumber}</div>
              </div>
            </div>

            <div class="sign-area">
              <div class="seal-col">
                <div class="seal-box">TBI<br/>OFFICIAL<br/>SEAL</div>
                <div style="font-size: 11px; color: #4B5563; font-weight: 600;">Time Bank of India</div>
              </div>

              <div class="sign-col">
                <div class="sign-placeholder">${signatoryPlaceholder}</div>
                <div class="sign-line">Timebank India Trust (REGD)</div>
              </div>
            </div>

            <div class="disclaimer">${disclaimer}</div>
          </div>
        </div>
      </body>
      </html>
    `;
  };

  // -------------------------------------------------------------
  // HTML Generator for Clean Shareable Impact Card (Expo Go native)
  // -------------------------------------------------------------
  const generateImpactCardHtml = (): string => {
    const isHi = language === 'hi';
    const tag = isHi ? 'देखभाल के साथ दिया गया समय' : 'Time given with care';
    const hoursLabel = isHi ? 'कुल घंटे' : 'Total Hours';
    const visitsLabel = isHi ? 'पूर्ण मुलाकातें' : 'Visits Completed';
    const peopleLabel = isHi ? 'मदद किए गए लोग' : 'People Helped';
    const footerSub = isHi ? 'वरिष्ठ नागरिक देखभाल एवं समुदाय' : 'Dignity & Care for Community Elders';
    const sampleNotice = isHi ? 'नमूना डेटा • टाइमबैंक इंडिया प्रोटोटाइप' : 'Sample data • Timebank India prototype';

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <style>
          * { box-sizing: border-box; }
          body {
            margin: 0;
            padding: 30px;
            background-color: #FAF7F2;
            display: flex;
            align-items: center;
            justify-content: center;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
          }
          .card {
            width: 480px;
            background: #FFFFFF;
            border-radius: 20px;
            border: 2px solid #E8DFD5;
            padding: 32px;
            box-shadow: 0 8px 24px rgba(13, 92, 58, 0.08);
          }
          .header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            border-bottom: 1px solid #F0EAE1;
            padding-bottom: 16px;
            margin-bottom: 24px;
          }
          .brand {
            font-size: 16px;
            font-weight: 800;
            letter-spacing: 1px;
            color: #0D5C3A;
          }
          .badge {
            background: #FDF3E7;
            color: #B45309;
            font-size: 11px;
            font-weight: 700;
            padding: 4px 10px;
            border-radius: 12px;
          }
          .hero {
            text-align: center;
            margin-bottom: 28px;
          }
          .name {
            font-size: 32px;
            font-weight: 800;
            color: #1F2937;
            margin-bottom: 6px;
          }
          .tagline {
            font-size: 16px;
            font-style: italic;
            color: #0D5C3A;
            font-weight: 600;
          }
          .metrics {
            display: flex;
            background: #FAF7F2;
            border-radius: 16px;
            padding: 20px 10px;
            margin-bottom: 24px;
            text-align: center;
          }
          .metric {
            flex: 1;
          }
          .metric-val {
            font-size: 28px;
            font-weight: 800;
            color: #0D5C3A;
          }
          .metric-lbl {
            font-size: 12px;
            color: #6B7280;
            font-weight: 600;
            margin-top: 4px;
          }
          .divider {
            width: 1px;
            background: #E5E7EB;
          }
          .footer {
            text-align: center;
            font-size: 12px;
            color: #6B7280;
            border-top: 1px solid #F0EAE1;
            padding-top: 16px;
          }
          .sample-note {
            font-size: 10px;
            color: #9CA3AF;
            margin-top: 4px;
          }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="header">
            <div class="brand">TIMEBANK INDIA</div>
            <div class="badge">${isHi ? 'नमूना कार्ड' : 'SAMPLE CARD'}</div>
          </div>
          <div class="hero">
            <div class="name">${volunteerFirstName}</div>
            <div class="tagline">"${tag}"</div>
          </div>
          <div class="metrics">
            <div class="metric">
              <div class="metric-val">${stats?.totalHours || 0}</div>
              <div class="metric-lbl">${hoursLabel}</div>
            </div>
            <div class="divider"></div>
            <div class="metric">
              <div class="metric-val">${stats?.visitCount || 0}</div>
              <div class="metric-lbl">${visitsLabel}</div>
            </div>
            <div class="divider"></div>
            <div class="metric">
              <div class="metric-val">${stats?.distinctSeniorsHelped || 0}</div>
              <div class="metric-lbl">${peopleLabel}</div>
            </div>
          </div>
          <div class="footer">
            <div>${footerSub}</div>
            <div class="sample-note">${sampleNotice}</div>
          </div>
        </div>
      </body>
      </html>
    `;
  };

  // -------------------------------------------------------------
  // Share Impact Card via expo-print + expo-sharing (Expo Go compatible)
  // -------------------------------------------------------------
  const handleShareCard = async () => {
    try {
      try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch {}

      setSharingLoading(true);

      const html = generateImpactCardHtml();
      const { uri } = await Print.printToFileAsync({
        html,
        base64: false,
      });

      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(uri, {
          UTI: '.pdf',
          mimeType: 'application/pdf',
          dialogTitle: isHindi ? 'मेरा प्रभाव साझा करें' : 'Share My TBI Impact',
        });
        showToast(t('impact.cardSharedSuccess'));
      } else {
        await Share.share({
          message: `${volunteerFirstName} has volunteered ${stats?.totalHours || 0} hours with Timebank India to support senior citizens! Time given with care.`,
          title: 'TBI Impact',
        });
      }
    } catch (err: any) {
      if (err?.message !== 'User did not share') {
        try {
          await Share.share({
            message: `${volunteerFirstName} has volunteered ${stats?.totalHours || 0} hours with Timebank India to support senior citizens! Time given with care.`,
            title: 'TBI Impact',
          });
        } catch {}
      }
    } finally {
      setSharingLoading(false);
      setShowShareModal(false);
    }
  };

  // -------------------------------------------------------------
  // Generate & Print/Share PDF Certificate via expo-print + expo-sharing
  // -------------------------------------------------------------
  const handleSaveCertificatePdf = async () => {
    if (!certificate || !certificate.isEligible) return;

    try {
      try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch {}

      setPdfGenerating(true);
      const html = generateCertificateHtml(certificate);

      // Generate PDF file using expo-print
      const { uri } = await Print.printToFileAsync({
        html,
        base64: false,
      });

      // Share or save via expo-sharing
      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(uri, {
          UTI: '.pdf',
          mimeType: 'application/pdf',
          dialogTitle: isHindi ? 'सेवा प्रमाणपत्र सहेजें / साझा करें' : 'Save or Share Certificate',
        });
        showToast(t('impact.certGeneratedSuccess'));
      } else {
        // Direct print fallback
        await Print.printAsync({ html });
      }
    } catch (err: any) {
      showToast(err?.message || 'Could not generate certificate PDF.');
    } finally {
      setPdfGenerating(false);
    }
  };

  // -------------------------------------------------------------
  // Helper for Badge Icon
  // -------------------------------------------------------------
  const getBadgeIcon = (id: string): any => {
    switch (id) {
      case 'badge-first-visit':
        return 'footsteps-outline';
      case 'badge-bronze-10h':
        return 'ribbon-outline';
      case 'badge-silver-25h':
        return 'shield-checkmark-outline';
      case 'badge-gold-50h':
        return 'trophy-outline';
      default:
        return 'sparkles-outline';
    }
  };

  // =============================================================
  // RENDER: Loading & Error States
  // =============================================================
  if (loading) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <ScreenHeader title={t('impact.title')} onBack={onBack} />
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
            {isHindi ? 'प्रभाव डेटा लोड हो रहा है...' : 'Loading impact stats...'}
          </Text>
        </View>
      </View>
    );
  }

  if (error || !stats) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <ScreenHeader title={t('impact.title')} onBack={onBack} />
        <View style={styles.centerBox}>
          <Ionicons name="alert-circle-outline" size={48} color={colors.danger} />
          <Text style={styles.errorText}>{error || 'Unable to load impact data'}</Text>
          <Button title={isHindi ? 'पुनः प्रयास करें' : 'Retry'} onPress={loadImpactData} variant="outline" style={{ marginTop: spacing.md }} />
        </View>
      </View>
    );
  }

  const isEligibleForCert = certificate?.isEligible || (stats.totalHours >= 10);
  const isBrandNewVolunteer = stats.visitCount === 0 && stats.totalHours === 0;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScreenHeader
        title={t('impact.title')}
        subtitle={t('impact.subtitle')}
        onBack={onBack}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + spacing.xl * 2 },
        ]}
        showsVerticalScrollIndicator={false}>

        {/* Persona Switcher for Quick Verification of All 5 States */}
        <View style={styles.personaBar}>
          <Text style={[styles.personaBarLabel, { fontSize: scaleFontSize(typography.sizes.caption, textScale) }]}>
            {isHindi ? 'परीक्षण स्वयंसेवक चुनें:' : 'Test as volunteer:'}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.personaScroll}>
            {[
              { id: 'u-vol-1', label: 'Riya (Eligible)' },
              { id: 'u-vol-2', label: 'Amit (Requested)' },
              { id: 'u-vol-nisha', label: 'Nisha (Approved)' },
              { id: 'u-vol-karan', label: 'Karan (Rejected)' },
              { id: 'u-vol-new', label: 'Kavita (New)' },
            ].map((persona) => {
              const isSelected = activeUserId === persona.id;
              return (
                <TouchableOpacity
                  key={persona.id}
                  onPress={() => setTestUserOverride(persona.id)}
                  style={[styles.personaChip, isSelected && styles.personaChipActive]}
                  accessibilityRole="button"
                  accessibilityLabel={`Switch to ${persona.label}`}>
                  <Text style={[styles.personaChipText, isSelected && styles.personaChipTextActive]}>
                    {persona.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* =======================================================
            1. HERO IMPACT STATS (Derived from visits and ledger)
            ======================================================= */}
        <Card style={styles.heroCard}>
          <View style={styles.heroHeaderRow}>
            <View>
              <Text style={[styles.heroGreeting, { fontSize: scaleFontSize(typography.sizes.titleSm, textScale) }]}>
                {volunteerFirstName}
              </Text>
              <Text style={[styles.heroSub, { fontSize: scaleFontSize(typography.sizes.caption, textScale) }]}>
                {isHindi ? 'सक्रिय स्वयंसेवी सेवा' : 'Active Community Volunteer'}
              </Text>
            </View>
            <TbiLogo size={36} variant="mark" />
          </View>

          {/* 4 Primary KPI Grid */}
          <View style={styles.kpiGrid}>
            {/* Total Hours */}
            <View style={styles.kpiBox}>
              <View style={styles.kpiIconWrap}>
                <Ionicons name="time" size={20} color={colors.primary} />
              </View>
              <Text style={[styles.kpiValue, { fontSize: scaleFontSize(26, textScale) }]}>
                {stats.totalHours}
                <Text style={styles.kpiUnit}> {t('impact.hoursLabel')}</Text>
              </Text>
              <Text style={[styles.kpiLabel, { fontSize: scaleFontSize(typography.sizes.caption, textScale) }]}>
                {t('impact.totalHours')}
              </Text>
            </View>

            {/* Visits Completed */}
            <View style={styles.kpiBox}>
              <View style={styles.kpiIconWrap}>
                <Ionicons name="heart" size={20} color={colors.danger} />
              </View>
              <Text style={[styles.kpiValue, { fontSize: scaleFontSize(26, textScale) }]}>
                {stats.visitCount}
              </Text>
              <Text style={[styles.kpiLabel, { fontSize: scaleFontSize(typography.sizes.caption, textScale) }]}>
                {t('impact.visitsCompleted')}
              </Text>
            </View>

            {/* People Helped (Never names or locations) */}
            <View style={styles.kpiBox}>
              <View style={styles.kpiIconWrap}>
                <Ionicons name="people" size={20} color={colors.accent} />
              </View>
              <Text style={[styles.kpiValue, { fontSize: scaleFontSize(26, textScale) }]}>
                {stats.distinctSeniorsHelped}
              </Text>
              <Text style={[styles.kpiLabel, { fontSize: scaleFontSize(typography.sizes.caption, textScale) }]}>
                {t('impact.peopleHelped')}
              </Text>
            </View>

            {/* Months Active */}
            <View style={styles.kpiBox}>
              <View style={styles.kpiIconWrap}>
                <Ionicons name="calendar" size={20} color={colors.info} />
              </View>
              <Text style={[styles.kpiValue, { fontSize: scaleFontSize(26, textScale) }]}>
                {stats.monthsActive}
              </Text>
              <Text style={[styles.kpiLabel, { fontSize: scaleFontSize(typography.sizes.caption, textScale) }]}>
                {t('impact.monthsActive')}
              </Text>
            </View>
          </View>
        </Card>

        {/* Empty state notice for brand new volunteers */}
        {isBrandNewVolunteer && (
          <Card style={styles.emptyNoticeCard}>
            <EmptyState
              title={t('impact.emptyTitle')}
              description={t('impact.emptySubtitle')}
              icon="sparkles-outline"
            />
          </Card>
        )}

        {/* =======================================================
            2. MILESTONE BADGES (Milestones only, no rankings)
            ======================================================= */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { fontSize: scaleFontSize(typography.sizes.titleSm, textScale) }]}>
            {t('impact.badgesTitle')}
          </Text>
          <Text style={[styles.sectionSubtitle, { fontSize: scaleFontSize(typography.sizes.caption, textScale) }]}>
            {t('impact.badgesSubtitle')}
          </Text>
        </View>

        {/* Next Milestone Card */}
        {badges.next && (
          <Card style={styles.nextMilestoneCard}>
            <View style={styles.nextBadgeHeader}>
              <View style={styles.nextBadgeIconWrap}>
                <Ionicons name={getBadgeIcon(badges.next.id)} size={22} color={colors.accent} />
              </View>
              <View style={{ flex: 1, marginLeft: spacing.sm }}>
                <View style={styles.badgeRow}>
                  <Text style={[styles.nextBadgeTitle, { fontSize: scaleFontSize(typography.sizes.body, textScale) }]}>
                    {isHindi ? badges.next.nameHi : badges.next.name}
                  </Text>
                  <Badge
                    label={t('impact.hoursToGo', { count: badges.next.hoursRemaining })}
                    variant="warning"
                    showDot={false}
                  />
                </View>
                <Text style={[styles.nextBadgeDesc, { fontSize: scaleFontSize(typography.sizes.caption, textScale) }]}>
                  {badges.next.description}
                </Text>
              </View>
            </View>

            {/* Progress Bar */}
            <View style={styles.progressContainer}>
              <View style={styles.progressTrack}>
                <View style={[styles.progressBar, { width: `${badges.next.progressPercent}%` }]} />
              </View>
              <Text style={styles.progressText}>{badges.next.progressPercent}%</Text>
            </View>

            <Text style={styles.tbiConfirmNote}>
              *{badges.next.tbiNotice}: {t('impact.tbiNotice')}
            </Text>
          </Card>
        )}

        {/* Badges Grid */}
        <View style={styles.badgesGrid}>
          {BADGE_DEFINITIONS.map((def) => {
            const earnedRecord = badges.earned.find((e) => e.id === def.id);
            const isEarned = !!earnedRecord;
            const hoursRemaining = Math.max(0, def.thresholdHours - stats.totalHours);

            return (
              <Card
                key={def.id}
                style={(StyleSheet.flatten([
                  styles.badgeCard,
                  isEarned ? styles.badgeCardEarned : styles.badgeCardLocked,
                ]) || {}) as any}>
                <View style={[styles.badgeIconCircle, isEarned ? styles.badgeIconEarned : styles.badgeIconLocked]}>
                  <Ionicons
                    name={isEarned ? getBadgeIcon(def.id) : 'lock-closed'}
                    size={24}
                    color={isEarned ? colors.primary : colors.textMuted}
                  />
                </View>

                <Text
                  numberOfLines={1}
                  style={[
                    styles.badgeName,
                    isEarned ? styles.badgeNameEarned : styles.badgeNameLocked,
                    { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) },
                  ]}>
                  {isHindi ? def.nameHi : def.name}
                </Text>

                <View style={{ marginTop: spacing.xs }}>
                  {isEarned ? (
                    <Badge label={t('impact.earnedBadge')} variant="success" showDot={true} />
                  ) : (
                    <Badge
                      label={def.thresholdHours > 0 ? t('impact.hoursToGo', { count: hoursRemaining }) : t('impact.lockedBadge')}
                      variant="neutral"
                      showDot={false}
                    />
                  )}
                </View>
              </Card>
            );
          })}
        </View>

        {/* =======================================================
            3. CERTIFICATE OF SERVICE (Claim & Status Workflow)
            ======================================================= */}
        <Card style={styles.certCard}>
          <View style={styles.certCardHeader}>
            <View style={styles.certCardIconWrap}>
              <Ionicons name="ribbon-outline" size={24} color={colors.primary} />
            </View>
            <View style={styles.certCardTitleCol}>
              <Text style={[styles.certCardTitle, { fontSize: scaleFontSize(typography.sizes.body, textScale) }]}>
                {t('impact.certTitle')}
              </Text>
              <Text style={styles.certCardSubtitle}>
                {t('impact.certSubtitle')}
              </Text>
            </View>
          </View>

          {/* Dynamic State View */}
          {certStatus?.state === 'approved' && (
            <View style={styles.certStateBox}>
              <View style={styles.certStatusRow}>
                <Badge label={t('impact.statusApproved')} variant="success" showDot={true} />
                <Text style={styles.certNumText}>
                  {certificate?.certificateNumber || 'TBI-CERT-2026-0001'}
                </Text>
              </View>
              <Text style={styles.certStateDesc}>
                {t('impact.statusApprovedMsg', { number: certificate?.certificateNumber || 'TBI-CERT-2026-0001' })}
              </Text>
              <View style={styles.certSnapshotRow}>
                <Text style={styles.certSnapshotText}>
                  {certificate?.hours || stats.totalHours} {t('impact.hoursLabel')} • {certificate?.period || '2026'} • {certificate?.unit || 'Jaipur Central Unit'}
                </Text>
              </View>
              <Button
                title={pdfGenerating ? (isHindi ? 'PDF तैयार हो रहा है...' : 'Generating PDF...') : t('impact.downloadCertificate')}
                onPress={() => setShowCertModal(true)}
                variant="primary"
                loading={pdfGenerating}
                style={{ marginTop: spacing.md }}
              />
            </View>
          )}

          {certStatus?.state === 'requested' && (
            <View style={styles.certStateBox}>
              <View style={styles.certStatusRow}>
                <Badge label={t('impact.statusUnderReview')} variant="warning" showDot={true} />
                <Text style={styles.certNumText}>
                  {stats.totalHours} {t('impact.hoursLabel')} ({stats.visitCount} visits)
                </Text>
              </View>
              <Text style={styles.certStateDesc}>
                {t('impact.statusRequestedMsg', {
                  date: certStatus.request?.requestedAt
                    ? new Date(certStatus.request.requestedAt).toLocaleDateString(isHindi ? 'hi-IN' : 'en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })
                    : '25 Oct 2026',
                })}
              </Text>
              <View style={styles.certPendingHintBox}>
                <Ionicons name="time-outline" size={16} color={colors.warning} />
                <Text style={styles.certPendingHintText}>
                  {isHindi
                    ? 'आपका अनुरोध समीक्षाधीन है। सत्यापन के पश्चात प्रमाणपत्र जारी किया जाएगा।'
                    : 'Your request is currently with the unit admin. You will be notified once reviewed.'}
                </Text>
              </View>
            </View>
          )}

          {certStatus?.state === 'eligible' && (
            <View style={styles.certStateBox}>
              <View style={styles.certStatusRow}>
                <Badge label={isHindi ? 'पात्र' : 'Eligible'} variant="success" showDot={false} />
                <Text style={styles.certNumText}>
                  {stats.totalHours} {t('impact.hoursLabel')} / 10 {t('impact.hoursLabel')} min
                </Text>
              </View>
              <Text style={styles.certStateDesc}>
                {t('impact.requestCertificateDesc')}
              </Text>
              <Button
                title={t('impact.requestCertificate')}
                onPress={() => setShowRequestSheet(true)}
                variant="primary"
                style={{ marginTop: spacing.md }}
              />
            </View>
          )}

          {certStatus?.state === 'rejected' && (
            <View style={styles.certStateBox}>
              <View style={styles.certStatusRow}>
                <Badge label={t('impact.statusRejected')} variant="danger" showDot={true} />
              </View>
              <Text style={styles.certReasonText}>
                {certStatus.reason || 'Please complete 10 hours first'}
              </Text>
              {stats.totalHours >= 10 ? (
                <Button
                  title={t('impact.requestAgain')}
                  onPress={() => setShowRequestSheet(true)}
                  variant="primary"
                  style={{ marginTop: spacing.md }}
                />
              ) : (
                <Text style={styles.certLockedSub}>
                  {t('impact.certNotEligibleDesc')}
                </Text>
              )}
            </View>
          )}

          {certStatus?.state === 'revoked' && (
            <View style={styles.certStateBox}>
              <View style={styles.certStatusRow}>
                <Badge label={t('impact.statusRevoked')} variant="neutral" showDot={false} />
              </View>
              <Text style={styles.certReasonText}>
                {certStatus.reason || t('impact.statusRevokedNotice')}
              </Text>
            </View>
          )}

          {(certStatus?.state === 'not_eligible' || !certStatus) && (
            <View style={styles.certStateBox}>
              <View style={styles.certStatusRow}>
                <Badge label={t('impact.certNotEligible')} variant="neutral" showDot={false} />
                <Text style={styles.certNumText}>
                  {stats.totalHours}/10 {t('impact.hoursLabel')}
                </Text>
              </View>
              <Text style={styles.certStateDesc}>
                {t('impact.certNotEligibleDesc')}
              </Text>
              <View style={styles.certProgressBarTrack}>
                <View
                  style={[
                    styles.certProgressBarFill,
                    { width: `${Math.min(100, Math.round((stats.totalMinutes / 600) * 100))}%` },
                  ]}
                />
              </View>
              <Text style={styles.certProgressHint}>
                {Math.max(0, 10 - stats.totalHours)} {t('impact.hoursLabel')} {isHindi ? 'अनलॉक करने के लिए शेष हैं' : 'remaining to unlock'}
              </Text>
            </View>
          )}
        </Card>

        {/* Share Impact Card Action */}
        <View style={{ marginTop: spacing.md, marginBottom: spacing.md }}>
          <Button
            title={t('impact.shareImpact')}
            onPress={() => setShowShareModal(true)}
            variant="outline"
          />
        </View>

        {/* =======================================================
            4. THANK-YOU NOTES (From seniors to volunteer)
            ======================================================= */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { fontSize: scaleFontSize(typography.sizes.titleSm, textScale) }]}>
            {isHindi ? 'सप्रेम धन्यवाद संदेश' : 'Heartfelt Thank-You Notes'}
          </Text>
          <Text style={styles.sectionSubtitle}>
            {isHindi ? 'मुलाकातों के बाद वरिष्ठजनों से प्राप्त स्नेह' : 'Warm words of gratitude from seniors you supported'}
          </Text>
        </View>

        {thankYouNotes.length > 0 ? (
          <View style={styles.thankYouList}>
            {thankYouNotes.map((note) => (
              <Card key={note.id} style={styles.thankYouCard}>
                <View style={styles.thankYouHeader}>
                  <View style={styles.thankYouAvatar}>
                    <Ionicons name="heart" size={16} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1, marginLeft: spacing.sm }}>
                    <Text style={[styles.thankYouSender, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
                      {note.fromSeniorName}
                    </Text>
                    <Text style={styles.thankYouDate}>
                      {new Date(note.createdAt).toLocaleDateString(isHindi ? 'hi-IN' : 'en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => handleHideNote(note.id)}
                    style={styles.hideBtn}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel={isHindi ? 'संदेश छिपाएं' : 'Hide note'}>
                    <Ionicons name="eye-off-outline" size={18} color={colors.textSecondary} />
                  </TouchableOpacity>
                </View>

                <Text style={[styles.thankYouText, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
                  "{note.text}"
                </Text>
              </Card>
            ))}
          </View>
        ) : (
          <View style={styles.warmEmptyState}>
            <View style={styles.warmEmptyIconWrap}>
              <Ionicons name="heart-outline" size={28} color={colors.primary} />
            </View>
            <Text style={[styles.warmEmptyTitle, { fontSize: scaleFontSize(typography.sizes.body, textScale) }]}>
              {isHindi ? 'अभी कोई धन्यवाद संदेश नहीं मिला है' : 'No thank-you notes yet'}
            </Text>
            <Text style={[styles.warmEmptySubtitle, { fontSize: scaleFontSize(typography.sizes.bodySm, textScale) }]}>
              {isHindi
                ? 'वरिष्ठजनों की सहायता के लिए मुलाकातें पूरी करें और उनके सप्रेम संदेश पाएं।'
                : 'Complete visits to bring smiles and receive heartfelt notes from community elders.'}
            </Text>
          </View>
        )}

      </ScrollView>

      {/* =======================================================
          MODAL 1: SHARE MY IMPACT CARD (Preview & Capture)
          ======================================================= */}
      <Modal
        visible={showShareModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowShareModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('impact.shareImpact')}</Text>
              <TouchableOpacity
                onPress={() => setShowShareModal(false)}
                accessibilityRole="button"
                accessibilityLabel="Close share card">
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            {/* The Actual Shareable Impact Card Preview */}
            <View style={styles.shareCardContainer}>
              {/* Card Header with TBI Logo and Care Ribbon */}
              <View style={styles.cardHeader}>
                <TbiLogo size={34} variant="mark" />
                <View style={styles.cardBrandTextCol}>
                  <Text style={styles.cardBrandTitle}>TIMEBANK INDIA</Text>
                  <Text style={styles.cardBrandSub}>{t('impact.cardCommunityNotice')}</Text>
                </View>
                <View style={styles.cardSampleBadge}>
                  <Text style={styles.cardSampleBadgeText}>{t('impact.cardSampleBadge')}</Text>
                </View>
              </View>

              {/* Volunteer First Name (Strict privacy: never senior names or locations) */}
              <View style={styles.cardHero}>
                <Text style={styles.cardVolunteerName}>{volunteerFirstName}</Text>
                <Text style={styles.cardTagline}>"{t('impact.cardTagline')}"</Text>
              </View>

              {/* 3 Metric Pills */}
              <View style={styles.cardMetricsRow}>
                <View style={styles.cardMetricItem}>
                  <Text style={styles.cardMetricValue}>{stats.totalHours}</Text>
                  <Text style={styles.cardMetricLabel}>{t('impact.totalHours')}</Text>
                </View>
                <View style={styles.cardMetricDivider} />
                <View style={styles.cardMetricItem}>
                  <Text style={styles.cardMetricValue}>{stats.visitCount}</Text>
                  <Text style={styles.cardMetricLabel}>{t('impact.visitsCompleted')}</Text>
                </View>
                <View style={styles.cardMetricDivider} />
                <View style={styles.cardMetricItem}>
                  <Text style={styles.cardMetricValue}>{stats.distinctSeniorsHelped}</Text>
                  <Text style={styles.cardMetricLabel}>{t('impact.peopleHelped')}</Text>
                </View>
              </View>

              {/* Footer */}
              <View style={styles.cardFooter}>
                <Ionicons name="heart-circle" size={16} color={colors.primary} />
                <Text style={styles.cardFooterText}>
                  {isHindi ? 'वरिष्ठ नागरिक देखभाल एवं समुदाय' : 'Dignity & Care for Community Elders'}
                </Text>
              </View>
            </View>

            {/* Modal Actions */}
            <View style={styles.modalActions}>
              <Button
                title={isHindi ? 'कार्ड साझा करें' : 'Share Card Image'}
                onPress={handleShareCard}
                loading={sharingLoading}
                variant="primary"
                style={{ width: '100%', marginBottom: spacing.sm }}
              />
              <Button
                title={t('impact.close')}
                onPress={() => setShowShareModal(false)}
                variant="ghost"
                style={{ width: '100%' }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* =======================================================
          MODAL 2: CERTIFICATE OF SERVICE (Preview & PDF Generation)
          ======================================================= */}
      <Modal
        visible={showCertModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowCertModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalContent, { maxHeight: '90%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('impact.certTitle')}</Text>
              <TouchableOpacity
                onPress={() => setShowCertModal(false)}
                accessibilityRole="button"
                accessibilityLabel="Close certificate modal">
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            {/* Certificate Preview Card */}
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.certScrollBox}>
              <View style={styles.certPaper}>
                <View style={styles.certInnerBorder}>
                  <View style={styles.certTopBadge}>
                    <Text style={styles.certTopBadgeText}>TIMEBANK INDIA TRUST</Text>
                  </View>

                  <Text style={styles.certDocTitle}>{t('impact.certTitle')}</Text>
                  <Text style={styles.certDocSubtitle}>{t('impact.certSubtitle')}</Text>

                  <Text style={styles.certCertifiesText}>{t('impact.certIssuedTo')}</Text>
                  <Text style={styles.certVolunteerName}>{certificate?.volunteerName || volunteerFirstName}</Text>

                  <Text style={styles.certDocBody}>
                    {isHindi
                      ? `ने टाइमबैंक इंडिया के माध्यम से वरिष्ठ नागरिकों को ${stats.totalHours} सत्यापित सेवा घंटे का बहुमूल्य समय और आत्मीय सहायता प्रदान की है।`
                      : `has generously contributed ${stats.totalHours} verified service hours of compassionate assistance to senior citizens through Timebank India.`}
                  </Text>

                  <View style={styles.certMetaGrid}>
                    <View style={styles.certMetaCol}>
                      <Text style={styles.certMetaLabel}>{t('impact.certServiceHours')}</Text>
                      <Text style={styles.certMetaVal}>{stats.totalHours} {t('impact.hoursLabel')}</Text>
                    </View>
                    <View style={styles.certMetaCol}>
                      <Text style={styles.certMetaLabel}>{t('impact.certServicePeriod')}</Text>
                      <Text style={styles.certMetaVal}>{certificate?.period || '2026'}</Text>
                    </View>
                    <View style={styles.certMetaCol}>
                      <Text style={styles.certMetaLabel}>{t('impact.certUnit')}</Text>
                      <Text style={styles.certMetaVal}>{certificate?.unit || 'Jaipur Central Unit'}</Text>
                    </View>
                    <View style={styles.certMetaCol}>
                      <Text style={styles.certMetaLabel}>{t('impact.certNumber')}</Text>
                      <Text style={styles.certMetaVal}>{certificate?.certificateNumber || 'TBI-CERT-2026-0842'}</Text>
                    </View>
                  </View>

                  <View style={styles.certSignatoryBox}>
                    <Text style={styles.certSignatoryPlaceholder}>
                      {certificate?.signatoryPlaceholder}
                    </Text>
                    <View style={styles.certSignLine} />
                    <Text style={styles.certSignTitle}>Timebank India Trust (REGD)</Text>
                  </View>

                  <Text style={styles.certDisclaimerText}>
                    *{certificate?.disclaimer}
                  </Text>
                </View>
              </View>
            </ScrollView>

            {/* Modal Actions for PDF */}
            <View style={styles.modalActions}>
              <Button
                title={pdfGenerating ? (isHindi ? 'PDF तैयार हो रहा है...' : 'Generating PDF...') : t('impact.savePdf')}
                onPress={handleSaveCertificatePdf}
                loading={pdfGenerating}
                variant="primary"
                style={{ width: '100%', marginBottom: spacing.sm }}
              />
              <Button
                title={t('impact.close')}
                onPress={() => setShowCertModal(false)}
                variant="ghost"
                style={{ width: '100%' }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* =======================================================
          BOTTOM SHEET: REQUEST CERTIFICATE CONFIRMATION
          ======================================================= */}
      <BottomSheet
        visible={showRequestSheet}
        onClose={() => setShowRequestSheet(false)}
        title={t('impact.requestSheetTitle')}>
        <View style={styles.requestSheetContent}>
          <Text style={styles.requestSheetIntro}>
            {t('impact.requestSheetNotice')}
          </Text>

          <View style={styles.requestSummaryCard}>
            <View style={styles.requestSummaryRow}>
              <Text style={styles.requestSummaryLabel}>{t('impact.hoursSent')}:</Text>
              <Text style={styles.requestSummaryVal}>{stats?.totalHours || 0} {t('impact.hoursLabel')} ({stats?.totalMinutes || 0} min)</Text>
            </View>
            <View style={styles.requestSummaryRow}>
              <Text style={styles.requestSummaryLabel}>{t('impact.visitsSent')}:</Text>
              <Text style={styles.requestSummaryVal}>{stats?.visitCount || 0} visits</Text>
            </View>
            <View style={styles.requestSummaryRow}>
              <Text style={styles.requestSummaryLabel}>{t('impact.periodSent')}:</Text>
              <Text style={styles.requestSummaryVal}>
                {stats?.firstVisitDate && stats?.lastVisitDate
                  ? `${new Date(stats.firstVisitDate).toLocaleString('en-US', { month: 'short', year: 'numeric' })} – ${new Date(stats.lastVisitDate).toLocaleString('en-US', { month: 'short', year: 'numeric' })}`
                  : 'Recent service'}
              </Text>
            </View>
            <View style={styles.requestSummaryRow}>
              <Text style={styles.requestSummaryLabel}>{t('impact.certUnit')}:</Text>
              <Text style={styles.requestSummaryVal}>Jaipur Central Unit</Text>
            </View>
          </View>

          <View style={styles.requestSheetButtons}>
            <Button
              title={requestSubmitting ? (isHindi ? 'जमा किया जा रहा है...' : 'Submitting...') : t('impact.confirmRequest')}
              onPress={handleConfirmCertificateRequest}
              variant="primary"
              loading={requestSubmitting}
              style={{ width: '100%', marginBottom: spacing.sm }}
            />
            <Button
              title={t('impact.cancel')}
              onPress={() => setShowRequestSheet(false)}
              variant="ghost"
              style={{ width: '100%' }}
            />
          </View>
        </View>
      </BottomSheet>

      {/* Floating Toast Notice */}
      {toastMessage && (
        <Toast
          message={toastMessage}
          type="info"
          visible={!!toastMessage}
          onHide={() => setToastMessage(null)}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  loadingText: {
    marginTop: spacing.md,
    color: colors.textSecondary,
    fontFamily: fontNames.sansRegular,
  },
  errorText: {
    marginTop: spacing.md,
    color: colors.danger,
    fontFamily: fontNames.sansRegular,
    textAlign: 'center',
  },

  // Hero Card
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  heroHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
    paddingBottom: spacing.sm,
  },
  heroGreeting: {
    fontFamily: fontNames.sansBold,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  heroSub: {
    fontFamily: fontNames.sansRegular,
    color: colors.textSecondary,
    marginTop: 2,
  },

  // KPI Grid
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  kpiBox: {
    width: '48%',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignItems: 'center',
  },
  kpiIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  kpiValue: {
    fontFamily: fontNames.sansBold,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  kpiUnit: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  kpiLabel: {
    fontFamily: fontNames.sansRegular,
    color: colors.textSecondary,
    marginTop: 2,
    textAlign: 'center',
  },

  emptyNoticeCard: {
    marginBottom: spacing.md,
  },

  // Section Headers
  sectionHeader: {
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    fontFamily: fontNames.sansBold,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sectionSubtitle: {
    fontFamily: fontNames.sansRegular,
    color: colors.textSecondary,
    marginTop: 2,
  },

  // Next Milestone Card
  nextMilestoneCard: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  nextBadgeHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  nextBadgeIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FEF3C7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  nextBadgeTitle: {
    fontFamily: fontNames.sansBold,
    fontWeight: '700',
    color: '#92400E',
  },
  nextBadgeDesc: {
    fontFamily: fontNames.sansRegular,
    color: '#78350F',
    marginTop: 2,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  progressTrack: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FDE68A',
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: colors.accent,
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400E',
    minWidth: 35,
  },
  tbiConfirmNote: {
    fontSize: 11,
    color: '#B45309',
    fontStyle: 'italic',
    marginTop: spacing.xs,
  },

  // Badges Grid
  badgesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  badgeCard: {
    width: '48%',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radii.md,
  },
  badgeCardEarned: {
    backgroundColor: colors.surface,
    borderColor: '#BBF7D0',
    borderWidth: 1,
  },
  badgeCardLocked: {
    backgroundColor: '#F3F4F6',
    borderColor: '#E5E7EB',
    borderWidth: 1,
    opacity: 0.85,
  },
  badgeIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  badgeIconEarned: {
    backgroundColor: '#DCFCE7',
  },
  badgeIconLocked: {
    backgroundColor: '#E5E7EB',
  },
  badgeName: {
    fontFamily: fontNames.sansBold,
    fontWeight: '600',
    textAlign: 'center',
  },
  badgeNameEarned: {
    color: colors.textPrimary,
  },
  badgeNameLocked: {
    color: colors.textMuted,
  },

  // Action Buttons Area
  actionButtonsArea: {
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  certLockedNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
    gap: 4,
  },
  certLockedText: {
    color: colors.textSecondary,
    fontFamily: fontNames.sansRegular,
  },

  // Modal Backdrop
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    padding: spacing.lg,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    fontFamily: fontNames.sansBold,
  },
  modalActions: {
    marginTop: spacing.md,
    alignItems: 'center',
  },

  // Share Impact Card
  shareCardContainer: {
    backgroundColor: '#FAF5EE',
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1.5,
    borderColor: '#E8DCB8',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  cardBrandTextCol: {
    marginLeft: spacing.sm,
    flex: 1,
  },
  cardBrandTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 0.8,
  },
  cardBrandSub: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  cardSampleBadge: {
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  cardSampleBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#4B5563',
  },
  cardHero: {
    alignItems: 'center',
    marginVertical: spacing.md,
  },
  cardVolunteerName: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.textPrimary,
    fontFamily: fontNames.sansBold,
  },
  cardTagline: {
    fontSize: 14,
    fontStyle: 'italic',
    color: colors.primary,
    marginTop: 4,
    textAlign: 'center',
  },
  cardMetricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: radii.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    marginVertical: spacing.sm,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cardMetricItem: {
    alignItems: 'center',
    flex: 1,
  },
  cardMetricValue: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  cardMetricLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
    textAlign: 'center',
  },
  cardMetricDivider: {
    width: 1,
    height: 30,
    backgroundColor: '#E5E7EB',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.md,
    gap: 6,
  },
  cardFooterText: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '500',
  },

  // Certificate Modal Preview
  certScrollBox: {
    paddingVertical: spacing.xs,
  },
  certPaper: {
    backgroundColor: '#FFFFFF',
    borderWidth: 4,
    borderColor: '#0D5C3A',
    borderRadius: 8,
    padding: 12,
  },
  certInnerBorder: {
    borderWidth: 1,
    borderColor: '#D97706',
    borderRadius: 6,
    padding: spacing.md,
    alignItems: 'center',
  },
  certTopBadge: {
    backgroundColor: '#E8F5EF',
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: 999,
    marginBottom: spacing.xs,
  },
  certTopBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0D5C3A',
    letterSpacing: 0.8,
  },
  certDocTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0D5C3A',
    fontFamily: fontNames.sansBold,
    marginTop: 4,
  },
  certDocSubtitle: {
    fontSize: 11,
    fontStyle: 'italic',
    color: '#6B7280',
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  certCertifiesText: {
    fontSize: 12,
    color: '#6B7280',
  },
  certVolunteerName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
    borderBottomWidth: 1.5,
    borderBottomColor: '#D97706',
    paddingBottom: 2,
    marginVertical: spacing.xs,
  },
  certDocBody: {
    fontSize: 13,
    lineHeight: 18,
    color: '#374151',
    textAlign: 'center',
    marginVertical: spacing.sm,
  },
  certMetaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: '#F9FAFB',
    borderRadius: 6,
    padding: spacing.sm,
    marginVertical: spacing.md,
    width: '100%',
    gap: 8,
  },
  certMetaCol: {
    width: '48%',
  },
  certMetaLabel: {
    fontSize: 10,
    color: '#6B7280',
  },
  certMetaVal: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1F2937',
  },
  certSignatoryBox: {
    alignItems: 'center',
    marginTop: spacing.md,
    width: '80%',
  },
  certSignatoryPlaceholder: {
    fontSize: 10,
    color: '#9CA3AF',
    fontStyle: 'italic',
    marginBottom: 4,
  },
  certSignLine: {
    width: '100%',
    height: 1,
    backgroundColor: '#9CA3AF',
  },
  certSignTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#374151',
    marginTop: 4,
  },
  certDisclaimerText: {
    fontSize: 9,
    color: '#9CA3AF',
    fontStyle: 'italic',
    marginTop: spacing.md,
    textAlign: 'center',
  },

  // Thank-You Notes Styles
  thankYouList: {
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  thankYouCard: {
    padding: spacing.md,
    backgroundColor: '#FFFCF8',
    borderColor: '#EFE5D8',
    borderWidth: 1,
  },
  thankYouHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  thankYouAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thankYouSender: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  thankYouDate: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  hideBtn: {
    padding: 6,
  },
  thankYouText: {
    color: '#374151',
    fontStyle: 'italic',
    lineHeight: 20,
    marginTop: 2,
  },
  warmEmptyState: {
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAF7F2',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: '#EFE9E1',
    marginBottom: spacing.xl,
    marginTop: spacing.xs,
  },
  warmEmptyIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E8F5EE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  warmEmptyTitle: {
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: spacing.xs,
    marginBottom: 4,
    textAlign: 'center',
  },
  warmEmptySubtitle: {
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: spacing.md,
  },

  // Persona Tester Bar
  personaBar: {
    backgroundColor: '#F3F4F6',
    borderRadius: radii.md,
    padding: spacing.xs,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  personaBarLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 4,
    paddingHorizontal: 4,
  },
  personaScroll: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  personaChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.full,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  personaChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  personaChipText: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  personaChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  // Certificate Card & Workflow
  certCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    marginTop: spacing.sm,
  },
  certCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  certCardIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E8F5EF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  certCardTitleCol: {
    flex: 1,
  },
  certCardTitle: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  certCardSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  certStateBox: {
    backgroundColor: '#FAF7F2',
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#EFE9E1',
    marginTop: spacing.xs,
  },
  certStatusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  certNumText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    fontFamily: fontNames.sansBold,
    letterSpacing: 0.5,
  },
  certStateDesc: {
    fontSize: 13,
    color: colors.textPrimary,
    lineHeight: 18,
    marginTop: 2,
  },
  certSnapshotRow: {
    marginTop: spacing.xs,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  certSnapshotText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  certPendingHintBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    padding: spacing.xs,
    borderRadius: radii.sm,
    marginTop: spacing.sm,
    gap: 6,
  },
  certPendingHintText: {
    fontSize: 11,
    color: '#92400E',
    flex: 1,
    lineHeight: 15,
  },
  certReasonText: {
    fontSize: 13,
    color: colors.danger,
    marginTop: spacing.xs,
    lineHeight: 18,
    fontStyle: 'italic',
  },
  certLockedSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  certProgressBarTrack: {
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    marginTop: spacing.sm,
    overflow: 'hidden',
  },
  certProgressBarFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 3,
  },
  certProgressHint: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 4,
    textAlign: 'right',
  },

  // Bottom Sheet Request
  requestSheetContent: {
    paddingVertical: spacing.sm,
  },
  requestSheetIntro: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
    marginBottom: spacing.md,
  },
  requestSummaryCard: {
    backgroundColor: '#FAF7F2',
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#EFE9E1',
    marginBottom: spacing.lg,
  },
  requestSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  requestSummaryLabel: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  requestSummaryVal: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  requestSheetButtons: {
    marginTop: spacing.xs,
  },
});
