// Shared EasyPost helpers for Dirty Organics storefront (mirrors ORIA / inktheory.studio blueprint).

export const DEFAULT_ORIGIN_ADDRESS = {
  company: 'DIRTY ORGANICS / INKTHEORY',
  street1: '4600 Sundt Rd. NE',
  city: 'Rio Rancho',
  state: 'NM',
  zip: '87124',
  country: 'US',
  phone: '555-555-5555',
};

export function resolveEasyPostKey(isTest: boolean): string {
  const preferred = isTest ? process.env.EASYPOST_TEST_KEY : process.env.EASYPOST_PROD_KEY;
  if (preferred?.trim()) return preferred.trim();
  return (process.env.EASYPOST_PROD_KEY || process.env.EASYPOST_TEST_KEY || '').trim();
}

export function normalizeCarrier(carrier?: string, trackingCode?: string): string | undefined {
  const c = (carrier || '').toUpperCase().replace(/[^A-Z]/g, '');
  if (c === 'DHL' || c === 'DHLEXPRESS') return 'DHLExpress';
  if (c === 'FEDEX') return 'FedEx';
  if (c === 'UPS') return 'UPS';
  if (c === 'USPS') return 'USPS';
  if (c) return carrier;

  const clean = String(trackingCode || '').replace(/\s+/g, '').toUpperCase();
  if (/^1Z[0-9A-Z]{16}$/i.test(clean)) return 'UPS';
  if (/^(94|93|92|95)\d{18,24}$/.test(clean)) return 'USPS';
  if (/^\d{12}(\d{3})?$/.test(clean)) return 'FedEx';
  return undefined;
}

export function estimateParcel(items: any[]) {
  let weightOz = 0;
  let totalQty = 0;

  for (const item of items || []) {
    const qty = Math.max(1, Number(item.quantity ?? item.qty) || 1);
    totalQty += qty;
    // Heavyweight 500 GSM organic cotton French terry crewneck ~22 oz per garment
    const unitOz = Number(item.weightOz) > 0 ? Number(item.weightOz) : 22;
    weightOz += qty * unitOz;
  }

  if (weightOz <= 0) weightOz = 22;
  const boxOz = totalQty <= 2 ? 6 : 10;

  return {
    length: totalQty <= 2 ? 14 : 16,
    width: totalQty <= 2 ? 11 : 13,
    height: totalQty <= 2 ? 4 : 6,
    weight: Math.round((weightOz + boxOz) * 10) / 10,
  };
}

const STATUS_LABELS: Record<string, string> = {
  pre_transit: 'Label Created',
  in_transit: 'In Transit',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  available_for_pickup: 'Ready for Pickup',
  return_to_sender: 'Returning to Sender',
  failure: 'Delivery Exception',
  cancelled: 'Cancelled',
  error: 'Tracking Error',
  unknown: 'Awaiting Scan',
};

export function summarizeEasyPostTracker(tracker: any) {
  const details: any[] = Array.isArray(tracker?.tracking_details) ? tracker.tracking_details : [];
  const events = details
    .map((d) => ({
      status: String(d.status || 'unknown'),
      message: String(d.message || d.description || '').trim(),
      datetime: String(d.datetime || ''),
      location: [
        d.tracking_location?.city,
        d.tracking_location?.state,
        d.tracking_location?.country && d.tracking_location?.country !== 'US'
          ? d.tracking_location.country
          : '',
      ]
        .filter(Boolean)
        .join(', '),
    }))
    .sort((a, b) => b.datetime.localeCompare(a.datetime))
    .slice(0, 25);

  const status = String(tracker?.status || 'unknown');
  return {
    easyPostTrackerId: tracker?.id || null,
    trackingStatus: status,
    trackingStatusLabel: STATUS_LABELS[status] || 'Awaiting Scan',
    trackingEstDelivery:
      tracker?.est_delivery_date || tracker?.carrier_detail?.est_delivery_date_local || null,
    trackingPublicUrl: tracker?.public_url || null,
    trackingEvents: events,
    trackingUpdatedAt: new Date().toISOString(),
  };
}
