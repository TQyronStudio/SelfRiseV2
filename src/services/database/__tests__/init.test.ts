// Database Initialization Test
// Run this to verify SQLite works before migration

import { initializeDatabase, getDatabase, closeDatabase, isDatabaseInitialized } from '../init';

describe('Database Initialization', () => {
  afterEach(async () => {
    await closeDatabase();
  });

  test('should initialize database successfully', async () => {
    const db = await initializeDatabase();
    expect(db).toBeDefined();
    expect(isDatabaseInitialized()).toBe(true);
  });

  test('should create all tables', async () => {
    const db = await initializeDatabase();

    // Check if tables exist by querying sqlite_master
    const tables = await db.getAllAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
    );

    const tableNames = tables.map(t => t.name);

    expect(tableNames).toContain('journal_entries');
    expect(tableNames).toContain('streak_state');
    expect(tableNames).toContain('habits');
    expect(tableNames).toContain('habit_completions');
    expect(tableNames).toContain('goals');
    expect(tableNames).toContain('goal_milestones');
  });

  test('should enable WAL mode', async () => {
    const db = await initializeDatabase();

    const result = await db.getFirstAsync<{ journal_mode: string }>(
      'PRAGMA journal_mode'
    );

    expect(result?.journal_mode).toBe('wal');
  });

  test('should enable foreign keys', async () => {
    const db = await initializeDatabase();

    const result = await db.getFirstAsync<{ foreign_keys: number }>(
      'PRAGMA foreign_keys'
    );

    expect(result?.foreign_keys).toBe(1);
  });

  test('should return same instance on multiple calls', async () => {
    const db1 = await initializeDatabase();
    const db2 = await initializeDatabase();

    expect(db1).toBe(db2);
  });

  test('should insert and retrieve data', async () => {
    const db = await initializeDatabase();

    // Insert test journal entry
    await db.runAsync(
      `INSERT INTO journal_entries (id, text, type, date, gratitude_number, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ['test-1', 'Test gratitude', 'gratitude', '2025-01-12', 1, Date.now(), Date.now()]
    );

    // Retrieve it
    const result = await db.getFirstAsync<{ text: string }>(
      'SELECT text FROM journal_entries WHERE id = ?',
      ['test-1']
    );

    expect(result?.text).toBe('Test gratitude');

    // Cleanup
    await db.runAsync('DELETE FROM journal_entries WHERE id = ?', ['test-1']);
  });
});

describe('goal_progress.xp_awarded (2026-11-25)', () => {
  afterEach(async () => {
    await closeDatabase();
  });

  test('an existing table gets the column; old entries keep NULL (amount unknown)', async () => {
    // A database from before: goal_progress without xp_awarded, one entry in it.
    const SQLite = require('expo-sqlite');
    const old = await SQLite.openDatabaseAsync('selfrise.db');
    await old.execAsync(`
      CREATE TABLE goal_progress (
        id TEXT PRIMARY KEY, goal_id TEXT NOT NULL, value REAL NOT NULL,
        date TEXT NOT NULL, note TEXT,
        progress_type TEXT NOT NULL DEFAULT 'add',
        created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
      );
      INSERT INTO goal_progress VALUES ('p1', 'g1', 5, '2026-11-20', NULL, 'add', 1, 1);
    `);
    (SQLite.openDatabaseAsync as jest.Mock).mockImplementationOnce(async () => old);

    const db = await initializeDatabase();
    const columns = await db.getAllAsync<{ name: string }>('PRAGMA table_info(goal_progress)');
    expect(columns.map(c => c.name)).toContain('xp_awarded');
    const row = await db.getFirstAsync<{ xp_awarded: number | null; value: number }>(
      'SELECT xp_awarded, value FROM goal_progress WHERE id = ?',
      ['p1']
    );
    expect(row).toEqual({ xp_awarded: null, value: 5 });
  });

  test('a new database has the column', async () => {
    const db = await initializeDatabase();
    const columns = await db.getAllAsync<{ name: string }>('PRAGMA table_info(goal_progress)');
    expect(columns.map(c => c.name)).toContain('xp_awarded');
  });
});

describe('goals: kind, start_value, completion_xp (E16, 2026-11-29)', () => {
  afterEach(async () => {
    await closeDatabase();
  });

  test('an existing goals table gets the columns; old goals become count goals from 0', async () => {
    const SQLite = require('expo-sqlite');
    const old = await SQLite.openDatabaseAsync('selfrise.db');
    await old.execAsync(`
      CREATE TABLE goals (
        id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT, unit TEXT NOT NULL,
        target_value REAL NOT NULL, current_value REAL NOT NULL DEFAULT 0, target_date TEXT,
        category TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'active',
        order_index INTEGER NOT NULL DEFAULT 0, start_date TEXT NOT NULL,
        created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, completed_at INTEGER
      );
      INSERT INTO goals VALUES ('g1', 'Read', NULL, 'books', 12, 5, NULL, 'learning', 'active', 0, '2026-11-01', 1, 1, NULL);
    `);
    (SQLite.openDatabaseAsync as jest.Mock).mockImplementationOnce(async () => old);

    const db = await initializeDatabase();
    const row = await db.getFirstAsync<{ kind: string; start_value: number; completion_xp: number | null; current_value: number }>(
      'SELECT kind, start_value, completion_xp, current_value FROM goals WHERE id = ?',
      ['g1']
    );
    expect(row).toEqual({ kind: 'count', start_value: 0, completion_xp: null, current_value: 5 });
  });
});
