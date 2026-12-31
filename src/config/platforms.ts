export type PlatformId = 'tiktok' | 'threads' | 'instagram' | 'github' | 'twitter' | 'youtube';

export interface Platform {
  id: PlatformId;
  label: string;
  placeholder: string;
  hint: string;
  /** Path appended to the API base. Query param is always `username`. */
  endpoint: string;
}

export const PLATFORMS: readonly Platform[] = [
  {
    id: 'tiktok',
    label: 'TikTok',
    placeholder: 'e.g. charlidamelio',
    hint: 'TikTok username, with or without @.',
    endpoint: '/detail/stalker/tiktok',
  },
  {
    id: 'threads',
    label: 'Threads',
    placeholder: 'e.g. zuck',
    hint: 'Threads username, with or without @.',
    endpoint: '/detail/stalker/threads',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    placeholder: 'e.g. instagram',
    hint: 'Public Instagram username, with or without @.',
    endpoint: '/detail/stalker/instagram',
  },
  {
    id: 'github',
    label: 'GitHub',
    placeholder: 'e.g. torvalds',
    hint: 'GitHub login name.',
    endpoint: '/detail/stalker/github',
  },
  {
    id: 'twitter',
    label: 'Twitter / X',
    placeholder: 'e.g. jack',
    hint: 'Twitter / X handle, with or without @.',
    endpoint: '/detail/stalker/twitter',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    placeholder: 'e.g. MrBeast',
    hint: 'YouTube channel handle or username, with or without @.',
    endpoint: '/detail/stalker/youtube',
  },
] as const;

export const DEFAULT_PLATFORM: PlatformId = 'tiktok';

export function getPlatform(id: PlatformId): Platform {
  return PLATFORMS.find((p) => p.id === id) ?? PLATFORMS[0];
}
