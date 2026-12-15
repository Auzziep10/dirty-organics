export const config = {
  runtime: 'edge',
};

interface NormalizedUser {
  username: string;
  fullName: string;
  profilePicUrl: string;
  isVerified: boolean;
}

const json = (body: unknown, status = 200, cacheSeconds = 0) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...(cacheSeconds > 0
        ? {
            'Cache-Control': `public, s-maxage=${cacheSeconds}, stale-while-revalidate=${cacheSeconds * 2}`,
          }
        : { 'Cache-Control': 'no-store' }),
    },
  });

function wrapAvatarUrl(rawUrl: unknown): string {
  if (typeof rawUrl !== 'string' || !rawUrl.startsWith('https://')) return '';
  return `/api/instagram/avatar?url=${encodeURIComponent(rawUrl)}`;
}

function normalizeUsers(rawList: unknown[]): NormalizedUser[] {
  const seen = new Set<string>();
  const results: NormalizedUser[] = [];

  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    // Handle both `{ user: { username, ... } }` and flat `{ username, ... }`
    const u =
      obj.user && typeof obj.user === 'object'
        ? (obj.user as Record<string, unknown>)
        : obj;

    const username =
      typeof u.username === 'string' ? u.username.trim().replace(/^@+/, '') : '';
    if (!username) continue;

    const key = username.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    results.push({
      username,
      fullName: typeof u.full_name === 'string' ? u.full_name.trim() : '',
      profilePicUrl: wrapAvatarUrl(u.profile_pic_url),
      isVerified: Boolean(u.is_verified),
    });

    if (results.length >= 6) break;
  }

  return results;
}

function extractRawUserList(data: any): unknown[] {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== 'object') return [];
  const candidates = [
    data.list,
    data.users,
    data.items,
    data.response?.list,
    data.response?.users,
    data.response?.items,
    data.data?.items,
    data.data?.users,
    data.data?.list,
  ];
  for (const c of candidates) {
    if (Array.isArray(c) && c.length > 0) return c;
  }
  return [];
}

async function searchWithRapidApi(
  query: string,
  apiKey: string,
  host: string,
  pathTemplate?: string
): Promise<{
  users: NormalizedUser[];
  upstreamStatus?: number;
  upstreamMessage?: string;
  debugInfo?: unknown;
}> {
  const encoded = encodeURIComponent(query);

  // Instagram Scraper Stable API (RockSolid APIs): POST /search_ig.php with multipart FormData
  if (!pathTemplate && host.includes('instagram-scraper-stable-api')) {
    const url = `https://${host}/search_ig.php`;
    try {
      const form = new FormData();
      form.append('search_query', query);
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'x-rapidapi-key': apiKey,
          'x-rapidapi-host': host,
          accept: 'application/json',
        },
        body: form,
      });
      const text = await res.text();
      let data: any = null;
      try {
        data = JSON.parse(text);
      } catch {
        data = null;
      }
      const debugInfo = {
        host,
        path: 'POST /search_ig.php',
        status: res.status,
        keys: data && typeof data === 'object' ? Object.keys(data) : null,
        snippet: text.slice(0, 300),
      };
      const msg =
        data && typeof data === 'object'
          ? data.message || data.error || data.detail
          : undefined;
      if (!res.ok) {
        return {
          users: [],
          upstreamStatus: res.status,
          upstreamMessage: typeof msg === 'string' ? msg : undefined,
          debugInfo,
        };
      }
      const users = normalizeUsers(extractRawUserList(data));
      return {
        users,
        upstreamStatus: res.status,
        upstreamMessage: users.length === 0 && typeof msg === 'string' ? msg : undefined,
        debugInfo,
      };
    } catch (err: any) {
      return {
        users: [],
        upstreamStatus: 502,
        upstreamMessage: err?.message || 'Fetch failed',
      };
    }
  }

  const paths = pathTemplate
    ? [pathTemplate.replace(/\{q\}/gi, encoded)]
    : host.includes('instagram-looter')
      ? [`/search?query=${encoded}`]
      : [
          `/v1/search_users?search_query=${encoded}`,
          `/instagram/search/users?query=${encoded}`,
          `/search?query=${encoded}`,
        ];

  let lastStatus = 200;
  let lastMessage: string | undefined;
  let lastDebug: unknown;
  for (const rawPath of paths) {
    const url = rawPath.startsWith('http')
      ? rawPath
      : `https://${host}${rawPath.startsWith('/') ? rawPath : `/${rawPath}`}`;
    try {
      const res = await fetch(url, {
        headers: {
          'x-rapidapi-key': apiKey,
          'x-rapidapi-host': host,
          accept: 'application/json',
        },
      });
      lastStatus = res.status;
      const text = await res.text();
      let data: any = null;
      try {
        data = JSON.parse(text);
      } catch {
        data = null;
      }
      lastDebug = {
        host,
        path: rawPath,
        status: res.status,
        keys: data && typeof data === 'object' ? Object.keys(data) : null,
        snippet: text.slice(0, 300),
      };
      if (data && typeof data === 'object') {
        const msg = data.message || data.error || data.detail;
        if (typeof msg === 'string' && msg) lastMessage = msg;
      }
      if (!res.ok) {
        if (res.status === 401 || res.status === 402 || res.status === 403 || res.status === 429) {
          break;
        }
        continue;
      }
      const users = normalizeUsers(extractRawUserList(data));
      if (users.length > 0) {
        return { users, upstreamStatus: res.status, debugInfo: lastDebug };
      }
    } catch (err: any) {
      lastMessage = err?.message || 'Fetch failed';
    }
  }

  return {
    users: [],
    upstreamStatus: lastStatus,
    upstreamMessage: lastMessage,
    debugInfo: lastDebug,
  };
}

