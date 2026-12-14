import { FatalAdapterError, RetryableError } from '@selaras/chat-core';

export const TWITCH_SCOPES = 'user:read:chat';

export interface TwitchTokens {
  accessToken: string;
  refreshToken: string;
  userId: string;
  login: string;
}

export interface DeviceCode {
  deviceCode: string;
  userCode: string;
  verificationUri: string;
  interval: number;
  expiresIn: number;
}

type Fetch = typeof fetch;
const ID = 'https://id.twitch.tv/oauth2';

async function post(fetchFn: Fetch, url: string, form: Record<string, string>) {
  const res = await fetchFn(url, { method: 'POST', body: new URLSearchParams(form) });
  const body = (await res.json().catch(() => ({}))) as Record<string, any>;
  return { res, body };
}

/** Device Code Grant Flow: tidak butuh client secret maupun redirect URI. */
export async function requestDeviceCode(clientId: string, fetchFn: Fetch = fetch): Promise<DeviceCode> {
  const { res, body } = await post(fetchFn, `${ID}/device`, { client_id: clientId, scopes: TWITCH_SCOPES });
  if (!res.ok) throw new Error(body.message ?? `Twitch menolak permintaan kode (${res.status})`);
  return {
    deviceCode: body.device_code,
    userCode: body.user_code,
    verificationUri: body.verification_uri,
    interval: body.interval ?? 5,
    expiresIn: body.expires_in ?? 1800,
  };
}

export async function validateToken(accessToken: string, fetchFn: Fetch = fetch) {
  const res = await fetchFn(`${ID}/validate`, { headers: { Authorization: `OAuth ${accessToken}` } });
  if (!res.ok) return null;
  const body = (await res.json()) as { user_id: string; login: string };
  return { userId: body.user_id, login: body.login };
}

export async function pollDeviceToken(
  clientId: string,
  code: DeviceCode,
  fetchFn: Fetch = fetch,
  sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms)),
): Promise<TwitchTokens> {
  const attempts = Math.ceil(code.expiresIn / code.interval);
  for (let i = 0; i < attempts; i++) {
    await sleep(code.interval * 1000);
    const { res, body } = await post(fetchFn, `${ID}/token`, {
      client_id: clientId,
      scopes: TWITCH_SCOPES,
      device_code: code.deviceCode,
      grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
    });
    if (res.ok) {
      const user = await validateToken(body.access_token, fetchFn);
      if (!user) throw new Error('Token Twitch tidak valid');
      return { accessToken: body.access_token, refreshToken: body.refresh_token, ...user };
    }
    if (body.message !== 'authorization_pending' && body.message !== 'slow_down') {
      throw new Error(body.message ?? `Login Twitch gagal (${res.status})`);
    }
  }
  throw new Error('Kode login Twitch kedaluwarsa');
}

/**
 * Pemegang token. Refresh token public client hanya bisa dipakai sekali,
 * jadi refresh harus single-flight dan hasilnya langsung dipersist.
 */
export class TwitchTokenStore {
  private refreshing: Promise<void> | undefined;

  constructor(
    public clientId: string,
    private tokens: TwitchTokens | undefined,
    private readonly persist: (tokens: TwitchTokens | undefined) => void,
    private readonly fetchFn: Fetch = fetch,
  ) {}

  get current(): TwitchTokens {
    if (!this.clientId || !this.tokens) throw new FatalAdapterError('Belum login Twitch (isi Client ID lalu login)');
    return this.tokens;
  }

  set(tokens: TwitchTokens | undefined): void {
    this.tokens = tokens;
    this.persist(tokens);
  }

  refresh(): Promise<void> {
    this.refreshing ??= this.doRefresh().finally(() => (this.refreshing = undefined));
    return this.refreshing;
  }

  private async doRefresh(): Promise<void> {
    const tokens = this.current;
    const { res, body } = await post(this.fetchFn, `${ID}/token`, {
      client_id: this.clientId,
      grant_type: 'refresh_token',
      refresh_token: tokens.refreshToken,
    });
    if (res.status === 400 || res.status === 401) {
      this.set(undefined);
      throw new FatalAdapterError('Sesi Twitch kedaluwarsa, silakan login ulang');
    }
    if (!res.ok) throw new RetryableError(`Refresh token gagal (${res.status})`);
    this.set({ ...tokens, accessToken: body.access_token, refreshToken: body.refresh_token });
  }

  /** Panggil Helix API; refresh sekali bila 401. */
  async api(path: string, init: RequestInit = {}): Promise<Response> {
    const call = () =>
      this.fetchFn(`https://api.twitch.tv/helix${path}`, {
        ...init,
        headers: {
          Authorization: `Bearer ${this.current.accessToken}`,
          'Client-Id': this.clientId,
          'Content-Type': 'application/json',
        },
      });
    let res = await call();
    if (res.status === 401) {
      await this.refresh();
      res = await call();
    }
    if (res.status === 429) {
      const reset = Number(res.headers.get('Ratelimit-Reset')) * 1000 - Date.now();
      throw new RetryableError('Rate limit Twitch', Math.min(Math.max(reset || 0, 1000), 120_000));
    }
    return res;
  }
}
