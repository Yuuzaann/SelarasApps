import { join } from 'node:path';
import type { Command, Settings } from '@selaras/shared';
import { HistoryStore } from '@selaras/storage';
import { createController, type Secrets } from './controller';

export type ToWorker =
  | { type: 'init'; settings: Settings; secrets: Secrets; secureStorage: boolean; userData: string }
  | { type: 'command'; command: Command };

let controller: ReturnType<typeof createController> | undefined;

process.parentPort.on('message', ({ data }: { data: ToWorker }) => {
  if (data.type === 'command') return controller?.handle(data.command);
  const post = (message: unknown) => process.parentPort.postMessage(message);
  controller = createController({
    settings: data.settings,
    secrets: data.secrets,
    secureStorage: data.secureStorage,
    emit: (event) => post({ type: 'event', event }),
    saveSettings: (settings) => post({ type: 'saveSettings', settings }),
    saveSecrets: (secrets) => post({ type: 'saveSecrets', secrets }),
    openUrl: (url) => post({ type: 'openUrl', url }),
    openHistory: () => new HistoryStore(join(data.userData, 'history.db')),
  });
});
