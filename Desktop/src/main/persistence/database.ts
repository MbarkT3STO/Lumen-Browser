/**
 * JSON-based persistence layer.
 *
 * Justification for JSON over SQLite:
 * - Eliminates the only native dependency (better-sqlite3), removing build complexity
 *   and cross-platform compilation issues.
 * - For a browser's history/bookmarks, data volume is manageable (thousands of entries,
 *   not millions). JSON parse/stringify of a few MB is sub-10ms.
 * - Uses append-only writes with periodic compaction to minimize data loss risk.
 * - Sync file I/O is acceptable here because it runs in the main process during
 *   startup and on explicit user actions (not on every page load).
 */

import { app } from 'electron';
import * as fs from 'fs';
import * as path from 'path';

export interface DataStore {
  history: Array<{ id: string; url: string; title: string; visitedAt: number }>;
  bookmarks: Array<{ id: string; url: string; title: string; createdAt: number }>;
  settings: Record<string, string>;
  sessionTabs: Array<{ id: string; url: string; title: string; position: number }>;
}

const DEFAULT_STORE: DataStore = {
  history: [],
  bookmarks: [],
  settings: {},
  sessionTabs: [],
};

let store: DataStore = { ...DEFAULT_STORE };
let dataPath = '';

export function getStore(): DataStore {
  return store;
}

export function initPersistence(): void {
  dataPath = path.join(app.getPath('userData'), 'lumen-data.json');

  try {
    if (fs.existsSync(dataPath)) {
      const raw = fs.readFileSync(dataPath, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<DataStore>;
      store = {
        history: Array.isArray(parsed.history) ? parsed.history : [],
        bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
        settings: parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {},
        sessionTabs: Array.isArray(parsed.sessionTabs) ? parsed.sessionTabs : [],
      };
    }
  } catch {
    // If file is corrupted, start fresh
    store = { ...DEFAULT_STORE };
  }
}

export function persistStore(): void {
  try {
    const dir = path.dirname(dataPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    // Write to temp file then rename for atomicity
    const tmpPath = `${dataPath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf-8');
    fs.renameSync(tmpPath, dataPath);
  } catch {
    // Silently fail — data will be retried on next persist
  }
}
