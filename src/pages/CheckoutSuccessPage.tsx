import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useCart } from "../context/CartContext";
import { finalizePaidOrderAndAssignPieces } from "../lib/storeService";
import { OrderRecord } from "../types/store";

type Phase = "verifying" | "confirmed" | "failed";

export function CheckoutSuccessPage() {
  const [searchParams] = useSearchParams();
  const { clearCart } = useCart();
  const [phase, setPhase] = useState<Phase>("verifying");
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const ran = useRef(false);

  const orderId = searchParams.get("order");
  const sessionId = searchParams.get("session_id");

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;

    const verify = async () => {
      if (!orderId || !sessionId) {
        setPhase("failed");
        return;
      }
      try {
        const res = await fetch("/api/stripe/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "verify", sessionId }),
        });
        const data = await res.json();
        if (!res.ok || !data.paid) {
          setPhase("failed");
          return;
        }

        clearCart();

        if (!orderId.startsWith("local_")) {
          const finalized = await finalizePaidOrderAndAssignPieces({
            orderId,
            email: data.email,
            name: data.name,
            amountTotal:
              typeof data.amount_total === "number"
                ? data.amount_total / 100
                : undefined,
            currency: data.currency || "usd",
            stripePaymentIntent: data.payment_intent,
            shipping: data.shipping
              ? {
                  name: data.name || "",
                  line1: data.shipping.line1 || "",
                  line2: data.shipping.line2 || "",
                  city: data.shipping.city || "",
                  state: data.shipping.state || "",
                  postal_code: data.shipping.postal_code || "",
                  country: data.shipping.country || "US",
                }
              : null,
          });
          setOrder(finalized);
        }

        setPhase("confirmed");
      } catch (err) {
        console.error("Order verification error:", err);
        setPhase("failed");
      }
    };

    verify();
  }, [orderId, sessionId, clearCart]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-white px-6 py-20 text-center text-[#111111]">
      {phase === "verifying" && (
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-black" />
          <p className="text-[10px] font-semibold tracking-[0.26em] text-neutral-500 uppercase">
            VERIFYING PAYMENT &amp; ASSIGNING YOUR NUMBERED PIECE...
          </p>
        </div>
      )}

      {phase === "failed" && (
        <div className="max-w-md">
          <p className="text-[10px] font-semibold tracking-[0.26em] text-neutral-400 uppercase">
            DIRTY ORGANICS · BATCH NO.001
          </p>
          <h1 className="font-display mt-3 text-2xl font-extrabold tracking-tight uppercase">
            PAYMENT NOT CONFIRMED
          </h1>
          <p className="mt-3 text-xs leading-relaxed text-neutral-600">
            We couldn&apos;t confirm this Stripe session. If you were charged, your order
            is safe — please reach out to our team with your email receipt.
          </p>
          <Link
            to="/"
            className="mt-8 inline-block rounded-full bg-[#1c1c1c] px-8 py-3 text-[10px] font-semibold tracking-[0.18em] text-white uppercase hover:bg-black"
          >
            RETURN TO STOREFRONT
          </Link>
        </div>
      )}

      {phase === "confirmed" && (
        <div className="w-full max-w-md">
          <CheckCircle2 className="mx-auto h-9 w-9 stroke-[1.4] text-black" />
          <p className="mt-4 text-[10px] font-semibold tracking-[0.26em] text-neutral-500 uppercase">
            DIRTY ORGANICS · BATCH NO.001
          </p>
          <h1 className="font-display mt-2 text-2xl font-extrabold tracking-tight uppercase sm:text-3xl">
            PIECE ACQUIRED.
          </h1>
          <p className="mt-3 text-xs leading-relaxed text-neutral-600">
            Thank you{order?.customerName ? `, ${order.customerName}` : ""}. Your receipt
            and tracking updates will be sent to{" "}
            <span className="font-semibold text-black">
              {order?.customerEmail || "your email"}
            </span>
            .
          </p>

          {order && (
            <div className="mt-8 border border-neutral-200 bg-[#fafafa] p-6 text-left">
              <div className="mb-4 flex items-center justify-between text-[9.5px] font-bold tracking-[0.18em] text-neutral-500 uppercase">
                <span>
                  ORDER · {order.orderNumber || order.id?.slice(0, 8).toUpperCase()}
                </span>
                <span className="text-emerald-700">PAID</span>
              </div>

              {order.assignedPieces && order.assignedPieces.length > 0 ? (
                <div className="space-y-3 border-t border-neutral-200 pt-4">
                  {order.assignedPieces.map((piece, i) => (
                    <div
                      key={`${piece.variantId}-${piece.pieceNumber}-${i}`}
                      className="flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-[11px] font-bold tracking-[0.06em] text-black uppercase">
                          {piece.variantName}
                        </p>
                        <p className="text-[10px] text-neutral-500">Size {piece.size}</p>
                      </div>
                      <span className="rounded-full bg-black px-3 py-1 font-mono text-[10px] font-semibold text-white">
                        NO. {piece.pieceNumber} / {piece.totalForColor}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-2 border-t border-neutral-200 pt-4 text-xs">
                  {order.items.map((item, i) => (
                    <div key={i} className="flex justify-between">
                      <span>
                        {item.variantName} ({item.size}) × {item.quantity}
                      </span>
                      <span>${item.price * item.quantity}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-5 flex items-baseline justify-between border-t border-neutral-200 pt-3 text-xs font-bold uppercase">
                <span>TOTAL PAID</span>
                <span>${order.amountTotal ?? order.subtotal}USD</span>
              </div>
            </div>
          )}

          <Link
            to="/"
            className="mt-8 inline-block rounded-full bg-[#1c1c1c] px-8 py-3 text-[10px] font-semibold tracking-[0.18em] text-white uppercase hover:bg-black"
          >
            BACK TO DIRTY ORGANICS
          </Link>
        </div>
      )}
    </div>
  );
}
