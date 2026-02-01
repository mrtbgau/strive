// User model for local authentication
export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  profilePhotoUri?: string;
  createdAt: number;
  updatedAt: number;
}

// Activity types supported
export type ActivityType = 'running' | 'walking' | 'cycling' | 'hiking';

// Activity status during recording
export type ActivityStatus = 'recording' | 'paused' | 'completed';

// Single GPS point recorded during activity
export interface GpsPoint {
  id: string;
  activityId: string;
  latitude: number;
  longitude: number;
  altitude?: number;
  accuracy: number;
  speed?: number;
  timestamp: number;
  isMoving: boolean;
}

// Complete activity record
export interface Activity {
  id: string;
  userId: string;
  type: ActivityType;
  status: ActivityStatus;
  startTime: number;
  endTime?: number;
  totalDurationMs: number;
  activeDurationMs: number;
  distanceMeters: number;
  averageSpeedMps: number;
  maxSpeedMps: number;
  averagePaceSecPerKm?: number;
  createdAt: number;
  updatedAt: number;
}

// Aggregated statistics for user dashboard
export interface ActivityStats {
  totalActivities: number;
  totalDistanceMeters: number;
  totalDurationMs: number;
  averageSpeedMps: number;
  byType: {
    [key in ActivityType]?: {
      count: number;
      distanceMeters: number;
      durationMs: number;
    };
  };
  lastActivityDate?: number;
}

// Current recording session state (in-memory)
export interface RecordingState {
  isRecording: boolean;
  isPaused: boolean;
  currentActivity: Activity | null;
  liveGpsPoints: GpsPoint[];
  currentDistance: number;
  currentDuration: number;
  currentSpeed: number;
  currentPace: number;
  pauseStartTime?: number;
  totalPausedTime: number;
}

// Permission status tracking
export interface PermissionStatus {
  locationForeground: 'granted' | 'denied' | 'undetermined';
  locationBackground: 'granted' | 'denied' | 'undetermined';
  notifications: 'granted' | 'denied' | 'undetermined';
}
