import { useState } from "react";
import { X, Minus, Plus, ArrowRight, Loader2, Lock } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { createPendingOrder } from "../lib/storeService";
import { Product } from "../types/store";

interface CartDrawerProps {
  product: Product;
}

export function CartDrawer({ product }: CartDrawerProps) {
  const { user, profile } = useAuth();
  const { items, isOpen, subtotal, closeCart, updateQuantity, removeItem } = useCart();
  const [checkingOut, setCheckingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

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

  const handleStripeCheckout = async () => {
    if (items.length === 0 || checkingOut) return;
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

      // 2. Create pending order in Firestore (dirty_organics_orders)
      let orderId = `local_${Date.now()}`;
      let orderNumber = `DO-${Date.now().toString(36).toUpperCase()}`;
      try {
        const pending = await createPendingOrder({
          items,
          subtotal,
          userId: user?.uid,
          customerEmail: user?.email || undefined,
          customerName: profile?.name || user?.displayName || undefined,
        });
        orderId = pending.orderId;
        orderNumber = pending.orderNumber;
      } catch (fsErr) {
        console.warn("Could not pre-create pending Firestore order:", fsErr);
      }

      // 3. Build Stripe line items
      const origin = window.location.origin;
      const lineItems = items.map((item) => {
        const live = getNextPieceForVariant(item.variantId);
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

      // 4. Create Stripe Checkout Session via Vercel Edge API
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          orderId,
          orderNumber,
          email: user?.email || undefined,
          lineItems,
          shippingCents: 0,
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
          "Stripe Checkout API (/api/stripe/checkout) requires Vercel deployment or `vercel dev` with STRIPE_SECRET_KEY configured."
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
              YOUR BAG ({items.reduce((a, b) => a + b.quantity, 0)})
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
          ) : (
            <ul className="divide-y divide-neutral-200">
              {items.map((item) => {
                const live = getNextPieceForVariant(item.variantId);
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
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="tracking-[0.14em] text-neutral-500 uppercase">
                Subtotal
              </span>
              <span className="font-display text-sm font-bold">${subtotal}USD</span>
            </div>
            <p className="mb-4 text-[10px] text-neutral-400">
              Complimentary shipping · Exact garment number locked upon Stripe payment.
            </p>
            <button
              type="button"
              disabled={checkingOut}
              onClick={handleStripeCheckout}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1c1c1c] py-3.5 text-[10.5px] font-semibold tracking-[0.16em] text-white uppercase transition hover:bg-black disabled:opacity-50"
            >
              {checkingOut ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  CONNECTING TO STRIPE...
                </>
              ) : (
                <>
                  <Lock className="h-3 w-3" />
                  CHECKOUT WITH STRIPE
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
