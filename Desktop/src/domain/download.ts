export type DownloadState = 'progressing' | 'completed' | 'cancelled' | 'interrupted';

export interface DownloadItem {
  readonly id: string;
  readonly url: string;
  readonly filename: string;
  readonly savePath: string;
  readonly totalBytes: number;
  readonly receivedBytes: number;
  readonly state: DownloadState;
  readonly startedAt: number;
}
