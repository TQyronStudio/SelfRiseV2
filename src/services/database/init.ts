// SQLite Database Initialization
// This file sets up the database connection and creates all tables

import * as SQLite from 'expo-sqlite';
import { RETIRED_TROPHY_IDS } from '../../constants/achievementCatalog';

// Database instance (singleton)
let db: SQLite.SQLiteDatabase | null = null;

/**
 * Initialize SQLite database
 * Creates all tables if they don't exist
 */
export async function initializeDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (db) {
    return db;
  }

  console.log('🗄️  Initializing SQLite database...');

  // Build on a LOCAL handle and publish the module singleton only after the
  // schema is fully migrated. If createTables() fails, `db` stays null so the
  // retry (app/_layout) genuinely re-runs instead of short-circuiting via
  // `if (db) return db` and running the app against a half-migrated schema (N-10.1).
  let database: SQLite.SQLiteDatabase | null = null;
  try {
    // Open database (creates if doesn't exist)
    database = await SQLite.openDatabaseAsync('selfrise.db');

    // Enable WAL mode for better concurrent access
    await database.execAsync('PRAGMA journal_mode = WAL;');
    await database.execAsync('PRAGMA foreign_keys = ON;');

    console.log('✅ Database connection established');

    // Create tables (will be populated during migration)
    await createTables(database);

    // Schema is ready — publish the shared singleton now (and only now).
    db = database;
    console.log('✅ Database initialized successfully');
    return db;

  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    // Best-effort close so the retry opens a fresh handle instead of leaking
    // (and never leave a half-migrated handle behind as the module singleton).
    try {
      await database?.closeAsync();
    } catch {
      /* ignore — the handle may already be unusable */
    }
    throw error;
  }
}

/**
 * Get database instance
 * Must call initializeDatabase() first
 */
export function getDatabase(): SQLite.SQLiteDatabase {
  if (!db) {
    throw new Error('Database not initialized. Call initializeDatabase() first.');
  }
  return db;
}

/**
 * Create all database tables
 * Safe to call multiple times (uses IF NOT EXISTS)
 */
