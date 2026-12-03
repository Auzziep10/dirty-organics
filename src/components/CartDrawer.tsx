import React, { useState } from "react";
import {
  X,
  Minus,
  Plus,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Lock,
  Truck,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { createPendingOrder } from "../lib/storeService";
import { Product } from "../types/store";

interface CartDrawerProps {
  product: Product;
}

interface ShippingRate {
  id: string;
  shipmentId: string;
  carrier: string;
  service: string;
  rate: number;
  currency: string;
  deliveryDays: number | null;
}

interface TieredRate extends ShippingRate {
  tierKey: "ground" | "3day" | "2day" | "nextday";
  tierLabel: string;
  tierSubtitle: string;
}

/**
 * Collapses raw EasyPost carrier/service rates into up to 4 clean customer-facing
 * speed tiers (cheapest rate per tier), while preserving the exact carrier & service
 * on the object for the backend team.
 */
function buildTieredRates(rawRates: ShippingRate[]): TieredRate[] {
  const buckets: Partial<Record<TieredRate["tierKey"], TieredRate>> = {};

  const pickCheapest = (
    key: TieredRate["tierKey"],
    label: string,
    subtitle: string,
    rate: ShippingRate
  ) => {
    const existing = buckets[key];
    if (!existing || rate.rate < existing.rate) {
      buckets[key] = {
        ...rate,
        tierKey: key,
        tierLabel: label,
        tierSubtitle: subtitle,
      };
    }
  };

  for (const r of rawRates) {
    const svc = `${r.carrier} ${r.service}`.toLowerCase();
    const days = r.deliveryDays;

    if (
      svc.includes("nextday") ||
      svc.includes("next_day") ||
      svc.includes("overnight") ||
      svc.includes("1day") ||
      days === 1
    ) {
      pickCheapest("nextday", "Next-Day Shipping", "Next business day", r);
    } else if (
      svc.includes("2ndday") ||
      svc.includes("2day") ||
      svc.includes("2_day") ||
      svc.includes("secondday") ||
      (svc.includes("express") && !svc.includes("saver")) ||
      days === 2
    ) {
      pickCheapest("2day", "2-Day Shipping", "2 business days", r);
    } else if (
      svc.includes("3day") ||
      svc.includes("3_day") ||
      svc.includes("expresssaver") ||
      svc.includes("priority") ||
      days === 3
    ) {
      pickCheapest("3day", "3-Day Shipping", "Est. 3 business days", r);
    } else {
      pickCheapest(
        "ground",
        "Ground Shipping",
        days ? `Est. ${days} business days` : "3–5 business days",
        r
      );
    }
  }

  // Fallback: if all rates were fast/3-day and no ground bucket got populated, ensure cheapest shows as Ground
  if (!buckets.ground && rawRates.length > 0) {
    const cheapest = [...rawRates].sort((a, b) => a.rate - b.rate)[0];
    pickCheapest("ground", "Ground Shipping", "3–5 business days", cheapest);
  }

  const orderedKeys: TieredRate["tierKey"][] = ["ground", "3day", "2day", "nextday"];
  return orderedKeys
    .map((k) => buckets[k])
    .filter((item): item is TieredRate => Boolean(item));
}

export function CartDrawer({ product }: CartDrawerProps) {
  const { user, profile } = useAuth();
  const { items, isOpen, subtotal, closeCart, updateQuantity, removeItem } = useCart();

  const [step, setStep] = useState<"bag" | "shipping">("bag");
  const [street1, setStreet1] = useState("");
  const [city, setCity] = useState(profile?.city || "");
  const [stateCode, setStateCode] = useState("");
  const [zip, setZip] = useState("");
  const [country, setCountry] = useState("US");

  const [loadingRates, setLoadingRates] = useState(false);
  const [rates, setRates] = useState<TieredRate[]>([]);
  const [selectedRateId, setSelectedRateId] = useState<string>("");

  const [checkingOut, setCheckingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const selectedRate = rates.find((r) => r.id === selectedRateId) ?? null;

  const getNextPieceForVariant = (variantId: string, size?: string) => {
    const v = product.variants.find((item) => item.id === variantId);
    if (!v) return null;
    const colorRemaining = Math.max(0, v.totalQuantity - v.soldCount);
    const sizeBucket =
      size && v.sizeInventory ? v.sizeInventory[size as keyof typeof v.sizeInventory] : null;
    const sizeRemaining = sizeBucket
      ? Math.max(0, sizeBucket.total - sizeBucket.sold)
      : colorRemaining;
    return {
      nextNumber: Math.min(v.totalQuantity, v.soldCount + 1),
      total: v.totalQuantity,
      remaining: Math.min(colorRemaining, sizeRemaining),
    };
  };

  const handleCalculateShipping = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!street1.trim() || !city.trim() || !zip.trim()) {
      setError("Please enter your street address, city, and ZIP code.");
      return;
    }
    setLoadingRates(true);
    setError(null);
    try {
      const res = await fetch("/api/easypost/rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to_address: {
            name: profile?.name || user?.displayName || "Dirty Organics Customer",
            street1: street1.trim(),
            city: city.trim(),
            state: stateCode.trim().toUpperCase(),
            zip: zip.trim(),
            country,
          },
          items,
          isTest: false,
        }),
      });
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error(
          "EasyPost rates API (/api/easypost/rates) requires Vercel deployment or `vercel dev`."
        );
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not calculate shipping rates.");
      }
      const fetched: ShippingRate[] = Array.isArray(data.rates) ? data.rates : [];
      if (fetched.length === 0) {
        throw new Error("No shipping rates returned for this address. Check ZIP/state.");
      }
      const tiered = buildTieredRates(fetched);
      setRates(tiered);
      setSelectedRateId(tiered[0].id);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not calculate live shipping rates."
      );
    } finally {
      setLoadingRates(false);
    }
  };

  const handleStripeCheckout = async () => {
    if (items.length === 0 || checkingOut) return;
    if (!selectedRate) {
      setError("Please calculate and select a shipping rate before checkout.");
      return;
    }
    setCheckingOut(true);
    setError(null);

    try {
      // 1. Validate live per-size stock before starting Stripe Checkout
      for (const item of items) {
        const live = getNextPieceForVariant(item.variantId, item.size);
        if (!live || item.quantity > live.remaining) {
          throw new Error(
            live?.remaining
              ? `Only ${live.remaining} piece(s) left in ${item.variantName} (Size ${item.size}).`
              : `${item.variantName} (Size ${item.size}) is sold out.`
          );
        }
      }

      // 2. Create pending order in Firestore with selected EasyPost rate & address
      let orderId = `local_${Date.now()}`;
      let orderNumber = `DO-${Date.now().toString(36).toUpperCase()}`;
      const structuredShipping = {
        name: profile?.name || user?.displayName || "",
        line1: street1.trim(),
        city: city.trim(),
        state: stateCode.trim().toUpperCase(),
        postal_code: zip.trim(),
        country,
      };
      const formattedAddr = [
        structuredShipping.line1,
        `${structuredShipping.city}, ${structuredShipping.state} ${structuredShipping.postal_code}`,
      ]
        .filter(Boolean)
        .join(", ");

      try {
        const pending = await createPendingOrder({
          items,
          subtotal,
          userId: user?.uid,
          customerEmail: user?.email || undefined,
          customerName: profile?.name || user?.displayName || undefined,
          shipping: structuredShipping,
          shippingAddress: formattedAddr,
          shippingTier: selectedRate.tierLabel,
          carrier: selectedRate.carrier,
          service: selectedRate.service,
          rateCost: selectedRate.rate,
          easyPostShipmentId: selectedRate.shipmentId,
        });
        orderId = pending.orderId;
        orderNumber = pending.orderNumber;
      } catch (fsErr) {
        console.warn("Could not pre-create pending Firestore order:", fsErr);
      }

      // 3. Build Stripe line items
      const origin = window.location.origin;
      const lineItems = items.map((item) => {
        const live = getNextPieceForVariant(item.variantId, item.size);
        const absImg = item.image.startsWith("http")
          ? item.image
          : `${origin}${item.image}`;
        return {
          price_data: {
            currency: "usd",
            unit_amount: Math.round(item.price * 100),
            product_data: {
              name: `${item.productName} — ${item.variantName} (${item.size})`,
              description: live
                ? `Batch No.001 · Individually numbered (est. #${live.nextNumber} of ${live.total})`
                : "Batch No.001 · Individually numbered",
              images: absImg.startsWith("https://") ? [absImg] : undefined,
            },
          },
          quantity: item.quantity,
        };
      });

      // 4. Create Stripe Checkout Session with the selected EasyPost rate
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          orderId,
          orderNumber,
          email: user?.email || undefined,
          lineItems,
          shippingCents: Math.round(selectedRate.rate * 100),
          shippingLabel: selectedRate.tierLabel,
          deliveryDays: selectedRate.deliveryDays,
          collectTax: true,
          successUrl: `${origin}/checkout/success?order=${encodeURIComponent(
            orderId
          )}&session_id={CHECKOUT_SESSION_ID}`,
          cancelUrl: `${origin}/#shop`,
        }),
      });

      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error(
          "Stripe Checkout API (/api/stripe/checkout) requires Vercel deployment or `vercel dev`."
        );
      }

      const data = await res.json();
      if (!res.ok || !data.url) {
        throw new Error(data.error || "Could not start Stripe Checkout.");
      }

      window.location.href = data.url;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not launch Stripe Checkout."
      );
      setCheckingOut(false);
    }
  };

  const grandTotal = subtotal + (selectedRate ? selectedRate.rate : 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px] transition-opacity"
        onClick={closeCart}
      />

      {/* Drawer */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-white text-[#111111] shadow-2xl">
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-5">
          <div>
            <p className="text-[10px] font-medium tracking-[0.22em] text-neutral-500 uppercase">
              DIRTY ORGANICS · BATCH NO.001
            </p>
            <h2 className="font-display text-sm font-bold tracking-[0.12em] uppercase">
              {step === "bag"
                ? `YOUR BAG (${items.reduce((a, b) => a + b.quantity, 0)})`
                : "SHIPPING RATES (EASYPOST)"}
            </h2>
          </div>
          <button
            onClick={closeCart}
            aria-label="Close bag"
            className="rounded-full p-2 text-neutral-500 transition hover:bg-neutral-100 hover:text-black"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="text-[11px] tracking-[0.2em] text-neutral-400 uppercase">
                YOUR BAG IS EMPTY
              </p>
              <p className="mt-2 max-w-[230px] text-xs leading-relaxed text-neutral-500">
                Select a mineral colorway and size from Batch No.001 to acquire your
                numbered piece.
              </p>
            </div>
          ) : step === "bag" ? (
            <ul className="divide-y divide-neutral-200">
              {items.map((item) => {
                const live = getNextPieceForVariant(item.variantId, item.size);
                return (
                  <li
                    key={`${item.variantId}-${item.size}`}
                    className="flex gap-4 py-5 first:pt-0"
                  >
                    <div className="h-20 w-20 shrink-0 overflow-hidden bg-neutral-50 p-1">
                      <img
                        src={item.image}
                        alt={`${item.productName} - ${item.variantName}`}
                        className="h-full w-full object-contain mix-blend-multiply"
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-display text-xs font-bold tracking-[0.06em] uppercase">
                            {item.productName}
                          </p>
                          <p className="mt-0.5 text-[10px] tracking-[0.06em] text-neutral-500 uppercase">
                            {item.variantName} · Size {item.size}
                          </p>
                          {live && live.remaining > 0 && (
                            <p className="mt-1 text-[10px] font-semibold text-black">
                              Next piece:{" "}
                              {item.quantity > 1
                                ? `#${live.nextNumber}–#${Math.min(
                                    live.total,
                                    live.nextNumber + item.quantity - 1
                                  )} of ${live.total}`
                                : `#${live.nextNumber} of ${live.total}`}
                            </p>
                          )}
                        </div>
                        <p className="text-xs font-semibold">
                          ${item.price * item.quantity}
                        </p>
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-full border border-neutral-200">
                          <button
                            onClick={() => updateQuantity(item.variantId, item.size, -1)}
                            className="px-2.5 py-1 text-neutral-600 transition hover:text-black"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-[20px] text-center text-[11px] font-medium">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQuantity(item.variantId, item.size, 1)}
                            className="px-2.5 py-1 text-neutral-600 transition hover:text-black"
                            aria-label="Increase quantity"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <button
                          onClick={() => removeItem(item.variantId, item.size)}
                          className="text-[10px] tracking-[0.14em] text-neutral-400 uppercase underline-offset-4 transition hover:text-black hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="space-y-5">
              <form onSubmit={handleCalculateShipping} className="space-y-3.5">
                <p className="text-xs text-neutral-600">
                  Enter your destination to fetch live carrier shipping rates before
                  completing payment on Stripe.
                </p>

                <div>
                  <label className="block text-[9.5px] font-semibold tracking-[0.16em] text-neutral-500 uppercase">
                    Street Address
                  </label>
                  <input
                    type="text"
                    required
                    value={street1}
                    onChange={(e) => setStreet1(e.target.value)}
                    placeholder="2817 West End Avenue"
                    className="mt-1 w-full border border-neutral-300 bg-white px-3 py-2 text-xs text-black outline-none focus:border-black"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[9.5px] font-semibold tracking-[0.16em] text-neutral-500 uppercase">
                      City
                    </label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Nashville"
                      className="mt-1 w-full border border-neutral-300 bg-white px-3 py-2 text-xs text-black outline-none focus:border-black"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[9.5px] font-semibold tracking-[0.16em] text-neutral-500 uppercase">
                        State
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={2}
                        value={stateCode}
                        onChange={(e) => setStateCode(e.target.value.toUpperCase())}
                        placeholder="TN"
                        className="mt-1 w-full border border-neutral-300 bg-white px-2.5 py-2 text-xs text-black uppercase outline-none focus:border-black"
                      />
                    </div>
                    <div>
                      <label className="block text-[9.5px] font-semibold tracking-[0.16em] text-neutral-500 uppercase">
                        ZIP
                      </label>
                      <input
                        type="text"
                        required
                        value={zip}
                        onChange={(e) => setZip(e.target.value)}
                        placeholder="37203"
                        className="mt-1 w-full border border-neutral-300 bg-white px-2.5 py-2 text-xs text-black outline-none focus:border-black"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="border border-neutral-300 bg-white px-3 py-2 text-xs text-black outline-none focus:border-black"
                  >
                    <option value="US">United States</option>
                    <option value="CA">Canada</option>
                  </select>

                  <button
                    type="submit"
                    disabled={loadingRates}
                    className="flex flex-1 items-center justify-center gap-2 border border-black bg-white py-2 text-[10px] font-bold tracking-[0.14em] text-black uppercase transition hover:bg-black hover:text-white disabled:opacity-50"
                  >
                    {loadingRates ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Fetching Rates...
                      </>
                    ) : (
                      <>
                        <Truck className="h-3.5 w-3.5" />
                        {rates.length > 0 ? "Recalculate Rates" : "Calculate Shipping"}
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* Live EasyPost Rate Options */}
              {rates.length > 0 && (
                <div className="space-y-2 border-t border-neutral-200 pt-4">
                  <p className="text-[9.5px] font-bold tracking-[0.16em] text-neutral-500 uppercase">
                    SELECT SHIPPING METHOD
                  </p>
                  {rates.map((rate) => {
                    const isSelected = rate.id === selectedRateId;
                    return (
                      <button
                        key={rate.id}
                        type="button"
                        onClick={() => setSelectedRateId(rate.id)}
                        className={`flex w-full items-center justify-between border px-3.5 py-2.5 text-left transition ${
                          isSelected
                            ? "border-black bg-neutral-50"
                            : "border-neutral-200 bg-white hover:border-neutral-400"
                        }`}
                      >
                        <div>
                          <p className="text-xs font-bold text-black">
                            {rate.tierLabel}
                          </p>
                          <p className="text-[10px] text-neutral-500">
                            {rate.tierSubtitle}
                          </p>
                        </div>
                        <span className="font-display text-xs font-bold text-black">
                          ${rate.rate.toFixed(2)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="mt-5 rounded border border-red-200 bg-red-50 p-3 text-xs leading-relaxed text-red-700">
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-neutral-200 px-6 py-5">
            {step === "bag" ? (
              <>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="tracking-[0.14em] text-neutral-500 uppercase">
                    Subtotal
                  </span>
                  <span className="font-display text-sm font-bold">${subtotal}USD</span>
                </div>
                <p className="mb-4 text-[10px] text-neutral-400">
                  Live EasyPost shipping calculated in the next step.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setStep("shipping");
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1c1c1c] py-3.5 text-[10.5px] font-semibold tracking-[0.16em] text-white uppercase transition hover:bg-black"
                >
                  CONTINUE TO SHIPPING
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </>
            ) : (
              <>
                <div className="mb-3 space-y-1 text-xs">
                  <div className="flex justify-between text-neutral-500">
                    <span>Subtotal</span>
                    <span>${subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-neutral-500">
                    <span>
                      {selectedRate ? selectedRate.tierLabel : "Shipping"}
                    </span>
                    <span>
                      {selectedRate ? `$${selectedRate.rate.toFixed(2)}` : "Enter address"}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-neutral-200 pt-2 font-bold text-black">
                    <span>Est. Total (before tax)</span>
                    <span>${grandTotal.toFixed(2)}USD</span>
                  </div>
                </div>

                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setStep("bag");
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-neutral-300 px-4 py-3 text-[10px] font-semibold tracking-[0.14em] text-neutral-700 uppercase hover:border-black hover:text-black"
                  >
                    <ArrowLeft className="h-3 w-3" />
                    Bag
                  </button>
                  <button
                    type="button"
                    disabled={!selectedRate || checkingOut}
                    onClick={handleStripeCheckout}
                    className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#1c1c1c] py-3 text-[10.5px] font-semibold tracking-[0.16em] text-white uppercase transition hover:bg-black disabled:opacity-45"
                  >
                    {checkingOut ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        CONNECTING...
                      </>
                    ) : (
                      <>
                        <Lock className="h-3 w-3" />
                        CHECKOUT WITH STRIPE
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
