import type { Tab, TabCreateParams } from '../domain/tab';
import type { HistoryEntry, HistorySearchParams } from '../domain/history';
import type { Bookmark, BookmarkCreateParams } from '../domain/bookmark';
import type { DownloadItem } from '../domain/download';
import type { Settings } from '../domain/settings';
import type { UserScript, UserScriptMeta } from '../domain/userscript';
import type { Result } from '../domain/result';

export interface ContextMenuParams {
  readonly x: number;
  readonly y: number;
  readonly linkURL: string;
  readonly linkText: string;
  readonly mediaURL: string;
  readonly mediaType: string;
  readonly hasSelection: boolean;
  readonly selectionText: string;
  readonly isEditable: boolean;
  readonly pageURL: string;
  readonly frameURL: string;
}

/**
 * IPC Channel definitions — single source of truth.
 * Main process handlers (invoke/handle pattern).
 */
export interface IpcMainHandlers {
  // Tabs
  'tab:create': (params: TabCreateParams) => Result<Tab>;
  'tab:close': (id: string) => Result<void>;
  'tab:navigate': (id: string, url: string) => Result<void>;
  'tab:go-back': (id: string) => Result<void>;
  'tab:go-forward': (id: string) => Result<void>;
  'tab:reload': (id: string) => Result<void>;
  'tab:stop': (id: string) => Result<void>;

  // History
  'history:search': (params: HistorySearchParams) => Result<HistoryEntry[]>;
  'history:get-all': (limit: number, offset: number) => Result<HistoryEntry[]>;
  'history:clear': () => Result<void>;
  'history:update-title': (url: string, title: string) => Result<void>;

  // Context menu
  'context-menu:show': (params: ContextMenuParams) => Result<void>;
  'input-context:show': () => Result<void>;

  // Bookmarks
  'bookmark:get-all': () => Result<Bookmark[]>;
  'bookmark:add': (params: BookmarkCreateParams) => Result<Bookmark>;
  'bookmark:remove': (id: string) => Result<void>;
  'bookmark:rename': (id: string, title: string) => Result<Bookmark>;

  // Downloads
  'download:get-all': () => Result<DownloadItem[]>;
  'download:cancel': (id: string) => Result<void>;
  'download:open-folder': (id: string) => Result<void>;

  // Settings
  'settings:get': () => Result<Settings>;
  'settings:update': (settings: Partial<Settings>) => Result<Settings>;
  'settings:clear-data': () => Result<void>;

  // Window
  'window:minimize': () => void;
  'window:maximize': () => void;
  'window:close': () => void;

  // Session
  'session:get-tabs': () => Result<Tab[]>;
  'session:save-tabs': (tabs: Tab[]) => Result<void>;

  // Userscripts
  'userscript:get-all-meta': () => Result<UserScriptMeta[]>;
  'userscript:install': (code: string) => Result<UserScript>;
  'userscript:remove': (id: string) => Result<void>;
  'userscript:toggle': (id: string) => Result<UserScriptMeta>;
  'userscript:get-for-url': (url: string) => Result<UserScript[]>;
}

/**
 * Events sent from main to renderer (one-way).
 */
export interface IpcRendererEvents {
  'tab:updated': Tab;
  'tab:created': Tab;
  'tab:closed': string;
  'download:updated': DownloadItem;
  'download:started': DownloadItem;
  'settings:changed': Settings;
  'navigation:state-changed': { id: string; canGoBack: boolean; canGoForward: boolean };
  'context-menu:open-link-new-tab': string;
  'context-menu:open-link-background': string;
  'context-menu:download-url': string;
  'context-menu:copy': void;
  'context-menu:go-back': void;
  'context-menu:go-forward': void;
  'context-menu:reload': void;
  'context-menu:bookmark-page': void;
  'context-menu:inspect': { x: number; y: number };
  'input-context:paste-and-go': void;
  'open-url-in-new-tab': string;
}

/**
 * The API shape exposed via contextBridge.
 */
export interface LumenAPI {
  invoke<K extends keyof IpcMainHandlers>(
    channel: K,
    ...args: Parameters<IpcMainHandlers[K]>
  ): Promise<ReturnType<IpcMainHandlers[K]>>;

  on<K extends keyof IpcRendererEvents>(
    channel: K,
    callback: (data: IpcRendererEvents[K]) => void,
  ): () => void;
}

/**
 * Whitelist of allowed invoke channels.
 */
export const IPC_INVOKE_CHANNELS = [
  'tab:create',
  'tab:close',
  'tab:navigate',
  'tab:go-back',
  'tab:go-forward',
  'tab:reload',
  'tab:stop',
  'history:search',
  'history:get-all',
  'history:clear',
  'history:update-title',
  'context-menu:show',
  'input-context:show',
  'bookmark:get-all',
  'bookmark:add',
  'bookmark:remove',
  'bookmark:rename',
  'download:get-all',
  'download:cancel',
  'download:open-folder',
  'settings:get',
  'settings:update',
  'settings:clear-data',
  'window:minimize',
  'window:maximize',
  'window:close',
  'session:get-tabs',
  'session:save-tabs',
  'userscript:get-all-meta',
  'userscript:install',
  'userscript:remove',
  'userscript:toggle',
  'userscript:get-for-url',
] as const;

/**
 * Whitelist of allowed event channels (main → renderer).
 */
export const IPC_EVENT_CHANNELS = [
  'tab:updated',
  'tab:created',
  'tab:closed',
  'download:updated',
  'download:started',
  'settings:changed',
  'navigation:state-changed',
  'navigation:go-back',
  'navigation:go-forward',
  'navigation:reload',
  'navigation:stop',
  'context-menu:open-link-new-tab',
  'context-menu:open-link-background',
  'context-menu:download-url',
  'context-menu:copy',
  'context-menu:go-back',
  'context-menu:go-forward',
  'context-menu:reload',
  'context-menu:bookmark-page',
  'context-menu:inspect',
  'input-context:paste-and-go',
  'open-url-in-new-tab',
] as const;

export type IpcInvokeChannel = (typeof IPC_INVOKE_CHANNELS)[number];
export type IpcEventChannel = (typeof IPC_EVENT_CHANNELS)[number];
export type IpcChannel = IpcInvokeChannel | IpcEventChannel;
