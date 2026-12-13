// Achievement Storage & Persistence - Sub-checkpoint 4.5.4.D
// Comprehensive achievement data storage and management system

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  UserAchievements,
  Achievement,
  AchievementProgressHistory,
  AchievementUnlockEvent,
  StreakTrackingData,
  AchievementStats,
  AchievementCategory,
  AchievementRarity,
  XPSourceType
} from '../types/gamification';
import { DateString } from '../types/common';
import { today, formatDateToString } from '../utils/date';
import { CORE_ACHIEVEMENTS } from '../constants/achievementCatalog';

// ========================================
// STORAGE KEYS
// ========================================

export const ACHIEVEMENT_STORAGE_KEYS = {
  USER_ACHIEVEMENTS: 'achievements_user_data',
  PROGRESS_HISTORY: 'achievements_progress_history', 
  UNLOCK_EVENTS: 'achievements_unlock_events',
  STATISTICS_CACHE: 'achievements_statistics_cache',
  STREAK_DATA: 'achievements_streak_data',
  LAST_BATCH_CHECK: 'achievements_last_batch_check',
  DATA_VERSION: 'achievements_data_version',
  MIGRATION_LOG: 'achievements_migration_log',
} as const;

// ========================================
// DATA VERSIONING & MIGRATION
// ========================================

export const ACHIEVEMENT_DATA_VERSION = {
  CURRENT: '1.0.0',
  SCHEMA_VERSION: 1,
  MIGRATION_REQUIRED_FROM: ['0.9.0', '0.8.0'] // Versions that need migration
} as const;

interface MigrationLogEntry {
  fromVersion: string;
  toVersion: string;
  migratedAt: Date;
  migrationType: 'schema' | 'data' | 'cleanup';
  success: boolean;
  notes?: string;
}

// ========================================
// KNOWN TROPHIES ONLY (E29)
// ========================================

const CATALOG = new Map(CORE_ACHIEVEMENTS.map(a => [a.id, a]));

/** True when the id belongs to a trophy in the current catalog. */
export const isKnownTrophy = (id: string): boolean => CATALOG.has(id);

/**
 * What the app counts: only trophies the catalog knows (a retired id left in
 * storage — or restored from an old backup — is never shown or counted), and
 * rarity / category totals derived from the catalog. Never from a stored cache:
 * E29 changed rarities, so any stored per-rarity count can be stale.
 */
export function onlyKnownTrophies(data: UserAchievements): UserAchievements {
  const unlocked = [...new Set(data.unlockedAchievements)].filter(isKnownTrophy);
  const empty = AchievementStorage.createEmptyUserAchievements();
  const rarityCount = { ...empty.rarityCount };
  const categoryProgress = { ...empty.categoryProgress };
  for (const id of unlocked) {
    const trophy = CATALOG.get(id)!;
    rarityCount[trophy.rarity] += 1;
    categoryProgress[trophy.category] += 1;
  }
  return {
    ...data,
    unlockedAchievements: unlocked,
    achievementProgress: Object.fromEntries(
      Object.entries(data.achievementProgress).filter(([id]) => isKnownTrophy(id))
    ),
    rarityCount,
    categoryProgress,
  };
}

// ========================================
// ACHIEVEMENT STORAGE SERVICE
// ========================================

/**
 * Comprehensive achievement storage and persistence service
 * Handles all data operations for the achievement system
 */
export class AchievementStorage {

  // ========================================
  // USER ACHIEVEMENTS MANAGEMENT
  // ========================================

