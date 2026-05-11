import type { Tab, TabCreateParams } from '../../domain/tab';
import type { BrowserWindow } from 'electron';

function generateId(): string {
  return `tab_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export class TabManager {
  private tabs: Map<string, Tab> = new Map();
  private activeTabId: string | null = null;
  private mainWindow: BrowserWindow;

  constructor(mainWindow: BrowserWindow) {
    this.mainWindow = mainWindow;
  }

  create(params: TabCreateParams): Tab {
    const id = generateId();
    const tab: Tab = {
      id,
      url: params.url ?? 'about:blank',
      title: 'New Tab',
      favicon: '',
      isLoading: false,
      canGoBack: false,
      canGoForward: false,
    };
    this.tabs.set(id, tab);
    this.activeTabId = id;
    this.notifyRenderer('tab:created', tab);
    return tab;
  }

  close(id: string): boolean {
    const deleted = this.tabs.delete(id);
    if (deleted) {
      this.notifyRenderer('tab:closed', id);
      if (this.activeTabId === id) {
        const remaining = Array.from(this.tabs.keys());
        this.activeTabId = remaining[remaining.length - 1] ?? null;
      }
    }
    return deleted;
  }

  update(id: string, partial: Partial<Tab>): Tab | undefined {
    const existing = this.tabs.get(id);
    if (!existing) return undefined;
    const updated: Tab = { ...existing, ...partial };
    this.tabs.set(id, updated);
    this.notifyRenderer('tab:updated', updated);
    return updated;
  }

  get(id: string): Tab | undefined {
    return this.tabs.get(id);
  }

  getAll(): Tab[] {
    return Array.from(this.tabs.values());
  }

  getActiveId(): string | null {
    return this.activeTabId;
  }

  private notifyRenderer(channel: string, data: unknown): void {
    if (!this.mainWindow.isDestroyed()) {
      this.mainWindow.webContents.send(channel, data);
    }
  }
}
