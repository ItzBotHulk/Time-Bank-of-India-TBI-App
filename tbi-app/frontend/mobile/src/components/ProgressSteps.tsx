import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, spacing } from '../theme';
import { fontNames } from '../theme/fonts';

export interface StepItem {
  id: string;
  label: string;
}

export interface ProgressStepsProps {
  steps: StepItem[];
  activeStepIndex: number;
  isHindi?: boolean;
}

export const ProgressSteps: React.FC<ProgressStepsProps> = ({
  steps,
  activeStepIndex,
  isHindi = false,
}) => {
  return (
    <View style={styles.container}>
      {steps.map((step, idx) => {
        const isCompleted = idx < activeStepIndex;
        const isActive = idx === activeStepIndex;

        return (
          <React.Fragment key={step.id}>
            {/* Step Node */}
            <View style={styles.stepNode}>
              <View
                style={[
                  styles.circle,
                  isCompleted && styles.circleCompleted,
                  isActive && styles.circleActive,
                  !isCompleted && !isActive && styles.circleInactive,
                ]}
              >
                {isCompleted ? (
                  <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                ) : (
                  <Text
                    style={[
                      styles.circleText,
                      isActive ? styles.textActive : styles.textInactive,
                    ]}
                  >
                    {idx + 1}
                  </Text>
                )}
              </View>

              <Text
                style={[
                  styles.label,
                  isActive && styles.labelActive,
                  isCompleted && styles.labelCompleted,
                  isHindi && styles.hindiLabel,
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.2}
              >
                {step.label}
              </Text>
            </View>

            {/* Connecting Line between steps */}
            {idx < steps.length - 1 && (
              <View
                style={[
                  styles.connector,
                  idx < activeStepIndex && styles.connectorCompleted,
                ]}
              />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    marginBottom: spacing.md,
  },
  stepNode: {
    alignItems: 'center',
    gap: 4,
    minWidth: 48,
  },
  circle: {
    width: 28,
    height: 28,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleCompleted: {
    backgroundColor: colors.primary,
  },
  circleActive: {
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  circleInactive: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  circleText: {
    fontFamily: fontNames.sansBold,
    fontSize: 12,
    fontWeight: '700',
  },
  textActive: {
    color: '#FFFFFF',
  },
  textInactive: {
    color: colors.textMuted,
  },
  label: {
    fontFamily: fontNames.sansMedium,
    fontSize: 11,
    color: colors.textMuted,
    textAlign: 'center',
  },
  labelActive: {
    fontFamily: fontNames.sansBold,
    color: colors.primary,
    fontWeight: '700',
  },
  labelCompleted: {
    color: colors.textSecondary,
  },
  hindiLabel: {
    fontFamily: fontNames.devanagariMedium,
    fontSize: 11,
  },
  connector: {
    flex: 1,
    height: 2,
    backgroundColor: colors.borderLight,
    marginBottom: 16,
    marginHorizontal: 4,
  },
  connectorCompleted: {
    backgroundColor: colors.primary,
  },
});
