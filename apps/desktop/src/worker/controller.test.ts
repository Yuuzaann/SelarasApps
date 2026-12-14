import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { settingsSchema, type AppEvent } from '@selaras/shared';
import { HistoryStore } from '@selaras/storage';
import { createController } from './controller';
import { applyFilters, useStore } from '../renderer/store';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function setup() {
  const events: AppEvent[] = [];
  const saved: unknown[] = [];
  const controller = createController({
    settings: settingsSchema.parse({}), secrets: {}, secureStorage: true,
    emit: (e) => events.push(e), saveSettings: (s) => saved.push(s), saveSecrets: () => {},
    openUrl: () => {}, openHistory: () => new HistoryStore(':memory:'),
  });
  return { controller, events, saved };
}

it('sesi demo mengalir ke store dan bisa difilter; secret tidak pernah dikirim ke UI', () => {
  const { controller, events } = setup();
  controller.handle({ type: 'session.add', platform: 'demo', target: 'satu' });
  controller.handle({ type: 'session.add', platform: 'demo', target: 'SATU' });
  controller.handle({ type: 'youtube.setKey', apiKey: 'RAHASIA' });
  vi.advanceTimersByTime(20_000);
  events.forEach((e) => useStore.getState().receive(e));
  const { app, messages, filters } = useStore.getState();
  expect(app!.settings.sessions).toHaveLength(1);
  expect(messages.length).toBeGreaterThan(10);
  expect(applyFilters(messages, { ...filters, paidOnly: true }).every((m) => m.kind === 'superchat')).toBe(true);
  expect(applyFilters(messages, { ...filters, hiddenPlatforms: ['demo'] })).toEqual([]);
  expect(JSON.stringify(events)).not.toContain('RAHASIA');
  controller.dispose();
});

it('patch pengaturan tidak menimpa nilai lain', () => {
  const { controller } = setup();
  controller.handle({ type: 'settings.update', patch: { fontSize: 18 } });
  controller.handle({ type: 'settings.update', patch: { compact: true } });
  expect(controller.state().settings).toMatchObject({ fontSize: 18, compact: true });
  controller.dispose();
});

it('login twitch tanpa Client ID menghasilkan pesan jelas', async () => {
  const { controller } = setup();
  controller.handle({ type: 'twitch.login' });
  await vi.advanceTimersByTimeAsync(1);
  expect(controller.state().twitch.error).toContain('Client ID');
  controller.dispose();
});