  /**
   * Get user achievements with automatic initialization
   */
  static async getUserAchievements(): Promise<UserAchievements> {
    try {
      const { FEATURE_FLAGS } = require('../config/featureFlags') as typeof import('../config/featureFlags');

      if (FEATURE_FLAGS.USE_SQLITE_GAMIFICATION) {
        // SQLite implementation - read achievement_progress (the stats cache is only written)
        const { getDatabase } = require('./database/init') as typeof import('./database/init');
        const db = getDatabase();

        // Get all achievement progress
        const progressRows = await db.getAllAsync<{
          achievement_id: string;
          current_value: number;
          unlocked: number;
          xp_awarded: number;
        }>('SELECT achievement_id, current_value, unlocked, xp_awarded FROM achievement_progress');

        // DEBUG: Log what's in the database
        const unlockedRows = progressRows.filter(r => r.unlocked === 1);
        console.log(`🔍 [DEBUG] achievement_progress table: ${progressRows.length} total rows, ${unlockedRows.length} unlocked`);
        if (unlockedRows.length > 0) {
          console.log(`🔍 [DEBUG] Unlocked achievements in DB: ${unlockedRows.map(r => r.achievement_id).join(', ')}`);
        }

        // Build UserAchievements from the progress rows. Retired ids are skipped
        // (their XP too); rarity and category totals come from the catalog.
        const userAchievements = this.createEmptyUserAchievements();
        for (const row of progressRows) {
          if (!isKnownTrophy(row.achievement_id)) continue;
          userAchievements.achievementProgress[row.achievement_id] = row.current_value;
          if (row.unlocked === 1) {
            userAchievements.unlockedAchievements.push(row.achievement_id);
            userAchievements.totalXPFromAchievements += row.xp_awarded;
          }
        }

        return onlyKnownTrophies(userAchievements);
      } else {
        // Legacy AsyncStorage implementation
        const stored = await AsyncStorage.getItem(ACHIEVEMENT_STORAGE_KEYS.USER_ACHIEVEMENTS);

        if (!stored) {
          const emptyData = this.createEmptyUserAchievements();
          await this.saveUserAchievements(emptyData);
          return emptyData;
        }

        const data: UserAchievements = JSON.parse(stored);

        // Validate and migrate if needed
        const migrated = await this.validateAndMigrateUserAchievements(data);
        if (migrated !== data) {
          await this.saveUserAchievements(migrated);
          return onlyKnownTrophies(migrated);
        }

        return onlyKnownTrophies(data);
      }
    } catch (error) {
      console.error('AchievementStorage.getUserAchievements error:', error);
      const emptyData = this.createEmptyUserAchievements();
      return emptyData;
    }
  }

  /**
   * Save user achievements data
   */
  static async saveUserAchievements(data: UserAchievements): Promise<void> {
    try {
      // Update timestamp
      data.lastChecked = today();

      // Validate data before saving
      const validatedData = this.validateUserAchievementsData(data);

      const { FEATURE_FLAGS } = require('../config/featureFlags') as typeof import('../config/featureFlags');

      if (FEATURE_FLAGS.USE_SQLITE_GAMIFICATION) {
        // SQLite implementation - update achievement_stats_cache
        const { getDatabase } = require('./database/init') as typeof import('./database/init');
        const db = getDatabase();

        // Update statistics cache with category and rarity counts
        await db.runAsync(
          `INSERT OR REPLACE INTO achievement_stats_cache (id, total_unlocked, total_xp_earned, by_category, by_rarity, last_updated)
           VALUES (1, ?, ?, ?, ?, ?)`,
          [
            validatedData.unlockedAchievements.length,
            validatedData.totalXPFromAchievements,
            JSON.stringify(validatedData.categoryProgress),
            JSON.stringify(validatedData.rarityCount),
            Date.now()
          ]
        );

        console.log('✅ Updated achievement_stats_cache in SQLite');
      } else {
        // Legacy AsyncStorage implementation
        await AsyncStorage.setItem(
          ACHIEVEMENT_STORAGE_KEYS.USER_ACHIEVEMENTS,
          JSON.stringify(validatedData)
        );
      }

      // Update statistics cache
      await this.updateStatisticsCache(validatedData);

    } catch (error) {
      console.error('AchievementStorage.saveUserAchievements error:', error);
      throw error;
    }
  }

  /**
   * Create empty user achievements structure
   */
  static createEmptyUserAchievements(): UserAchievements {
    return {
      unlockedAchievements: [],
      achievementProgress: {},
      lastChecked: today(),
      totalXPFromAchievements: 0,
      rarityCount: {
        [AchievementRarity.COMMON]: 0,
        [AchievementRarity.RARE]: 0,
        [AchievementRarity.EPIC]: 0,
        [AchievementRarity.LEGENDARY]: 0,
      },
      categoryProgress: {
        [AchievementCategory.HABITS]: 0,
        [AchievementCategory.JOURNAL]: 0,
        [AchievementCategory.GOALS]: 0,
        [AchievementCategory.CONSISTENCY]: 0,
        [AchievementCategory.MASTERY]: 0,
        [AchievementCategory.SPECIAL]: 0,
      },
      progressHistory: [],
      streakData: {}
    };
  }

