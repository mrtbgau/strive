import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { databaseService } from '../database/DatabaseService';
import { User } from '@/types/models';

const SESSION_KEY = 'user_session';

class AuthService {
  private static instance: AuthService;

  static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  async register(name: string, email: string, password: string): Promise<User> {
    // Check if user exists
    const existing = await databaseService.getUserByEmail(email);
    if (existing) {
      throw new Error('Email already registered');
    }

    // Hash password
    const passwordHash = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      password
    );

    const now = Date.now();
    const user: User = {
      id: Crypto.randomUUID(),
      name,
      email: email.toLowerCase().trim(),
      passwordHash,
      createdAt: now,
      updatedAt: now,
    };

    await databaseService.createUser(user);
    await this.saveSession(user.id);

    return user;
  }

  async login(email: string, password: string): Promise<User> {
    const user = await databaseService.getUserByEmail(email.toLowerCase().trim());
    if (!user) {
      throw new Error('Invalid email or password');
    }

    const passwordHash = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      password
    );

    if (passwordHash !== user.passwordHash) {
      throw new Error('Invalid email or password');
    }

    await this.saveSession(user.id);
    return user;
  }

  async logout(): Promise<void> {
    await SecureStore.deleteItemAsync(SESSION_KEY);
  }

  async restoreSession(): Promise<User | null> {
    try {
      const userId = await SecureStore.getItemAsync(SESSION_KEY);
      if (!userId) return null;

      return await databaseService.getUserById(userId);
    } catch {
      return null;
    }
  }

  async updateProfile(
    userId: string,
    updates: { name?: string; email?: string; profilePhotoUri?: string }
  ): Promise<User> {
    const user = await databaseService.getUserById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Check if email is being changed and if it's already taken
    if (updates.email && updates.email !== user.email) {
      const existing = await databaseService.getUserByEmail(updates.email);
      if (existing) {
        throw new Error('Email already in use');
      }
    }

    const updatedUser: User = {
      ...user,
      name: updates.name ?? user.name,
      email: updates.email?.toLowerCase().trim() ?? user.email,
      profilePhotoUri: updates.profilePhotoUri ?? user.profilePhotoUri,
      updatedAt: Date.now(),
    };

    await databaseService.updateUser(updatedUser);
    return updatedUser;
  }

  private async saveSession(userId: string): Promise<void> {
    await SecureStore.setItemAsync(SESSION_KEY, userId);
  }
}

export const authService = AuthService.getInstance();
