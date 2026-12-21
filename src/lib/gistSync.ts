import { type MetronomePreset, sanitizePresetsList } from '../types/metronome';

export const GIST_FILENAME = 'metronome-presets.json';
export const GIST_SYNC_SCHEMA_VERSION = 1;
const GIST_DESCRIPTION = 'Metronome Presets Cloud Sync';
const GITHUB_API_BASE = 'https://api.github.com';
const MAX_GIST_LIST_PAGES = 5;

export interface GistSyncPayload {
  version: number;
  updatedAt: number;
  presets: MetronomePreset[];
}

export type GistSyncErrorCode =
  | 'unauthorized'
  | 'forbidden'
  | 'not-found'
  | 'network'
  | 'invalid-data'
  | 'unsupported-version'
  | 'unknown';

export class GistSyncError extends Error {
  readonly code: GistSyncErrorCode;

  constructor(code: GistSyncErrorCode, message: string) {
    super(message);
    this.name = 'GistSyncError';
    this.code = code;
  }
}

interface GitHubGistFile {
  filename?: string;
  content?: string;
  truncated?: boolean;
  raw_url?: string;
}

interface GitHubGistResponse {
  id: string;
  html_url: string;
  updated_at?: string;
  files?: Record<string, GitHubGistFile | undefined>;
}

function buildHeaders(token: string, hasBody = false): HeadersInit {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (hasBody) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

async function githubFetch(path: string, token: string, init?: RequestInit): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(`${GITHUB_API_BASE}${path}`, {
      ...init,
      cache: 'no-store',
      headers: buildHeaders(token, Boolean(init?.body)),
    });
  } catch {
    throw new GistSyncError('network', '無法連線至 GitHub，請檢查網路狀態');
  }

  if (response.ok) return response;

  if (response.status === 401) {
    throw new GistSyncError('unauthorized', 'Token 無效或已過期，請重新產生後再試');
  }
  if (response.status === 403) {
    throw new GistSyncError(
      'forbidden',
      'Token 權限不足（請確認已開啟 Account → Gists: Read and write）或請求過於頻繁',
    );
  }
  if (response.status === 404) {
    throw new GistSyncError('not-found', '找不到綁定的 Gist（可能已被刪除），請重新連線');
  }

  throw new GistSyncError('unknown', `GitHub 同步失敗（HTTP ${response.status}）`);
}

export async function findSyncGist(
  token: string,
): Promise<{ gistId: string; htmlUrl: string } | null> {
  for (let page = 1; page <= MAX_GIST_LIST_PAGES; page++) {
    const response = await githubFetch(`/gists?per_page=100&page=${page}`, token);
    const list = (await response.json()) as GitHubGistResponse[];
    if (!Array.isArray(list) || list.length === 0) {
      return null;
    }

    const matched = list.find((gist) => Boolean(gist.files?.[GIST_FILENAME]));
    if (matched) {
      return { gistId: matched.id, htmlUrl: matched.html_url };
    }

    if (list.length < 100) {
      return null;
    }
  }
  return null;
}

export async function readSyncGist(
  token: string,
  gistId: string,
): Promise<{ payload: GistSyncPayload; htmlUrl: string }> {
  const response = await githubFetch(`/gists/${encodeURIComponent(gistId)}`, token);
  const gist = (await response.json()) as GitHubGistResponse;
  const file = gist.files?.[GIST_FILENAME];

  if (!file) {
    throw new GistSyncError('not-found', `Gist 中找不到 ${GIST_FILENAME}，請重新連線`);
  }

  let content = file.content ?? '';
  if (file.truncated && file.raw_url) {
    try {
      const rawRes = await fetch(file.raw_url, { cache: 'no-store' });
      if (rawRes.ok) {
        content = await rawRes.text();
      }
    } catch {
      throw new GistSyncError('network', '無法讀取完整 Gist 內容，請檢查網路狀態');
    }
  }

  let rawParsed: unknown;
  try {
    rawParsed = JSON.parse(content);
  } catch {
    throw new GistSyncError('invalid-data', '雲端同步檔案格式損毀，無法解析');
  }

  if (!rawParsed || typeof rawParsed !== 'object' || Array.isArray(rawParsed)) {
    throw new GistSyncError('invalid-data', '雲端同步檔案格式損毀，無法解析');
  }

  const parsed = rawParsed as Partial<GistSyncPayload>;

  if (parsed.version !== undefined) {
    if (
      typeof parsed.version !== 'number' ||
      !Number.isInteger(parsed.version) ||
      parsed.version < 1
    ) {
      throw new GistSyncError('invalid-data', '雲端同步檔案版本格式無效，無法解析');
    }
    if (parsed.version > GIST_SYNC_SCHEMA_VERSION) {
      throw new GistSyncError(
        'unsupported-version',
        '雲端資料格式為較新版本，請先更新 App 後再同步',
      );
    }
  }

  const fallbackUpdatedAt = gist.updated_at ? Date.parse(gist.updated_at) || 0 : 0;
  const updatedAt =
    typeof parsed.updatedAt === 'number' &&
    Number.isFinite(parsed.updatedAt) &&
    parsed.updatedAt >= 0
      ? parsed.updatedAt
      : fallbackUpdatedAt;

  return {
    payload: {
      version: GIST_SYNC_SCHEMA_VERSION,
      updatedAt,
      presets: sanitizePresetsList(parsed.presets),
    },
    htmlUrl: gist.html_url,
  };
}

export async function createSyncGist(
  token: string,
  payload: GistSyncPayload,
): Promise<{ gistId: string; htmlUrl: string }> {
  const response = await githubFetch('/gists', token, {
    method: 'POST',
    body: JSON.stringify({
      description: GIST_DESCRIPTION,
      public: false,
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(payload, null, 2),
        },
      },
    }),
  });
  const gist = (await response.json()) as GitHubGistResponse;
  return { gistId: gist.id, htmlUrl: gist.html_url };
}

export async function updateSyncGist(
  token: string,
  gistId: string,
  payload: GistSyncPayload,
): Promise<{ htmlUrl: string }> {
  const response = await githubFetch(`/gists/${encodeURIComponent(gistId)}`, token, {
    method: 'PATCH',
    body: JSON.stringify({
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(payload, null, 2),
        },
      },
    }),
  });
  const gist = (await response.json()) as GitHubGistResponse;
  return { htmlUrl: gist.html_url };
}

/**
 * First-connect union merge: keeps all remote presets (remote wins on ID collision)
 * and appends any local-only presets so neither device loses existing data.
 */
export function mergePresetsFirstConnect(
  localPresets: MetronomePreset[],
  remotePresets: MetronomePreset[],
): MetronomePreset[] {
  const seenIds = new Set(remotePresets.map((p) => p.id));
  const localOnly = localPresets.filter((p) => !seenIds.has(p.id));
  return [...remotePresets, ...localOnly];
}

export function getSyncErrorMessage(error: unknown): string {
  if (error instanceof GistSyncError) return error.message;
  return '雲端同步失敗，請稍後再試';
}
