import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
  TextInputProps,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, spacing, typography } from '../theme';
import { fontNames } from '../theme/fonts';

export interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  helper?: string;
  error?: string;
  leadingIcon?: keyof typeof Ionicons.glyphMap;
  isPassword?: boolean;
  containerStyle?: ViewStyle;
  style?: ViewStyle;
  isHindi?: boolean;
}

export const TextField: React.FC<TextFieldProps> = ({
  label,
  helper,
  error,
  leadingIcon,
  isPassword = false,
  containerStyle,
  style,
  isHindi = false,
  value,
  onChangeText,
  placeholder,
  ...rest
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(!isPassword);

  const hasError = Boolean(error);
  const isDisabled = rest.editable === false;

  const borderColor = hasError
    ? colors.danger
    : isFocused
    ? colors.primary
    : colors.border;

  const backgroundColor = isDisabled ? colors.surfaceWarm : colors.surface;

  return (
    <View style={[styles.container, containerStyle]}>
      {/* Label */}
      {label && (
        <Text
          style={[
            styles.label,
            isHindi && styles.hindiText,
            hasError && { color: colors.danger },
          ]}
          maxFontSizeMultiplier={1.3}
        >
          {label}
        </Text>
      )}

      {/* Input Box */}
      <View
        style={[
          styles.inputWrap,
          {
            borderColor,
            backgroundColor,
          },
          isDisabled && styles.disabledWrap,
          style,
        ]}
      >
        {leadingIcon && (
          <View style={styles.leadingIconWrap}>
            <Ionicons
              name={leadingIcon}
              size={20}
              color={isFocused ? colors.primary : colors.textMuted}
            />
          </View>
        )}

        <TextInput
          style={[
            styles.input,
            leadingIcon ? { paddingLeft: 0 } : { paddingLeft: spacing.md },
            isPassword ? { paddingRight: 40 } : { paddingRight: spacing.md },
            isHindi && styles.hindiInput,
          ]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={isPassword && !showPassword}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          maxFontSizeMultiplier={1.3}
          {...rest}
        />

        {isPassword && (
          <TouchableOpacity
            style={styles.eyeBtn}
            onPress={() => setShowPassword((prev) => !prev)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
            accessibilityRole="button"
          >
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={colors.textSecondary}
            />
          </TouchableOpacity>
        )}
      </View>

      {/* Helper or Error Message */}
      {(hasError || helper) && (
        <Text
          style={[
            styles.helperText,
            hasError ? styles.errorText : styles.normalHelper,
            isHindi && styles.hindiText,
          ]}
          maxFontSizeMultiplier={1.3}
        >
          {hasError ? error : helper}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  label: {
    fontFamily: fontNames.sansSemiBold,
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 6,
    letterSpacing: 0.1,
  },
  hindiText: {
    fontFamily: fontNames.devanagariSemiBold,
    lineHeight: 20,
  },
  inputWrap: {
    height: 52,
    borderWidth: 1.2,
    borderRadius: radii.control,
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  disabledWrap: {
    opacity: 0.7,
    borderColor: colors.borderLight,
  },
  leadingIconWrap: {
    width: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    height: '100%',
    fontFamily: fontNames.sansRegular,
    fontSize: 15,
    color: colors.textPrimary,
    ...Platform.select({
      android: {
        includeFontPadding: false,
      },
    }),
  },
  hindiInput: {
    fontFamily: fontNames.devanagariRegular,
  },
  eyeBtn: {
    position: 'absolute',
    right: 12,
    height: 40,
    width: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  helperText: {
    fontSize: 12,
    marginTop: 4,
    lineHeight: 16,
  },
  normalHelper: {
    fontFamily: fontNames.sansRegular,
    color: colors.textMuted,
  },
  errorText: {
    fontFamily: fontNames.sansMedium,
    color: colors.danger,
    fontWeight: '500',
  },
});
