export type ThemeMode = 'light' | 'dark' | 'system';

export type SearchEngine = 'duckduckgo' | 'google' | 'bing' | 'startpage';

export interface Settings {
  readonly theme: ThemeMode;
  readonly searchEngine: SearchEngine;
  readonly homepage: string;
  readonly restoreSession: boolean;
  readonly defaultZoom: number;
  readonly showShortcuts: boolean;
  readonly adBlocker: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  searchEngine: 'duckduckgo',
  homepage: 'about:blank',
  restoreSession: false,
  defaultZoom: 1,
  showShortcuts: true,
  adBlocker: false,
};

export const SEARCH_ENGINE_URLS: Record<SearchEngine, string> = {
  duckduckgo: 'https://duckduckgo.com/?q=',
  google: 'https://www.google.com/search?q=',
  bing: 'https://www.bing.com/search?q=',
  startpage: 'https://www.startpage.com/do/search?q=',
};
