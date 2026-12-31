import type { PlatformId } from '../config/platforms';

/* ------------------------------------------------------------------ */
/* API client                                                          */
/* ------------------------------------------------------------------ */

const TIMEOUT_MS = 15_000;

export type ApiErrorKind = 'timeout' | 'network' | 'http' | 'parse' | 'notfound' | 'aborted';

export class ApiError extends Error {
  kind: ApiErrorKind;
  status?: number;
  constructor(kind: ApiErrorKind, message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
  }
}

/** Calls the proxy route and resolves with parsed JSON. */
export async function fetchProfile(
  platformId: PlatformId,
  username: string,
  externalSignal?: AbortSignal,
): Promise<unknown> {
  // Same-origin call to the server-side proxy (src/app/api/stalk/route.ts),
  // which forwards to https://api.nexray.loc.cc/detail/stalker/{platform}?username=...
  const url = `/api/stalk?platform=${encodeURIComponent(platformId)}&username=${encodeURIComponent(username)}`;

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, TIMEOUT_MS);
  const forwardAbort = () => controller.abort();
  externalSignal?.addEventListener('abort', forwardAbort);

  try {
    let res: Response;
    let text: string;
    try {
      res = await fetch(url, { method: 'GET', signal: controller.signal });
      text = await res.text();
    } catch {
      if (timedOut) {
        throw new ApiError('timeout', `Request timed out after ${TIMEOUT_MS / 1000}s.`);
      }
      if (externalSignal?.aborted) throw new ApiError('aborted', 'Request cancelled.');
      throw new ApiError(
        'network',
        'Network error. Could not reach the server. Check your connection and try again.',
      );
    }

    let json: unknown;
    let parsed = false;
    try {
      json = JSON.parse(text);
      parsed = true;
    } catch {
      parsed = false;
    }

    if (res.status === 404) throw new ApiError('notfound', 'Account not found.', 404);
    if (!res.ok) {
      const apiMsg = parsed && isObj(json) ? textOf(json.message ?? json.error) : undefined;
      throw new ApiError(
        'http',
        apiMsg ? `HTTP ${res.status}: ${apiMsg}` : `The server responded with HTTP ${res.status}.`,
        res.status,
      );
    }
    if (!parsed) {
      throw new ApiError('parse', 'Not valid JSON: ' + text.slice(0, 200), res.status);
    }
    return json;
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener('abort', forwardAbort);
  }
}

/* ------------------------------------------------------------------ */
/* Defensive response normalization                                    */
/* ------------------------------------------------------------------ */

type Obj = Record<string, unknown>;

export interface ProfileStat {
  label: string;
  value: string;
}

export interface NormalizedProfile {
  avatar?: string;
  name?: string;
  username?: string;
  bio?: string;
  id?: string;
  url?: string;
  stats: ProfileStat[];
  extras: Array<[string, string]>;
}

export interface ParsedResponse {
  profile: NormalizedProfile | null;
  /** Message reported by the API when it signals failure / no result. */
  message?: string;
}

