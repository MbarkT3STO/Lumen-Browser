export interface HistoryEntry {
  readonly id: string;
  readonly url: string;
  readonly title: string;
  readonly visitedAt: number;
}

export interface HistorySearchParams {
  readonly query: string;
  readonly limit?: number;
}
