import Stripe from 'stripe';

export const config = {
  runtime: 'edge',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

/**
 * Dirty Organics Stripe Checkout endpoint (mirrors ORIA / inktheory.studio blueprint).
 *   POST { action: 'create', orderId, orderNumber, email?, lineItems, successUrl, cancelUrl, shippingCents?, collectTax? }
 *   POST { action: 'verify', sessionId }
 */
export default async function handler(req: Request) {
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405);
  }

  try {
    const body = await req.json();
    const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
    if (!secretKey) {
      return json(
        {
          error:
            'STRIPE_SECRET_KEY is not configured. Add STRIPE_SECRET_KEY in your Vercel Environment Variables (or .env.local).',
        },
        500
      );
    }

    const stripe = new Stripe(secretKey, {
      apiVersion: '2025-01-27.acacia' as any,
    });

    if (body.action === 'verify') {
      const { sessionId } = body;
      if (!sessionId) return json({ error: 'Missing sessionId' }, 400);

      const session = await stripe.checkout.sessions.retrieve(sessionId);
      const shipping =
        (session as any).shipping_details?.address ??
        session.customer_details?.address ??
        null;

      return json({
        paid: session.payment_status === 'paid',
        amount_total: session.amount_total,
        currency: session.currency,
        email: session.customer_details?.email ?? null,
        name:
          (session as any).shipping_details?.name ??
          session.customer_details?.name ??
          null,
        shipping,
        payment_intent:
          typeof session.payment_intent === 'string'
            ? session.payment_intent
            : session.payment_intent?.id ?? null,
      });
    }

    // action === 'create'
    const {
      orderId,
      orderNumber,
      email,
      lineItems,
      successUrl,
      cancelUrl,
      shippingCents = 0,
      shippingLabel,
      deliveryDays,
      collectTax = true,
    } = body;

    if (!Array.isArray(lineItems) || lineItems.length === 0) {
      return json({ error: 'Missing line items' }, 400);
    }
    if (!successUrl || !cancelUrl) {
      return json({ error: 'Missing success/cancel URL' }, 400);
    }

    const shipAmount = Math.max(0, Math.round(shippingCents));
    const minDays =
      typeof deliveryDays === 'number' && deliveryDays > 0
        ? Math.max(1, deliveryDays - 1)
        : 3;
    const maxDays =
      typeof deliveryDays === 'number' && deliveryDays > 0
        ? Math.max(minDays, deliveryDays + 1)
        : 7;

    const sessionParams: any = {
      mode: 'payment',
      customer_email: email || undefined,
      line_items: lineItems,
      shipping_address_collection: {
        allowed_countries: ['US', 'CA'],
      },
      shipping_options: [
        {
          shipping_rate_data: {
            type: 'fixed_amount',
            fixed_amount: { amount: shipAmount, currency: 'usd' },
            display_name:
              shippingLabel ||
              (shipAmount > 0 ? 'Standard Shipping' : 'Complimentary Shipping'),
            delivery_estimate: {
              minimum: { unit: 'business_day', value: minDays },
              maximum: { unit: 'business_day', value: maxDays },
            },
            tax_behavior: 'exclusive',
            tax_code: 'txcd_92010001',
          },
        },
      ],
      metadata: {
        dirtyOrganicsOrderId: orderId || '',
        orderNumber: orderNumber || '',
        source: 'dirty_organics',
      },
      success_url: successUrl,
      cancel_url: cancelUrl,
    };

    if (collectTax) {
      sessionParams.automatic_tax = { enabled: true };
    }

    let session;
    try {
      session = await stripe.checkout.sessions.create(sessionParams);
    } catch (err: any) {
      if (!collectTax) throw err;
      console.warn('Stripe automatic_tax unavailable, retrying without:', err.message);
      delete sessionParams.automatic_tax;
      session = await stripe.checkout.sessions.create(sessionParams);
    }

    return json({ id: session.id, url: session.url });
  } catch (err: any) {
    console.error('Dirty Organics Stripe Checkout Error:', err);
    return json({ error: err?.message || 'Internal server error' }, 500);
  }
}
