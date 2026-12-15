export const config = {
  runtime: 'edge',
};

const ALLOWED_HOST_SUFFIXES = ['.cdninstagram.com', '.fbcdn.net'];

function isAllowedAvatarUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix));
  } catch {
    return false;
  }
}

/**
 * Proxies Instagram profile pictures so browsers don't block them via
 * Cross-Origin-Resource-Policy (CORP) headers on fbcdn/cdninstagram.
 */
export default async function handler(req: Request) {
  if (req.method !== 'GET') {
    return new Response('Method not allowed', { status: 405 });
  }

  const { searchParams } = new URL(req.url);
  const target = searchParams.get('url') || '';
  if (!target || !isAllowedAvatarUrl(target)) {
    return new Response('Invalid image URL', { status: 400 });
  }

  try {
    const upstream = await fetch(target, {
      headers: {
        'User-Agent': 'Mozilla/5.0',
      },
    });
    if (!upstream.ok) {
      return new Response('Upstream error', { status: 502 });
    }
    const contentType = upstream.headers.get('content-type') || 'image/jpeg';
    if (!contentType.startsWith('image/')) {
      return new Response('Invalid content type', { status: 400 });
    }

    return new Response(upstream.body, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=3600, s-maxage=86400',
      },
    });
  } catch {
    return new Response('Failed to load avatar', { status: 502 });
  }
}