  // ========================================
  // UNLOCK TIMESTAMP TRACKING
  // ========================================

  /**
   * Store achievement unlock event with timestamp
   * @returns true if unlock was stored, false if already unlocked (duplicate prevented)
   */
  static async storeUnlockEvent(
    achievementId: string,
    achievement: Achievement,
    triggerSource: XPSourceType | string,
    metadata?: Record<string, any>
  ): Promise<boolean> {
    try {
      const { FEATURE_FLAGS } = require('../config/featureFlags') as typeof import('../config/featureFlags');
      const now = Date.now();

      if (FEATURE_FLAGS.USE_SQLITE_GAMIFICATION) {
        // SQLite implementation - ATOMIC deduplication using INSERT ... WHERE NOT EXISTS
        const { getDatabase } = require('./database/init') as typeof import('./database/init');
        const db = getDatabase();

        // DEBUG: Check what's in the table BEFORE the INSERT attempt
        const preCheck = await db.getFirstAsync<{ unlocked: number; xp_awarded: number }>(
          'SELECT unlocked, xp_awarded FROM achievement_progress WHERE achievement_id = ?',
          [achievementId]
        );
        console.log(`🔍 [DEBUG] storeUnlockEvent PRE-CHECK for ${achievementId}: ${preCheck ? `exists (unlocked=${preCheck.unlocked}, xp=${preCheck.xp_awarded})` : 'NOT IN DB'}`);

        // Check if already unlocked
        if (preCheck && preCheck.unlocked === 1) {
          console.warn(`🛡️ Duplicate unlock prevented (pre-check): ${achievementId}`);
          return false;
        }

        if (preCheck) {
          // Row exists with unlocked=0 - UPDATE it atomically
          const updateResult = await db.runAsync(
            `UPDATE achievement_progress
             SET unlocked = 1, unlocked_at = ?, xp_awarded = ?, current_value = 100, updated_at = ?
             WHERE achievement_id = ? AND unlocked = 0`,
            [now, achievement.xpReward, now, achievementId]
          );

          if (updateResult.changes === 0) {
            console.warn(`🛡️ Duplicate unlock prevented (race lost): ${achievementId}`);
            return false;
          }
        } else {
          // Row doesn't exist - INSERT new row. A concurrent check may have inserted
          // it after our pre-check (two checks overlap, e.g. an action and the Trophy
          // Room): IGNORE then changes nothing, and that caller must not pay again.
          const insertResult = await db.runAsync(
            `INSERT OR IGNORE INTO achievement_progress (
              achievement_id, current_value, target_value, unlocked, unlocked_at, xp_awarded, updated_at
            ) VALUES (?, 100, 100, 1, ?, ?, ?)`,
            [achievementId, now, achievement.xpReward, now]
          );

          if (insertResult.changes === 0) {
            console.warn(`🛡️ Duplicate unlock prevented (race lost on insert): ${achievementId}`);
            return false;
          }
        }

        // Successfully marked as unlocked - now insert the event record
        const eventId = `${achievementId}_unlock_${now}`;
        await db.runAsync(
          `INSERT OR IGNORE INTO achievement_unlock_events (
            id, achievement_id, unlocked_at, xp_awarded, category
          ) VALUES (?, ?, ?, ?, ?)`,
          [eventId, achievementId, now, achievement.xpReward, achievement.category]
        );

        console.log(`📦 Stored unlock event for achievement: ${achievement.nameKey} (SQLite, atomic)`);
        return true;

      } else {
        // Legacy AsyncStorage implementation
        const unlockEvent: AchievementUnlockEvent = {
          achievementId,
          unlockedAt: new Date(),
          trigger: triggerSource as any,
          xpAwarded: achievement.xpReward,
          previousProgress: 0, // Will be filled by caller
          finalProgress: 100,
          context: {
            achievementNameKey: achievement.nameKey,
            achievementRarity: achievement.rarity,
            achievementCategory: achievement.category,
            ...metadata
          }
        };

        // Get existing events
        const events = await this.getUnlockEvents();

        // Check for duplicates
        const isDuplicate = events.some(event =>
          event.achievementId === achievementId
        );

        if (isDuplicate) {
          console.warn(`Duplicate unlock prevented for achievement: ${achievementId}`);
          return false;
        }

        // Add new event
        events.push(unlockEvent);

        // Keep only last 1000 events for performance
        const trimmedEvents = events.slice(-1000);

        await AsyncStorage.setItem(
          ACHIEVEMENT_STORAGE_KEYS.UNLOCK_EVENTS,
          JSON.stringify(trimmedEvents)
        );

        console.log(`📦 Stored unlock event for achievement: ${achievement.nameKey}`);
        return true;
      }

    } catch (error) {
      console.error('AchievementStorage.storeUnlockEvent error:', error);
      throw error;
    }
  }

