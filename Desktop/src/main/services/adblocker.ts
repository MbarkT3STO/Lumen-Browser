import { session } from 'electron';
import { ElectronBlocker } from '@ghostery/adblocker-electron';
import fetch from 'cross-fetch';

let blocker: ElectronBlocker | null = null;
let isEnabled = false;

/**
 * Initialize the ad blocker with EasyList + EasyPrivacy filter lists.
 * Downloads lists on first run, then uses cached version.
 */
export async function enableAdBlocker(): Promise<void> {
  if (isEnabled && blocker) return;

  try {
    // Create blocker from prebuilt lists (EasyList + EasyPrivacy + uBlock Origin filters)
    blocker = await ElectronBlocker.fromPrebuiltAdsAndTracking(fetch);

    // Apply to the webview session
    const webviewSession = session.fromPartition('persist:lumen');
    blocker.enableBlockingInSession(webviewSession);

    isEnabled = true;
  } catch (e) {
    // If network fails, try with basic built-in lists
    try {
      blocker = await ElectronBlocker.fromPrebuiltAdsOnly(fetch);
      const webviewSession = session.fromPartition('persist:lumen');
      blocker.enableBlockingInSession(webviewSession);
      isEnabled = true;
    } catch {
      // Silently fail — ad blocker won't work without lists
      isEnabled = false;
    }
  }
}

export function disableAdBlocker(): void {
  if (!blocker || !isEnabled) return;

  try {
    const webviewSession = session.fromPartition('persist:lumen');
    blocker.disableBlockingInSession(webviewSession);
  } catch {
    // Ignore errors during disable
  }

  isEnabled = false;
}

export function isAdBlockerEnabled(): boolean {
  return isEnabled;
}
