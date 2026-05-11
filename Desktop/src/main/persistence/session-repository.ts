import { getStore, persistStore } from './database';
import type { Tab } from '../../domain/tab';

export interface ISessionRepository {
  saveTabs(tabs: Tab[]): void;
  getTabs(): Tab[];
  clear(): void;
}

export class JsonSessionRepository implements ISessionRepository {
  saveTabs(tabs: Tab[]): void {
    const store = getStore();
    store.sessionTabs = tabs.map((tab, index) => ({
      id: tab.id,
      url: tab.url,
      title: tab.title,
      position: index,
    }));
    persistStore();
  }

  getTabs(): Tab[] {
    const store = getStore();
    return store.sessionTabs
      .sort((a, b) => a.position - b.position)
      .map((row) => ({
        id: row.id,
        url: row.url,
        title: row.title,
        favicon: '',
        isLoading: false,
        canGoBack: false,
        canGoForward: false,
      }));
  }

  clear(): void {
    const store = getStore();
    store.sessionTabs = [];
    persistStore();
  }
}