  /**
   * Get all unlock events
   */
  static async getUnlockEvents(): Promise<AchievementUnlockEvent[]> {
    try {
      const { FEATURE_FLAGS } = require('../config/featureFlags') as typeof import('../config/featureFlags');

      if (FEATURE_FLAGS.USE_SQLITE_GAMIFICATION) {
        // SQLite implementation - query achievement_unlock_events
        const { getDatabase } = require('./database/init') as typeof import('./database/init');
        const db = getDatabase();

        const rows = await db.getAllAsync<{
          id: string;
          achievement_id: string;
          unlocked_at: number;
          xp_awarded: number;
          category: string;
        }>('SELECT * FROM achievement_unlock_events ORDER BY unlocked_at DESC');

        return rows.filter(row => isKnownTrophy(row.achievement_id)).map(row => ({
          achievementId: row.achievement_id,
          unlockedAt: new Date(row.unlocked_at),
          trigger: 'UNKNOWN' as any, // Not stored in current schema
          xpAwarded: row.xp_awarded,
          previousProgress: 0,
          finalProgress: 100,
          context: {
            achievementCategory: row.category,
          }
        }));
      } else {
        // Legacy AsyncStorage implementation
        const stored = await AsyncStorage.getItem(ACHIEVEMENT_STORAGE_KEYS.UNLOCK_EVENTS);
        if (!stored) return [];

        const events = JSON.parse(stored);

        // Convert date strings back to Date objects
        return events
          .filter((event: any) => isKnownTrophy(event.achievementId))
          .map((event: any) => ({
            ...event,
            unlockedAt: new Date(event.unlockedAt)
          }));
      }
    } catch (error) {
      console.error('AchievementStorage.getUnlockEvents error:', error);
      return [];
    }
  }

  /**
   * Get unlock events for specific achievement
   */
  static async getUnlockEventsForAchievement(achievementId: string): Promise<AchievementUnlockEvent[]> {
    try {
      const allEvents = await this.getUnlockEvents();
      return allEvents.filter(event => event.achievementId === achievementId);
    } catch (error) {
      console.error('AchievementStorage.getUnlockEventsForAchievement error:', error);
      return [];
    }
  }

  // ========================================
  // PROGRESSIVE ACHIEVEMENT PROGRESS TRACKING
  // ========================================

  /**
   * Store progress update for achievement
   */
  static async storeProgressUpdate(
    achievementId: string,
    newProgress: number,
    triggerSource: XPSourceType | string,
    metadata?: Record<string, any>
  ): Promise<void> {
    try {
      const progressUpdate: AchievementProgressHistory = {
        achievementId,
        progress: Math.max(0, Math.min(100, newProgress)), // Clamp to 0-100
        timestamp: new Date(),
        trigger: triggerSource as any,
        context: {
          source: triggerSource,
          timestamp: Date.now(),
          ...metadata
        }
      };

      // Get existing history
      const history = await this.getProgressHistory();
      history.push(progressUpdate);
      
      // Keep only last 2000 progress updates for performance
      const trimmedHistory = history.slice(-2000);
      
      await AsyncStorage.setItem(
        ACHIEVEMENT_STORAGE_KEYS.PROGRESS_HISTORY,
        JSON.stringify(trimmedHistory)
      );

      // Update user achievements progress
      await this.updateAchievementProgress(achievementId, newProgress);
      
    } catch (error) {
      console.error('AchievementStorage.storeProgressUpdate error:', error);
      throw error;
    }
  }

  /**
   * Get progress history for all achievements
   */
  static async getProgressHistory(): Promise<AchievementProgressHistory[]> {
    try {
      const stored = await AsyncStorage.getItem(ACHIEVEMENT_STORAGE_KEYS.PROGRESS_HISTORY);
      if (!stored) return [];
      
      const history = JSON.parse(stored);
      
      // Convert date strings back to Date objects
      return history.map((entry: any) => ({
        ...entry,
        timestamp: new Date(entry.timestamp)
      }));
      
    } catch (error) {
      console.error('AchievementStorage.getProgressHistory error:', error);
      return [];
    }
  }

