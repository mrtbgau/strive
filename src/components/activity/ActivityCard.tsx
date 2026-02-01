import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Activity } from '@/types/models';
import { GpsCalculations } from '@/services/location';
import { colors, spacing, borderRadius, fontSize, fontWeight } from '@/utils/theme';

interface ActivityCardProps {
  activity: Activity;
  onPress: () => void;
}

const typeLabels: Record<Activity['type'], string> = {
  running: 'Running',
  walking: 'Walking',
  cycling: 'Cycling',
  hiking: 'Hiking',
};

export function ActivityCard({ activity, onPress }: ActivityCardProps) {
  const distance = (activity.distanceMeters / 1000).toFixed(1);
  const duration = formatDurationShort(activity.activeDurationMs);

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.content}>
        <Text style={styles.type}>{typeLabels[activity.type]}</Text>
        <Text style={styles.stats}>
          {distance} km · {duration}
        </Text>
      </View>
      <Ionicons
        name="chevron-forward"
        size={20}
        color={colors.textMuted}
      />
    </TouchableOpacity>
  );
}

function formatDurationShort(ms: number): string {
  const totalMinutes = Math.floor(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  content: {
    flex: 1,
  },
  type: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  stats: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
});
