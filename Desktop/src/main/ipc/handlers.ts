import { ipcMain, BrowserWindow } from 'electron';
import { TabManager } from '../services/tab-manager';
import { DownloadManager } from '../services/download-manager';
import { UserScriptManager } from '../services/userscript-manager';
import { enableAdBlocker, disableAdBlocker } from '../services/adblocker';
import { showContextMenu } from '../services/context-menu';
import { showInputContextMenu } from '../services/input-context-menu';
import { JsonHistoryRepository } from '../persistence/history-repository';
import { JsonBookmarkRepository } from '../persistence/bookmark-repository';
import { JsonSettingsRepository } from '../persistence/settings-repository';
import { JsonSessionRepository } from '../persistence/session-repository';
import { ok, err } from '../../domain/result';
import type { TabCreateParams } from '../../domain/tab';
import type { HistorySearchParams } from '../../domain/history';
import type { BookmarkCreateParams } from '../../domain/bookmark';
import type { Settings } from '../../domain/settings';
import type { ContextMenuParams } from '../../types/ipc';
import { IPC_INVOKE_CHANNELS } from '../../types/ipc';

function isValidChannel(channel: string): boolean {
  return (IPC_INVOKE_CHANNELS as readonly string[]).includes(channel);
}

export function registerIpcHandlers(mainWindow: BrowserWindow): void {
  const tabManager = new TabManager(mainWindow);
  const downloadManager = new DownloadManager(mainWindow);
  const userscriptManager = new UserScriptManager();
  const historyRepo = new JsonHistoryRepository();
  const bookmarkRepo = new JsonBookmarkRepository();
  const settingsRepo = new JsonSettingsRepository();
  const sessionRepo = new JsonSessionRepository();

  // Validate all incoming IPC
  ipcMain.handle('__validate__', (_event, channel: string) => {
    return isValidChannel(channel);
  });

  // Tab handlers
  ipcMain.handle('tab:create', (_event, params: TabCreateParams) => {
    try {
      const tab = tabManager.create(params);
      return ok(tab);
    } catch (e) {
      return err(String(e));
    }
  });

  ipcMain.handle('tab:close', (_event, id: string) => {
    try {
      const success = tabManager.close(id);
      if (!success) return err('Tab not found');
      return ok(undefined);
    } catch (e) {
      return err(String(e));
    }
  });

  ipcMain.handle('tab:navigate', (_event, id: string, url: string) => {
    try {
      tabManager.update(id, { url, isLoading: true });
      // Only add to history if it's a real URL (not about:blank or empty)
      if (url && url !== 'about:blank' && !url.startsWith('about:')) {
        const historyId = `h_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
        historyRepo.add({
          id: historyId,
          url,
          title: '', // Title will be empty initially; we use URL as display fallback
          visitedAt: Date.now(),
        });
      }
      mainWindow.webContents.send('tab:updated', tabManager.get(id));
      return ok(undefined);
    } catch (e) {
      return err(String(e));
    }
  });

  ipcMain.handle('tab:go-back', (_event, id: string) => {
    try {
      mainWindow.webContents.send('navigation:go-back', id);
      return ok(undefined);
    } catch (e) {
      return err(String(e));
    }
  });

  ipcMain.handle('tab:go-forward', (_event, id: string) => {
    try {
      mainWindow.webContents.send('navigation:go-forward', id);
      return ok(undefined);
    } catch (e) {
      return err(String(e));
    }
  });

  ipcMain.handle('tab:reload', (_event, id: string) => {
    try {
      mainWindow.webContents.send('navigation:reload', id);
      return ok(undefined);
    } catch (e) {
      return err(String(e));
    }
  });

  ipcMain.handle('tab:stop', (_event, id: string) => {
    try {
      mainWindow.webContents.send('navigation:stop', id);
      return ok(undefined);
    } catch (e) {
      return err(String(e));
    }
  });

  // History handlers
  ipcMain.handle('history:search', (_event, params: HistorySearchParams) => {
    try {
      const results = historyRepo.search(params);
      return ok(results);
    } catch (e) {
      return err(String(e));
    }
  });

  ipcMain.handle('history:get-all', (_event, limit: number, offset: number) => {
    try {
      const results = historyRepo.getAll(limit, offset);
      return ok(results);
    } catch (e) {
      return err(String(e));
    }
  });

  ipcMain.handle('history:clear', () => {
    try {
      historyRepo.clear();
      return ok(undefined);
    } catch (e) {
      return err(String(e));
    }
  });

  ipcMain.handle('history:update-title', (_event, url: string, title: string) => {
    try {
      historyRepo.updateTitle(url, title);
      return ok(undefined);
    } catch (e) {
      return err(String(e));
    }
  });

  // Bookmark handlers
  ipcMain.handle('bookmark:get-all', () => {
    try {
      const bookmarks = bookmarkRepo.getAll();
      return ok(bookmarks);
    } catch (e) {
      return err(String(e));
    }
  });

  ipcMain.handle('bookmark:add', (_event, params: BookmarkCreateParams) => {
    try {
      // Check if already bookmarked
      const existing = bookmarkRepo.getAll().find(b => b.url === params.url);
      if (existing) return ok(existing);
      const id = `bm_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
      const bookmark = { id, ...params, createdAt: Date.now() };
      bookmarkRepo.add(bookmark);
      return ok(bookmark);
    } catch (e) {
      return err(String(e));
    }
  });

  ipcMain.handle('bookmark:remove', (_event, id: string) => {
    try {
      bookmarkRepo.remove(id);
      return ok(undefined);
    } catch (e) {
      return err(String(e));
    }
  });

  ipcMain.handle('bookmark:rename', (_event, id: string, title: string) => {
    try {
      const bookmark = bookmarkRepo.rename(id, title);
      if (!bookmark) return err('Bookmark not found');
      return ok(bookmark);
    } catch (e) {
      return err(String(e));
    }
  });

  // Download handlers
  ipcMain.handle('download:get-all', () => {
    try {
      const downloads = downloadManager.getAll();
      return ok(downloads);
    } catch (e) {
      return err(String(e));
    }
  });

  ipcMain.handle('download:cancel', (_event, id: string) => {
    try {
      const success = downloadManager.cancel(id);
      if (!success) return err('Download not found');
      return ok(undefined);
    } catch (e) {
      return err(String(e));
    }
  });

  ipcMain.handle('download:open-folder', (_event, id: string) => {
    try {
      const success = downloadManager.openFolder(id);
      if (!success) return err('Download not found');
      return ok(undefined);
    } catch (e) {
      return err(String(e));
    }
  });

  // Settings handlers
  ipcMain.handle('settings:get', () => {
    try {
      const settings = settingsRepo.get();
      return ok(settings);
    } catch (e) {
      return err(String(e));
    }
  });

  ipcMain.handle('settings:update', (_event, partial: Partial<Settings>) => {
    try {
      const settings = settingsRepo.update(partial);
      mainWindow.webContents.send('settings:changed', settings);

      // Handle ad blocker toggle
      if (partial.adBlocker !== undefined) {
        if (partial.adBlocker) {
          void enableAdBlocker();
        } else {
          disableAdBlocker();
        }
      }

      return ok(settings);
    } catch (e) {
      return err(String(e));
    }
  });

  ipcMain.handle('settings:clear-data', () => {
    try {
      historyRepo.clear();
      return ok(undefined);
    } catch (e) {
      return err(String(e));
    }
  });

  // Window handlers
  ipcMain.handle('window:minimize', () => {
    mainWindow.minimize();
  });

  ipcMain.handle('window:maximize', () => {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  });

  ipcMain.handle('window:close', () => {
    // Save session before closing
    const tabs = tabManager.getAll();
    sessionRepo.saveTabs(tabs);
    mainWindow.close();
  });

  // Session handlers
  ipcMain.handle('session:get-tabs', () => {
    try {
      const tabs = sessionRepo.getTabs();
      return ok(tabs);
    } catch (e) {
      return err(String(e));
    }
  });

  ipcMain.handle('session:save-tabs', (_event, tabs: Array<{ id: string; url: string; title: string; favicon: string; isLoading: boolean; canGoBack: boolean; canGoForward: boolean }>) => {
    try {
      sessionRepo.saveTabs(tabs);
      return ok(undefined);
    } catch (e) {
      return err(String(e));
    }
  });

  // Userscript handlers
  ipcMain.handle('userscript:get-all-meta', () => {
    try {
      return ok(userscriptManager.getAllMeta());
    } catch (e) {
      return err(String(e));
    }
  });

  ipcMain.handle('userscript:install', (_event, code: string) => {
    try {
      const script = userscriptManager.install(code);
      return ok(script);
    } catch (e) {
      return err(String(e));
    }
  });

  ipcMain.handle('userscript:remove', (_event, id: string) => {
    try {
      userscriptManager.remove(id);
      return ok(undefined);
    } catch (e) {
      return err(String(e));
    }
  });

  ipcMain.handle('userscript:toggle', (_event, id: string) => {
    try {
      const meta = userscriptManager.toggleEnabled(id);
      if (!meta) return err('Script not found');
      return ok(meta);
    } catch (e) {
      return err(String(e));
    }
  });

  ipcMain.handle('userscript:get-for-url', (_event, url: string) => {
    try {
      const scripts = userscriptManager.getMatchingScripts(url);
      return ok(scripts);
    } catch (e) {
      return err(String(e));
    }
  });

  // Context menu
  ipcMain.handle('context-menu:show', (_event, params: ContextMenuParams) => {
    try {
      showContextMenu(mainWindow, params);
      return ok(undefined);
    } catch (e) {
      return err(String(e));
    }
  });

  ipcMain.handle('input-context:show', () => {
    try {
      showInputContextMenu(mainWindow);
      return ok(undefined);
    } catch (e) {
      return err(String(e));
    }
  });
}
