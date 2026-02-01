import * as TaskManager from 'expo-task-manager';
import * as Location from 'expo-location';
import { BACKGROUND_LOCATION_TASK, locationService } from './LocationService';

// IMPORTANT: This file must be imported at the app entry point
// to ensure the background task is defined before it's used

TaskManager.defineTask(BACKGROUND_LOCATION_TASK, async ({ data, error }) => {
  if (error) {
    console.error('[BackgroundLocation] Error:', error);
    return;
  }

  if (data) {
    const { locations } = data as { locations: Location.LocationObject[] };
    locationService.processBackgroundLocations(locations);
  }
});

export const isBackgroundTaskDefined = async (): Promise<boolean> => {
  return await TaskManager.isTaskDefined(BACKGROUND_LOCATION_TASK);
};
