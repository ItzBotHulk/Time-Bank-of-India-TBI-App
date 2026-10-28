import { Platform } from 'react-native';

export const fontNames = {
  // Plus Jakarta Sans (English)
  sansRegular: 'PlusJakartaSans_400Regular',
  sansMedium: 'PlusJakartaSans_500Medium',
  sansSemiBold: 'PlusJakartaSans_600SemiBold',
  sansBold: 'PlusJakartaSans_700Bold',
  sansExtraBold: 'PlusJakartaSans_800ExtraBold',

  // Noto Sans Devanagari (Hindi)
  devanagariRegular: 'NotoSansDevanagari_400Regular',
  devanagariMedium: 'NotoSansDevanagari_500Medium',
  devanagariSemiBold: 'NotoSansDevanagari_600SemiBold',
  devanagariBold: 'NotoSansDevanagari_700Bold',
};

/**
 * Returns the proper font family name with graceful fallback to system sans-serif.
 * Automatically accommodates Hindi typography needs (Noto Sans Devanagari).
 */
export const getFontFamily = (
  weight: '400' | '500' | '600' | '700' | '800' = '400',
  isHindi: boolean = false
): string => {
  if (isHindi) {
    switch (weight) {
      case '700':
      case '800':
        return fontNames.devanagariBold;
      case '600':
        return fontNames.devanagariSemiBold;
      case '500':
        return fontNames.devanagariMedium;
      case '400':
      default:
        return fontNames.devanagariRegular;
    }
  }

  switch (weight) {
    case '800':
      return fontNames.sansExtraBold;
    case '700':
      return fontNames.sansBold;
    case '600':
      return fontNames.sansSemiBold;
    case '500':
      return fontNames.sansMedium;
    case '400':
    default:
      return fontNames.sansRegular;
  }
};
