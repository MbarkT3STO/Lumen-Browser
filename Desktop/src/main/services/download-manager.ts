import { app, shell, session } from 'electron';
import type { BrowserWindow, DownloadItem as ElectronDownloadItem } from 'electron';
import type { DownloadItem, DownloadState } from '../../domain/download';
import * as path from 'path';

function generateId(): string {
  return `dl_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export class DownloadManager {
  private downloads: Map<string, DownloadItem> = new Map();
  private electronItems: Map<string, ElectronDownloadItem> = new Map();
  private mainWindow: BrowserWindow;

  constructor(mainWindow: BrowserWindow) {
    this.mainWindow = mainWindow;
    this.setupListener();
  }

  private setupListener(): void {
    // Listen on the webview's partition session for downloads
    const webviewSession = session.fromPartition('persist:lumen');

    webviewSession.on('will-download', (_event, item) => {
      const id = generateId();

      // Set default save path to Downloads folder (skip save dialog)
      const savePath = path.join(app.getPath('downloads'), item.getFilename());
      item.setSavePath(savePath);

      const download: DownloadItem = {
        id,
        url: item.getURL(),
        filename: item.getFilename(),
        savePath,
        totalBytes: item.getTotalBytes(),
        receivedBytes: 0,
        state: 'progressing',
        startedAt: Date.now(),
      };

      this.downloads.set(id, download);
      this.electronItems.set(id, item);
      this.notify('download:started', download);

      item.on('updated', (_event, state) => {
        const dlState: DownloadState = state === 'interrupted' ? 'interrupted' : 'progressing';
        const updated: DownloadItem = {
          ...download,
          receivedBytes: item.getReceivedBytes(),
          totalBytes: item.getTotalBytes(),
          state: dlState,
          filename: item.getFilename(),
          savePath: item.getSavePath(),
        };
        this.downloads.set(id, updated);
        this.notify('download:updated', updated);
      });

      item.once('done', (_event, state) => {
        const dlState: DownloadState = state === 'completed' ? 'completed' : 'cancelled';
        const updated: DownloadItem = {
          ...download,
          receivedBytes: item.getReceivedBytes(),
          totalBytes: item.getTotalBytes(),
          state: dlState,
          filename: item.getFilename(),
          savePath: item.getSavePath(),
        };
        this.downloads.set(id, updated);
        this.electronItems.delete(id);
        this.notify('download:updated', updated);
      });
    });
  }

  getAll(): DownloadItem[] {
    return Array.from(this.downloads.values());
  }

  cancel(id: string): boolean {
    const item = this.electronItems.get(id);
    if (item) {
      item.cancel();
      return true;
    }
    return false;
  }

  openFolder(id: string): boolean {
    const download = this.downloads.get(id);
    if (download) {
      shell.showItemInFolder(download.savePath);
      return true;
    }
    return false;
  }

  private notify(channel: string, data: unknown): void {
    if (!this.mainWindow.isDestroyed()) {
      this.mainWindow.webContents.send(channel, data);
    }
  }
}
