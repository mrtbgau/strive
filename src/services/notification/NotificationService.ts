import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export const ACTIVITY_NOTIFICATION_CATEGORY = 'ACTIVITY_TRACKING';
export const ACTIVITY_NOTIFICATION_ID = 'activity-tracking-notification';

export type NotificationAction = 'PAUSE' | 'RESUME' | 'STOP';

class NotificationService {
  private static instance: NotificationService;
  private responseListener: Notifications.EventSubscription | null = null;
  private actionHandler: ((action: NotificationAction) => void) | null = null;
  private isInitialized = false;

  static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    // Request permissions
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') {
      console.log('Notification permission not granted');
      return;
    }

    // Set notification handler for foreground display
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
        priority: Notifications.AndroidNotificationPriority.MAX,
      }),
    });

    // Define notification category with action buttons (Android only)
    if (Platform.OS === 'android') {
      await Notifications.setNotificationCategoryAsync(ACTIVITY_NOTIFICATION_CATEGORY, [
        {
          identifier: 'PAUSE',
          buttonTitle: 'Pause',
          options: { opensAppToForeground: false },
        },
        {
          identifier: 'RESUME',
          buttonTitle: 'Reprendre',
          options: { opensAppToForeground: false },
        },
        {
          identifier: 'STOP',
          buttonTitle: 'Arrêter',
          options: { opensAppToForeground: false },
        },
      ]);
    }

    // Listen for notification responses (button presses)
    this.responseListener = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const actionId = response.actionIdentifier;
        if (this.actionHandler && ['PAUSE', 'RESUME', 'STOP'].includes(actionId)) {
          this.actionHandler(actionId as NotificationAction);
        }
      }
    );

    this.isInitialized = true;
  }

  setActionHandler(handler: ((action: NotificationAction) => void) | null): void {
    this.actionHandler = handler;
  }

  async showActivityNotification(
    distanceMeters: number,
    durationMs: number,
    isPaused: boolean
  ): Promise<void> {
    const formattedDistance = (distanceMeters / 1000).toFixed(2);
    const formattedDuration = this.formatDuration(durationMs);
    const status = isPaused ? 'En pause' : 'Enregistrement';

    await Notifications.scheduleNotificationAsync({
      identifier: ACTIVITY_NOTIFICATION_ID,
      content: {
        title: `${status} - ${formattedDuration}`,
        body: `Distance: ${formattedDistance} km`,
        categoryIdentifier: ACTIVITY_NOTIFICATION_CATEGORY,
        sticky: true,
        autoDismiss: false,
        data: { isPaused },
      },
      trigger: null, // Show immediately
    });
  }

  async dismissActivityNotification(): Promise<void> {
    await Notifications.dismissNotificationAsync(ACTIVITY_NOTIFICATION_ID);
  }

  private formatDuration(ms: number): string {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }

  cleanup(): void {
    if (this.responseListener) {
      this.responseListener.remove();
      this.responseListener = null;
    }
  }
}

export const notificationService = NotificationService.getInstance();
