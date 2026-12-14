import { z } from 'zod';

export const PLATFORMS = ['twitch', 'youtube', 'demo'] as const;
export type PlatformId = (typeof PLATFORMS)[number];

/** Host gambar yang boleh dimuat UI. Harus selaras dengan CSP di index.html. */
export const IMAGE_HOSTS = ['static-cdn.jtvnw.net', 'yt3.ggpht.com', 'yt4.ggpht.com', 'lh3.googleusercontent.com'];

export function safeImageUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' && IMAGE_HOSTS.includes(url.hostname) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export const messagePartSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('text'), text: z.string().max(4000) }),
  z.object({ type: z.literal('emote'), text: z.string().max(200), imageUrl: z.string().optional() }),
]);

export const messageKinds = ['text', 'superchat', 'gift', 'membership', 'subscription', 'raid', 'system'] as const;

export const unifiedMessageSchema = z.object({
  schemaVersion: z.literal(1),
  id: z.string(),
  platformMessageId: z.string().min(1),
  platform: z.enum(PLATFORMS),
  sessionId: z.string(),
  channelId: z.string(),
  timestamp: z.string(),
  receivedAt: z.string(),
  author: z.object({
    id: z.string(),
    displayName: z.string().max(200),
    avatarUrl: z.string().optional(),
    badges: z.array(z.string().max(60)).max(12),
  }),
  content: z.object({ text: z.string().max(4000), parts: z.array(messagePartSchema).max(200) }),
  kind: z.enum(messageKinds),
  amount: z.object({ display: z.string().max(60), currency: z.string().max(8).optional() }).optional(),
});

export type MessagePart = z.infer<typeof messagePartSchema>;
export type UnifiedMessage = z.infer<typeof unifiedMessageSchema>;
export type MessageKind = UnifiedMessage['kind'];
/** Bagian pesan yang diisi adapter; sisanya diisi chat-core. */
export type MessageDraft = Omit<UnifiedMessage, 'schemaVersion' | 'id' | 'sessionId' | 'platform' | 'receivedAt'>;

export const sessionConfigSchema = z.object({
  id: z.string().min(1).max(80),
  platform: z.enum(PLATFORMS),
  /** Twitch: login channel. YouTube: URL atau ID video. Demo: nama bebas. */
  target: z.string().trim().min(1).max(300),
  label: z.string().max(80).optional(),
});
export type SessionConfig = z.infer<typeof sessionConfigSchema>;

export type ConnectionState = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'error' | 'stopped';
export interface SessionStatus {
  sessionId: string;
  state: ConnectionState;
  detail?: string;
  /** Nama channel / judul siaran hasil resolusi platform. */
  title?: string;
}

export interface Capabilities {
  read: boolean;
  send: boolean;
  paidMessages: boolean;
  memberships: boolean;
  badges: boolean;
  requiresAuth: 'none' | 'oauth' | 'apiKey';
}

export const settingsSchema = z.object({
  theme: z.enum(['dark', 'light']).default('dark'),
  compact: z.boolean().default(false),
  fontSize: z.number().int().min(11).max(22).default(14),
  showTimestamps: z.boolean().default(true),
  alwaysOnTop: z.boolean().default(false),
  historyEnabled: z.boolean().default(false),
  historyRetentionDays: z.number().int().min(1).max(30).default(1),
  youtubeMinPollSeconds: z.number().int().min(3).max(60).default(8),
  twitchClientId: z.string().trim().max(100).default(''),
  overlayEnabled: z.boolean().default(false),
  overlayPort: z.number().int().min(1024).max(65535).default(4747),
  /** Dibuat otomatis; bagian dari link overlay. */
  overlayToken: z.string().max(64).default(''),
  sessions: z.array(sessionConfigSchema).max(20).default([]),
});
export type Settings = z.infer<typeof settingsSchema>;

/** Kontrak IPC renderer -> main. Semua payload divalidasi di main. */
export const commandSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('session.add'), platform: z.enum(PLATFORMS), target: sessionConfigSchema.shape.target }),
  z.object({ type: z.literal('session.remove'), id: z.string() }),
  z.object({ type: z.literal('session.start'), id: z.string() }),
  z.object({ type: z.literal('session.stop'), id: z.string() }),
  z.object({ type: z.literal('settings.update'), patch: settingsSchema.omit({ sessions: true, overlayToken: true }).partial() }),
  z.object({ type: z.literal('twitch.login') }),
  z.object({ type: z.literal('twitch.logout') }),
  z.object({ type: z.literal('youtube.setKey'), apiKey: z.string().trim().max(200) }),
  z.object({ type: z.literal('window.popout') }),
  z.object({ type: z.literal('history.clear') }),
  z.object({ type: z.literal('hello') }),
  z.object({ type: z.literal('overlay.copy'), url: z.string().max(500).regex(/^http:\/\/127\.0\.0\.1:\d+\/overlay\?/) }),
  z.object({ type: z.literal('overlay.test') }),
  /** Moderasi di aplikasi ikut berlaku di overlay. */
  z.object({ type: z.literal('overlay.hide'), id: z.string().max(200).optional(), user: z.string().max(200).optional() }),
  z.object({ type: z.literal('overlay.unhide'), user: z.string().max(200).optional() }),
]);
export type Command = z.infer<typeof commandSchema>;

export interface AppState {
  settings: Settings;
  statuses: SessionStatus[];
  twitch: { loggedIn: boolean; login?: string; pending?: { userCode: string; verificationUri: string }; error?: string };
  youtube: { hasKey: boolean };
  overlay: { url?: string; error?: string; clients: number };
  /** false bila OS tidak menyediakan secure storage: kredensial hanya disimpan di memori. */
  secureStorage: boolean;
}

export type AppEvent =
  | { type: 'state'; state: AppState }
  | { type: 'messages'; messages: UnifiedMessage[] }
  /** Mengganti isi feed: untuk jendela baru, reload, atau setelah riwayat dihapus. */
  | { type: 'snapshot'; messages: UnifiedMessage[] };