async function createTables(database: SQLite.SQLiteDatabase): Promise<void> {
  console.log('📋 Creating database tables...');

  // ========================================
  // GOALS TABLE MIGRATION
  // ========================================
  const goalsTableInfo = await database.getAllAsync(`PRAGMA table_info(goals)`);

  if (goalsTableInfo.length > 0) {
    const columns = new Set(goalsTableInfo.map((col: any) => col.name));

    if (!columns.has('order_index')) {
      console.log('🔄 Adding goals.order_index...');
      await database.execAsync(`ALTER TABLE goals ADD COLUMN order_index INTEGER NOT NULL DEFAULT 0;`);
      await database.execAsync(`CREATE INDEX IF NOT EXISTS idx_goals_order ON goals(order_index);`);
    }

    if (!columns.has('target_date')) {
      console.log('🔄 Adding goals.target_date...');
      await database.execAsync(`ALTER TABLE goals ADD COLUMN target_date TEXT;`);
    }

    if (!columns.has('description')) {
      console.log('🔄 Adding goals.description...');
      await database.execAsync(`ALTER TABLE goals ADD COLUMN description TEXT;`);
    }

    if (!columns.has('start_date')) {
      console.log('🔄 Adding goals.start_date...');
      await database.execAsync(`ALTER TABLE goals ADD COLUMN start_date TEXT;`);
      // Set start_date to created_at date for existing records
      await database.execAsync(`UPDATE goals SET start_date = date(created_at / 1000, 'unixepoch') WHERE start_date IS NULL;`);
    }

    // E16 (2026-11-29, Petr approved): the goal's kind, its start value and the
    // completion bonus actually paid. Defaults keep every existing goal a count
    // goal from 0 — its rules unchanged; NULL completion_xp = paid before E16.
    if (!columns.has('kind')) {
      console.log('🔄 Adding goals.kind...');
      await database.execAsync(`ALTER TABLE goals ADD COLUMN kind TEXT NOT NULL DEFAULT 'count';`);
    }
    if (!columns.has('start_value')) {
      console.log('🔄 Adding goals.start_value...');
      await database.execAsync(`ALTER TABLE goals ADD COLUMN start_value REAL NOT NULL DEFAULT 0;`);
    }
    if (!columns.has('completion_xp')) {
      console.log('🔄 Adding goals.completion_xp...');
      await database.execAsync(`ALTER TABLE goals ADD COLUMN completion_xp INTEGER;`);
    }

    console.log('✅ Goals table migration complete');
  }

  // ========================================
  // GOAL_PROGRESS TABLE MIGRATION - REBUILD REQUIRED
  // ========================================
  const progressTableInfo = await database.getAllAsync(`PRAGMA table_info(goal_progress)`);

  if (progressTableInfo.length > 0) {
    const columns = new Set(progressTableInfo.map((col: any) => col.name));

    // Check if table has old schema (timestamp column instead of date)
    const hasOldSchema = columns.has('timestamp') && !columns.has('date');

    if (hasOldSchema) {
      console.log('🔄 Rebuilding goal_progress table with new schema...');

      // Backup existing data
      await database.execAsync(`
        CREATE TABLE IF NOT EXISTS goal_progress_backup AS
        SELECT * FROM goal_progress;
      `);

      // Drop old table
      await database.execAsync(`DROP TABLE goal_progress;`);

      // Recreate with new schema (will be created below in main CREATE TABLE block)
      console.log('✅ Old goal_progress table dropped, will recreate with new schema');
    } else if (!columns.has('progress_type')) {
      // Partial migration for tables that need progress_type
      console.log('🔄 Adding goal_progress.progress_type...');
      await database.execAsync(`ALTER TABLE goal_progress ADD COLUMN progress_type TEXT NOT NULL DEFAULT 'add';`);
    }

    // The XP an entry really got (2026-11-25, Goals Undo): NULL = an entry
    // from before — nobody knows, its delete keeps the old reversal.
    if (!hasOldSchema && !columns.has('xp_awarded')) {
      console.log('🔄 Adding goal_progress.xp_awarded...');
      await database.execAsync(`ALTER TABLE goal_progress ADD COLUMN xp_awarded INTEGER;`);
    }
  }

  await database.execAsync(`
    -- ========================================
    -- JOURNAL ENTRIES
    -- ========================================
    CREATE TABLE IF NOT EXISTS journal_entries (
      id TEXT PRIMARY KEY,
      text TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('gratitude', 'self-praise')),
      date TEXT NOT NULL,
      gratitude_number INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_journal_date ON journal_entries(date DESC);
    CREATE INDEX IF NOT EXISTS idx_journal_type ON journal_entries(type);
    CREATE INDEX IF NOT EXISTS idx_journal_date_type ON journal_entries(date, type);
    CREATE INDEX IF NOT EXISTS idx_journal_created_at ON journal_entries(created_at DESC);

    -- ========================================
    -- STREAK STATE (Singleton)
    -- ========================================
    CREATE TABLE IF NOT EXISTS streak_state (
      id INTEGER PRIMARY KEY CHECK(id = 1),
      current_streak INTEGER NOT NULL DEFAULT 0,
      longest_streak INTEGER NOT NULL DEFAULT 0,
      last_entry_date TEXT,
      streak_start_date TEXT,
      frozen_days INTEGER NOT NULL DEFAULT 0,
      is_frozen INTEGER NOT NULL DEFAULT 0,
      can_recover_with_ad INTEGER NOT NULL DEFAULT 0,
      streak_before_freeze INTEGER,
      just_unfroze_today INTEGER NOT NULL DEFAULT 0,
      star_count INTEGER NOT NULL DEFAULT 0,
      flame_count INTEGER NOT NULL DEFAULT 0,
      crown_count INTEGER NOT NULL DEFAULT 0,
      auto_reset_timestamp TEXT,
      auto_reset_reason TEXT,
      updated_at INTEGER NOT NULL
    );

    -- ========================================
    -- WARM UP PAYMENTS
    -- ========================================
    CREATE TABLE IF NOT EXISTS warm_up_payments (
      id TEXT PRIMARY KEY,
      missed_date TEXT NOT NULL,
      paid_at INTEGER NOT NULL,
      ads_watched INTEGER NOT NULL DEFAULT 1,
      is_complete INTEGER NOT NULL DEFAULT 1
    );

    CREATE INDEX IF NOT EXISTS idx_warmup_date ON warm_up_payments(missed_date);
    CREATE INDEX IF NOT EXISTS idx_warmup_paid_at ON warm_up_payments(paid_at DESC);

    -- ========================================
    -- JOURNAL STREAK REWARDS (XP paid for reaching a streak length)
    -- One row per payout: the same length cannot be earned twice in one
    -- streak run (deleting and re-adding an entry must not pay again).
    -- ========================================
    CREATE TABLE IF NOT EXISTS journal_streak_rewards (
      streak_days INTEGER NOT NULL,
      awarded_on TEXT NOT NULL,
      xp INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (streak_days, awarded_on)
    );

    -- Initialize singleton row in streak_state if not exists
    INSERT OR IGNORE INTO streak_state (id, updated_at)
    VALUES (1, strftime('%s', 'now') * 1000);

    -- ========================================
    -- HABITS
    -- ========================================
    CREATE TABLE IF NOT EXISTS habits (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      color TEXT NOT NULL,
      icon TEXT NOT NULL,
      scheduled_days TEXT NOT NULL,
      order_index INTEGER NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      description TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      is_archived INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_habits_order ON habits(order_index);
    CREATE INDEX IF NOT EXISTS idx_habits_archived ON habits(is_archived);
    CREATE INDEX IF NOT EXISTS idx_habits_active ON habits(is_active);

    -- ========================================
    -- HABIT SCHEDULE HISTORY (Timeline)
    -- ========================================
    CREATE TABLE IF NOT EXISTS habit_schedule_history (
      id TEXT PRIMARY KEY,
      habit_id TEXT NOT NULL,
      scheduled_days TEXT NOT NULL,
      effective_from_date TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_schedule_history_habit ON habit_schedule_history(habit_id, effective_from_date DESC);

    -- ========================================
    -- HABIT PAUSE PERIODS
    -- ========================================
    -- [start_date, end_date) — end_date NULL while the habit is still paused.
    -- Paused days are not scheduled days, so they never count as missed.
    CREATE TABLE IF NOT EXISTS habit_pause_periods (
      id TEXT PRIMARY KEY,
      habit_id TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_pause_periods_habit ON habit_pause_periods(habit_id, start_date);

    -- ========================================
    -- HABIT COMPLETIONS
    -- ========================================
    CREATE TABLE IF NOT EXISTS habit_completions (
      id TEXT PRIMARY KEY,
      habit_id TEXT NOT NULL,
      date TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 1,
      is_bonus INTEGER NOT NULL DEFAULT 0,
      completed_at INTEGER,
      note TEXT,
      is_converted INTEGER NOT NULL DEFAULT 0,
      converted_from_date TEXT,
      converted_to_date TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_completion_habit_date ON habit_completions(habit_id, date);
    CREATE INDEX IF NOT EXISTS idx_completions_date ON habit_completions(date DESC);
    CREATE INDEX IF NOT EXISTS idx_completions_bonus ON habit_completions(is_bonus, date DESC);

    -- ========================================
    -- GOALS
    -- ========================================
    CREATE TABLE IF NOT EXISTS goals (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      unit TEXT NOT NULL,
      target_value REAL NOT NULL,
      current_value REAL NOT NULL DEFAULT 0,
      target_date TEXT,
      category TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'completed', 'archived', 'paused')),
      order_index INTEGER NOT NULL DEFAULT 0,
      start_date TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      completed_at INTEGER,
      kind TEXT NOT NULL DEFAULT 'count' CHECK(kind IN ('count', 'measure')),
      start_value REAL NOT NULL DEFAULT 0,
      completion_xp INTEGER
    );

    CREATE INDEX IF NOT EXISTS idx_goals_status ON goals(status);
    CREATE INDEX IF NOT EXISTS idx_goals_category ON goals(category);
    CREATE INDEX IF NOT EXISTS idx_goals_order ON goals(order_index);

    -- ========================================
    -- GOAL MILESTONES
    -- ========================================
    CREATE TABLE IF NOT EXISTS goal_milestones (
      id TEXT PRIMARY KEY,
      goal_id TEXT NOT NULL,
      value INTEGER NOT NULL,
      description TEXT NOT NULL,
      is_completed INTEGER NOT NULL DEFAULT 0,
      completed_at INTEGER,
      FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_milestones_goal ON goal_milestones(goal_id);

    -- ========================================
    -- GOAL PROGRESS HISTORY
    -- ========================================
    CREATE TABLE IF NOT EXISTS goal_progress (
      id TEXT PRIMARY KEY,
      goal_id TEXT NOT NULL,
      value REAL NOT NULL,
      date TEXT NOT NULL,
      note TEXT,
      progress_type TEXT NOT NULL DEFAULT 'add' CHECK(progress_type IN ('add', 'subtract', 'set')),
      xp_awarded INTEGER,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_progress_goal_date ON goal_progress(goal_id, date DESC);

    -- ========================================
    -- PERFORMANCE VIEWS (Journal System)
    -- ========================================

    -- Today's entries count (cached query for performance)
    CREATE VIEW IF NOT EXISTS v_todays_entry_count AS
    SELECT COUNT(*) as count, date
    FROM journal_entries
    WHERE date = date('now')
    GROUP BY date;

    -- Completed dates for streak calculation (3+ entries)
    CREATE VIEW IF NOT EXISTS v_completed_dates AS
    SELECT DISTINCT date
    FROM journal_entries
    GROUP BY date
    HAVING COUNT(*) >= 3
    ORDER BY date DESC;

    -- Bonus dates (4+ entries per day)
    CREATE VIEW IF NOT EXISTS v_bonus_dates AS
    SELECT date, COUNT(*) as count
    FROM journal_entries
    GROUP BY date
    HAVING COUNT(*) > 3
    ORDER BY date DESC;
  `);

  // ========================================
  // GAMIFICATION & XP TABLES (Phase 2)
  // ========================================

  await database.execAsync(`
    -- XP Transactions (time-series data)
    CREATE TABLE IF NOT EXISTS xp_transactions (
      id TEXT PRIMARY KEY,
      amount INTEGER NOT NULL,
      source TEXT NOT NULL,
      source_id TEXT,
      timestamp INTEGER NOT NULL,
      description TEXT,
      metadata TEXT  -- JSON
    );

    CREATE INDEX IF NOT EXISTS idx_xp_timestamp ON xp_transactions(timestamp DESC);
    CREATE INDEX IF NOT EXISTS idx_xp_source ON xp_transactions(source);
    CREATE INDEX IF NOT EXISTS idx_xp_source_id ON xp_transactions(source_id);

    -- Daily XP Summary (pre-aggregated for fast queries)
    CREATE TABLE IF NOT EXISTS xp_daily_summary (
      date TEXT PRIMARY KEY,
      total_xp INTEGER NOT NULL DEFAULT 0,
      habit_xp INTEGER NOT NULL DEFAULT 0,
      journal_xp INTEGER NOT NULL DEFAULT 0,
      goal_xp INTEGER NOT NULL DEFAULT 0,
      achievement_xp INTEGER NOT NULL DEFAULT 0,
      transaction_count INTEGER NOT NULL DEFAULT 0,
      updated_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_xp_daily_date ON xp_daily_summary(date DESC);

    -- User XP State (singleton)
    CREATE TABLE IF NOT EXISTS xp_state (
      id INTEGER PRIMARY KEY CHECK(id = 1),
      total_xp INTEGER NOT NULL DEFAULT 0,
      current_level INTEGER NOT NULL DEFAULT 1,
      last_activity INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    -- Level Up History
    CREATE TABLE IF NOT EXISTS level_up_history (
      id TEXT PRIMARY KEY,
      level INTEGER NOT NULL,
      timestamp INTEGER NOT NULL,
      total_xp_at_levelup INTEGER NOT NULL,
      is_milestone INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_levelup_timestamp ON level_up_history(timestamp DESC);
    CREATE INDEX IF NOT EXISTS idx_levelup_level ON level_up_history(level);

    -- Achievement Progress
    CREATE TABLE IF NOT EXISTS achievement_progress (
      achievement_id TEXT PRIMARY KEY,
      current_value INTEGER NOT NULL DEFAULT 0,
      target_value INTEGER NOT NULL,
      unlocked INTEGER NOT NULL DEFAULT 0,
      unlocked_at INTEGER,
      xp_awarded INTEGER DEFAULT 0,
      updated_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_achievement_unlocked ON achievement_progress(unlocked);

    -- Achievement Unlock Events (history)
    CREATE TABLE IF NOT EXISTS achievement_unlock_events (
      id TEXT PRIMARY KEY,
      achievement_id TEXT NOT NULL,
      unlocked_at INTEGER NOT NULL,
      xp_awarded INTEGER NOT NULL,
      category TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_unlock_timestamp ON achievement_unlock_events(unlocked_at DESC);
    CREATE INDEX IF NOT EXISTS idx_unlock_category ON achievement_unlock_events(category);

    -- Achievement Statistics Cache
    CREATE TABLE IF NOT EXISTS achievement_stats_cache (
      id INTEGER PRIMARY KEY CHECK(id = 1),
      total_unlocked INTEGER NOT NULL DEFAULT 0,
      total_xp_earned INTEGER NOT NULL DEFAULT 0,
      by_category TEXT NOT NULL,  -- JSON
      by_rarity TEXT NOT NULL,    -- JSON
      last_updated INTEGER NOT NULL
    );

    -- XP Multipliers
    CREATE TABLE IF NOT EXISTS xp_multipliers (
      id TEXT PRIMARY KEY,
      source TEXT NOT NULL,
      multiplier REAL NOT NULL,
      activated_at INTEGER NOT NULL,
      expires_at INTEGER,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE INDEX IF NOT EXISTS idx_multiplier_active ON xp_multipliers(is_active, expires_at);

    -- Loyalty Tracking
    CREATE TABLE IF NOT EXISTS loyalty_state (
      id INTEGER PRIMARY KEY CHECK(id = 1),
      total_active_days INTEGER NOT NULL DEFAULT 0,
      current_streak INTEGER NOT NULL DEFAULT 0,
      longest_streak INTEGER NOT NULL DEFAULT 0,
      last_active_date TEXT,
      milestones_unlocked TEXT NOT NULL DEFAULT '[]',  -- JSON array
      updated_at INTEGER NOT NULL
    );

    -- Daily Activity Log (for harmony streak calculation)
    CREATE TABLE IF NOT EXISTS daily_activity_log (
      date TEXT PRIMARY KEY,
      has_habit_activity INTEGER NOT NULL DEFAULT 0,
      has_journal_activity INTEGER NOT NULL DEFAULT 0,
      has_goal_activity INTEGER NOT NULL DEFAULT 0,
      habit_completions INTEGER NOT NULL DEFAULT 0,
      journal_entries INTEGER NOT NULL DEFAULT 0,
      goal_progress_updates INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_activity_date ON daily_activity_log(date DESC);
  `);

  // ========================================
  // MONTHLY CHALLENGES TABLES (Phase 3)
  // ========================================

  // ========================================
  // STREAK_STATE MIGRATION - Add auto_reset columns for frozen streak fix
  // ========================================
  const streakTableInfo = await database.getAllAsync(`PRAGMA table_info(streak_state)`);

  if (streakTableInfo.length > 0) {
    const streakColumns = new Set(streakTableInfo.map((col: any) => col.name));

    if (!streakColumns.has('auto_reset_timestamp')) {
      console.log('🔄 Adding streak_state.auto_reset_timestamp...');
      await database.execAsync(`ALTER TABLE streak_state ADD COLUMN auto_reset_timestamp TEXT;`);
    }

    if (!streakColumns.has('auto_reset_reason')) {
      console.log('🔄 Adding streak_state.auto_reset_reason...');
      await database.execAsync(`ALTER TABLE streak_state ADD COLUMN auto_reset_reason TEXT;`);
    }
  }

  // Habits paused before pause periods were recorded get an open period.
  // Best-effort: a failure here must NOT fail createTables() — that would leave
  // the database uninitialized and the app unable to start. Nothing is lost
  // without it: isHabitPausedOnDate() treats a paused habit with no open
  // period as paused since its last update (the same rule), and the backfill
  // retries on the next start.
  try {
    await backfillHabitPausePeriods(database);
  } catch (error) {
    console.error('⚠️ Habit pause periods backfill failed (startup continues):', error);
  }

  // Trophies retired in E29 leave the stored data. Best-effort for the same
  // reason as above: AchievementStorage never counts an id the catalog doesn't
  // know, so a failed cleanup changes nothing the user sees — it retries next start.
  try {
    await removeRetiredTrophies(database);
  } catch (error) {
    console.error('⚠️ Retired trophy cleanup failed (startup continues):', error);
  }

  // ========================================
  // CHALLENGE_DAILY_SNAPSHOTS MIGRATION - Add daily_contributions column
  // ========================================
  const snapshotsTableInfo = await database.getAllAsync(`PRAGMA table_info(challenge_daily_snapshots)`);

  if (snapshotsTableInfo.length > 0) {
    const snapshotColumns = new Set(snapshotsTableInfo.map((col: any) => col.name));

    if (!snapshotColumns.has('daily_contributions')) {
      console.log('🔄 Adding challenge_daily_snapshots.daily_contributions column...');
      await database.execAsync(`ALTER TABLE challenge_daily_snapshots ADD COLUMN daily_contributions TEXT;`);
      console.log('✅ daily_contributions column added to challenge_daily_snapshots');
    }
    // E32: the day's Triple / Perfect flags were never stored — read back they
    // were rebuilt from count columns a Triple / Perfect challenge never fills,
    // so its calendar never showed a full day. NULL = row from before (old rule).
    if (!snapshotColumns.has('is_triple_day')) {
      await database.execAsync(`ALTER TABLE challenge_daily_snapshots ADD COLUMN is_triple_day INTEGER;`);
    }
    if (!snapshotColumns.has('is_perfect_day')) {
      await database.execAsync(`ALTER TABLE challenge_daily_snapshots ADD COLUMN is_perfect_day INTEGER;`);
    }
  }

  // Migrate challenge_lifecycle_state to add new states — ONLY while its CHECK
  // still lacks them. It used to back up, drop and rebuild the table on every
  // start (E32): needless work, and an app killed in between lost the state.
  const lifecycleTable = await database.getFirstAsync<{ sql: string }>(
    `SELECT sql FROM sqlite_master WHERE type='table' AND name='challenge_lifecycle_state'`
  );

  const LIFECYCLE_STATES = ['awaiting_month_start', 'preview_generation', 'generation_needed', 'generating', 'completing', 'failed', 'archived'];
  if (lifecycleTable && LIFECYCLE_STATES.some(state => !lifecycleTable.sql.includes(`'${state}'`))) {
    console.log('🔄 Rebuilding challenge_lifecycle_state table with extended states...');

    // Backup existing data
    await database.execAsync(`
      CREATE TABLE IF NOT EXISTS challenge_lifecycle_state_backup AS
      SELECT * FROM challenge_lifecycle_state;
    `);

    // Drop old table
    await database.execAsync(`DROP TABLE IF EXISTS challenge_lifecycle_state;`);

    console.log('✅ Old challenge_lifecycle_state table backed up and dropped');
  }

  await database.execAsync(`
    -- Main challenge table
    CREATE TABLE IF NOT EXISTS monthly_challenges (
      id TEXT PRIMARY KEY,
      month TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN ('habits', 'journal', 'goals', 'consistency')),
      template_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      star_level INTEGER NOT NULL CHECK(star_level BETWEEN 1 AND 5),
      base_xp_reward INTEGER NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('active', 'completed', 'failed', 'expired')),
      progress INTEGER NOT NULL DEFAULT 0 CHECK(progress BETWEEN 0 AND 100),
      created_at INTEGER NOT NULL,
      completed_at INTEGER,
      expired_at INTEGER,
      updated_at INTEGER NOT NULL,
      generation_context TEXT,
      bonus_conditions TEXT,
      tags TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_challenges_month ON monthly_challenges(month DESC);
    CREATE INDEX IF NOT EXISTS idx_challenges_status ON monthly_challenges(status);
    CREATE INDEX IF NOT EXISTS idx_challenges_category ON monthly_challenges(category);

    -- Challenge requirements (1:many relationship)
    CREATE TABLE IF NOT EXISTS challenge_requirements (
      id TEXT PRIMARY KEY,
      challenge_id TEXT NOT NULL,
      requirement_type TEXT NOT NULL,
      description TEXT NOT NULL,
      tracking_key TEXT NOT NULL,
      target_value INTEGER NOT NULL,
      current_value INTEGER NOT NULL DEFAULT 0,
      progress_percentage INTEGER NOT NULL DEFAULT 0,
      weekly_target INTEGER,
      daily_target INTEGER,
      milestones TEXT NOT NULL,
      milestone_statuses TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (challenge_id) REFERENCES monthly_challenges(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_requirements_challenge ON challenge_requirements(challenge_id);
    CREATE INDEX IF NOT EXISTS idx_requirements_tracking ON challenge_requirements(tracking_key);

    -- Daily progress snapshots (time-series data)
    CREATE TABLE IF NOT EXISTS challenge_daily_snapshots (
      id TEXT PRIMARY KEY,
      challenge_id TEXT NOT NULL,
      date TEXT NOT NULL,
      habits_completed INTEGER NOT NULL DEFAULT 0,
      journal_entries INTEGER NOT NULL DEFAULT 0,
      goal_progress_updates INTEGER NOT NULL DEFAULT 0,
      xp_earned_today INTEGER NOT NULL DEFAULT 0,
      balance_score REAL NOT NULL DEFAULT 0,
      calculated_at INTEGER NOT NULL,
      daily_contributions TEXT,
      is_triple_day INTEGER,
      is_perfect_day INTEGER,
      FOREIGN KEY (challenge_id) REFERENCES monthly_challenges(id) ON DELETE CASCADE,
      UNIQUE(challenge_id, date)
    );

    CREATE INDEX IF NOT EXISTS idx_snapshots_challenge_date ON challenge_daily_snapshots(challenge_id, date DESC);
    CREATE INDEX IF NOT EXISTS idx_snapshots_date ON challenge_daily_snapshots(date DESC);

    -- Weekly progress breakdown
    CREATE TABLE IF NOT EXISTS challenge_weekly_breakdown (
      id TEXT PRIMARY KEY,
      challenge_id TEXT NOT NULL,
      week_number INTEGER NOT NULL CHECK(week_number BETWEEN 1 AND 5),
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      progress INTEGER NOT NULL DEFAULT 0 CHECK(progress BETWEEN 0 AND 100),
      target_achieved INTEGER NOT NULL DEFAULT 0,
      days_active INTEGER NOT NULL DEFAULT 0,
      contributions TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (challenge_id) REFERENCES monthly_challenges(id) ON DELETE CASCADE,
      UNIQUE(challenge_id, week_number)
    );

    CREATE INDEX IF NOT EXISTS idx_weekly_challenge_week ON challenge_weekly_breakdown(challenge_id, week_number);

    -- Challenge lifecycle state (singleton per month)
    CREATE TABLE IF NOT EXISTS challenge_lifecycle_state (
      month TEXT PRIMARY KEY,
      current_state TEXT NOT NULL CHECK(current_state IN ('idle', 'active', 'preview', 'completed', 'transitioning', 'awaiting_month_start', 'error', 'recovery', 'preview_generation', 'generation_needed', 'generating', 'completing', 'failed', 'archived')),
      current_challenge_id TEXT,
      preview_challenge_id TEXT,
      last_state_change INTEGER NOT NULL,
      pending_actions TEXT,
      state_history TEXT,
      error_log TEXT,
      metrics TEXT,
      updated_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_lifecycle_month ON challenge_lifecycle_state(month DESC);

    -- User challenge ratings
    CREATE TABLE IF NOT EXISTS user_challenge_ratings (
      template_id TEXT PRIMARY KEY,
      times_generated INTEGER NOT NULL DEFAULT 0,
      times_completed INTEGER NOT NULL DEFAULT 0,
      average_completion_rate REAL NOT NULL DEFAULT 0,
      last_generated TEXT,
      user_preference TEXT CHECK(user_preference IN ('liked', 'neutral', 'disliked')),
      updated_at INTEGER NOT NULL
    );

    -- Challenge history (completed challenges)
    CREATE TABLE IF NOT EXISTS challenge_history (
      id TEXT PRIMARY KEY,
      challenge_id TEXT NOT NULL,
      month TEXT NOT NULL,
      template_id TEXT NOT NULL,
      final_status TEXT NOT NULL,
      completion_rate INTEGER NOT NULL,
      xp_earned INTEGER NOT NULL DEFAULT 0,
      completed_at INTEGER,
      archived_at INTEGER NOT NULL,
      summary TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_history_month ON challenge_history(month DESC);
    CREATE INDEX IF NOT EXISTS idx_history_template ON challenge_history(template_id);

    -- Challenge state history (state machine transitions)
    CREATE TABLE IF NOT EXISTS challenge_state_history (
      id TEXT PRIMARY KEY,
      month TEXT NOT NULL,
      state TEXT NOT NULL,
      timestamp INTEGER NOT NULL,
      metadata TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_state_history_month ON challenge_state_history(month DESC);
    CREATE INDEX IF NOT EXISTS idx_state_history_timestamp ON challenge_state_history(timestamp DESC);

    -- Challenge error log
    CREATE TABLE IF NOT EXISTS challenge_error_log (
      id TEXT PRIMARY KEY,
      month TEXT NOT NULL,
      error TEXT NOT NULL,
      context TEXT,
      retry_attempt INTEGER NOT NULL DEFAULT 0,
      timestamp INTEGER NOT NULL,
      resolved INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_error_log_month ON challenge_error_log(month DESC);
    CREATE INDEX IF NOT EXISTS idx_error_log_resolved ON challenge_error_log(resolved);

    -- Challenge previews (for next month planning)
    CREATE TABLE IF NOT EXISTS challenge_previews (
      month TEXT PRIMARY KEY,
      generated_at INTEGER NOT NULL,
      preview_challenge_id TEXT NOT NULL,
      alternative_1_id TEXT,
      alternative_2_id TEXT,
      user_can_choose INTEGER NOT NULL DEFAULT 0,
      expires_at INTEGER NOT NULL,
      selected_challenge_id TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_previews_expires ON challenge_previews(expires_at);
  `);

  // MIGRATION: add challenge_lifecycle_state.metrics for existing installs
  // (CREATE TABLE IF NOT EXISTS does not alter existing tables). Without this
  // column, lifecycle metrics (systemHealth, generation counts) were silently
  // dropped on every save/load round-trip.
  const lifecycleColumns = await database.getAllAsync(`PRAGMA table_info(challenge_lifecycle_state)`);
  if (lifecycleColumns.length > 0) {
    const lifecycleColumnNames = new Set(lifecycleColumns.map((col: any) => col.name));
    if (!lifecycleColumnNames.has('metrics')) {
      console.log('🔄 Adding challenge_lifecycle_state.metrics...');
      await database.execAsync(`ALTER TABLE challenge_lifecycle_state ADD COLUMN metrics TEXT;`);
    }
  }

  console.log('✅ Tables and views created successfully');

  // ========================================
  // RESTORE DATA FROM BACKUP IF EXISTS
  // ========================================
  const backupExists = await database.getAllAsync(`SELECT name FROM sqlite_master WHERE type='table' AND name='goal_progress_backup'`);

  if (backupExists.length > 0) {
    console.log('🔄 Restoring goal_progress data from backup...');

    // N-10.2: restore + drop-backup atomically, and INSERT OR IGNORE so a
    // force-quit between the insert and the drop can't double-insert on the
    // next start → PRIMARY KEY collision → permanent DB-init failure. With the
    // transaction a mid-restore kill rolls back (backup survives, re-runnable);
    // OR IGNORE makes even a committed-insert / dropped-later replay a no-op.
    await database.withTransactionAsync(async () => {
      await database.execAsync(`
        INSERT OR IGNORE INTO goal_progress (id, goal_id, value, date, note, progress_type, created_at, updated_at)
        SELECT
          id,
          goal_id,
          value,
          date(timestamp / 1000, 'unixepoch') as date,
          note,
          'add' as progress_type,
          timestamp as created_at,
          timestamp as updated_at
        FROM goal_progress_backup;
      `);

      // Drop backup inside the same transaction — atomic with the restore.
      await database.execAsync(`DROP TABLE goal_progress_backup;`);
    });

    const restoredCount = await database.getFirstAsync<any>('SELECT COUNT(*) as count FROM goal_progress');
    console.log(`✅ Restored ${restoredCount?.count || 0} progress records, backup cleaned up`);
  }

  // Restore challenge lifecycle state
  const lifecycleBackupExists = await database.getAllAsync(`SELECT name FROM sqlite_master WHERE type='table' AND name='challenge_lifecycle_state_backup'`);

  if (lifecycleBackupExists.length > 0) {
    console.log('🔄 Restoring challenge_lifecycle_state data from backup...');

    // Restore only columns that exist in BOTH tables. `SELECT *` breaks as
    // soon as the target schema gains a column the backup doesn't have
    // (e.g. `metrics`) — "table X has N columns but M values were supplied".
    // New columns simply fall back to their default (NULL) for restored rows.
    const targetCols = (await database.getAllAsync(`PRAGMA table_info(challenge_lifecycle_state)`)) as Array<{ name: string }>;
    const backupCols = (await database.getAllAsync(`PRAGMA table_info(challenge_lifecycle_state_backup)`)) as Array<{ name: string }>;
    const backupColNames = new Set(backupCols.map(col => col.name));
    const commonCols = targetCols.map(col => col.name).filter(name => backupColNames.has(name));

    if (commonCols.length > 0) {
      const colList = commonCols.join(', ');
      await database.execAsync(`
        INSERT OR REPLACE INTO challenge_lifecycle_state (${colList})
        SELECT ${colList} FROM challenge_lifecycle_state_backup;
      `);
    }

    const restoredCount = await database.getFirstAsync<any>('SELECT COUNT(*) as count FROM challenge_lifecycle_state');
    console.log(`✅ Restored ${restoredCount?.count || 0} lifecycle state records`);

    // Drop backup table
    await database.execAsync(`DROP TABLE challenge_lifecycle_state_backup;`);
    console.log('✅ Lifecycle state backup table cleaned up');
  }
}

