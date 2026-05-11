import { Store } from '../../../shared/state/store';
import type { HistoryEntry } from '../../../../domain/history';

export interface OmniboxState {
  value: string;
  suggestions: HistoryEntry[];
  isOpen: boolean;
  selectedIndex: number;
}

export const omniboxStore = new Store<OmniboxState>({
  value: '',
  suggestions: [],
  isOpen: false,
  selectedIndex: -1,
});
