import { resolveEasyPostKey } from '../_lib/easypost';

export const config = {
  runtime: 'edge',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

/**
 * Purchases an EasyPost shipping label for an existing shipmentId + rateId.
 */
export default async function handler(req: Request) {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  try {
    const body = await req.json();
    const { shipmentId, rateId, isTest = false } = body;

    if (!shipmentId || !rateId) {
      return json({ error: 'shipmentId and rateId are required to buy a label.' }, 400);
    }

    const apiKey = resolveEasyPostKey(Boolean(isTest));
    if (!apiKey) {
      return json({ error: 'EasyPost API key is not configured.' }, 500);
    }

    const epRes = await fetch(`https://api.easypost.com/v2/shipments/${shipmentId}/buy`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${btoa(apiKey + ':')}`,
      },
      body: JSON.stringify({ rate: { id: rateId } }),
    });

    const data: any = await epRes.json();
    if (!epRes.ok || data.error) {
      return json(
        { error: data?.error?.message || 'EasyPost label purchase failed' },
        epRes.status || 400
      );
    }

    return json({
      ok: true,
      shipmentId: data.id,
      trackingNumber: data.tracking_code || data.tracker?.tracking_code || '',
      carrier: data.selected_rate?.carrier || data.tracker?.carrier || '',
      service: data.selected_rate?.service || '',
      rateCost: data.selected_rate?.rate ? parseFloat(data.selected_rate.rate) : undefined,
      labelUrl: data.postage_label?.label_url || '',
      easyPostTrackerId: data.tracker?.id || null,
      trackingPublicUrl: data.tracker?.public_url || null,
      trackingStatus: data.tracker?.status || 'pre_transit',
      trackingStatusLabel: 'Label Created',
    });
  } catch (err: any) {
    console.error('EasyPost buy error:', err);
    return json({ error: err?.message || 'Internal server error' }, 500);
  }
}
