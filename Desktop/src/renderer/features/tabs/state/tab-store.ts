import { Store } from '../../../shared/state/store';
import type { Tab } from '../../../../domain/tab';

export interface TabState {
  tabs: Tab[];
  activeTabId: string | null;
}

export const tabStore = new Store<TabState>({
  tabs: [],
  activeTabId: null,
});

export function addTab(tab: Tab): void {
  const state = tabStore.getState();
  tabStore.setState({
    tabs: [...state.tabs, tab],
    activeTabId: tab.id,
  });
}

export function removeTab(id: string): void {
  const state = tabStore.getState();
  const tabs = state.tabs.filter((t) => t.id !== id);
  let activeTabId = state.activeTabId;
  if (activeTabId === id) {
    const idx = state.tabs.findIndex((t) => t.id === id);
    activeTabId = tabs[Math.min(idx, tabs.length - 1)]?.id ?? null;
  }
  tabStore.setState({ tabs, activeTabId });
}

export function updateTab(updated: Tab): void {
  const state = tabStore.getState();
  const tabs = state.tabs.map((t) => (t.id === updated.id ? updated : t));
  tabStore.setState({ tabs });
}

export function setActiveTab(id: string): void {
  tabStore.setState({ activeTabId: id });
}

export function reorderTabs(fromIndex: number, toIndex: number): void {
  const state = tabStore.getState();
  const tabs = [...state.tabs];
  const [moved] = tabs.splice(fromIndex, 1);
  if (moved) {
    tabs.splice(toIndex, 0, moved);
    tabStore.setState({ tabs });
  }
}