  /**
   * Get progress history for specific achievement
   */
  static async getProgressHistoryForAchievement(achievementId: string): Promise<AchievementProgressHistory[]> {
    try {
      const allHistory = await this.getProgressHistory();
      return allHistory
        .filter(entry => entry.achievementId === achievementId)
        .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
    } catch (error) {
      console.error('AchievementStorage.getProgressHistoryForAchievement error:', error);
      return [];
    }
  }

  /**
   * Update single achievement progress in user data
   */
  static async updateAchievementProgress(achievementId: string, progress: number): Promise<void> {
    try {
      const { FEATURE_FLAGS } = require('../config/featureFlags') as typeof import('../config/featureFlags');

      if (FEATURE_FLAGS.USE_SQLITE_GAMIFICATION) {
        // SQLite implementation - INSERT OR REPLACE to handle non-existent rows
        const { getDatabase } = require('./database/init') as typeof import('./database/init');
        const db = getDatabase();

        const clampedProgress = Math.round(Math.max(0, Math.min(100, progress)));
        const now = Date.now();

        // Use INSERT OR REPLACE to create row if it doesn't exist
        // Preserve unlocked status if row exists
        const existing = await db.getFirstAsync<{ unlocked: number; unlocked_at: number | null; xp_awarded: number }>(
          'SELECT unlocked, unlocked_at, xp_awarded FROM achievement_progress WHERE achievement_id = ?',
          [achievementId]
        );

        await db.runAsync(
          `INSERT OR REPLACE INTO achievement_progress (
            achievement_id, current_value, target_value, unlocked, unlocked_at, xp_awarded, updated_at
          ) VALUES (?, ?, 100, ?, ?, ?, ?)`,
          [
            achievementId,
            clampedProgress,
            existing?.unlocked ?? 0,
            existing?.unlocked_at ?? null,
            existing?.xp_awarded ?? 0,
            now
          ]
        );
      } else {
        // Legacy AsyncStorage implementation
        const userAchievements = await this.getUserAchievements();
        userAchievements.achievementProgress[achievementId] = Math.max(0, Math.min(100, progress));
        await this.saveUserAchievements(userAchievements);
      }
    } catch (error) {
      console.error('AchievementStorage.updateAchievementProgress error:', error);
      throw error;
    }
  }

  // ========================================
  // STATISTICS & ANALYTICS COLLECTION
  // ========================================

