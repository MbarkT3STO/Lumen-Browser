import { contextBridge, ipcRenderer } from 'electron';
import { IPC_INVOKE_CHANNELS, IPC_EVENT_CHANNELS } from '../types/ipc';
import type { IpcRendererEvents } from '../types/ipc';

const invokeChannelSet = new Set<string>(IPC_INVOKE_CHANNELS);
const eventChannelSet = new Set<string>(IPC_EVENT_CHANNELS);

const api = {
  platform: process.platform,

  invoke(channel: string, ...args: unknown[]): Promise<unknown> {
    if (!invokeChannelSet.has(channel)) {
      return Promise.reject(new Error(`Invalid IPC channel: ${channel}`));
    }
    return ipcRenderer.invoke(channel, ...args);
  },

  on<K extends keyof IpcRendererEvents>(
    channel: K,
    callback: (data: IpcRendererEvents[K]) => void,
  ): () => void {
    if (!eventChannelSet.has(channel as string)) {
      throw new Error(`Invalid IPC event channel: ${String(channel)}`);
    }
    const handler = (_event: Electron.IpcRendererEvent, data: IpcRendererEvents[K]): void => {
      callback(data);
    };
    ipcRenderer.on(channel as string, handler);
    return () => {
      ipcRenderer.removeListener(channel as string, handler);
    };
  },
};

contextBridge.exposeInMainWorld('lumen', api);
