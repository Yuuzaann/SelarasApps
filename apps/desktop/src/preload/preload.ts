import { contextBridge, ipcRenderer } from 'electron';
import type { AppEvent, Command } from '@selaras/shared';

const api = {
  send: (command: Command) => ipcRenderer.send('app:command', command),
  subscribe(listener: (event: AppEvent) => void) {
    const handler = (_: unknown, event: AppEvent) => listener(event);
    ipcRenderer.on('app:event', handler);
    return () => void ipcRenderer.removeListener('app:event', handler);
  },
};
export type SelarasApi = typeof api;
contextBridge.exposeInMainWorld('selaras', api);