  /**
   * Generate comprehensive achievement statistics
   */
  static async generateAchievementStatistics(): Promise<AchievementStats> {
    try {
      const userAchievements = await this.getUserAchievements();
      const unlockEvents = await this.getUnlockEvents();
      
      // Get total achievements count (would be from achievement catalog)
      const { CORE_ACHIEVEMENTS } = require('../constants/achievementCatalog') as typeof import('../constants/achievementCatalog');
      const totalAchievements = CORE_ACHIEVEMENTS.length;
      
      // Calculate completion rate
      const unlockedCount = userAchievements.unlockedAchievements.length;
      const completionRate = totalAchievements > 0 ? (unlockedCount / totalAchievements) * 100 : 0;
      
      // Calculate average time to unlock
      let averageTimeToUnlock = 0;
      if (unlockEvents.length > 0) {
        const firstUnlock = Math.min(...unlockEvents.map(e => e.unlockedAt.getTime()));
        const totalTime = unlockEvents.reduce((sum, event) => {
          return sum + (event.unlockedAt.getTime() - firstUnlock);
        }, 0);
        averageTimeToUnlock = totalTime / (unlockEvents.length * 24 * 60 * 60 * 1000); // Convert to days
      }
      
      // Find most recent unlock
      let mostRecentUnlock: AchievementStats['mostRecentUnlock'];
      if (unlockEvents.length > 0) {
        const latest = unlockEvents.reduce((latest, event) => 
          event.unlockedAt.getTime() > latest.unlockedAt.getTime() ? event : latest
        );
        
        const achievement = CORE_ACHIEVEMENTS.find(a => a.id === latest.achievementId);
        if (achievement) {
          mostRecentUnlock = {
            achievementId: latest.achievementId,
            unlockedAt: latest.unlockedAt,
            rarity: achievement.rarity
          };
        }
      }
      
      // Calculate rarity breakdown
      const rarityBreakdown: AchievementStats['rarityBreakdown'] = {} as AchievementStats['rarityBreakdown'];
      for (const rarity of Object.values(AchievementRarity)) {
        const totalOfRarity = CORE_ACHIEVEMENTS.filter(a => a.rarity === rarity).length;
        const unlockedOfRarity = userAchievements.rarityCount[rarity] || 0;

        rarityBreakdown[rarity] = {
          total: totalOfRarity,
          unlocked: unlockedOfRarity,
          completionRate: totalOfRarity > 0 ? (unlockedOfRarity / totalOfRarity) * 100 : 0
        };
      }
      
      // Calculate category breakdown
      const categoryBreakdown: AchievementStats['categoryBreakdown'] = {} as AchievementStats['categoryBreakdown'];
      for (const category of Object.values(AchievementCategory)) {
        const totalOfCategory = CORE_ACHIEVEMENTS.filter(a => a.category === category).length;
        const unlockedOfCategory = userAchievements.categoryProgress[category] || 0;
        
        // Calculate total progress for category
        const categoryAchievements = CORE_ACHIEVEMENTS.filter(a => a.category === category);
        const totalProgress = categoryAchievements.reduce((sum, achievement) => {
          return sum + (userAchievements.achievementProgress[achievement.id] || 0);
        }, 0);
        
        categoryBreakdown[category] = {
          total: totalOfCategory,
          unlocked: unlockedOfCategory,
          totalProgress: totalOfCategory > 0 ? totalProgress / totalOfCategory : 0
        };
      }
      
      const stats: AchievementStats = {
        totalAchievements,
        unlockedAchievements: unlockedCount,
        completionRate,
        averageTimeToUnlock,
        ...(mostRecentUnlock && { mostRecentUnlock }),
        rarityBreakdown,
        categoryBreakdown
      };
      
      // Cache the statistics
      await this.cacheStatistics(stats);
      
      return stats;
      
    } catch (error) {
      console.error('AchievementStorage.generateAchievementStatistics error:', error);
      // Return default stats on error
      return {
        totalAchievements: 0,
        unlockedAchievements: 0,
        completionRate: 0,
        averageTimeToUnlock: 0,
        rarityBreakdown: {} as any,
        categoryBreakdown: {} as any
      };
    }
  }

  /**
   * Cache statistics for performance
   */
  static async cacheStatistics(stats: AchievementStats): Promise<void> {
    try {
      const cacheData = {
        stats,
        cachedAt: new Date(),
        version: ACHIEVEMENT_DATA_VERSION.CURRENT
      };
      
      await AsyncStorage.setItem(
        ACHIEVEMENT_STORAGE_KEYS.STATISTICS_CACHE,
        JSON.stringify(cacheData)
      );
      
    } catch (error) {
      console.error('AchievementStorage.cacheStatistics error:', error);
    }
  }

  /**
   * Get cached statistics (with expiry check)
   */
  static async getCachedStatistics(maxAgeHours: number = 24): Promise<AchievementStats | null> {
    try {
      const { FEATURE_FLAGS } = require('../config/featureFlags') as typeof import('../config/featureFlags');

      if (FEATURE_FLAGS.USE_SQLITE_GAMIFICATION) {
        // CRITICAL: When using SQLite, don't use AsyncStorage cache
        // Always return null to force regeneration from SQLite data
        return null;
      }

      // Legacy AsyncStorage implementation
      const stored = await AsyncStorage.getItem(ACHIEVEMENT_STORAGE_KEYS.STATISTICS_CACHE);
      if (!stored) return null;

      const cacheData = JSON.parse(stored);
      const cachedAt = new Date(cacheData.cachedAt);
      const ageInHours = (Date.now() - cachedAt.getTime()) / (1000 * 60 * 60);

      if (ageInHours > maxAgeHours) {
        return null; // Cache expired
      }

      return cacheData.stats;

    } catch (error) {
      console.error('AchievementStorage.getCachedStatistics error:', error);
      return null;
    }
  }

  // ========================================
  // DATA MIGRATION & VERSIONING SYSTEM
  // ========================================

