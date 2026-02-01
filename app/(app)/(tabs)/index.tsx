import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StatsCard, ActivityCard } from '@/components/activity';
import { FilterChip } from '@/components/ui';
import { useAuthStore } from '@/store/authStore';
import { databaseService } from '@/services/database/DatabaseService';
import { Activity, ActivityStats, ActivityType } from '@/types/models';
import { colors, spacing, fontSize, fontWeight, borderRadius } from '@/utils/theme';

type FilterType = 'all' | ActivityType;

const filters: { key: FilterType; label: string }[] = [
  { key: 'all', label: 'Toutes' },
  { key: 'running', label: 'Course' },
  { key: 'cycling', label: 'Vélo' },
  { key: 'walking', label: 'Marche' },
];

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuthStore();

  const [stats, setStats] = useState<ActivityStats | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<FilterType>('all');
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    if (!user) return;

    try {
      const [statsData, activitiesData] = await Promise.all([
        databaseService.getUserStatistics(user.id),
        databaseService.getActivitiesByUser(
          user.id,
          selectedFilter === 'all' ? undefined : selectedFilter
        ),
      ]);

      setStats(statsData);
      setActivities(activitiesData);
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  }, [user, selectedFilter]);

  // Reload data when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const formatDuration = (ms: number): string => {
    const hours = Math.floor(ms / 3600000);
    const minutes = Math.floor((ms % 3600000) / 60000);
    return `${hours}h ${minutes}m`;
  };

  const formatDistance = (meters: number): string => {
    return `${Math.round(meters / 1000)} km`;
  };

  const formatSpeed = (mps: number): string => {
    return `${(mps * 3.6).toFixed(0)} km/h`;
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Activités</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => router.push('/(app)/(tabs)/record')}
        >
          <Ionicons name="add" size={28} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        <Text style={styles.sectionTitle}>Résumé</Text>

        <View style={styles.statsGrid}>
          <View style={styles.statsRow}>
            <StatsCard
              label="Distance totale"
              value={formatDistance(stats?.totalDistanceMeters ?? 0)}
            />
            <View style={{ width: spacing.md }} />
            <StatsCard
              label="Temps total"
              value={formatDuration(stats?.totalDurationMs ?? 0)}
            />
          </View>
          <View style={[styles.statsRow, { marginTop: spacing.md }]}>
            <StatsCard
              label="Vitesse moyenne"
              value={formatSpeed(stats?.averageSpeedMps ?? 0)}
            />
            <View style={{ width: spacing.md }} />
            <StatsCard
              label="Nombre d'activités"
              value={String(stats?.totalActivities ?? 0)}
            />
          </View>
        </View>

        <Text style={[styles.sectionTitle, { marginTop: spacing.xl }]}>
          Activités passées
        </Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filtersContainer}
          contentContainerStyle={styles.filtersContent}
        >
          {filters.map((filter) => (
            <FilterChip
              key={filter.key}
              label={filter.label}
              selected={selectedFilter === filter.key}
              onPress={() => setSelectedFilter(filter.key)}
            />
          ))}
        </ScrollView>

        <View style={styles.activitiesList}>
          {activities.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>Aucune activité</Text>
              <Text style={styles.emptySubtext}>
                Commencez un enregistrement pour voir vos activités ici
              </Text>
            </View>
          ) : (
            activities.map((activity) => (
              <ActivityCard
                key={activity.id}
                activity={activity}
                onPress={() => router.push(`/(app)/activity/${activity.id}`)}
              />
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  title: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  addButton: {
    padding: spacing.xs,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingTop: 0,
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  statsGrid: {},
  statsRow: {
    flexDirection: 'row',
  },
  filtersContainer: {
    marginBottom: spacing.md,
  },
  filtersContent: {
    paddingRight: spacing.lg,
  },
  activitiesList: {
    marginTop: spacing.sm,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  emptyText: {
    fontSize: fontSize.md,
    color: colors.textMuted,
    marginBottom: spacing.xs,
  },
  emptySubtext: {
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
});
