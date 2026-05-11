import { getStore, persistStore } from './database';
import type { HistoryEntry, HistorySearchParams } from '../../domain/history';

export interface IHistoryRepository {
  search(params: HistorySearchParams): HistoryEntry[];
  getAll(limit: number, offset: number): HistoryEntry[];
  add(entry: HistoryEntry): void;
  updateTitle(url: string, title: string): void;
  clear(): void;
}

export class JsonHistoryRepository implements IHistoryRepository {
  search(params: HistorySearchParams): HistoryEntry[] {
    const store = getStore();
    const limit = params.limit ?? 8;
    const query = params.query.toLowerCase();

    if (!query) {
      return store.history.slice(0, limit);
    }

    return store.history
      .filter(
        (entry) =>
          entry.url.toLowerCase().includes(query) || entry.title.toLowerCase().includes(query),
      )
      .slice(0, limit);
  }

  getAll(limit: number, offset: number): HistoryEntry[] {
    const store = getStore();
    return store.history.slice(offset, offset + limit);
  }

  add(entry: HistoryEntry): void {
    const store = getStore();
    // Never store about:blank or empty URLs
    if (!entry.url || entry.url === 'about:blank' || entry.url.startsWith('about:')) return;
    // Remove duplicate URL if exists
    store.history = store.history.filter((e) => e.url !== entry.url);
    // Add to front (most recent first)
    store.history.unshift(entry);
    // Cap at 10000 entries
    if (store.history.length > 10000) {
      store.history = store.history.slice(0, 10000);
    }
    persistStore();
  }

  clear(): void {
    const store = getStore();
    store.history = [];
    persistStore();
  }

  updateTitle(url: string, title: string): void {
    const store = getStore();
    const entry = store.history.find((e) => e.url === url);
    if (entry) {
      entry.title = title;
      persistStore();
    }
  }
}