  /**
   * Check if data migration is needed
   */
  static async checkMigrationNeeded(): Promise<boolean> {
    try {
      const storedVersion = await AsyncStorage.getItem(ACHIEVEMENT_STORAGE_KEYS.DATA_VERSION);
      if (!storedVersion) return true; // New installation
      
      const currentVersion = ACHIEVEMENT_DATA_VERSION.CURRENT;
      return storedVersion !== currentVersion;
      
    } catch (error) {
      console.error('AchievementStorage.checkMigrationNeeded error:', error);
      return true; // Assume migration needed on error
    }
  }

  /**
   * Perform data migration if needed
   */
  static async performMigrationIfNeeded(): Promise<void> {
    try {
      const migrationNeeded = await this.checkMigrationNeeded();
      if (!migrationNeeded) return;
      
      const storedVersion = await AsyncStorage.getItem(ACHIEVEMENT_STORAGE_KEYS.DATA_VERSION) || '0.0.0';
      
      console.log(`🔄 Migrating achievement data from ${storedVersion} to ${ACHIEVEMENT_DATA_VERSION.CURRENT}`);
      
      // Perform migration based on version
      await this.migrateFromVersion(storedVersion);
      
      // Update version
      await AsyncStorage.setItem(
        ACHIEVEMENT_STORAGE_KEYS.DATA_VERSION,
        ACHIEVEMENT_DATA_VERSION.CURRENT
      );
      
      // Log migration
      await this.logMigration(storedVersion, ACHIEVEMENT_DATA_VERSION.CURRENT, true);
      
      console.log(`✅ Achievement data migration completed successfully`);
      
    } catch (error) {
      console.error('AchievementStorage.performMigrationIfNeeded error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      await this.logMigration('unknown', ACHIEVEMENT_DATA_VERSION.CURRENT, false, errorMessage);
      throw error;
    }
  }

  /**
   * Migrate data from specific version
   */
  static async migrateFromVersion(fromVersion: string): Promise<void> {
    switch (fromVersion) {
      case '0.0.0':
      case '0.9.0':
        await this.migrateFromV090();
        break;
      default:
        console.log(`No specific migration needed for version ${fromVersion}`);
        break;
    }
  }

  /**
   * Migration from version 0.9.0
   */
  static async migrateFromV090(): Promise<void> {
    try {
      // Get existing data
      const userAchievements = await this.getUserAchievements();
      
      // Add missing fields if they don't exist
      if (!userAchievements.rarityCount) {
        userAchievements.rarityCount = {
          [AchievementRarity.COMMON]: 0,
          [AchievementRarity.RARE]: 0,
          [AchievementRarity.EPIC]: 0,
          [AchievementRarity.LEGENDARY]: 0,
        };
      }
      
      if (!userAchievements.categoryProgress) {
        userAchievements.categoryProgress = {
          [AchievementCategory.HABITS]: 0,
          [AchievementCategory.JOURNAL]: 0,
          [AchievementCategory.GOALS]: 0,
          [AchievementCategory.CONSISTENCY]: 0,
          [AchievementCategory.MASTERY]: 0,
          [AchievementCategory.SPECIAL]: 0,
        };
      }
      
      if (!userAchievements.progressHistory) {
        userAchievements.progressHistory = [];
      }
      
      if (!userAchievements.streakData) {
        userAchievements.streakData = {};
      }
      
      // Save migrated data
      await this.saveUserAchievements(userAchievements);
      
    } catch (error) {
      console.error('AchievementStorage.migrateFromV090 error:', error);
      throw error;
    }
  }

  /**
   * Log migration event
   */
  static async logMigration(
    fromVersion: string,
    toVersion: string,
    success: boolean,
    notes?: string
  ): Promise<void> {
    try {
      const migrationEntry: MigrationLogEntry = {
        fromVersion,
        toVersion,
        migratedAt: new Date(),
        migrationType: 'data',
        success,
        ...(notes && { notes })
      };
      
      const existingLog = await AsyncStorage.getItem(ACHIEVEMENT_STORAGE_KEYS.MIGRATION_LOG);
      const log = existingLog ? JSON.parse(existingLog) : [];
      
      log.push(migrationEntry);
      
      // Keep only last 50 migration entries
      const trimmedLog = log.slice(-50);
      
      await AsyncStorage.setItem(
        ACHIEVEMENT_STORAGE_KEYS.MIGRATION_LOG,
        JSON.stringify(trimmedLog)
      );
      
    } catch (error) {
      console.error('AchievementStorage.logMigration error:', error);
    }
  }

  // ========================================
  // DATA VALIDATION & CLEANUP
  // ========================================

  /**
   * Validate user achievements data
   */
  static validateUserAchievementsData(data: UserAchievements): UserAchievements {
    // Ensure all required fields exist
    const validated = {
      ...this.createEmptyUserAchievements(),
      ...data
    };
    
    // Validate arrays
    if (!Array.isArray(validated.unlockedAchievements)) {
      validated.unlockedAchievements = [];
    }
    
    if (!Array.isArray(validated.progressHistory)) {
      validated.progressHistory = [];
    }
    
    // Validate objects
    if (typeof validated.achievementProgress !== 'object') {
      validated.achievementProgress = {};
    }
    
    if (typeof validated.streakData !== 'object') {
      validated.streakData = {};
    }
    
    // Validate numbers
    if (typeof validated.totalXPFromAchievements !== 'number') {
      validated.totalXPFromAchievements = 0;
    }
    
    // Clamp progress values to 0-100
    for (const [achievementId, progress] of Object.entries(validated.achievementProgress)) {
      validated.achievementProgress[achievementId] = Math.max(0, Math.min(100, progress));
    }
    
    return validated;
  }

  /**
   * Validate and migrate user achievements if needed
   */
  static async validateAndMigrateUserAchievements(data: UserAchievements): Promise<UserAchievements> {
    let migrated = this.validateUserAchievementsData(data);
    
    // Add any additional migration logic here
    
    return migrated;
  }

  /**
   * Update statistics cache after user data changes
   */
  static async updateStatisticsCache(userAchievements: UserAchievements): Promise<void> {
    try {
      // Only update cache if it exists (don't create if it doesn't)
      const existingCache = await this.getCachedStatistics(168); // 7 days
      if (existingCache) {
        // Regenerate statistics in background
        setTimeout(() => {
          this.generateAchievementStatistics().catch(error => {
            console.warn('Background statistics update failed:', error);
          });
        }, 1000);
      }
    } catch (error) {
      console.warn('AchievementStorage.updateStatisticsCache error:', error);
    }
  }

  // ========================================
  // UTILITY METHODS
  // ========================================

  /**
   * Clear all achievement data (for testing/reset)
   */
  static async clearAllAchievementData(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([
        ACHIEVEMENT_STORAGE_KEYS.USER_ACHIEVEMENTS,
        ACHIEVEMENT_STORAGE_KEYS.PROGRESS_HISTORY,
        ACHIEVEMENT_STORAGE_KEYS.UNLOCK_EVENTS,
        ACHIEVEMENT_STORAGE_KEYS.STATISTICS_CACHE,
        ACHIEVEMENT_STORAGE_KEYS.STREAK_DATA,
        ACHIEVEMENT_STORAGE_KEYS.LAST_BATCH_CHECK,
      ]);
      
      console.log('🧹 All achievement data cleared');
    } catch (error) {
      console.error('AchievementStorage.clearAllAchievementData error:', error);
      throw error;
    }
  }

