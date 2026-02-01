export { locationService, BACKGROUND_LOCATION_TASK, LOCATION_CONFIG } from './LocationService';
export { GpsCalculations } from './GpsCalculations';
export { isBackgroundTaskDefined } from './BackgroundTask';

// Import BackgroundTask to ensure the task is defined
import './BackgroundTask';
