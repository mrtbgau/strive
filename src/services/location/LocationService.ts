import { GpsPoint, PermissionStatus } from "@/types/models";
import * as Crypto from "expo-crypto";
import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";
import { GpsCalculations } from "./GpsCalculations";

export const BACKGROUND_LOCATION_TASK = "strive-background-location";

// Configuration constants matching requirements
export const LOCATION_CONFIG = {
  MOVING_INTERVAL_MS: 2000, // 2 seconds while moving
  PAUSED_INTERVAL_MS: 7000, // 7 seconds while paused
  MIN_DISTANCE_METERS: 7, // 5-10 meter threshold
  ACCURACY: Location.Accuracy.BestForNavigation,
  MOVING_SPEED_THRESHOLD: 0.5, // m/s - above this = moving
};

type LocationCallback = (point: GpsPoint) => void;

class LocationService {
  private static instance: LocationService;
  private isTracking = false;
  private currentActivityId: string | null = null;
  private lastPoint: GpsPoint | null = null;
  private locationCallback: LocationCallback | null = null;
  private foregroundSubscription: Location.LocationSubscription | null = null;

  static getInstance(): LocationService {
    if (!LocationService.instance) {
      LocationService.instance = new LocationService();
    }
    return LocationService.instance;
  }

  async requestPermissions(): Promise<PermissionStatus> {
    // Request foreground first
    const foreground = await Location.requestForegroundPermissionsAsync();

    if (foreground.status !== "granted") {
      return {
        locationForeground: "denied",
        locationBackground: "denied",
        notifications: "undetermined",
      };
    }

    // Then request background
    const background = await Location.requestBackgroundPermissionsAsync();

    return {
      locationForeground: foreground.status as "granted" | "denied",
      locationBackground: background.status as "granted" | "denied",
      notifications: "undetermined",
    };
  }

  async checkPermissions(): Promise<PermissionStatus> {
    const foreground = await Location.getForegroundPermissionsAsync();
    const background = await Location.getBackgroundPermissionsAsync();

    return {
      locationForeground: foreground.status as
        | "granted"
        | "denied"
        | "undetermined",
      locationBackground: background.status as
        | "granted"
        | "denied"
        | "undetermined",
      notifications: "undetermined",
    };
  }

  async getCurrentLocation(): Promise<Location.LocationObject | null> {
    try {
      return await Location.getCurrentPositionAsync({
        accuracy: LOCATION_CONFIG.ACCURACY,
      });
    } catch {
      return null;
    }
  }

  setLocationCallback(callback: LocationCallback | null): void {
    this.locationCallback = callback;
  }

  async startTracking(activityId: string): Promise<void> {
    this.currentActivityId = activityId;
    this.isTracking = true;
    this.lastPoint = null;

    // Start foreground location updates
    this.foregroundSubscription = await Location.watchPositionAsync(
      {
        accuracy: LOCATION_CONFIG.ACCURACY,
        timeInterval: LOCATION_CONFIG.MOVING_INTERVAL_MS,
        distanceInterval: LOCATION_CONFIG.MIN_DISTANCE_METERS,
      },
      (location) => {
        this.processLocationUpdate(location);
      },
    );

    // Start background location updates
    const isBackgroundDefined = await TaskManager.isTaskDefined(
      BACKGROUND_LOCATION_TASK,
    );

    if (isBackgroundDefined) {
      const isRunning = await Location.hasStartedLocationUpdatesAsync(
        BACKGROUND_LOCATION_TASK,
      );

      if (!isRunning) {
        await Location.startLocationUpdatesAsync(BACKGROUND_LOCATION_TASK, {
          accuracy: LOCATION_CONFIG.ACCURACY,
          timeInterval: LOCATION_CONFIG.MOVING_INTERVAL_MS,
          distanceInterval: LOCATION_CONFIG.MIN_DISTANCE_METERS,
          foregroundService: {
            notificationTitle: "Strive - Enregistrement d'activité",
            notificationBody: "Votre activité est en cours de suivi",
            notificationColor: "#3DFFA2",
          },
          pausesUpdatesAutomatically: false,
          activityType: Location.ActivityType.Fitness,
        });
      }
    }
  }

  async stopTracking(): Promise<void> {
    this.isTracking = false;
    this.currentActivityId = null;
    this.lastPoint = null;

    // Stop foreground subscription
    if (this.foregroundSubscription) {
      this.foregroundSubscription.remove();
      this.foregroundSubscription = null;
    }

    // Stop background updates
    try {
      const isRunning = await Location.hasStartedLocationUpdatesAsync(
        BACKGROUND_LOCATION_TASK,
      );
      if (isRunning) {
        await Location.stopLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
      }
    } catch (error) {
      console.log("Error stopping background location:", error);
    }
  }

  private processLocationUpdate(location: Location.LocationObject): void {
    if (!this.currentActivityId || !this.isTracking) return;

    // Apply minimum distance filter
    if (this.lastPoint) {
      const distance = GpsCalculations.calculateDistance(
        this.lastPoint.latitude,
        this.lastPoint.longitude,
        location.coords.latitude,
        location.coords.longitude,
      );

      if (distance < LOCATION_CONFIG.MIN_DISTANCE_METERS) {
        return; // Skip this point
      }
    }

    const gpsPoint: GpsPoint = {
      id: Crypto.randomUUID(),
      activityId: this.currentActivityId,
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      altitude: location.coords.altitude ?? undefined,
      accuracy: location.coords.accuracy ?? 0,
      speed: location.coords.speed ?? undefined,
      timestamp: location.timestamp,
      isMoving:
        (location.coords.speed ?? 0) > LOCATION_CONFIG.MOVING_SPEED_THRESHOLD,
    };

    this.lastPoint = gpsPoint;

    // Notify callback
    if (this.locationCallback) {
      this.locationCallback(gpsPoint);
    }
  }

  // Called from background task
  processBackgroundLocations(locations: Location.LocationObject[]): void {
    for (const location of locations) {
      this.processLocationUpdate(location);
    }
  }

  getCurrentActivityId(): string | null {
    return this.currentActivityId;
  }

  isCurrentlyTracking(): boolean {
    return this.isTracking;
  }
}

export const locationService = LocationService.getInstance();