  /**
   * Get storage size info for debugging
   */
  static async getStorageInfo(): Promise<{
    userAchievements: number;
    progressHistory: number;
    unlockEvents: number;
    statisticsCache: number;
    totalSize: number;
  }> {
    try {
      const getSize = async (key: string): Promise<number> => {
        const data = await AsyncStorage.getItem(key);
        return data ? JSON.stringify(data).length : 0;
      };
      
      const userAchievements = await getSize(ACHIEVEMENT_STORAGE_KEYS.USER_ACHIEVEMENTS);
      const progressHistory = await getSize(ACHIEVEMENT_STORAGE_KEYS.PROGRESS_HISTORY);
      const unlockEvents = await getSize(ACHIEVEMENT_STORAGE_KEYS.UNLOCK_EVENTS);
      const statisticsCache = await getSize(ACHIEVEMENT_STORAGE_KEYS.STATISTICS_CACHE);
      
      return {
        userAchievements,
        progressHistory,
        unlockEvents,
        statisticsCache,
        totalSize: userAchievements + progressHistory + unlockEvents + statisticsCache
      };
      
    } catch (error) {
      console.error('AchievementStorage.getStorageInfo error:', error);
      return {
        userAchievements: 0,
        progressHistory: 0,
        unlockEvents: 0,
        statisticsCache: 0,
        totalSize: 0
      };
    }
  }
}