/**
 * HABIT PAUSE PERIODS BACKFILL (October 2026)
 *
 * Pauses used to be a bare is_active flag with no dates, so a habit paused
 * before habit_pause_periods existed has no open period. Its last update is
 * the best available pause date (the pause toggle itself bumps updated_at).
 * If the habit was completed that same day, the pause starts the next day so
 * the completion stays a scheduled one. Idempotent: only habits that are
 * paused without an open period get a row — runs on every start.
 */
export async function backfillHabitPausePeriods(database: SQLite.SQLiteDatabase): Promise<void> {
  await database.execAsync(`
    INSERT INTO habit_pause_periods (id, habit_id, start_date, end_date, created_at)
    SELECT
      h.id || '_pause_backfill_' || CAST(strftime('%s', 'now') AS TEXT),
      h.id,
      CASE
        WHEN EXISTS (
          SELECT 1 FROM habit_completions c
          WHERE c.habit_id = h.id AND c.date = date(h.updated_at / 1000, 'unixepoch', 'localtime')
        )
        THEN date(h.updated_at / 1000, 'unixepoch', 'localtime', '+1 day')
        ELSE date(h.updated_at / 1000, 'unixepoch', 'localtime')
      END,
      NULL,
      strftime('%s', 'now') * 1000
    FROM habits h
    WHERE h.is_active = 0
      AND h.is_archived = 0
      AND NOT EXISTS (
        SELECT 1 FROM habit_pause_periods p WHERE p.habit_id = h.id AND p.end_date IS NULL
      );
  `);
}

