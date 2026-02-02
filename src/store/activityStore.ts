import { create } from 'zustand';
import * as Crypto from 'expo-crypto';
import {
  Activity,
  ActivityType,
  GpsPoint,
  RecordingState,
} from '@/types/models';
import { databaseService } from '@/services/database/DatabaseService';
import { locationService, GpsCalculations } from '@/services/location';
import { notificationService } from '@/services/notification';

const NOTIFICATION_UPDATE_INTERVAL_MS = 5000; // Update notification every 5 seconds
let lastNotificationUpdate = 0;

interface ActivityStore {
  // Recording state
  recording: RecordingState;

  // Actions
  startRecording: (userId: string, type: ActivityType) => Promise<void>;
  pauseRecording: () => void;
  resumeRecording: () => void;
  stopRecording: () => Promise<Activity | null>;
  addGpsPoint: (point: GpsPoint) => void;
  reset: () => void;
}

const initialRecordingState: RecordingState = {
  isRecording: false,
  isPaused: false,
  currentActivity: null,
  liveGpsPoints: [],
  currentDistance: 0,
  currentDuration: 0,
  currentSpeed: 0,
  currentPace: 0,
  totalPausedTime: 0,
};

export const useActivityStore = create<ActivityStore>((set, get) => ({
  recording: { ...initialRecordingState },

  startRecording: async (userId: string, type: ActivityType) => {
    const now = Date.now();
    const activityId = Crypto.randomUUID();

    const activity: Activity = {
      id: activityId,
      userId,
      type,
      status: 'recording',
      startTime: now,
      totalDurationMs: 0,
      activeDurationMs: 0,
      distanceMeters: 0,
      averageSpeedMps: 0,
      maxSpeedMps: 0,
      createdAt: now,
      updatedAt: now,
    };

    // Save to database
    await databaseService.createActivity(activity);

    // Set up location callback
    locationService.setLocationCallback((point) => {
      get().addGpsPoint(point);
    });

    // Start location tracking
    await locationService.startTracking(activityId);

    // Show notification
    await notificationService.showActivityNotification(0, 0, false);

    set({
      recording: {
        ...initialRecordingState,
        isRecording: true,
        currentActivity: activity,
      },
    });
  },

  pauseRecording: () => {
    const { recording } = get();
    if (!recording.isRecording || recording.isPaused) return;

    // Update notification to paused state
    notificationService.showActivityNotification(
      recording.currentDistance,
      recording.currentDuration,
      true
    );

    set({
      recording: {
        ...recording,
        isPaused: true,
        pauseStartTime: Date.now(),
      },
    });
  },

  resumeRecording: () => {
    const { recording } = get();
    if (!recording.isRecording || !recording.isPaused) return;

    const pausedDuration = recording.pauseStartTime
      ? Date.now() - recording.pauseStartTime
      : 0;

    // Update notification to recording state
    notificationService.showActivityNotification(
      recording.currentDistance,
      recording.currentDuration,
      false
    );

    set({
      recording: {
        ...recording,
        isPaused: false,
        pauseStartTime: undefined,
        totalPausedTime: recording.totalPausedTime + pausedDuration,
      },
    });
  },

  stopRecording: async () => {
    const { recording } = get();
    if (!recording.currentActivity) return null;

    // Stop location tracking
    await locationService.stopTracking();
    locationService.setLocationCallback(null);

    // Dismiss notification
    await notificationService.dismissActivityNotification();

    const now = Date.now();
    const { liveGpsPoints, totalPausedTime, currentActivity } = recording;

    // Calculate final metrics
    const totalDurationMs = now - currentActivity.startTime;
    const activeDurationMs = totalDurationMs - totalPausedTime;
    const distanceMeters = GpsCalculations.calculateTotalDistance(liveGpsPoints);
    const averageSpeedMps = GpsCalculations.calculateSpeed(
      distanceMeters,
      activeDurationMs
    );
    const maxSpeedMps = GpsCalculations.getMaxSpeed(liveGpsPoints);
    const averagePaceSecPerKm = GpsCalculations.calculatePace(
      distanceMeters,
      activeDurationMs
    );

    const completedActivity: Activity = {
      ...currentActivity,
      status: 'completed',
      endTime: now,
      totalDurationMs,
      activeDurationMs,
      distanceMeters,
      averageSpeedMps,
      maxSpeedMps,
      averagePaceSecPerKm,
      updatedAt: now,
    };

    // Save to database
    await databaseService.updateActivity(completedActivity);
    await databaseService.saveGpsPointsBatch(liveGpsPoints);

    // Reset state
    set({ recording: { ...initialRecordingState } });

    return completedActivity;
  },

  addGpsPoint: (point: GpsPoint) => {
    const { recording } = get();
    if (!recording.isRecording || recording.isPaused) return;

    const newPoints = [...recording.liveGpsPoints, point];
    const now = Date.now();

    // Calculate live metrics
    const currentDistance = GpsCalculations.calculateTotalDistance(newPoints);
    const activeDuration =
      now - (recording.currentActivity?.startTime ?? now) - recording.totalPausedTime;
    const currentSpeed = point.speed ?? 0;
    const currentPace = GpsCalculations.calculatePace(
      currentDistance,
      activeDuration
    );

    // Throttled notification update
    if (now - lastNotificationUpdate >= NOTIFICATION_UPDATE_INTERVAL_MS) {
      lastNotificationUpdate = now;
      notificationService.showActivityNotification(
        currentDistance,
        activeDuration,
        false
      );
    }

    set({
      recording: {
        ...recording,
        liveGpsPoints: newPoints,
        currentDistance,
        currentDuration: activeDuration,
        currentSpeed,
        currentPace,
      },
    });
  },

  reset: () => {
    set({ recording: { ...initialRecordingState } });
  },
}));
