import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { colors, spacing, borderRadius, fontSize, fontWeight } from '@/utils/theme';

interface StatsCardProps {
  label: string;
  value: string;
  style?: ViewStyle;
  fullWidth?: boolean;
}

export function StatsCard({ label, value, style, fullWidth = false }: StatsCardProps) {
  return (
    <View style={[styles.card, fullWidth && styles.fullWidth, style]}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.cardBackground,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: spacing.md,
    flex: 1,
    minHeight: 80,
  },
  fullWidth: {
    flex: undefined,
    width: '100%',
  },
  label: {
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginBottom: spacing.xs,
  },
  value: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
});
