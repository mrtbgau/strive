import { GpsPoint } from '@/types/models';

export class GpsCalculations {
  /**
   * Calculate distance between two GPS points using Haversine formula
   * @returns Distance in meters
   */
  static calculateDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number {
    const R = 6371000; // Earth's radius in meters
    const dLat = this.toRadians(lat2 - lat1);
    const dLon = this.toRadians(lon2 - lon1);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(lat1)) *
        Math.cos(this.toRadians(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private static toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  /**
   * Calculate total distance from array of GPS points
   * @returns Total distance in meters
   */
  static calculateTotalDistance(points: GpsPoint[]): number {
    if (points.length < 2) return 0;

    let totalDistance = 0;
    for (let i = 1; i < points.length; i++) {
      totalDistance += this.calculateDistance(
        points[i - 1].latitude,
        points[i - 1].longitude,
        points[i].latitude,
        points[i].longitude
      );
    }
    return totalDistance;
  }

  /**
   * Calculate speed in m/s
   */
  static calculateSpeed(distanceMeters: number, durationMs: number): number {
    if (durationMs === 0) return 0;
    return distanceMeters / (durationMs / 1000);
  }

  /**
   * Calculate pace in seconds per kilometer
   */
  static calculatePace(distanceMeters: number, durationMs: number): number {
    if (distanceMeters === 0) return 0;
    const durationSec = durationMs / 1000;
    const distanceKm = distanceMeters / 1000;
    return durationSec / distanceKm;
  }

  /**
   * Format pace as "MM:SS /km"
   */
  static formatPace(paceSecPerKm: number): string {
    if (!paceSecPerKm || paceSecPerKm === Infinity) return '--:--';
    const minutes = Math.floor(paceSecPerKm / 60);
    const seconds = Math.floor(paceSecPerKm % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  /**
   * Format duration as "HH:MM:SS"
   */
  static formatDuration(durationMs: number): string {
    const totalSeconds = Math.floor(durationMs / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds
        .toString()
        .padStart(2, '0')}`;
    }
    return `${minutes.toString().padStart(2, '0')}:${seconds
      .toString()
      .padStart(2, '0')}`;
  }

  /**
   * Format distance with appropriate units
   */
  static formatDistance(meters: number): string {
    if (meters < 1000) {
      return `${Math.round(meters)} m`;
    }
    return `${(meters / 1000).toFixed(2)} km`;
  }

  /**
   * Format speed in km/h
   */
  static formatSpeed(mps: number): string {
    const kmh = mps * 3.6;
    return `${kmh.toFixed(2)} km/h`;
  }

  /**
   * Get max speed from GPS points
   */
  static getMaxSpeed(points: GpsPoint[]): number {
    return points.reduce((max, point) => {
      const speed = point.speed ?? 0;
      return speed > max ? speed : max;
    }, 0);
  }
}
