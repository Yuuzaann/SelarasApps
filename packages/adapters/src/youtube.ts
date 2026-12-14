import { FatalAdapterError, RetryableError, type PlatformAdapter } from '@selaras/chat-core';
import { safeImageUrl, type MessageDraft, type MessageKind } from '@selaras/shared';

const API = 'https://www.googleapis.com/youtube/v3';

export function parseVideoId(target: string): string {
  const value = target.trim();
  if (/^[\w-]{11}$/.test(value)) return value;
  try {
    const url = new URL(value.startsWith('http') ? value : `https://${value}`);
    const host = url.hostname.replace(/^(www|m)\./, '');
    const id =
      host === 'youtu.be'
        ? url.pathname.slice(1)
        : host === 'youtube.com' || host === 'studio.youtube.com'
          ? (url.searchParams.get('v') ?? url.pathname.match(/\/(?:live|video|embed|shorts)\/([\w-]{11})/)?.[1])
          : undefined;
    if (id && /^[\w-]{11}$/.test(id)) return id;
  } catch {
    // jatuh ke error di bawah
  }
  throw new FatalAdapterError('Masukkan URL atau ID video siaran YouTube');
}

export function normalizeYouTube(item: any, channelId: string): MessageDraft | null {
  const s = item.snippet ?? {};
  const a = item.authorDetails ?? {};
  let kind: MessageKind = 'text';
  let text: string = s.displayMessage ?? '';
  let amount: MessageDraft['amount'];
  switch (s.type) {
    case 'textMessageEvent':
      text = s.textMessageDetails?.messageText ?? text;
      break;
    case 'superChatEvent':
    case 'superStickerEvent': {
      kind = 'superchat';
      const d = s.superChatDetails ?? s.superStickerDetails ?? {};
      text = d.userComment ?? text;
      if (d.amountDisplayString) amount = { display: d.amountDisplayString, currency: d.currency };
      break;
    }
    case 'newSponsorEvent':
    case 'memberMilestoneChatEvent':
    case 'membershipGiftingEvent':
    case 'giftMembershipReceivedEvent':
      kind = 'membership';
      break;
    case 'giftEvent':
      kind = 'gift';
      break;
    default:
      // tombstone, ban, poll, mode member-only: tidak ditampilkan.
      return null;
  }
  const badges = [a.isChatOwner && 'owner', a.isChatModerator && 'moderator', a.isChatSponsor && 'member', a.isVerified && 'verified'];
  return {
    platformMessageId: item.id,
    channelId,
    timestamp: s.publishedAt ?? new Date().toISOString(),
    author: {
      id: a.channelId ?? 'unknown',
      displayName: a.displayName ?? 'Anonim',
      avatarUrl: safeImageUrl(a.profileImageUrl),
      badges: badges.filter(Boolean) as string[],
    },
    content: { text: text.slice(0, 4000), parts: [{ type: 'text', text: text.slice(0, 4000) }] },
    kind,
    amount,
  };
}

export interface YouTubeOptions {
  getApiKey(): string;
  getMinPollMs(): number;
  fetchFn?: typeof fetch;
}

async function call(options: YouTubeOptions, path: string, params: Record<string, string>, signal: AbortSignal): Promise<any> {
  const key = options.getApiKey();
  if (!key) throw new FatalAdapterError('API key YouTube belum diisi');
  const url = `${API}/${path}?${new URLSearchParams(params)}`;
  let res: Response;
  try {
    // Key dikirim lewat header agar tidak ikut tercatat di URL/log.
    res = await (options.fetchFn ?? fetch)(url, { headers: { 'X-Goog-Api-Key': key }, signal });
  } catch (error) {
    throw new RetryableError(`Jaringan YouTube bermasalah: ${(error as Error).message}`);
  }
  const body = (await res.json().catch(() => ({}))) as any;
  if (res.ok) return body;
  const reason = body.error?.errors?.[0]?.reason ?? '';
  if (reason === 'rateLimitExceeded' || res.status === 429) throw new RetryableError('Rate limit YouTube', 30_000);
  if (reason === 'quotaExceeded' || reason === 'dailyLimitExceeded') throw new FatalAdapterError('Kuota harian YouTube API habis');
  if (reason === 'liveChatEnded') throw new FatalAdapterError('Live chat sudah berakhir');
  if (res.status >= 500) throw new RetryableError(`YouTube error ${res.status}`);
  throw new FatalAdapterError(`YouTube menolak (${res.status} ${reason || body.error?.message || ''})`.trim());
}

/** Polling liveChatMessages.list dengan menghormati pollingIntervalMillis. */
export function createYouTubeAdapter(options: YouTubeOptions): PlatformAdapter {
  // Disimpan per video agar reconnect melanjutkan dari halaman terakhir.
  const pageTokens = new Map<string, string>();
  return {
    id: 'youtube',
    capabilities: { read: true, send: false, paidMessages: true, memberships: true, badges: true, requiresAuth: 'apiKey' },
    open(session, sink) {
      const abort = new AbortController();
      let timer: ReturnType<typeof setTimeout> | undefined;
      let videoKey = '';
      const report = (error: unknown) => {
        if (abort.signal.aborted) return;
        // Token halaman basi tidak boleh membuat sesi gagal terus saat disambung ulang.
        if (error instanceof FatalAdapterError) pageTokens.delete(videoKey);
        sink.failed(error);
      };
      const poll = async (videoId: string, liveChatId: string) => {
        const token = pageTokens.get(videoId);
        const body = await call(
          options,
          'liveChat/messages',
          { liveChatId, part: 'id,snippet,authorDetails', maxResults: '500', ...(token ? { pageToken: token } : {}) },
          abort.signal,
        );
        if (abort.signal.aborted) return;
        for (const item of body.items ?? []) {
          const draft = normalizeYouTube(item, videoId);
          if (draft) sink.message(draft);
        }
        if (body.nextPageToken) pageTokens.set(videoId, body.nextPageToken);
        if (body.offlineAt) throw new FatalAdapterError('Siaran sudah offline');
        const wait = Math.max(body.pollingIntervalMillis ?? 0, options.getMinPollMs());
        timer = setTimeout(() => poll(videoId, liveChatId).catch(report), wait);
      };
      const run = async () => {
        const videoId = parseVideoId(session.target);
        videoKey = videoId;
        const body = await call(options, 'videos', { part: 'snippet,liveStreamingDetails', id: videoId }, abort.signal);
        const video = body.items?.[0];
        if (!video) throw new FatalAdapterError('Video tidak ditemukan');
        const liveChatId = video.liveStreamingDetails?.activeLiveChatId;
        if (!liveChatId) throw new FatalAdapterError('Video ini tidak punya live chat aktif');
        if (abort.signal.aborted) return;
        sink.connected(video.snippet?.title);
        await poll(videoId, liveChatId);
      };
      run().catch(report);
      return {
        stop() {
          abort.abort();
          clearTimeout(timer);
        },
      };
    },
  };
}
