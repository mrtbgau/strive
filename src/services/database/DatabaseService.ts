import * as SQLite from 'expo-sqlite';
import { User, Activity, GpsPoint, ActivityStats, ActivityType } from '@/types/models';

const DB_NAME = 'strive.db';

class DatabaseService {
  private static instance: DatabaseService;
  private db: SQLite.SQLiteDatabase | null = null;

  static getInstance(): DatabaseService {
    if (!DatabaseService.instance) {
      DatabaseService.instance = new DatabaseService();
    }
    return DatabaseService.instance;
  }

  async initialize(): Promise<void> {
    if (this.db) return;

    this.db = await SQLite.openDatabaseAsync(DB_NAME);
    await this.runMigrations();
  }

  private async runMigrations(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        profile_photo_uri TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS activities (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        type TEXT NOT NULL,
        status TEXT NOT NULL,
        start_time INTEGER NOT NULL,
        end_time INTEGER,
        total_duration_ms INTEGER DEFAULT 0,
        active_duration_ms INTEGER DEFAULT 0,
        distance_meters REAL DEFAULT 0,
        average_speed_mps REAL DEFAULT 0,
        max_speed_mps REAL DEFAULT 0,
        average_pace_sec_per_km REAL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id)
      );

      CREATE TABLE IF NOT EXISTS gps_points (
        id TEXT PRIMARY KEY,
        activity_id TEXT NOT NULL,
        latitude REAL NOT NULL,
        longitude REAL NOT NULL,
        altitude REAL,
        accuracy REAL NOT NULL,
        speed REAL,
        timestamp INTEGER NOT NULL,
        is_moving INTEGER NOT NULL,
        FOREIGN KEY (activity_id) REFERENCES activities(id)
      );

