import { app } from 'electron';
import { createMainWindow } from './app/window';
import { registerIpcHandlers } from './ipc/handlers';
import { initPersistence, getStore } from './persistence/database';
import { enableAdBlocker } from './services/adblocker';

app.whenReady().then(async () => {
  initPersistence();
  const mainWindow = createMainWindow();
  registerIpcHandlers(mainWindow);

  // Enable ad blocker if setting is on
  const store = getStore();
  if (store.settings['adBlocker'] === 'true') {
    await enableAdBlocker();
  }

  app.on('activate', () => {
    if (!mainWindow.isDestroyed()) {
      mainWindow.show();
    }
  });
});

app.on('window-all-closed', () => {
  app.quit();
});
