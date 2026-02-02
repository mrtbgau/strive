import { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { StatsCard, RecordingControls } from '@/components/activity';
import { useActivityStore } from '@/store/activityStore';
import { useAuthStore } from '@/store/authStore';
import { locationService, GpsCalculations } from '@/services/location';
import { useNotificationActions } from '@/hooks/useNotificationActions';
import { ActivityType } from '@/types/models';
import { colors, spacing, fontSize, fontWeight, borderRadius } from '@/utils/theme';

const { width } = Dimensions.get('window');
const MAP_HEIGHT = 250;

export default function RecordScreen() {
  const router = useRouter();
  const mapRef = useRef<MapView>(null);
  const { user } = useAuthStore();
  const { recording, startRecording, pauseRecording, resumeRecording, stopRecording } =
    useActivityStore();

  // Connect notification actions to store
  useNotificationActions();

  const [currentLocation, setCurrentLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [activityType] = useState<ActivityType>('running');
  const [elapsedTime, setElapsedTime] = useState(0);

  // Get current location on mount
  useEffect(() => {
    (async () => {
      const location = await locationService.getCurrentLocation();
      if (location) {
        setCurrentLocation({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        });
      }
    })();
  }, []);

  // Update elapsed time every second when recording
  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (recording.isRecording && !recording.isPaused) {
      interval = setInterval(() => {
        const now = Date.now();
        const start = recording.currentActivity?.startTime ?? now;
        const elapsed = now - start - recording.totalPausedTime;
        setElapsedTime(elapsed);
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [recording.isRecording, recording.isPaused, recording.currentActivity?.startTime, recording.totalPausedTime]);

  // Update map region when GPS points change
  useEffect(() => {
    if (recording.liveGpsPoints.length > 0 && mapRef.current) {
      const lastPoint = recording.liveGpsPoints[recording.liveGpsPoints.length - 1];
      mapRef.current.animateToRegion({
        latitude: lastPoint.latitude,
        longitude: lastPoint.longitude,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      });
    }
  }, [recording.liveGpsPoints]);

  const handleStart = async () => {
    if (!user) {
      Alert.alert('Erreur', "Veuillez vous connecter pour commencer l'enregistrement");
      return;
    }

    const permissions = await locationService.checkPermissions();
    if (permissions.locationForeground !== 'granted') {
      const result = await locationService.requestPermissions();
      if (result.locationForeground !== 'granted') {
        Alert.alert(
          'Permission requise',
          'La permission de localisation est nécessaire pour enregistrer les activités.'
        );
        return;
      }
    }

    try {
      await startRecording(user.id, activityType);
    } catch (error) {
      Alert.alert('Erreur', "Impossible de démarrer l'enregistrement");
    }
  };

  const handleStop = async () => {
    Alert.alert("Arrêter l'enregistrement", 'Êtes-vous sûr de vouloir arrêter ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Arrêter',
        style: 'destructive',
        onPress: async () => {
          const activity = await stopRecording();
          if (activity) {
            router.push(`/(app)/activity/${activity.id}`);
          }
          setElapsedTime(0);
        },
      },
    ]);
  };

  const routeCoordinates = recording.liveGpsPoints.map((point) => ({
    latitude: point.latitude,
    longitude: point.longitude,
  }));

  const initialRegion = currentLocation
    ? {
        ...currentLocation,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      }
    : {
        latitude: 37.7749,
        longitude: -122.4194,
        latitudeDelta: 0.1,
        longitudeDelta: 0.1,
      };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Suivi GPS</Text>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.mapContainer}>
        <MapView
          ref={mapRef}
          style={styles.map}
          initialRegion={initialRegion}
          showsUserLocation
          showsMyLocationButton={false}
        >
          {routeCoordinates.length > 1 && (
            <Polyline
              coordinates={routeCoordinates}
              strokeColor={colors.primary}
              strokeWidth={4}
            />
          )}
          {routeCoordinates.length > 0 && (
            <Marker
              coordinate={routeCoordinates[routeCoordinates.length - 1]}
              pinColor={colors.primary}
            />
          )}
        </MapView>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statsRow}>
          <StatsCard
            label="Temps"
            value={GpsCalculations.formatDuration(
              recording.isRecording ? elapsedTime : 0
            )}
          />
          <View style={{ width: spacing.md }} />
          <StatsCard
            label="Distance"
            value={`${(recording.currentDistance / 1000).toFixed(2)} km`}
          />
        </View>

        <StatsCard
          label="Vitesse"
          value={GpsCalculations.formatSpeed(recording.currentSpeed)}
          fullWidth
          style={{ marginTop: spacing.md }}
        />
      </View>

      <View style={styles.controlsContainer}>
        <RecordingControls
          isRecording={recording.isRecording}
          isPaused={recording.isPaused}
          onStart={handleStart}
          onPause={pauseRecording}
          onResume={resumeRecording}
          onStop={handleStop}
        />
      </View>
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
  backButton: {
    padding: spacing.sm,
    marginLeft: -spacing.sm,
  },
  title: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  placeholder: {
    width: 40,
  },
  mapContainer: {
    height: MAP_HEIGHT,
    marginHorizontal: spacing.lg,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
  },
  map: {
    flex: 1,
  },
  statsContainer: {
    padding: spacing.lg,
  },
  statsRow: {
    flexDirection: 'row',
  },
  controlsContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingBottom: spacing.xl,
  },
});
