import type { LumenAPI } from './ipc';

declare global {
  interface Window {
    lumen: LumenAPI & { platform: string };
  }
}

export {};
