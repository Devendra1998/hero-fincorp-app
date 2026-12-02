import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS, RADII } from '../theme/tokens';

export type PillTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'primary';

const TONE_MAP: Record<PillTone, { bg: string; fg: string }> = {
  success: { bg: COLORS.successLight, fg: COLORS.success },
  warning: { bg: COLORS.warningLight, fg: COLORS.warning },
  danger: { bg: COLORS.dangerLight, fg: COLORS.danger },
  info: { bg: COLORS.infoLight, fg: COLORS.info },
  neutral: { bg: COLORS.surfaceMuted, fg: COLORS.textSecondary },
  primary: { bg: COLORS.primaryLight, fg: COLORS.primary },
};

interface StatusPillProps {
  label: string;
  tone?: PillTone;
}

export const StatusPill: React.FC<StatusPillProps> = ({ label, tone = 'neutral' }) => {
  const colors = TONE_MAP[tone];
  return (
    <View style={[styles.pill, { backgroundColor: colors.bg }]}>
      <Text style={[styles.text, { color: colors.fg }]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
