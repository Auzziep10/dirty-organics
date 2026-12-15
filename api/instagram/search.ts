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

async function searchWithHikerApi(query: string, apiKey: string): Promise<NormalizedUser[]> {
  const url = `https://api.hikerapi.com/v2/fbsearch/accounts?query=${encodeURIComponent(query)}`;
  const res = await fetch(url, {
    headers: {
      'x-access-key': apiKey,
      accept: 'application/json',
    },
  });
  if (!res.ok) {
    throw new Error(`HikerAPI error (${res.status})`);
  }
  const data: any = await res.json();
  const list = Array.isArray(data?.list)
    ? data.list
    : Array.isArray(data?.users)
      ? data.users
      : Array.isArray(data)
        ? data
        : [];
  return normalizeUsers(list);
}

async function searchWithEnsembleData(query: string, token: string): Promise<NormalizedUser[]> {
  const params = new URLSearchParams({ text: query, token });
  const url = `https://ensembledata.com/apis/instagram/search?${params.toString()}`;
  const res = await fetch(url, {
    headers: { accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`EnsembleData error (${res.status})`);
  }
  const data: any = await res.json();
  const list = Array.isArray(data?.data?.users)
    ? data.data.users
    : Array.isArray(data?.users)
      ? data.users
      : [];
  return normalizeUsers(list);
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

  const hikerKey = process.env.HIKERAPI_KEY?.trim();
  const ensembleToken = process.env.ENSEMBLEDATA_TOKEN?.trim();

  if (!hikerKey && !ensembleToken) {
    return json({ configured: false, users: [] }, 200);
  }

  try {
    const users = hikerKey
      ? await searchWithHikerApi(rawQuery, hikerKey)
      : await searchWithEnsembleData(rawQuery, ensembleToken!);

    return json({ configured: true, users }, 200, 300);
  } catch (err: any) {
    console.error('Instagram search error:', err);
    return json({ configured: true, users: [] }, 200);
  }
}