/**
 * RETIRED TROPHY CLEANUP (E29b, December 2026)
 *
 * The catalog went from 75 to 51 trophies. Progress rows and unlock events of
 * the 24 retired ids are deleted; the stats cache is dropped so it is rebuilt
 * from the catalog. XP is NOT touched — what a retired trophy paid stays in
 * xp_transactions, and so do collection bonuses.
 *
 * Runs on every start instead of once behind a version flag: the delete is
 * idempotent, costs a primary-key lookup per id, and also catches retired rows
 * that come back later (e.g. data restored from an old backup).
 *
 * @returns how many trophies (progress rows) were removed
 */
export async function removeRetiredTrophies(database: SQLite.SQLiteDatabase): Promise<number> {
  const ids = [...RETIRED_TROPHY_IDS];
  const placeholders = ids.map(() => '?').join(', ');
  let removed = 0;

  await database.withTransactionAsync(async () => {
    const progress = await database.runAsync(
      `DELETE FROM achievement_progress WHERE achievement_id IN (${placeholders})`,
      ids
    );
    const events = await database.runAsync(
      `DELETE FROM achievement_unlock_events WHERE achievement_id IN (${placeholders})`,
      ids
    );
    if (progress.changes > 0 || events.changes > 0) {
      await database.runAsync('DELETE FROM achievement_stats_cache');
    }
    removed = progress.changes;
  });

  if (removed > 0) {
    console.log(`🧹 Removed ${removed} retired trophies (E29)`);
  }
  return removed;
}

/**
 * Close database connection
 * Usually not needed, but available for testing
 */
export async function closeDatabase(): Promise<void> {
  if (db) {
    await db.closeAsync();
    db = null;
    console.log('✅ Database connection closed');
  }
}

/**
 * Check if database is initialized
 */
export function isDatabaseInitialized(): boolean {
  return db !== null;
}
