import {
  normalizeCarrier,
  resolveEasyPostKey,
  summarizeEasyPostTracker,
} from '../_lib/easypost';

export const config = {
  runtime: 'edge',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

/**
 * Fetches or refreshes live EasyPost tracking events for a tracking number.
 */
export default async function handler(req: Request) {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  try {
    const body = await req.json();
    const trackingCode = String(body?.trackingNumber || '').replace(/\s+/g, '');
    if (!trackingCode) return json({ error: 'trackingNumber is required' }, 400);

    const isTest = Boolean(body?.isTest) || /^EZ\d+$/i.test(trackingCode);
    const apiKey = resolveEasyPostKey(isTest);
    if (!apiKey) {
      return json({ error: 'EasyPost API key is not configured.' }, 500);
    }

    const authHeader = `Basic ${btoa(apiKey + ':')}`;
    const carrier = normalizeCarrier(body?.carrier, trackingCode);

    const epRes = await fetch('https://api.easypost.com/v2/trackers', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: authHeader,
      },
      body: JSON.stringify({
        tracker: {
          tracking_code: trackingCode,
          ...(carrier ? { carrier } : {}),
        },
      }),
    });

    const tracker: any = await epRes.json();
    if (!epRes.ok || tracker.error) {
      return json(
        { error: tracker?.error?.message || 'EasyPost tracking lookup failed' },
        epRes.status || 400
      );
    }

    return json({
      ok: true,
      trackingNumber: tracker.tracking_code || trackingCode,
      carrier: tracker.carrier || carrier || null,
      ...summarizeEasyPostTracker(tracker),
    });
  } catch (err: any) {
    console.error('EasyPost track error:', err);
    return json({ error: err?.message || 'Internal server error' }, 500);
  }
}