async function searchWithHikerApi(
  query: string,
  apiKey: string
): Promise<{ users: NormalizedUser[]; upstreamStatus?: number }> {
  const endpoints = [
    `https://api.instagrapi.com/v1/search/users?query=${encodeURIComponent(query)}`,
    `https://api.hikerapi.com/v2/fbsearch/accounts?query=${encodeURIComponent(query)}`,
  ];

  let lastStatus = 200;
  for (const url of endpoints) {
    try {
      const res = await fetch(url, {
        headers: {
          'x-access-key': apiKey,
          accept: 'application/json',
        },
      });
      lastStatus = res.status;
      if (!res.ok) continue;
      const data: any = await res.json();
      const users = normalizeUsers(extractRawUserList(data));
      if (users.length > 0) {
        return { users, upstreamStatus: res.status };
      }
    } catch {
      // Try next endpoint
    }
  }

  return { users: [], upstreamStatus: lastStatus };
}

async function searchWithEnsembleData(
  query: string,
  token: string
): Promise<{ users: NormalizedUser[]; upstreamStatus?: number }> {
  const params = new URLSearchParams({ text: query, token });
  const url = `https://ensembledata.com/apis/instagram/search?${params.toString()}`;
  const res = await fetch(url, {
    headers: { accept: 'application/json' },
  });
  if (!res.ok) {
    return { users: [], upstreamStatus: res.status };
  }
  const data: any = await res.json();
  return { users: normalizeUsers(extractRawUserList(data)), upstreamStatus: res.status };
}

/**
 * Instagram handle autocomplete proxy for the casting call form.
 * Supports either HIKERAPI_KEY (recommended) or ENSEMBLEDATA_TOKEN in Vercel env vars.
 */
export default async function handler(req: Request) {
  if (req.method !== 'GET') {
    return json({ error: 'Method not allowed' }, 405);
  }

  const { searchParams } = new URL(req.url);
  const rawQuery = (searchParams.get('q') || '')
    .trim()
    .replace(/^@+/, '')
    .replace(/[^a-zA-Z0-9._]/g, '')
    .slice(0, 30);

  if (rawQuery.length < 2) {
    return json({ configured: true, users: [] }, 200);
  }

  const rapidApiKey = process.env.RAPIDAPI_KEY?.trim();
  const rapidApiHost =
    process.env.RAPIDAPI_HOST?.trim() || 'instagram-scraper-stable-api.p.rapidapi.com';
  const rapidApiPath = process.env.RAPIDAPI_SEARCH_PATH?.trim();
  const hikerKey = process.env.HIKERAPI_KEY?.trim();
  const ensembleToken = process.env.ENSEMBLEDATA_TOKEN?.trim();

  if (!rapidApiKey && !hikerKey && !ensembleToken) {
    return json({ configured: false, users: [] }, 200);
  }

  try {
    const result = rapidApiKey
      ? await searchWithRapidApi(rawQuery, rapidApiKey, rapidApiHost, rapidApiPath)
      : hikerKey
        ? await searchWithHikerApi(rawQuery, hikerKey)
        : await searchWithEnsembleData(rawQuery, ensembleToken!);

    const wantDebug = searchParams.get('debug') === '1';
    return json(
      {
        configured: true,
        users: result.users,
        ...(result.users.length === 0 && result.upstreamStatus && result.upstreamStatus !== 200
          ? { upstreamStatus: result.upstreamStatus }
          : {}),
        ...(result.users.length === 0 && 'upstreamMessage' in result && result.upstreamMessage
          ? { upstreamMessage: result.upstreamMessage }
          : {}),
        ...(wantDebug && 'debugInfo' in result ? { debugInfo: result.debugInfo } : {}),
      },
      200,
      result.users.length > 0 && !wantDebug ? 300 : 0
    );
  } catch (err: any) {
    console.error('Instagram search error:', err);
    return json({ configured: true, users: [] }, 200);
  }
}
