import { getStore, persistStore } from './database';
import type { Settings } from '../../domain/settings';
import { DEFAULT_SETTINGS } from '../../domain/settings';

export interface ISettingsRepository {
  get(): Settings;
  update(partial: Partial<Settings>): Settings;
}

export class JsonSettingsRepository implements ISettingsRepository {
  get(): Settings {
    const store = getStore();
    const s = store.settings;

    return {
      theme: (s['theme'] as Settings['theme']) ?? DEFAULT_SETTINGS.theme,
      searchEngine:
        (s['searchEngine'] as Settings['searchEngine']) ?? DEFAULT_SETTINGS.searchEngine,
      homepage: s['homepage'] ?? DEFAULT_SETTINGS.homepage,
      restoreSession: s['restoreSession'] === 'true' ? true : DEFAULT_SETTINGS.restoreSession,
      defaultZoom: s['defaultZoom'] ? parseFloat(s['defaultZoom']) : DEFAULT_SETTINGS.defaultZoom,
      showShortcuts: s['showShortcuts'] !== 'false',
      adBlocker: s['adBlocker'] === 'true',
    };
  }

  update(partial: Partial<Settings>): Settings {
    const store = getStore();

    if (partial.theme !== undefined) store.settings['theme'] = partial.theme;
    if (partial.searchEngine !== undefined) store.settings['searchEngine'] = partial.searchEngine;
    if (partial.homepage !== undefined) store.settings['homepage'] = partial.homepage;
    if (partial.restoreSession !== undefined)
      store.settings['restoreSession'] = String(partial.restoreSession);
    if (partial.defaultZoom !== undefined)
      store.settings['defaultZoom'] = String(partial.defaultZoom);
    if (partial.showShortcuts !== undefined)
      store.settings['showShortcuts'] = String(partial.showShortcuts);
    if (partial.adBlocker !== undefined)
      store.settings['adBlocker'] = String(partial.adBlocker);

    persistStore();
    return this.get();
  }
}
