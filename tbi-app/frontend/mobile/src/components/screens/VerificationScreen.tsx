import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { colors, radii, spacing, typography, scaleFontSize } from '../../theme';
import { fontNames } from '../../theme/fonts';
import { useTranslation } from '../../i18n';
import { useAppStore } from '../../store';
import { IdType, VerificationDocument, VerificationRecord } from '../../types';
import { tbiApi } from '../../services/tbiApi';
import { Screen } from '../Screen';
import { BackButton } from '../BackButton';
import { Button } from '../Button';
import { TextField } from '../TextField';
import { Badge } from '../Badge';
import { BottomSheet } from '../BottomSheet';

export interface VerificationScreenProps {
  onBack?: () => void;
  onSuccess?: (record: VerificationRecord) => void;
  onSkip?: () => void;
  initialReason?: string;
  headerExtra?: React.ReactNode;
}

type MethodType = 'menu' | 'digilocker' | 'upload' | 'assisted';

interface LocalDocState {
  side: 'front' | 'back';
  uri?: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

export const VerificationScreen: React.FC<VerificationScreenProps> = ({
  onBack,
  onSuccess,
  onSkip,
  initialReason,
  headerExtra,
}) => {
  const insets = useSafeAreaInsets();
  const { t, language } = useTranslation();
  const isHindi = language === 'hi';
  const currentUser = useAppStore((state) => state.currentUser);
  const textScale = useAppStore((state) => state.textScale);

  const activeUserId = currentUser?.id || 'u-vol-1';

  // Sub-flow state: 'menu' (method selection), 'digilocker', 'upload', 'assisted'
  const [activeMethod, setActiveMethod] = useState<MethodType>(initialReason ? 'upload' : 'menu');

  // Double-tap protection
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // --- DigiLocker Simulation State ---
  const [digiStep, setDigiStep] = useState<'consent' | 'loading' | 'success'>('consent');

  // --- Upload State ---
  const [idType, setIdType] = useState<IdType>('aadhaar');
  const [idLast4, setIdLast4] = useState('');
  const [idLast4Error, setIdLast4Error] = useState('');
  const [frontDoc, setFrontDoc] = useState<LocalDocState | null>(null);
  const [backDoc, setBackDoc] = useState<LocalDocState | null>(null);
  const [activePickerSide, setActivePickerSide] = useState<'front' | 'back' | null>(null);
  const [previewUri, setPreviewUri] = useState<string | null>(null);

  // --- Assisted State ---
  const [assistedMode, setAssistedMode] = useState<'phone_call' | 'in_person'>('phone_call');
  const [assistedTime, setAssistedTime] = useState<'morning' | 'afternoon' | 'evening'>('morning');
  const [assistedNote, setAssistedNote] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // ==========================================
  // DIGILOCKER SIMULATION HANDLERS
  // ==========================================
  const handleAllowDigiLocker = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setDigiStep('loading');

    try {
      Haptics.selectionAsync();
    } catch {}

    // Simulate 1.5s verification delay
    setTimeout(async () => {
      try {
        const record = await tbiApi.completeDigiLocker(activeUserId, 'aadhaar', '1234');
        setDigiStep('success');
        setIsSubmitting(false);
        try {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } catch {}
        setTimeout(() => {
          if (onSuccess) onSuccess(record);
        }, 1200);
      } catch (err: any) {
        setIsSubmitting(false);
        setDigiStep('consent');
        showToast(err.message || 'DigiLocker simulation failed.');
      }
    }, 1500);
  };