function isObj(v: unknown): v is Obj {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function textOf(v: unknown): string | undefined {
  if (typeof v === 'string') {
    const t = v.trim();
    return t ? t : undefined;
  }
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return undefined;
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Allow only http(s) URLs. Returns the normalized href or undefined. */
export function safeUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  try {
    const u = new URL(value.trim());
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : undefined;
  } catch {
    return undefined;
  }
}

const WRAPPER_KEYS = ['data', 'result', 'profile', 'user'];
const STAT_WRAPPER_KEYS = ['stats', 'statistics', 'statsv2', 'counts', 'userstats'];
const IGNORED_EXTRA_KEYS = new Set(['status', 'success', 'code', 'creator', 'error', 'message']);

const ALIASES = {
  avatar: [
    'avatar', 'avatar_url', 'avatarLarger', 'avatarMedium', 'avatarThumb', 'profile_pic_url_hd',
    'profile_pic_url', 'profile_picture', 'profile_image_url', 'profile_image', 'picture', 'image',
    'photo', 'pfp', 'thumbnail',
  ],
  name: ['name', 'display_name', 'full_name', 'nickname', 'title'],
  username: ['username', 'unique_id', 'handle', 'login', 'screen_name', 'custom_url'],
  bio: ['bio', 'biography', 'description', 'signature', 'about'],
  id: ['id', 'user_id', 'pk', 'uid', 'channel_id', 'rest_id'],
  url: ['url', 'profile_url', 'html_url', 'link', 'permalink', 'channel_url'],
};

const STAT_DEFS: Array<{ label: string; aliases: string[] }> = [
  { label: 'Followers', aliases: ['followers', 'follower_count', 'followers_count'] },
  { label: 'Subscribers', aliases: ['subscribers', 'subscriber_count', 'subscribers_count'] },
  { label: 'Following', aliases: ['following', 'following_count', 'friends_count'] },
  { label: 'Posts', aliases: ['posts', 'post_count', 'media_count', 'tweets', 'statuses_count', 'thread_count'] },
  { label: 'Repos', aliases: ['public_repos', 'repos', 'repositories'] },
  { label: 'Gists', aliases: ['public_gists', 'gists'] },
  { label: 'Videos', aliases: ['videos', 'video_count'] },
  { label: 'Likes', aliases: ['likes', 'like_count', 'heart', 'heart_count', 'total_likes'] },
  { label: 'Views', aliases: ['views', 'view_count'] },
];

function buildLayers(json: unknown): Obj[] {
  const chain: Obj[] = [];
  let cur: unknown = json;
  for (let i = 0; i < 4; i += 1) {
    if (Array.isArray(cur)) cur = cur.find(isObj);
    if (!isObj(cur)) break;
    const obj: Obj = cur;
    chain.push(obj);
    const nextKey = Object.keys(obj).find((k) => {
      if (!WRAPPER_KEYS.includes(k.toLowerCase())) return false;
      const v = obj[k];
      return isObj(v) || (Array.isArray(v) && v.some(isObj));
    });
    cur = nextKey ? obj[nextKey] : undefined;
  }
  // Innermost (primary) layer first, each followed by its stats sub-objects.
  const ordered: Obj[] = [];
  for (const layer of [...chain].reverse()) {
    ordered.push(layer);
    for (const k of Object.keys(layer)) {
      const v = layer[k];
      if (STAT_WRAPPER_KEYS.includes(norm(k)) && isObj(v)) ordered.push(v);
    }
  }
  return ordered;
}

function formatStat(v: unknown): string | undefined {
  if (typeof v === 'number' && Number.isFinite(v)) return v.toLocaleString('en-US');
  if (typeof v === 'string') {
    const t = v.trim();
    if (/^\d+$/.test(t)) return Number(t).toLocaleString('en-US');
    if (/^[\d.,]+\s?[KMB]$/i.test(t)) return t;
  }
  return undefined;
}

function formatExtra(v: unknown): string | undefined {
  if (typeof v === 'string') {
    const t = v.trim();
    return t ? (t.length > 200 ? `${t.slice(0, 200)}…` : t) : undefined;
  }
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  if (typeof v === 'boolean') return String(v);
  if (Array.isArray(v) && v.length > 0 && v.every((x) => ['string', 'number', 'boolean'].includes(typeof x))) {
    const joined = v.join(', ');
    return joined.length > 200 ? `${joined.slice(0, 200)}…` : joined;
  }
  return undefined;
}

export function parseResponse(json: unknown): ParsedResponse {
  const root = Array.isArray(json) ? json.find(isObj) : json;
  if (!isObj(root)) return { profile: null };

  const layers = buildLayers(json);
  if (layers.length === 0) return { profile: null };

  const used = new Map<Obj, Set<string>>();
  const markUsed = (layer: Obj, key: string) => {
    const set = used.get(layer) ?? new Set<string>();
    set.add(key);
    used.set(layer, set);
  };

  const find = (aliases: string[], read: (v: unknown) => string | undefined): string | undefined => {
    const wanted = aliases.map(norm);
    for (const layer of layers) {
      for (const key of Object.keys(layer).sort((a, b) => wanted.indexOf(norm(a)) - wanted.indexOf(norm(b)))) {
        if (!wanted.includes(norm(key))) continue;
        const out = read(layer[key]);
        if (out !== undefined) {
          markUsed(layer, key);
          return out;
        }
      }
    }
    return undefined;
  };

  const avatar = find(ALIASES.avatar, (v) => {
    const raw = isObj(v) ? v.url : v;
    return safeUrl(raw);
  });
  const name = find(ALIASES.name, textOf);
  const username = find(ALIASES.username, textOf);
  const bio = find(ALIASES.bio, textOf);
  const id = find(ALIASES.id, textOf);
  const url = find(ALIASES.url, (v) => safeUrl(v));

  const stats: ProfileStat[] = [];
  for (const def of STAT_DEFS) {
    const value = find(def.aliases, formatStat);
    if (value !== undefined) stats.push({ label: def.label, value });
  }

  const hasContent = Boolean(name || username || id || bio || stats.length > 0);

  const apiMessage =
    textOf(root.message) ?? textOf(root.error) ?? textOf(isObj(root.data) ? root.data.message : undefined);
  const flaggedFailure = root.status === false || root.success === false || root.ok === false;

  if (!hasContent || flaggedFailure) {
    return { profile: null, message: apiMessage };
  }

  const extras: Array<[string, string]> = [];
  const primary = layers[0];
  const extraLayers = layers.filter((l) => l === primary || STAT_WRAPPER_KEYS.includes(norm(findKeyOf(primary, l))));
  for (const layer of extraLayers) {
    const taken = used.get(layer);
    for (const key of Object.keys(layer)) {
      if (taken?.has(key)) continue;
      if (IGNORED_EXTRA_KEYS.has(key.toLowerCase()) || key.startsWith('raw_')) continue;
      const out = formatExtra(layer[key]);
      if (out !== undefined) extras.push([key, out]);
    }
  }

  return { profile: { avatar, name, username, bio, id, url, stats, extras } };
}

function findKeyOf(parent: Obj, child: Obj): string {
  return Object.keys(parent).find((k) => parent[k] === child) ?? '';
}
