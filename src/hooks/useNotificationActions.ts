import { useEffect } from 'react';
import { notificationService, NotificationAction } from '@/services/notification';
import { useActivityStore } from '@/store/activityStore';

export function useNotificationActions(): void {
  const { pauseRecording, resumeRecording, stopRecording, recording } = useActivityStore();

  useEffect(() => {
    const handleAction = (action: NotificationAction) => {
      switch (action) {
        case 'PAUSE':
          if (recording.isRecording && !recording.isPaused) {
            pauseRecording();
          }
          break;
        case 'RESUME':
          if (recording.isRecording && recording.isPaused) {
            resumeRecording();
          }
          break;
        case 'STOP':
          if (recording.isRecording) {
            stopRecording();
          }
          break;
      }
    };

    notificationService.setActionHandler(handleAction);

    return () => {
      notificationService.setActionHandler(null);
    };
  }, [recording.isRecording, recording.isPaused, pauseRecording, resumeRecording, stopRecording]);
}