  // ==========================================
  // FILE PICKER HANDLERS (expo-image-picker & expo-document-picker)
  // ==========================================
  const handlePickFromCamera = async () => {
    const side = activePickerSide;
    setActivePickerSide(null);
    if (!side) return;

    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          isHindi ? 'अनुमति अस्वीकृत' : 'Permission Denied',
          isHindi ? 'फ़ोटो खींचने के लिए कैमरा अनुमति आवश्यक है।' : 'Camera permission is required to capture photos.'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const asset = result.assets[0];
        const newDoc: LocalDocState = {
          side,
          uri: asset.uri,
          fileName: asset.fileName || `${idType}_${side}.jpg`,
          mimeType: asset.mimeType || 'image/jpeg',
          sizeBytes: asset.fileSize || 180000,
        };
        if (side === 'front') setFrontDoc(newDoc);
        else setBackDoc(newDoc);
      }
    } catch {
      showToast('Camera selection failed');
    }
  };

  const handlePickFromGallery = async () => {
    const side = activePickerSide;
    setActivePickerSide(null);
    if (!side) return;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const asset = result.assets[0];
        const newDoc: LocalDocState = {
          side,
          uri: asset.uri,
          fileName: asset.fileName || `${idType}_${side}.jpg`,
          mimeType: asset.mimeType || 'image/jpeg',
          sizeBytes: asset.fileSize || 220000,
        };
        if (side === 'front') setFrontDoc(newDoc);
        else setBackDoc(newDoc);
      }
    } catch {
      showToast('Gallery selection failed');
    }
  };

  const handlePickDocumentFile = async () => {
    const side = activePickerSide;
    setActivePickerSide(null);
    if (!side) return;

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/jpeg', 'image/png'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const asset = result.assets[0];
        if (asset.size && asset.size > 5 * 1024 * 1024) {
          Alert.alert(
            isHindi ? 'फ़ाइल बहुत बड़ी है' : 'File Too Large',
            t('verification.maxFileSize')
          );
          return;
        }

        const newDoc: LocalDocState = {
          side,
          uri: asset.uri,
          fileName: asset.name,
          mimeType: asset.mimeType || 'application/pdf',
          sizeBytes: asset.size || 150000,
        };
        if (side === 'front') setFrontDoc(newDoc);
        else setBackDoc(newDoc);
      }
    } catch {
      showToast('Document selection failed');
    }
  };

  // ==========================================
  // MANUAL UPLOAD SUBMIT
  // ==========================================
  const handleUploadSubmit = async () => {
    if (isSubmitting) return;

    if (!/^\d{4}$/.test(idLast4)) {
      setIdLast4Error(t('verification.idLast4Error'));
      return;
    }
    setIdLast4Error('');

    if (!frontDoc) {
      Alert.alert(
        isHindi ? 'दस्तावेज़ आवश्यक' : 'Document Required',
        t('verification.uploadFrontRequired')
      );
      return;
    }

    setIsSubmitting(true);
    try {
      Haptics.selectionAsync();
    } catch {}

    try {
      const docsToSubmit = [frontDoc, backDoc].filter(Boolean) as LocalDocState[];
      const record = await tbiApi.submitManualVerification(activeUserId, {
        idType,
        idLast4,
        documents: docsToSubmit.map((d) => ({
          side: d.side,
          fileName: d.fileName,
          mimeType: d.mimeType,
          sizeBytes: d.sizeBytes,
          fileData: d.uri ? `sample_image_ref:${d.fileName}` : undefined,
        })),
      });

      try {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch {}

      showToast(t('verification.verificationSubmittedSuccess'));
      setTimeout(() => {
        if (onSuccess) onSuccess(record);
      }, 1000);
    } catch (err: any) {
      Alert.alert(isHindi ? 'त्रुटि' : 'Error', err.message || 'Submission failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // ==========================================
  // ASSISTED REQUEST SUBMIT
  // ==========================================
  const handleAssistedSubmit = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      Haptics.selectionAsync();
    } catch {}

    try {
      const timeLabel =
        assistedTime === 'morning'
          ? 'Morning (9 AM - 12 PM)'
          : assistedTime === 'afternoon'
          ? 'Afternoon (12 PM - 3 PM)'
          : 'Evening (3 PM - 6 PM)';

      const record = await tbiApi.requestAssistedVerification(activeUserId, {
        preferredMode: assistedMode,
        preferredTime: timeLabel,
        note: assistedNote.trim(),
      });

      try {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch {}

      showToast(t('verification.assistedRequestSent'));
      setTimeout(() => {
        if (onSuccess) onSuccess(record);
      }, 1200);
    } catch (err: any) {
      Alert.alert(isHindi ? 'त्रुटि' : 'Error', err.message || 'Request failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // ==========================================
  // RENDER: DIGILOCKER CONSENT & RESULT
  // ==========================================
  const renderDigiLockerView = () => {
    if (digiStep === 'loading') {
      return (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingTitle, { fontSize: scaleFontSize(typography.sizes.body, textScale) }]}>
            {t('verification.verifyingDigilocker')}
          </Text>
          <Text style={[styles.subtextNotice, { fontSize: scaleFontSize(12, textScale) }]}>
            {t('verification.digilockerDisclaimer')}
          </Text>
        </View>
      );
    }

    if (digiStep === 'success') {
      return (
        <View style={styles.centerContainer}>
          <View style={styles.successIconCircle}>
            <Ionicons name="checkmark" size={48} color="#FFFFFF" />
          </View>
          <Text style={[styles.successTitle, { fontSize: scaleFontSize(22, textScale) }]}>
            {t('verification.digilockerSuccess')}
          </Text>
          <Text style={[styles.successSubtext, { fontSize: scaleFontSize(14, textScale) }]}>
            {isHindi
              ? 'आपकी पहचान टीबीआई समुदाय के लिए सत्यापित हो गई है।'
              : 'Your identity has been verified for Time Bank of India.'}
          </Text>
        </View>
      );
    }

    return (
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Simulated Ribbon */}
        <View style={styles.simulatedRibbon}>
          <Ionicons name="sparkles-outline" size={14} color="#0369A1" style={{ marginRight: 4 }} />
          <Text style={[styles.simulatedRibbonText, { fontSize: scaleFontSize(12, textScale) }]}>
            {t('verification.simulatedRibbon')}
          </Text>
        </View>

        <Text style={[styles.consentHeading, { fontSize: scaleFontSize(typography.sizes.titleLg, textScale) }]}>
          {t('verification.digilockerTitle')}
        </Text>
        <Text style={[styles.consentDesc, { fontSize: scaleFontSize(14, textScale) }]}>
          {isHindi
            ? 'टाइम बैंक ऑफ इंडिया में सुरक्षित सदस्यता के लिए डिजिलॉकर सहमति प्रदान करें।'
            : 'Authorize Time Bank of India to access your verified credentials for community trust.'}
        </Text>

        {/* What is shared card */}
        <View style={styles.infoCard}>
          <Text style={[styles.infoCardTitle, { fontSize: scaleFontSize(13, textScale) }]}>
            {t('verification.whatIsShared')}
          </Text>
          <View style={styles.bulletRow}>
            <Ionicons name="person-circle-outline" size={16} color={colors.primary} style={{ marginRight: 6 }} />
            <Text style={[styles.bulletText, { fontSize: scaleFontSize(14, textScale) }]}>
              {currentUser?.name || 'Asha Devi'} · 01/01/1960
            </Text>
          </View>
          <View style={styles.bulletRow}>
            <Ionicons name="card-outline" size={16} color={colors.primary} style={{ marginRight: 6 }} />
            <Text style={[styles.bulletText, { fontSize: scaleFontSize(14, textScale) }]}>
              {t('verification.aadhaar')} · XXXX-XXXX-1234
            </Text>
          </View>
        </View>

        {/* Purpose & Validity */}
        <View style={styles.infoCard}>
          <Text style={[styles.infoCardTitle, { fontSize: scaleFontSize(13, textScale) }]}>
            {t('verification.consentPurposeTitle')}
          </Text>
          <Text style={[styles.infoCardBody, { fontSize: scaleFontSize(13, textScale) }]}>
            {t('verification.consentPurpose')}
          </Text>

          <View style={{ height: spacing.xs }} />

          <Text style={[styles.infoCardTitle, { fontSize: scaleFontSize(13, textScale) }]}>
            {t('verification.consentValidityTitle')}
          </Text>
          <Text style={[styles.infoCardBody, { fontSize: scaleFontSize(13, textScale) }]}>
            {t('verification.consentValidity')}
          </Text>
        </View>

        {/* Action Buttons */}
        <View style={styles.consentActions}>
          <Button
            title={t('verification.allow')}
            variant="primary"
            onPress={handleAllowDigiLocker}
            disabled={isSubmitting}
            accessibilityLabel={t('verification.allow')}
          />
          <View style={{ height: spacing.xs }} />
          <Button
            title={t('verification.cancel')}
            variant="outline"
            onPress={() => setActiveMethod('menu')}
            disabled={isSubmitting}
            accessibilityLabel={t('verification.cancel')}
          />
        </View>
      </ScrollView>
    );
  };

  // ==========================================
  // RENDER: MANUAL UPLOAD SCREEN
  // ==========================================
  const renderUploadView = () => {
    return (
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Prototype Ribbon */}
        <View style={styles.prototypeRibbon}>
          <Ionicons name="information-circle" size={14} color="#92400E" style={{ marginRight: 4 }} />
          <Text style={[styles.prototypeRibbonText, { fontSize: scaleFontSize(12, textScale) }]}>
            {t('verification.prototypeRibbon')}
          </Text>
        </View>

        {/* Admin reason banner if in resubmission mode */}
        {initialReason && (
          <View style={styles.adminFeedbackCard}>
            <View style={styles.feedbackHeader}>
              <Ionicons name="alert-circle" size={16} color={colors.warning} style={{ marginRight: 6 }} />
              <Text style={[styles.feedbackTitle, { fontSize: scaleFontSize(13, textScale) }]}>
                {t('verification.adminReasonTitle')}
              </Text>
            </View>
            <Text style={[styles.feedbackText, { fontSize: scaleFontSize(14, textScale) }]}>
              {initialReason}
            </Text>
          </View>
        )}

        <Text style={[styles.screenTitle, { fontSize: scaleFontSize(typography.sizes.titleLg, textScale) }]}>
          {t('verification.uploadTitle')}
        </Text>
        <Text style={[styles.screenSubtitle, { fontSize: scaleFontSize(14, textScale) }]}>
          {t('verification.uploadDesc')}
        </Text>

        {/* 1. ID Type Selection */}
        <Text style={[styles.fieldLabel, { fontSize: scaleFontSize(13, textScale) }]}>
          {t('verification.selectIdType')}
        </Text>
        <View style={styles.chipGrid}>
          {(['aadhaar', 'voter_id', 'driving_licence', 'other_govt_id'] as IdType[]).map((type) => {
            const isSelected = idType === type;
            const label =
              type === 'aadhaar'
                ? t('verification.aadhaar')
                : type === 'voter_id'
                ? t('verification.voterId')
                : type === 'driving_licence'
                ? t('verification.drivingLicence')
                : t('verification.otherGovtId');
            return (
              <TouchableOpacity
                key={type}
                onPress={() => setIdType(type)}
                style={[styles.idChip, isSelected && styles.idChipSelected]}
                accessibilityRole="radio"
                accessibilityState={{ checked: isSelected }}>
                <Text style={[styles.idChipText, isSelected && styles.idChipTextSelected]}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* 2. Last 4 Digits Field */}
        <View style={{ marginTop: spacing.sm }}>
          <TextField
            label={t('verification.idLast4Label')}
            placeholder={t('verification.idLast4Placeholder')}
            value={idLast4}
            onChangeText={(txt) => {
              const cleaned = txt.replace(/\D/g, '').slice(0, 4);
              setIdLast4(cleaned);
              if (cleaned.length === 4) setIdLast4Error('');
            }}
            keyboardType="number-pad"
            maxLength={4}
            error={idLast4Error}
            accessibilityLabel={t('verification.idLast4Label')}
          />
        </View>

        {/* 3. Document Upload Slots (Front & Back) */}
        <Text style={[styles.fieldLabel, { marginTop: spacing.md, fontSize: scaleFontSize(13, textScale) }]}>
          {isHindi ? 'दस्तावेज़ की तस्वीरें' : 'Document Photos'}
        </Text>

        <View style={styles.slotsRow}>
          {/* Front Slot */}
          <View style={styles.slotCard}>
            <Text style={[styles.slotTitle, { fontSize: scaleFontSize(13, textScale) }]}>
              {t('verification.frontSide')} *
            </Text>
            {frontDoc ? (
              <View style={styles.thumbnailContainer}>
                {frontDoc.uri?.endsWith('.pdf') ? (
                  <View style={styles.pdfThumbnail}>
                    <Ionicons name="document-text" size={36} color={colors.primary} />
                    <Text style={styles.docName} numberOfLines={1}>{frontDoc.fileName}</Text>
                  </View>
                ) : (
                  <Image source={{ uri: frontDoc.uri }} style={styles.thumbnail} />
                )}
                <View style={styles.thumbActions}>
                  <TouchableOpacity
                    onPress={() => setPreviewUri(frontDoc.uri || null)}
                    style={styles.thumbActionBtn}>
                    <Text style={styles.thumbActionText}>{t('verification.view')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setActivePickerSide('front')}
                    style={styles.thumbActionBtn}>
                    <Text style={styles.thumbActionText}>{t('verification.replace')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setFrontDoc(null)}
                    style={[styles.thumbActionBtn, styles.thumbActionRemove]}>
                    <Text style={styles.thumbActionRemoveText}>{t('verification.remove')}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => setActivePickerSide('front')}
                style={styles.emptySlot}
                accessibilityRole="button"
                accessibilityLabel={`${t('verification.frontSide')} upload button`}>
                <Ionicons name="cloud-upload-outline" size={28} color={colors.primary} />
                <Text style={styles.emptySlotText}>{isHindi ? 'फ़ोटो जोड़ें' : 'Add Photo'}</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Back Slot */}
          <View style={styles.slotCard}>
            <Text style={[styles.slotTitle, { fontSize: scaleFontSize(13, textScale) }]}>
              {t('verification.backSide')} ({isHindi ? 'वैकल्पिक' : 'Optional'})
            </Text>
            {backDoc ? (
              <View style={styles.thumbnailContainer}>
                {backDoc.uri?.endsWith('.pdf') ? (
                  <View style={styles.pdfThumbnail}>
                    <Ionicons name="document-text" size={36} color={colors.primary} />
                    <Text style={styles.docName} numberOfLines={1}>{backDoc.fileName}</Text>
                  </View>
                ) : (
                  <Image source={{ uri: backDoc.uri }} style={styles.thumbnail} />
                )}
                <View style={styles.thumbActions}>
                  <TouchableOpacity
                    onPress={() => setPreviewUri(backDoc.uri || null)}
                    style={styles.thumbActionBtn}>
                    <Text style={styles.thumbActionText}>{t('verification.view')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setActivePickerSide('back')}
                    style={styles.thumbActionBtn}>
                    <Text style={styles.thumbActionText}>{t('verification.replace')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setBackDoc(null)}
                    style={[styles.thumbActionBtn, styles.thumbActionRemove]}>
                    <Text style={styles.thumbActionRemoveText}>{t('verification.remove')}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => setActivePickerSide('back')}
                style={styles.emptySlot}
                accessibilityRole="button"
                accessibilityLabel={`${t('verification.backSide')} upload button`}>
                <Ionicons name="cloud-upload-outline" size={28} color={colors.textSecondary} />
                <Text style={styles.emptySlotText}>{isHindi ? 'फ़ोटो जोड़ें' : 'Add Photo'}</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Max size hint */}
        <Text style={[styles.maxSizeHint, { fontSize: scaleFontSize(12, textScale) }]}>
          {t('verification.maxFileSize')}
        </Text>

        {/* Privacy Note */}
        <View style={styles.privacyNoteBox}>
          <Ionicons name="shield-checkmark" size={16} color={colors.primary} style={{ marginRight: 6 }} />
          <Text style={[styles.privacyNoteText, { fontSize: scaleFontSize(12, textScale) }]}>
            {t('verification.privacyNote')}
          </Text>
        </View>

        {/* Submit & Cancel */}
        <View style={{ marginTop: spacing.md }}>
          <Button
            title={t('verification.submitVerification')}
            variant="primary"
            onPress={handleUploadSubmit}
            loading={isSubmitting}
            disabled={isSubmitting}
            accessibilityLabel={t('verification.submitVerification')}
          />
          <View style={{ height: spacing.xs }} />
          <Button
            title={t('verification.cancel')}
            variant="outline"
            onPress={() => setActiveMethod('menu')}
            disabled={isSubmitting}
          />
        </View>
      </ScrollView>
    );
  };

  // ==========================================
  // RENDER: ASSISTED VERIFICATION REQUEST
  // ==========================================
  const renderAssistedView = () => {
    return (
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={[styles.screenTitle, { fontSize: scaleFontSize(typography.sizes.titleLg, textScale) }]}>
          {t('verification.assistedTitle')}
        </Text>
        <Text style={[styles.screenSubtitle, { fontSize: scaleFontSize(14, textScale) }]}>
          {t('verification.assistedDesc')}
        </Text>

        {/* 1. Mode Selection */}
        <Text style={[styles.fieldLabel, { fontSize: scaleFontSize(13, textScale) }]}>
          {isHindi ? 'सहायता का माध्यम' : 'Assistance Mode'}
        </Text>
        <View style={styles.assistedOptionsRow}>
          <TouchableOpacity
            onPress={() => setAssistedMode('phone_call')}
            style={[styles.assistedOptionCard, assistedMode === 'phone_call' && styles.assistedOptionSelected]}
            accessibilityRole="radio"
            accessibilityState={{ checked: assistedMode === 'phone_call' }}>
            <Ionicons
              name="call-outline"
              size={24}
              color={assistedMode === 'phone_call' ? colors.primary : colors.textSecondary}
            />
            <Text
              style={[
                styles.assistedOptionText,
                assistedMode === 'phone_call' && styles.assistedOptionTextSelected,
              ]}>
              {t('verification.phoneCall')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setAssistedMode('in_person')}
            style={[styles.assistedOptionCard, assistedMode === 'in_person' && styles.assistedOptionSelected]}
            accessibilityRole="radio"
            accessibilityState={{ checked: assistedMode === 'in_person' }}>
            <Ionicons
              name="people-outline"
              size={24}
              color={assistedMode === 'in_person' ? colors.primary : colors.textSecondary}
            />
            <Text
              style={[
                styles.assistedOptionText,
                assistedMode === 'in_person' && styles.assistedOptionTextSelected,
              ]}>
              {t('verification.inPerson')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* 2. Preferred Time Selection */}
        <Text style={[styles.fieldLabel, { marginTop: spacing.md, fontSize: scaleFontSize(13, textScale) }]}>
          {t('verification.preferredTime')}
        </Text>
        <View style={styles.timeSlotsColumn}>
          {(['morning', 'afternoon', 'evening'] as const).map((slot) => {
            const isSelected = assistedTime === slot;
            const label =
              slot === 'morning'
                ? t('verification.morning')
                : slot === 'afternoon'
                ? t('verification.afternoon')
                : t('verification.evening');
            return (
              <TouchableOpacity
                key={slot}
                onPress={() => setAssistedTime(slot)}
                style={[styles.timeSlotRow, isSelected && styles.timeSlotRowSelected]}
                accessibilityRole="radio"
                accessibilityState={{ checked: isSelected }}>
                <Ionicons
                  name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                  size={18}
                  color={isSelected ? colors.primary : colors.textSecondary}
                  style={{ marginRight: 8 }}
                />
                <Text style={[styles.timeSlotText, isSelected && styles.timeSlotTextSelected]}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* 3. Optional note */}
        <View style={{ marginTop: spacing.md }}>
          <TextField
            label={isHindi ? 'टिप्पणी / लैंडमार्क' : 'Notes / Landmark (Optional)'}
            placeholder={t('verification.assistedNotePlaceholder')}
            value={assistedNote}
            onChangeText={setAssistedNote}
            multiline
            numberOfLines={2}
          />
        </View>

        {/* Submit */}
        <View style={{ marginTop: spacing.lg }}>
          <Button
            title={isHindi ? 'अनुरोध भेजें' : 'Submit Request'}
            variant="primary"
            onPress={handleAssistedSubmit}
            loading={isSubmitting}
            disabled={isSubmitting}
          />
          <View style={{ height: spacing.xs }} />
          <Button
            title={t('verification.cancel')}
            variant="outline"
            onPress={() => setActiveMethod('menu')}
            disabled={isSubmitting}
          />
        </View>
      </ScrollView>
    );
  };

  // ==========================================
  // RENDER: METHOD SELECTION MENU (3 Cards)
  // ==========================================
  const renderMethodMenu = () => {
    return (
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Prototype Ribbon */}
        <View style={styles.prototypeRibbon}>
          <Ionicons name="sparkles" size={14} color="#92400E" style={{ marginRight: 4 }} />
          <Text style={[styles.prototypeRibbonText, { fontSize: scaleFontSize(12, textScale) }]}>
            {t('verification.prototypeRibbon')}
          </Text>
        </View>

        <Text style={[styles.screenTitle, { fontSize: scaleFontSize(typography.sizes.titleLg, textScale) }]}>
          {t('verification.title')}
        </Text>
        <Text style={[styles.screenSubtitle, { fontSize: scaleFontSize(14, textScale) }]}>
          {t('verification.subtitle')}
        </Text>

        {/* Card A: DigiLocker (Recommended) */}
        <TouchableOpacity
          onPress={() => {
            try {
              Haptics.selectionAsync();
            } catch {}
            setDigiStep('consent');
            setActiveMethod('digilocker');
          }}
          activeOpacity={0.85}
          style={[styles.methodCard, styles.methodCardRecommended]}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={t('verification.digilockerTitle')}>
          <View style={styles.recommendBadgeRow}>
            <Badge label={isHindi ? 'अनुशंसित' : 'Recommended'} variant="success" showDot={false} isHindi={isHindi} />
          </View>
          <View style={styles.methodCardInner}>
            <View style={[styles.methodIconBox, { backgroundColor: '#DCFCE7' }]}>
              <Ionicons name="flash" size={24} color={colors.success} />
            </View>
            <View style={styles.methodTextGroup}>
              <Text style={[styles.methodTitle, { fontSize: scaleFontSize(16, textScale) }]}>
                {t('verification.digilockerTitle')}
              </Text>
              <Text style={[styles.methodDesc, { fontSize: scaleFontSize(13, textScale) }]}>
                {t('verification.digilockerDesc')}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
          </View>
        </TouchableOpacity>

        {/* Card B: Upload ID photos */}
        <TouchableOpacity
          onPress={() => {
            try {
              Haptics.selectionAsync();
            } catch {}
            setActiveMethod('upload');
          }}
          activeOpacity={0.85}
          style={styles.methodCard}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={t('verification.uploadTitle')}>
          <View style={styles.methodCardInner}>
            <View style={[styles.methodIconBox, { backgroundColor: '#E0E7FF' }]}>
              <Ionicons name="camera" size={24} color={colors.primary} />
            </View>
            <View style={styles.methodTextGroup}>
              <Text style={[styles.methodTitle, { fontSize: scaleFontSize(16, textScale) }]}>
                {t('verification.uploadTitle')}
              </Text>
              <Text style={[styles.methodDesc, { fontSize: scaleFontSize(13, textScale) }]}>
                {t('verification.uploadDesc')}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
          </View>
        </TouchableOpacity>

        {/* Card C: Get help from unit admin */}
        <TouchableOpacity
          onPress={() => {
            try {
              Haptics.selectionAsync();
            } catch {}
            setActiveMethod('assisted');
          }}
          activeOpacity={0.85}
          style={styles.methodCard}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={t('verification.assistedTitle')}>
          <View style={styles.methodCardInner}>
            <View style={[styles.methodIconBox, { backgroundColor: '#FEF3C7' }]}>
              <Ionicons name="help-buoy" size={24} color={colors.warning} />
            </View>
            <View style={styles.methodTextGroup}>
              <Text style={[styles.methodTitle, { fontSize: scaleFontSize(16, textScale) }]}>
                {t('verification.assistedTitle')}
              </Text>
              <Text style={[styles.methodDesc, { fontSize: scaleFontSize(13, textScale) }]}>
                {t('verification.assistedDesc')}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
          </View>
        </TouchableOpacity>

        {/* Privacy Note */}
        <View style={styles.privacyNoteBox}>
          <Ionicons name="lock-closed" size={16} color={colors.primary} style={{ marginRight: 6 }} />
          <Text style={[styles.privacyNoteText, { fontSize: scaleFontSize(12, textScale) }]}>
            {t('verification.privacyNote')}
          </Text>
        </View>

        {/* Do This Later Button */}
        {onSkip && (
          <View style={{ marginTop: spacing.md }}>
            <Button
              title={t('verification.doThisLater')}
              variant="outline"
              onPress={() => {
                try {
                  Haptics.selectionAsync();
                } catch {}
                onSkip();
              }}
              accessibilityLabel={t('verification.doThisLater')}
            />
          </View>
        )}
      </ScrollView>
    );
  };

  return (
    <Screen style={styles.screen}>
      {/* Navigation Header */}
      <View style={[styles.navHeader, { paddingTop: Math.max(insets.top, 12) }]}>
        <BackButton
          onPress={() => {
            if (activeMethod !== 'menu' && !initialReason) {
              setActiveMethod('menu');
            } else if (onBack) {
              onBack();
            }
          }}
        />
        <Text style={[styles.navTitle, { fontSize: scaleFontSize(typography.sizes.body, textScale) }]}>
          {t('verification.title')}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      {headerExtra ? (
        <View style={{ paddingHorizontal: spacing.md, paddingBottom: spacing.xs }}>
          {headerExtra}
        </View>
      ) : null}

      {/* Main View Switcher */}
      <View style={styles.contentArea}>
        {activeMethod === 'menu' && renderMethodMenu()}
        {activeMethod === 'digilocker' && renderDigiLockerView()}
        {activeMethod === 'upload' && renderUploadView()}
        {activeMethod === 'assisted' && renderAssistedView()}
      </View>

      {/* Photo Picker Options BottomSheet */}
      <BottomSheet
        visible={activePickerSide !== null}
        onClose={() => setActivePickerSide(null)}
        title={t('verification.choosePhotoSource')}>
        <View style={styles.pickerModalContent}>
          <TouchableOpacity
            onPress={handlePickFromCamera}
            style={styles.pickerOptionRow}
            accessibilityRole="button"
            accessibilityLabel={t('verification.camera')}>
            <Ionicons name="camera-outline" size={24} color={colors.primary} style={{ marginRight: 12 }} />
            <Text style={styles.pickerOptionText}>{t('verification.camera')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handlePickFromGallery}
            style={styles.pickerOptionRow}
            accessibilityRole="button"
            accessibilityLabel={t('verification.gallery')}>
            <Ionicons name="images-outline" size={24} color={colors.primary} style={{ marginRight: 12 }} />
            <Text style={styles.pickerOptionText}>{t('verification.gallery')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handlePickDocumentFile}
            style={styles.pickerOptionRow}
            accessibilityRole="button"
            accessibilityLabel={t('verification.file')}>
            <Ionicons name="document-attach-outline" size={24} color={colors.primary} style={{ marginRight: 12 }} />
            <Text style={styles.pickerOptionText}>{t('verification.file')}</Text>
          </TouchableOpacity>
        </View>
      </BottomSheet>

      {/* Image Preview Modal */}
      <Modal visible={previewUri !== null} transparent animationType="fade" onRequestClose={() => setPreviewUri(null)}>
        <View style={styles.previewOverlay}>
          <TouchableOpacity onPress={() => setPreviewUri(null)} style={styles.closePreviewBtn}>
            <Ionicons name="close" size={28} color="#FFFFFF" />
          </TouchableOpacity>
          {previewUri && (
            <Image source={{ uri: previewUri }} style={styles.fullPreviewImage} resizeMode="contain" />
          )}
        </View>
      </Modal>

      {/* Toast Notification */}
      {toastMessage && (
        <View style={styles.toastContainer}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}
    </Screen>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  navHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  navTitle: {
    fontFamily: fontNames.sansSemiBold,
    color: colors.textPrimary,
  },
  contentArea: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xxl * 2,
  },
  prototypeRibbon: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radii.sm,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  prototypeRibbonText: {
    fontFamily: fontNames.sansMedium,
    color: '#92400E',
  },
  simulatedRibbon: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E0F2FE',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radii.sm,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  simulatedRibbonText: {
    fontFamily: fontNames.sansMedium,
    color: '#0369A1',
  },
  screenTitle: {
    fontFamily: fontNames.sansBold,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  screenSubtitle: {
    fontFamily: fontNames.sansRegular,
    color: colors.textSecondary,
    marginBottom: spacing.md,
    lineHeight: 20,
  },
  methodCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  methodCardRecommended: {
    borderColor: colors.success,
    borderWidth: 1.5,
  },
  recommendBadgeRow: {
    alignSelf: 'flex-start',
    marginBottom: 6,
  },
  methodCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  methodIconBox: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  methodTextGroup: {
    flex: 1,
    marginRight: spacing.xs,
  },
  methodTitle: {
    fontFamily: fontNames.sansSemiBold,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  methodDesc: {
    fontFamily: fontNames.sansRegular,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  privacyNoteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFFFFF',
    padding: spacing.sm,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: spacing.sm,
  },
  privacyNoteText: {
    flex: 1,
    fontFamily: fontNames.sansRegular,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  loadingTitle: {
    fontFamily: fontNames.sansSemiBold,
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  subtextNotice: {
    fontFamily: fontNames.sansRegular,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  successIconCircle: {
    width: 80,
    height: 80,
    borderRadius: radii.full,
    backgroundColor: colors.success,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  successTitle: {
    fontFamily: fontNames.sansBold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  successSubtext: {
    fontFamily: fontNames.sansRegular,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  consentHeading: {
    fontFamily: fontNames.sansBold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  consentDesc: {
    fontFamily: fontNames.sansRegular,
    color: colors.textSecondary,
    marginBottom: spacing.md,
    lineHeight: 20,
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoCardTitle: {
    fontFamily: fontNames.sansSemiBold,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  infoCardBody: {
    fontFamily: fontNames.sansRegular,
    color: colors.textPrimary,
    lineHeight: 18,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  bulletText: {
    fontFamily: fontNames.sansMedium,
    color: colors.textPrimary,
  },
  consentActions: {
    marginTop: spacing.md,
  },
  adminFeedbackCard: {
    backgroundColor: '#FEF3C7',
    borderRadius: radii.sm,
    padding: spacing.sm,
    borderLeftWidth: 4,
    borderLeftColor: colors.warning,
    marginBottom: spacing.md,
  },
  feedbackHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  feedbackTitle: {
    fontFamily: fontNames.sansSemiBold,
    color: '#92400E',
  },
  feedbackText: {
    fontFamily: fontNames.sansRegular,
    color: colors.textPrimary,
    lineHeight: 18,
  },
  fieldLabel: {
    fontFamily: fontNames.sansSemiBold,
    color: colors.textPrimary,
    marginBottom: 6,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.xs,
  },
  idChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#FFFFFF',
  },
  idChipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight + '20',
  },
  idChipText: {
    fontFamily: fontNames.sansMedium,
    color: colors.textSecondary,
    fontSize: 13,
  },
  idChipTextSelected: {
    color: colors.primary,
    fontFamily: fontNames.sansSemiBold,
  },
  slotsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  slotCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: radii.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  slotTitle: {
    fontFamily: fontNames.sansSemiBold,
    color: colors.textPrimary,
    marginBottom: 8,
  },
  emptySlot: {
    height: 120,
    borderRadius: radii.sm,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  emptySlotText: {
    fontFamily: fontNames.sansMedium,
    color: colors.primary,
    fontSize: 12,
    marginTop: 4,
  },
  thumbnailContainer: {
    borderRadius: radii.sm,
    overflow: 'hidden',
  },
  thumbnail: {
    width: '100%',
    height: 100,
    borderRadius: radii.sm,
    backgroundColor: '#E2E8F0',
  },
  pdfThumbnail: {
    width: '100%',
    height: 100,
    borderRadius: radii.sm,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 6,
  },
  docName: {
    fontSize: 11,
    fontFamily: fontNames.sansRegular,
    color: colors.textSecondary,
    marginTop: 4,
  },
  thumbActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  thumbActionBtn: {
    paddingVertical: 3,
    paddingHorizontal: 6,
  },
  thumbActionText: {
    fontFamily: fontNames.sansSemiBold,
    fontSize: 11,
    color: colors.primary,
  },
  thumbActionRemove: {},
  thumbActionRemoveText: {
    fontFamily: fontNames.sansSemiBold,
    fontSize: 11,
    color: colors.danger,
  },
  maxSizeHint: {
    fontFamily: fontNames.sansRegular,
    color: colors.textLight,
    marginTop: 6,
  },
  assistedOptionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  assistedOptionCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: radii.md,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  assistedOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight + '15',
  },
  assistedOptionText: {
    fontFamily: fontNames.sansMedium,
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 6,
  },
  assistedOptionTextSelected: {
    color: colors.primary,
    fontFamily: fontNames.sansSemiBold,
  },
  timeSlotsColumn: {
    backgroundColor: '#FFFFFF',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  timeSlotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  timeSlotRowSelected: {
    backgroundColor: colors.primaryLight + '10',
  },
  timeSlotText: {
    fontFamily: fontNames.sansRegular,
    color: colors.textPrimary,
    fontSize: 13,
  },
  timeSlotTextSelected: {
    fontFamily: fontNames.sansSemiBold,
    color: colors.primary,
  },
  pickerModalContent: {
    paddingVertical: spacing.sm,
  },
  pickerOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pickerOptionText: {
    fontFamily: fontNames.sansMedium,
    fontSize: 15,
    color: colors.textPrimary,
  },
  previewOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closePreviewBtn: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 10,
    padding: 8,
  },
  fullPreviewImage: {
    width: '90%',
    height: '70%',
  },
  toastContainer: {
    position: 'absolute',
    bottom: 24,
    left: 20,
    right: 20,
    backgroundColor: colors.textPrimary,
    borderRadius: radii.md,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  toastText: {
    color: '#FFFFFF',
    fontFamily: fontNames.sansMedium,
    fontSize: 13,
  },
});
