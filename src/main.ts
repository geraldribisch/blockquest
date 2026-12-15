import { registerSW } from 'virtual:pwa-register';
import { SaveVersionError, createSave } from './game/saveState';
import { loadSave, requestPersistence, SaveManager } from './storage/saveStore';
import { App } from './ui/app';
import { showStartScreen } from './ui/startScreen';
import './ui/styles.css';

const APP_VERSION = __APP_VERSION__;

async function boot(): Promise<void> {
  const root = document.getElementById('app');
  if (!root) return;
  let save: SaveManager;
  try {
    save = new SaveManager(await loadSave());
  } catch (err) {
    // A save from a newer app version: never overwrite it, play without saving instead.
    if (!(err instanceof SaveVersionError)) throw err;
    save = new SaveManager(createSave(Date.now()), true);
  }
  void requestPersistence();
  showStartScreen(root, () => new App(root, save, APP_VERSION).start());
}

registerSW({ immediate: true });
void boot();