      CREATE INDEX IF NOT EXISTS idx_activities_user ON activities(user_id);
      CREATE INDEX IF NOT EXISTS idx_activities_status ON activities(status);
      CREATE INDEX IF NOT EXISTS idx_gps_points_activity ON gps_points(activity_id);
      CREATE INDEX IF NOT EXISTS idx_gps_points_timestamp ON gps_points(timestamp);
    `);
  }

  // ==================== User Operations ====================

  async createUser(user: User): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    await this.db.runAsync(
      `INSERT INTO users (id, name, email, password_hash, profile_photo_uri, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        user.id,
        user.name,
        user.email,
        user.passwordHash,
        user.profilePhotoUri ?? null,
        user.createdAt,
        user.updatedAt,
      ]
    );
  }

  async getUserByEmail(email: string): Promise<User | null> {
    if (!this.db) throw new Error('Database not initialized');

    const result = await this.db.getFirstAsync<{
      id: string;
      name: string;
      email: string;
      password_hash: string;
      profile_photo_uri: string | null;
      created_at: number;
      updated_at: number;
    }>('SELECT * FROM users WHERE email = ?', [email]);

    if (!result) return null;

    return {
      id: result.id,
      name: result.name,
      email: result.email,
      passwordHash: result.password_hash,
      profilePhotoUri: result.profile_photo_uri ?? undefined,
      createdAt: result.created_at,
      updatedAt: result.updated_at,
    };
  }

  async getUserById(id: string): Promise<User | null> {
    if (!this.db) throw new Error('Database not initialized');

    const result = await this.db.getFirstAsync<{
      id: string;
      name: string;
      email: string;
      password_hash: string;
      profile_photo_uri: string | null;
      created_at: number;
      updated_at: number;
    }>('SELECT * FROM users WHERE id = ?', [id]);

    if (!result) return null;

    return {
      id: result.id,
      name: result.name,
      email: result.email,
      passwordHash: result.password_hash,
      profilePhotoUri: result.profile_photo_uri ?? undefined,
      createdAt: result.created_at,
      updatedAt: result.updated_at,
    };
  }

  async updateUser(user: User): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    await this.db.runAsync(
      `UPDATE users SET name = ?, email = ?, profile_photo_uri = ?, updated_at = ?
       WHERE id = ?`,
      [user.name, user.email, user.profilePhotoUri ?? null, Date.now(), user.id]
    );
  }

  // ==================== Activity Operations ====================

  async createActivity(activity: Activity): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    await this.db.runAsync(
      `INSERT INTO activities
       (id, user_id, type, status, start_time, end_time, total_duration_ms, active_duration_ms,
        distance_meters, average_speed_mps, max_speed_mps, average_pace_sec_per_km, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        activity.id,
        activity.userId,
        activity.type,
        activity.status,
        activity.startTime,
        activity.endTime ?? null,
        activity.totalDurationMs,
        activity.activeDurationMs,
        activity.distanceMeters,
        activity.averageSpeedMps,
        activity.maxSpeedMps,
        activity.averagePaceSecPerKm ?? null,
        activity.createdAt,
        activity.updatedAt,
      ]
    );
  }

  async updateActivity(activity: Activity): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    await this.db.runAsync(
      `UPDATE activities SET
        status = ?, end_time = ?, total_duration_ms = ?, active_duration_ms = ?,
        distance_meters = ?, average_speed_mps = ?, max_speed_mps = ?,
        average_pace_sec_per_km = ?, updated_at = ?
       WHERE id = ?`,
      [
        activity.status,
        activity.endTime ?? null,
        activity.totalDurationMs,
        activity.activeDurationMs,
        activity.distanceMeters,
        activity.averageSpeedMps,
        activity.maxSpeedMps,
        activity.averagePaceSecPerKm ?? null,
        Date.now(),
        activity.id,
      ]
    );
  }

  async getActivityById(id: string): Promise<Activity | null> {
    if (!this.db) throw new Error('Database not initialized');

    const result = await this.db.getFirstAsync<{
      id: string;
      user_id: string;
      type: string;
      status: string;
      start_time: number;
      end_time: number | null;
      total_duration_ms: number;
      active_duration_ms: number;
      distance_meters: number;
      average_speed_mps: number;
      max_speed_mps: number;
      average_pace_sec_per_km: number | null;
      created_at: number;
      updated_at: number;
    }>('SELECT * FROM activities WHERE id = ?', [id]);

    if (!result) return null;

    return this.mapRowToActivity(result);
  }

  async getActivitiesByUser(
    userId: string,
    type?: ActivityType
  ): Promise<Activity[]> {
    if (!this.db) throw new Error('Database not initialized');

    let query = 'SELECT * FROM activities WHERE user_id = ? AND status = ?';
    const params: (string | number)[] = [userId, 'completed'];

    if (type) {
      query += ' AND type = ?';
      params.push(type);
    }

    query += ' ORDER BY start_time DESC';

    const results = await this.db.getAllAsync<{
      id: string;
      user_id: string;
      type: string;
      status: string;
      start_time: number;
      end_time: number | null;
      total_duration_ms: number;
      active_duration_ms: number;
      distance_meters: number;
      average_speed_mps: number;
      max_speed_mps: number;
      average_pace_sec_per_km: number | null;
      created_at: number;
      updated_at: number;
    }>(query, params);

    return results.map(this.mapRowToActivity);
  }

  async deleteActivity(id: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    // Delete GPS points first (foreign key constraint)
    await this.db.runAsync('DELETE FROM gps_points WHERE activity_id = ?', [id]);
    await this.db.runAsync('DELETE FROM activities WHERE id = ?', [id]);
  }

  // ==================== GPS Point Operations ====================

  async saveGpsPoint(point: GpsPoint): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    await this.db.runAsync(
      `INSERT INTO gps_points
       (id, activity_id, latitude, longitude, altitude, accuracy, speed, timestamp, is_moving)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        point.id,
        point.activityId,
        point.latitude,
        point.longitude,
        point.altitude ?? null,
        point.accuracy,
        point.speed ?? null,
        point.timestamp,
        point.isMoving ? 1 : 0,
      ]
    );
  }

  async saveGpsPointsBatch(points: GpsPoint[]): Promise<void> {
    if (!this.db || points.length === 0) return;

    await this.db.execAsync('BEGIN TRANSACTION');
    try {
      for (const point of points) {
        await this.saveGpsPoint(point);
      }
      await this.db.execAsync('COMMIT');
    } catch (error) {
      await this.db.execAsync('ROLLBACK');
      throw error;
    }
  }

  async getGpsPointsByActivity(activityId: string): Promise<GpsPoint[]> {
    if (!this.db) throw new Error('Database not initialized');

    const results = await this.db.getAllAsync<{
      id: string;
      activity_id: string;
      latitude: number;
      longitude: number;
      altitude: number | null;
      accuracy: number;
      speed: number | null;
      timestamp: number;
      is_moving: number;
    }>('SELECT * FROM gps_points WHERE activity_id = ? ORDER BY timestamp ASC', [
      activityId,
    ]);

    return results.map((row) => ({
      id: row.id,
      activityId: row.activity_id,
      latitude: row.latitude,
      longitude: row.longitude,
      altitude: row.altitude ?? undefined,
      accuracy: row.accuracy,
      speed: row.speed ?? undefined,
      timestamp: row.timestamp,
      isMoving: row.is_moving === 1,
    }));
  }

  // ==================== Statistics ====================

  async getUserStatistics(userId: string): Promise<ActivityStats> {
    if (!this.db) throw new Error('Database not initialized');

    const totals = await this.db.getFirstAsync<{
      total_activities: number;
      total_distance: number;
      total_duration: number;
      avg_speed: number;
      last_activity: number | null;
    }>(
      `SELECT
        COUNT(*) as total_activities,
        COALESCE(SUM(distance_meters), 0) as total_distance,
        COALESCE(SUM(active_duration_ms), 0) as total_duration,
        COALESCE(AVG(average_speed_mps), 0) as avg_speed,
        MAX(start_time) as last_activity
      FROM activities
      WHERE user_id = ? AND status = 'completed'`,
      [userId]
    );

    const byTypeResults = await this.db.getAllAsync<{
      type: string;
      count: number;
      distance: number;
      duration: number;
    }>(
      `SELECT
        type,
        COUNT(*) as count,
        SUM(distance_meters) as distance,
        SUM(active_duration_ms) as duration
      FROM activities
      WHERE user_id = ? AND status = 'completed'
      GROUP BY type`,
      [userId]
    );

    const byType: ActivityStats['byType'] = {};
    for (const row of byTypeResults) {
      byType[row.type as ActivityType] = {
        count: row.count,
        distanceMeters: row.distance,
        durationMs: row.duration,
      };
    }

    return {
      totalActivities: totals?.total_activities ?? 0,
      totalDistanceMeters: totals?.total_distance ?? 0,
      totalDurationMs: totals?.total_duration ?? 0,
      averageSpeedMps: totals?.avg_speed ?? 0,
      byType,
      lastActivityDate: totals?.last_activity ?? undefined,
    };
  }

  // ==================== Helpers ====================

  private mapRowToActivity(row: {
    id: string;
    user_id: string;
    type: string;
    status: string;
    start_time: number;
    end_time: number | null;
    total_duration_ms: number;
    active_duration_ms: number;
    distance_meters: number;
    average_speed_mps: number;
    max_speed_mps: number;
    average_pace_sec_per_km: number | null;
    created_at: number;
    updated_at: number;
  }): Activity {
    return {
      id: row.id,
      userId: row.user_id,
      type: row.type as ActivityType,
      status: row.status as Activity['status'],
      startTime: row.start_time,
      endTime: row.end_time ?? undefined,
      totalDurationMs: row.total_duration_ms,
      activeDurationMs: row.active_duration_ms,
      distanceMeters: row.distance_meters,
      averageSpeedMps: row.average_speed_mps,
      maxSpeedMps: row.max_speed_mps,
      averagePaceSecPerKm: row.average_pace_sec_per_km ?? undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}

export const databaseService = DatabaseService.getInstance();
