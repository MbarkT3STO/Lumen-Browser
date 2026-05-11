export interface Tab {
  readonly id: string;
  readonly url: string;
  readonly title: string;
  readonly favicon: string;
  readonly isLoading: boolean;
  readonly canGoBack: boolean;
  readonly canGoForward: boolean;
}

export interface TabCreateParams {
  readonly url?: string;
}
