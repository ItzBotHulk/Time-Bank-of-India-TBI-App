import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, AppState, AppStateStatus } from 'react-native';
import { colors, radii, spacing, typography } from '../theme';
import { useAppStore } from '../store';
import { useTranslation } from '../i18n';

export interface TimerProps {
  startTimestamp?: string; // Stored ISO checkInAt timestamp
  initialSeconds?: number;
  isRunning?: boolean;
  label?: string;
  onTick?: (seconds: number) => void;
}

export const Timer: React.FC<TimerProps> = ({
  startTimestamp,
  initialSeconds = 0,
  isRunning = true,
  label = 'Time so far',
  onTick,
}) => {
  const textScale = useAppStore((state) => state.textScale);
  const { language } = useTranslation();

  const isStarted = !!startTimestamp && isRunning;

  // Computes exact elapsed seconds directly from start timestamp.
  // Survives app restarts, task kills, backgrounding, and screen locks.
  const computeElapsedSeconds = (): number => {
    if (startTimestamp) {
      const startTime = new Date(startTimestamp).getTime();
      if (!isNaN(startTime)) {
        return Math.max(0, Math.floor((Date.now() - startTime) / 1000));
      }
    }
    return initialSeconds;
  };

  const [seconds, setSeconds] = useState<number>(computeElapsedSeconds);

  useEffect(() => {
    if (!isStarted) return;

    // Immediately calculate time elapsed on mount or startTimestamp change
    const nowElapsed = computeElapsedSeconds();
    setSeconds(nowElapsed);
    if (onTick) onTick(nowElapsed);

    // Standard interval ticker
    const interval = setInterval(() => {
      const updated = computeElapsedSeconds();
      setSeconds(updated);
      if (onTick) onTick(updated);
    }, 1000);

    // AppState change listener: catches when phone screen is unlocked or app is reopened from background
    const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        const synced = computeElapsedSeconds();
        setSeconds(synced);
        if (onTick) onTick(synced);
      }
    });

    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [isStarted, startTimestamp, onTick]);

  const formatTime = (totalSeconds: number): string => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;

    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  };

  const notStartedText = language === 'hi' ? 'शुरू नहीं हुआ' : 'Not started';

  return (
    <View style={styles.card}>
      <Text style={[styles.label, { fontSize: Math.round(typography.sizes.bodySm * textScale) }]}>
        {label}
      </Text>
      {isStarted ? (
        <Text
          style={[
            styles.digits,
            { fontSize: Math.round(typography.sizes.timerDisplay * textScale) },
          ]}
          accessibilityRole="timer"
          accessibilityLabel={`${label}: ${formatTime(seconds)}`}>
          {formatTime(seconds)}
        </Text>
      ) : (
        <View style={styles.notStartedBox}>
          <Text
            style={[
              styles.notStartedDigits,
              { fontSize: Math.round(24 * textScale) },
            ]}
            accessibilityRole="text"
            accessibilityLabel={`${label}: ${notStartedText}`}>
            {notStartedText}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.primary,
    borderRadius: radii.xl,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: spacing.md,
    minHeight: 120,
  },
  label: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '500',
    marginBottom: spacing.xs,
  },
  digits: {
    color: colors.textInverse,
    fontWeight: '800',
    letterSpacing: 2,
    fontVariant: ['tabular-nums'],
  },
  notStartedBox: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: radii.md,
    marginTop: spacing.xs,
  },
  notStartedDigits: {
    color: colors.textInverse,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
