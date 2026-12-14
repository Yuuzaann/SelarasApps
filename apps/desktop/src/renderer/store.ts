import { create } from 'zustand';
import type { AppEvent, AppState, PlatformId, UnifiedMessage } from '@selaras/shared';

export const BUFFER_LIMIT = 2000;

export interface Filters {
  hiddenPlatforms: PlatformId[];
  sessionId: string;
  user: string;
  text: string;
  paidOnly: boolean;
  hiddenIds: string[];
  hiddenUsers: { key: string; name: string }[];
}

export const userKey = (m: UnifiedMessage) => `${m.platform}:${m.author.id}`;
export const isPriority = (m: UnifiedMessage) => m.kind !== 'text' && m.kind !== 'system';

export function applyFilters(messages: UnifiedMessage[], f: Filters): UnifiedMessage[] {
  const user = f.user.trim().toLowerCase();
  const text = f.text.trim().toLowerCase();
  const hiddenIds = new Set(f.hiddenIds);
  const hiddenUsers = new Set(f.hiddenUsers.map((u) => u.key));
  return messages.filter(
    (m) =>
      !f.hiddenPlatforms.includes(m.platform) &&
      (!f.sessionId || m.sessionId === f.sessionId) &&
      (!f.paidOnly || isPriority(m)) &&
      !hiddenIds.has(m.id) &&
      !hiddenUsers.has(userKey(m)) &&
      (!user || m.author.displayName.toLowerCase().includes(user)) &&
      (!text || m.content.text.toLowerCase().includes(text)),
  );
}

interface Store {
  app?: AppState;
  messages: UnifiedMessage[];
  total: number;
  pinned: UnifiedMessage[];
  filters: Filters;
  receive(event: AppEvent): void;
  setFilters(patch: Partial<Filters>): void;
  togglePin(message: UnifiedMessage): void;
}

export const useStore = create<Store>()((set) => ({
  messages: [],
  total: 0,
  pinned: [],
  filters: { hiddenPlatforms: [], sessionId: '', user: '', text: '', paidOnly: false, hiddenIds: [], hiddenUsers: [] },
  receive: (event) =>
    set((s) => {
      if (event.type === 'state') return { app: event.state };
      if (event.type === 'snapshot') return { messages: event.messages.slice(-BUFFER_LIMIT), total: event.messages.length };
      return { messages: s.messages.concat(event.messages).slice(-BUFFER_LIMIT), total: s.total + event.messages.length };
    }),
  setFilters: (patch) => set((s) => ({ filters: { ...s.filters, ...patch } })),
  togglePin: (message) =>
    set((s) => ({
      pinned: s.pinned.some((p) => p.id === message.id) ? s.pinned.filter((p) => p.id !== message.id) : [message, ...s.pinned].slice(0, 50),
    })),
}));
