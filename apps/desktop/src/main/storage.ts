import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { app, safeStorage } from 'electron';
import { settingsSchema, type Settings } from '@selaras/shared';
import type { Secrets } from '../worker/controller';

const path = (name: string) => join(app.getPath('userData'), name);

function atomicWrite(file: string, data: string | Buffer) {
  writeFileSync(`${file}.tmp`, data, { mode: 0o600 });
  renameSync(`${file}.tmp`, file);
}

export function loadSettings(): Settings {
  try {
    return settingsSchema.parse(JSON.parse(readFileSync(path('settings.json'), 'utf8')));
  } catch {
    return settingsSchema.parse({});
  }
}
export const saveSettings = (settings: Settings) => atomicWrite(path('settings.json'), JSON.stringify(settings, null, 2));

/** Tanpa secure storage OS (mis. Linux tanpa keyring), kredensial tidak ditulis ke disk. */
export function hasSecureStorage(): boolean {
  if (!safeStorage.isEncryptionAvailable()) return false;
  return process.platform !== 'linux' || safeStorage.getSelectedStorageBackend() !== 'basic_text';
}

export function loadSecrets(): Secrets {
  if (!hasSecureStorage()) return {};
  try {
    return JSON.parse(safeStorage.decryptString(readFileSync(path('secrets.bin'))));
  } catch {
    return {};
  }
}
export function saveSecrets(secrets: Secrets) {
  if (hasSecureStorage()) atomicWrite(path('secrets.bin'), safeStorage.encryptString(JSON.stringify(secrets)));
}
