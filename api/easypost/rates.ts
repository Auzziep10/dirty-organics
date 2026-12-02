import { DEFAULT_ORIGIN_ADDRESS, estimateParcel, resolveEasyPostKey } from '../_lib/easypost';

export const config = {
  runtime: 'edge',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

/**
 * Fetches live EasyPost shipping rates for a Dirty Organics order.
 */
export default async function handler(req: Request) {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  try {
    const body = await req.json();
    const { to_address, from_address, items = [], parcel, isTest = false } = body;

    const apiKey = resolveEasyPostKey(Boolean(isTest));
    if (!apiKey) {
      return json(
        {
          error:
            'EasyPost API key is not configured. Add EASYPOST_PROD_KEY or EASYPOST_TEST_KEY in Vercel Environment Variables.',
        },
        500
      );
    }

    if (!to_address?.street1 || !to_address?.city || !to_address?.zip) {
      return json(
        { error: 'Destination address requires street, city, and ZIP/postal code.' },
        400
      );
    }

    const fromAddr = { ...DEFAULT_ORIGIN_ADDRESS, ...(from_address || {}) };
    const finalParcel = parcel?.weight ? parcel : estimateParcel(items);

    const epRes = await fetch('https://api.easypost.com/v2/shipments', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${btoa(apiKey + ':')}`,
      },
      body: JSON.stringify({
        shipment: {
          from_address: fromAddr,
          to_address: {
            name: to_address.name || 'Dirty Organics Customer',
            street1: to_address.street1,
            street2: to_address.street2 || undefined,
            city: to_address.city,
            state: to_address.state || '',
            zip: to_address.zip,
            country: to_address.country || 'US',
            phone: to_address.phone || undefined,
          },
          parcel: finalParcel,
        },
      }),
    });

    const data: any = await epRes.json();
    if (!epRes.ok || data.error) {
      return json(
        { error: data?.error?.message || 'EasyPost rate lookup failed' },
        epRes.status || 400
      );
    }

    const rates = (Array.isArray(data.rates) ? data.rates : [])
      .map((r: any) => ({
        id: r.id,
        shipmentId: data.id,
        carrier: r.carrier,
        service: r.service,
        rate: parseFloat(r.rate),
        currency: r.currency || 'USD',
        deliveryDays: r.delivery_days ?? r.est_delivery_days ?? null,
        estDeliveryDate: r.delivery_date || null,
      }))
      .sort((a: any, b: any) => a.rate - b.rate);

    return json({ shipmentId: data.id, parcel: finalParcel, rates });
  } catch (err: any) {
    console.error('EasyPost rates error:', err);
    return json({ error: err?.message || 'Internal server error' }, 500);
  }
}
