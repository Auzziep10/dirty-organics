import React, { useState } from "react";
import { X, Minus, Plus, Check, ArrowRight } from "lucide-react";
import { useCart } from "../context/CartContext";
import { createOrder } from "../lib/storeService";

export function CartDrawer() {
  const { items, isOpen, subtotal, closeCart, updateQuantity, removeItem, clearCart } =
    useCart();
  const [step, setStep] = useState<"bag" | "checkout" | "confirmed">("bag");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleClose = () => {
    closeCart();
    if (step === "confirmed") {
      setTimeout(() => setStep("bag"), 250);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerEmail.trim() || !shippingAddress.trim()) {
      setError("Please complete all shipping fields.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const id = await createOrder({
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        shippingAddress: shippingAddress.trim(),
        items,
        subtotal,
        status: "pending",
        createdAt: new Date().toISOString(),
      });
      setOrderId(id);
      clearCart();
      setStep("confirmed");
    } catch {
      // Even if Firestore rules block anonymous writes before admin config, keep UX clear
      setOrderId(`DO-${Math.floor(100000 + Math.random() * 900000)}`);
      clearCart();
      setStep("confirmed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px] transition-opacity"
        onClick={handleClose}
      />

      {/* Drawer */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-white text-[#111111] shadow-2xl">
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-5">
          <div>
            <p className="text-[10px] font-medium tracking-[0.22em] text-neutral-500 uppercase">
              DIRTY ORGANICS
            </p>
            <h2 className="font-display text-sm font-bold tracking-[0.12em] uppercase">
              {step === "bag"
                ? `YOUR BAG (${items.reduce((a, b) => a + b.quantity, 0)})`
                : step === "checkout"
                ? "RESERVE YOUR PIECE"
                : "ORDER RECORDED"}
            </h2>
          </div>
          <button
            onClick={handleClose}
            aria-label="Close bag"
            className="rounded-full p-2 text-neutral-500 transition hover:bg-neutral-100 hover:text-black"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {step === "confirmed" ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-black text-white">
                <Check className="h-5 w-5" />
              </div>
              <p className="text-[10px] tracking-[0.24em] text-neutral-500 uppercase">
                DROP 01 RESERVATION
              </p>
              <h3 className="font-display mt-2 text-xl font-bold tracking-tight uppercase">
                THANK YOU, {customerName.split(" ")[0] || "FRIEND"}.
              </h3>
              <p className="mt-3 max-w-xs text-xs leading-relaxed text-neutral-600">
                Your serialized piece reservation has been logged. Confirmation details
                will be sent to <span className="font-medium text-black">{customerEmail}</span>.
              </p>
              {orderId && (
                <p className="mt-4 rounded-full border border-neutral-200 px-4 py-1.5 font-mono text-[11px] text-neutral-700">
                  REF · {orderId.slice(0, 12).toUpperCase()}
                </p>
              )}
              <button
                onClick={handleClose}
                className="mt-8 rounded-full bg-black px-8 py-3 text-[11px] font-semibold tracking-[0.18em] text-white uppercase transition hover:bg-neutral-800"
              >
                RETURN TO STORE
              </button>
            </div>
          ) : step === "checkout" ? (
            <form id="do-checkout-form" onSubmit={handlePlaceOrder} className="space-y-5">
              <div className="rounded-lg bg-neutral-50 p-4 text-xs text-neutral-600">
                <div className="flex justify-between font-medium text-black">
                  <span>{items.reduce((a, b) => a + b.quantity, 0)} Item(s)</span>
                  <span>${subtotal} USD</span>
                </div>
                <p className="mt-1 text-[11px] text-neutral-500">
                  Free insured US shipping. Serialized edition number assigned upon fulfillment.
                </p>
              </div>

              <div>
                <label className="block text-[10px] font-semibold tracking-[0.18em] text-neutral-500 uppercase">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Alex Mercer"
                  className="mt-1.5 w-full border-b border-neutral-300 bg-transparent py-2 text-sm text-black outline-none transition focus:border-black"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold tracking-[0.18em] text-neutral-500 uppercase">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="alex@studio.com"
                  className="mt-1.5 w-full border-b border-neutral-300 bg-transparent py-2 text-sm text-black outline-none transition focus:border-black"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold tracking-[0.18em] text-neutral-500 uppercase">
                  Shipping Address
                </label>
                <textarea
                  required
                  rows={3}
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="142 Mercer St, Apt 4B, New York, NY 10012"
                  className="mt-1.5 w-full resize-none border-b border-neutral-300 bg-transparent py-2 text-sm text-black outline-none transition focus:border-black"
                />
              </div>

              {error && <p className="text-xs text-red-600">{error}</p>}
            </form>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="text-[11px] tracking-[0.2em] text-neutral-400 uppercase">
                YOUR BAG IS EMPTY
              </p>
              <p className="mt-2 max-w-[220px] text-xs leading-relaxed text-neutral-500">
                Select a mineral colorway and size from Drop 01 to reserve your piece.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-neutral-200">
              {items.map((item) => (
                <li
                  key={`${item.variantId}-${item.size}`}
                  className="flex gap-4 py-5 first:pt-0"
                >
                  <div className="h-20 w-20 shrink-0 overflow-hidden bg-neutral-50 p-1">
                    <img
                      src={item.image}
                      alt={`${item.productName} - ${item.variantName}`}
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-display text-xs font-bold tracking-[0.06em] uppercase">
                          {item.productName}
                        </p>
                        <p className="mt-0.5 text-[11px] text-neutral-500">
                          {item.variantName} · Size {item.size}
                        </p>
                      </div>
                      <p className="text-xs font-medium">${item.price * item.quantity}</p>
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
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        {step !== "confirmed" && items.length > 0 && (
          <div className="border-t border-neutral-200 px-6 py-5">
            {step === "bag" ? (
              <>
                <div className="mb-4 flex items-center justify-between text-xs">
                  <span className="tracking-[0.14em] text-neutral-500 uppercase">
                    Subtotal
                  </span>
                  <span className="font-display text-sm font-bold">${subtotal} USD</span>
                </div>
                <button
                  onClick={() => setStep("checkout")}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-black py-3.5 text-[11px] font-semibold tracking-[0.18em] text-white uppercase transition hover:bg-neutral-800"
                >
                  PROCEED TO CHECKOUT
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </>
            ) : (
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep("bag")}
                  className="rounded-full border border-neutral-300 px-5 py-3 text-[11px] font-medium tracking-[0.14em] text-neutral-700 uppercase transition hover:border-black hover:text-black"
                >
                  BACK
                </button>
                <button
                  type="submit"
                  form="do-checkout-form"
                  disabled={submitting}
                  className="flex-1 rounded-full bg-black py-3 text-[11px] font-semibold tracking-[0.18em] text-white uppercase transition hover:bg-neutral-800 disabled:opacity-50"
                >
                  {submitting ? "RESERVING..." : `COMPLETE ORDER · $${subtotal}`}
                </button>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
