import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowUpRight,
  Check,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Layers,
  Loader2,
  Lock,
  LogOut,
  Minus,
  Package,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  Truck,
  Type,
  Upload,
  Camera,
  Sparkles,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { firebaseConfig } from "../lib/firebase";
import {
  deleteArchiveEntry,
  savePrimaryProduct,
  subscribeToAllArchive,
  subscribeToOrders,
  subscribeToPrimaryProduct,
  sumSizeInventory,
  updateArchiveStatus,
  updateOrderShipping,
  updateOrderStatus,
  uploadStoreImage,
} from "../lib/storeService";
import { CameraCutoutEditor } from "../components/CameraCutoutEditor";
import { PageCopyEditor } from "../components/PageCopyEditor";
import { CastingAdminPanel } from "../components/CastingAdminPanel";
import { subscribeToCastingApplicants } from "../lib/castingService";
import { printWorkOrder } from "../lib/printWorkOrder";
import {
  DEFAULT_CAMERA_SCREEN_BOX,
  DEFAULT_PRODUCT,
  DEFAULT_SITE_IMAGES,
} from "../data/defaultStore";
import {
  ArchiveEntry,
  CastingApplicant,
  OrderRecord,
  Product,
  SiteImages,
} from "../types/store";

type AdminTab = "inventory" | "copy" | "images" | "orders" | "archive" | "casting";

const SITE_IMAGE_SLOTS: Array<{
  key: keyof SiteImages;
  label: string;
  section: string;
}> = [
  { key: "heroStudio", label: "Hero Concrete Studio", section: "01 · Hero" },
  { key: "cottonFieldBw", label: "B&W Cotton Bales & Truck", section: "03 · Origin" },
  { key: "mineralDyes", label: "5 Mineral Pigment Piles", section: "04 · Pigments" },
  { key: "atelierReverse", label: "Deconstructed Atelier Flat-Lay", section: "05 · Construction" },
  { key: "lookbook1", label: "Lookbook Portrait #1", section: "07 · Community" },
  { key: "lookbook2", label: "Lookbook Portrait #2", section: "07 · Community" },
  { key: "lookbook3", label: "Lookbook Portrait #3", section: "07 · Community" },
];

export function AdminDashboard() {
  const {
    user,
    isAdmin,
    loading: authLoading,
    signInWithGoogle,
    signInWithEmail,
    signOut,
  } = useAuth();
  const [searchParams] = useSearchParams();
  const initialTab = (() => {
    const t = searchParams.get("tab");
    if (
      t === "inventory" ||
      t === "copy" ||
      t === "images" ||
      t === "orders" ||
      t === "archive" ||
      t === "casting"
    ) {
      return t;
    }
    return "inventory";
  })();
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [product, setProduct] = useState<Product>(DEFAULT_PRODUCT);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [archive, setArchive] = useState<ArchiveEntry[]>([]);
  const [castingApplicants, setCastingApplicants] = useState<CastingApplicant[]>([]);
  const [hasUnsaved, setHasUnsaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [easyPostTestMode, setEasyPostTestMode] = useState(false);
  const [ratesByOrder, setRatesByOrder] = useState<
    Record<
      string,
      Array<{
        id: string;
        shipmentId: string;
        carrier: string;
        service: string;
        rate: number;
        deliveryDays: number | null;
      }>
    >
  >({});
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin) return;
    const unsubProduct = subscribeToPrimaryProduct((live) => {
      setProduct((prev) => (hasUnsaved ? prev : live));
    });
    const unsubOrders = subscribeToOrders(setOrders);
    const unsubArchive = subscribeToAllArchive(setArchive);
    const unsubCasting = subscribeToCastingApplicants(setCastingApplicants);
    return () => {
      unsubProduct();
      unsubOrders();
      unsubArchive();
      unsubCasting();
    };
  }, [hasUnsaved, isAdmin]);

  const showToast = (type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Could not sign in with Google."
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleEmailAdminSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithEmail(adminEmail, adminPassword);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Invalid credentials.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    showToast("ok", "Signed out.");
  };

  const updateProductDraft = (updater: (prev: Product) => Product) => {
    setProduct((prev) => updater(prev));
    setHasUnsaved(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await savePrimaryProduct(product);
      setHasUnsaved(false);
      showToast("ok", "Live storefront updated in Firebase.");
    } catch (err) {
      showToast(
        "err",
        err instanceof Error
          ? `Save failed: ${err.message}`
          : "Save failed — try signing in with your Team Dashboard account."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleUploadVariantImage = async (variantId: string, file: File) => {
    setUploadingSlot(`variant-${variantId}`);
    try {
      const url = await uploadStoreImage(file, `variant-${variantId}`);
      updateProductDraft((prev) => ({
        ...prev,
        variants: prev.variants.map((v) =>
          v.id === variantId ? { ...v, image: url } : v
        ),
      }));
      showToast("ok", "Colorway mockup uploaded. Click Save Changes to publish.");
    } catch (err) {
      showToast(
        "err",
        err instanceof Error
          ? `Upload failed: ${err.message}`
          : "Upload failed — check Firebase Storage permissions."
      );
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleUploadVariantBackImage = async (variantId: string, file: File) => {
    const slotId = `variant-${variantId}-back`;
    setUploadingSlot(slotId);
    try {
      const url = await uploadStoreImage(file, slotId);
      updateProductDraft((prev) => ({
        ...prev,
        variants: prev.variants.map((v) =>
          v.id === variantId ? { ...v, backImage: url } : v
        ),
      }));
      showToast("ok", "Back mockup uploaded. Click Save Changes to publish.");
    } catch (err) {
      showToast(
        "err",
        err instanceof Error
          ? `Upload failed: ${err.message}`
          : "Upload failed — check Firebase Storage permissions."
      );
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleUploadVariantSwatchImage = async (variantId: string, file: File) => {
    const slotId = `variant-${variantId}-swatch`;
    setUploadingSlot(slotId);
    try {
      const url = await uploadStoreImage(file, slotId);
      updateProductDraft((prev) => ({
        ...prev,
        variants: prev.variants.map((v) =>
          v.id === variantId ? { ...v, swatchImage: url } : v
        ),
      }));
      showToast("ok", "Swatch texture uploaded. Click Save Changes to publish.");
    } catch (err) {
      showToast(
        "err",
        err instanceof Error
          ? `Upload failed: ${err.message}`
          : "Upload failed — check Firebase Storage permissions."
      );
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleUploadVariantDetailImage = async (
    variantId: string,
    detailIndex: 0 | 1 | 2,
    file: File
  ) => {
    const slotId = `variant-${variantId}-detail-${detailIndex}`;
    setUploadingSlot(slotId);
    try {
      const url = await uploadStoreImage(file, slotId);
      updateProductDraft((prev) => ({
        ...prev,
        variants: prev.variants.map((v) => {
          if (v.id !== variantId) return v;
          const nextDetails: [string, string, string] = [
            ...(v.detailImages ?? [
              prev.siteImages.detailCollar,
              prev.siteImages.detailModelFemale,
              prev.siteImages.detailModelMale,
            ]),
          ] as [string, string, string];
          nextDetails[detailIndex] = url;
          return { ...v, detailImages: nextDetails };
        }),
      }));
      showToast(
        "ok",
        `Secondary photo #${detailIndex + 1} uploaded. Click Save Changes to publish.`
      );
    } catch (err) {
      showToast(
        "err",
        err instanceof Error
          ? `Upload failed: ${err.message}`
          : "Upload failed — check Firebase Storage permissions."
      );
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleUploadSiteImage = async (slotKey: keyof SiteImages, file: File) => {
    setUploadingSlot(slotKey);
    try {
      const url = await uploadStoreImage(file, slotKey);
      updateProductDraft((prev) => ({
        ...prev,
        siteImages: {
          ...prev.siteImages,
          [slotKey]: url,
        },
      }));
      showToast("ok", "Image uploaded. Click Save Changes to publish.");
    } catch (err) {
      showToast(
        "err",
        err instanceof Error
          ? `Upload failed: ${err.message}`
          : "Upload failed — check Firebase Storage permissions or sign in."
      );
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleFetchRates = async (order: OrderRecord) => {
    if (!order.id) return;
    if (!order.shipping?.line1 || !order.shipping?.city || !order.shipping?.postal_code) {
      showToast(
        "err",
        "This order needs a structured shipping address from Stripe Checkout before fetching EasyPost rates."
      );
      return;
    }
    setBusyOrderId(order.id);
    try {
      const res = await fetch("/api/easypost/rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to_address: {
            name: order.shipping.name || order.customerName,
            street1: order.shipping.line1,
            street2: order.shipping.line2,
            city: order.shipping.city,
            state: order.shipping.state,
            zip: order.shipping.postal_code,
            country: order.shipping.country || "US",
          },
          items: order.items,
          isTest: easyPostTestMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not fetch EasyPost rates.");
      setRatesByOrder((prev) => ({ ...prev, [order.id!]: data.rates || [] }));
      showToast("ok", `Loaded ${(data.rates || []).length} live EasyPost shipping rates.`);
    } catch (err) {
      showToast(
        "err",
        err instanceof Error ? err.message : "EasyPost rate lookup failed."
      );
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleBuyLabel = async (orderId: string, shipmentId: string, rateId: string) => {
    setBusyOrderId(orderId);
    try {
      const res = await fetch("/api/easypost/buy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shipmentId, rateId, isTest: easyPostTestMode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not purchase EasyPost label.");

      await updateOrderShipping(orderId, {
        status: "fulfilled",
        easyPostShipmentId: data.shipmentId,
        trackingNumber: data.trackingNumber,
        carrier: data.carrier,
        service: data.service,
        rateCost: data.rateCost,
        labelUrl: data.labelUrl,
        easyPostTrackerId: data.easyPostTrackerId,
        trackingPublicUrl: data.trackingPublicUrl,
        trackingStatus: data.trackingStatus,
        trackingStatusLabel: data.trackingStatusLabel,
      });

      setRatesByOrder((prev) => {
        const next = { ...prev };
        delete next[orderId];
        return next;
      });
      showToast("ok", `Label purchased (${data.carrier} ${data.service}).`);
    } catch (err) {
      showToast(
        "err",
        err instanceof Error ? err.message : "EasyPost label purchase failed."
      );
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleRefreshTracking = async (order: OrderRecord) => {
    if (!order.id || !order.trackingNumber) return;
    setBusyOrderId(order.id);
    try {
      const res = await fetch("/api/easypost/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trackingNumber: order.trackingNumber,
          carrier: order.carrier,
          isTest: easyPostTestMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Tracking refresh failed.");

      await updateOrderShipping(order.id, {
        trackingStatus: data.trackingStatus,
        trackingStatusLabel: data.trackingStatusLabel,
        trackingPublicUrl: data.trackingPublicUrl,
        easyPostTrackerId: data.easyPostTrackerId,
      });
      showToast("ok", `Tracking updated: ${data.trackingStatusLabel}`);
    } catch (err) {
      showToast(
        "err",
        err instanceof Error ? err.message : "Could not refresh tracking."
      );
    } finally {
      setBusyOrderId(null);
    }
  };

  const totalDropPieces = product.variants.reduce((sum, v) => sum + v.totalQuantity, 0);
  const totalSold = product.variants.reduce((sum, v) => sum + v.soldCount, 0);
  const totalRemaining = Math.max(0, totalDropPieces - totalSold);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fafafa]">
        <Loader2 className="h-5 w-5 animate-spin text-black" />
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#fafafa] px-6 py-16 text-[#111111]">
        <div className="w-full max-w-md border border-neutral-200 bg-white p-8 shadow-sm">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
            <div>
              <p className="text-[9.5px] font-semibold tracking-[0.22em] text-neutral-500 uppercase">
                DIRTY ORGANICS · ADMIN
              </p>
              <h1 className="font-display mt-1 text-lg font-extrabold tracking-tight uppercase">
                {user ? "ADMIN ACCESS REQUIRED" : "TEAM ADMIN SIGN IN"}
              </h1>
            </div>
            <Lock className="h-4 w-4 text-neutral-400" />
          </div>

          {user && !isAdmin ? (
            <div className="mt-5 space-y-4">
              <p className="text-xs leading-relaxed text-neutral-600">
                Signed in as <strong className="text-black">{user.email}</strong>. Admin
                controls are restricted to InkTheory Team Dashboard Admin accounts.
              </p>
              <div className="flex flex-wrap gap-2.5">
                <Link
                  to="/account"
                  className="rounded-full bg-[#1c1c1c] px-5 py-2.5 text-[10px] font-semibold tracking-[0.16em] text-white uppercase hover:bg-black"
                >
                  GO TO MY PROFILE
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="rounded-full border border-neutral-300 bg-white px-5 py-2.5 text-[10px] font-semibold tracking-[0.16em] text-black uppercase hover:border-black"
                >
                  SWITCH ACCOUNT
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-5">
              <p className="text-xs leading-relaxed text-neutral-500">
                Sign in with your InkTheory Team Dashboard Admin account to manage drops,
                quantities, photography, copy, and EasyPost fulfillment.
              </p>

              <button
                type="button"
                disabled={authBusy}
                onClick={handleGoogleSignIn}
                className="mt-5 flex w-full items-center justify-center gap-2 border border-neutral-300 bg-white py-2.5 text-[10.5px] font-semibold tracking-[0.14em] text-black uppercase transition hover:border-black hover:bg-neutral-50 disabled:opacity-50"
              >
                Continue with Google
              </button>

              <div className="my-5 flex items-center gap-3 text-[10px] tracking-[0.16em] text-neutral-400 uppercase">
                <span className="h-px flex-1 bg-neutral-200" />
                <span>or</span>
                <span className="h-px flex-1 bg-neutral-200" />
              </div>

              <form onSubmit={handleEmailAdminSignIn} className="space-y-4">
                <div>
                  <label className="block text-[9.5px] font-semibold tracking-[0.16em] text-neutral-500 uppercase">
                    Admin Email
                  </label>
                  <input
                    type="email"
                    required
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="admin@inktheory.studio"
                    className="mt-1.5 w-full border-b border-neutral-300 py-2 text-sm text-black outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block text-[9.5px] font-semibold tracking-[0.16em] text-neutral-500 uppercase">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="••••••••"
                    className="mt-1.5 w-full border-b border-neutral-300 py-2 text-sm text-black outline-none focus:border-black"
                  />
                </div>

                {authError && (
                  <p className="text-xs font-medium text-red-600">{authError}</p>
                )}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1c1c1c] py-3 text-[10.5px] font-semibold tracking-[0.18em] text-white uppercase transition hover:bg-black disabled:opacity-50"
                >
                  {authBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  SIGN IN TO ADMIN
                </button>
              </form>
            </div>
          )}

          <div className="mt-6 border-t border-neutral-100 pt-4 text-center">
            <Link
              to="/"
              className="text-[10px] font-medium tracking-[0.16em] text-neutral-500 uppercase hover:text-black"
            >
              ← Return to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fafafa] text-[#111111]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-4">
            <div>
              <p className="font-display text-xs font-bold tracking-[0.24em] text-black uppercase">
                DIRTY ORGANICS · ADMIN
              </p>
              <p className="mt-0.5 text-[10px] tracking-[0.14em] text-neutral-500 uppercase">
                FIREBASE · {firebaseConfig.projectId}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-[11px] text-neutral-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <span className="max-w-[160px] truncate">{user.email}</span>
              <button
                type="button"
                onClick={handleSignOut}
                className="text-neutral-400 transition hover:text-black"
                title="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>

            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-300 bg-white px-4 py-2 text-[10px] font-medium tracking-[0.16em] text-neutral-700 uppercase transition hover:border-black hover:text-black"
            >
              Live Store
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-[10px] font-semibold tracking-[0.18em] uppercase transition ${
                hasUnsaved
                  ? "bg-[#1c1c1c] text-white hover:bg-black"
                  : "border border-neutral-300 bg-neutral-100 text-neutral-700 hover:bg-neutral-200 hover:text-black"
              }`}
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              {saving ? "Saving..." : hasUnsaved ? "Save Changes*" : "Saved"}
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-6">
          {(
            [
              { id: "inventory", label: "Drop & Quantities", icon: Layers },
              { id: "copy", label: "Page Copy", icon: Type },
              { id: "images", label: "All Site Images", icon: ImageIcon },
              {
                id: "orders",
                label: `Live Orders (${orders.length})`,
                icon: Package,
              },
              {
                id: "archive",
                label: `Film Archive (${archive.length})`,
                icon: Camera,
              },
              {
                id: "casting",
                label: `Casting Lottery (${castingApplicants.length})`,
                icon: Sparkles,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-[11px] font-medium tracking-[0.14em] uppercase whitespace-nowrap transition ${
                  active
                    ? "border-black text-black"
                    : "border-transparent text-neutral-500 hover:text-black"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Toast */}
      {toast && (
        <div className="fixed right-6 bottom-6 z-50">
          <div
            className={`flex items-center gap-2 rounded-full px-5 py-3 text-xs font-medium shadow-lg ${
              toast.type === "ok"
                ? "bg-[#1c1c1c] text-white"
                : "border border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {toast.type === "ok" && <Check className="h-3.5 w-3.5" />}
            {toast.text}
          </div>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-6 py-8">
        {/* ===================================================================
            TAB 1: LIVE DROP & QUANTITIES PER COLOR
        =================================================================== */}
        {activeTab === "inventory" && (
          <div className="space-y-8">
            {/* Summary Metrics */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="border border-neutral-200 bg-white p-5">
                <p className="text-[10px] font-medium tracking-[0.2em] text-neutral-500 uppercase">
                  TOTAL DROP ALLOCATION
                </p>
                <p className="font-display mt-2 text-2xl font-bold text-black">
                  {totalDropPieces} Pieces
                </p>
              </div>
              <div className="border border-neutral-200 bg-white p-5">
                <p className="text-[10px] font-medium tracking-[0.2em] text-neutral-500 uppercase">
                  CLAIMED / NUMBERED
                </p>
                <p className="font-display mt-2 text-2xl font-bold text-black">
                  {totalSold} Claimed
                </p>
              </div>
              <div className="border border-neutral-200 bg-white p-5">
                <p className="text-[10px] font-medium tracking-[0.2em] text-neutral-500 uppercase">
                  REMAINING AVAILABLE
                </p>
                <p className="font-display mt-2 text-2xl font-bold text-emerald-700">
                  {totalRemaining} Left
                </p>
              </div>
            </div>

            {/* Global Product Fields */}
            <section className="border border-neutral-200 bg-white p-6">
              <h2 className="font-display text-xs font-bold tracking-[0.2em] text-black uppercase">
                PRODUCT SETTINGS
              </h2>
              <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
                <div>
                  <label className="block text-[10px] font-medium tracking-[0.16em] text-neutral-500 uppercase">
                    Product Name
                  </label>
                  <input
                    type="text"
                    value={product.name}
                    onChange={(e) =>
                      updateProductDraft((p) => ({ ...p, name: e.target.value }))
                    }
                    className="mt-2 w-full border border-neutral-300 bg-white px-3 py-2 text-sm text-black outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium tracking-[0.16em] text-neutral-500 uppercase">
                    Drop Eyebrow
                  </label>
                  <input
                    type="text"
                    value={product.eyebrow}
                    onChange={(e) =>
                      updateProductDraft((p) => ({ ...p, eyebrow: e.target.value }))
                    }
                    className="mt-2 w-full border border-neutral-300 bg-white px-3 py-2 text-sm text-black outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium tracking-[0.16em] text-neutral-500 uppercase">
                    Price (USD)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={product.price}
                    onChange={(e) =>
                      updateProductDraft((p) => ({
                        ...p,
                        price: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="mt-2 w-full border border-neutral-300 bg-white px-3 py-2 text-sm text-black outline-none focus:border-black"
                  />
                </div>
              </div>
            </section>

            {/* Per-Colorway Quantities, Live Piece Numbering & Flat-Lay Image */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xs font-bold tracking-[0.2em] text-black uppercase">
                  COLORWAY QUANTITIES &amp; LIVE SERIALIZED NUMBERING
                </h2>
                <p className="text-[11px] text-neutral-500">
                  Buyers see &ldquo;Next Piece of Total&rdquo; live on the storefront
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {product.variants.map((variant) => {
                  const remaining = Math.max(0, variant.totalQuantity - variant.soldCount);
                  const nextPiece = Math.min(variant.totalQuantity, variant.soldCount + 1);
                  const isSoldOut = remaining === 0;
                  const isUploading = uploadingSlot === `variant-${variant.id}`;

                  return (
                    <div
                      key={variant.id}
                      className="flex flex-col justify-between border border-neutral-200 bg-white p-5"
                    >
                      <div className="flex items-start gap-4">
                        {/* Front & Back Hover-to-Replace Mockup Thumbnails */}
                        <div className="flex shrink-0 items-center gap-2">
                          <label
                            title="Click to replace FRONT mockup"
                            className="group relative h-24 w-20 cursor-pointer overflow-hidden border border-neutral-200 bg-neutral-50 p-1"
                          >
                            <img
                              src={variant.image}
                              alt={`${variant.name} front`}
                              className="h-full w-full object-contain mix-blend-multiply transition group-hover:scale-105"
                            />
                            <span className="pointer-events-none absolute right-0 bottom-0 left-0 bg-black/75 py-0.5 text-center text-[7.5px] font-bold tracking-[0.14em] text-white uppercase">
                              Front
                            </span>
                            <span
                              className={`absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/70 text-[8.5px] font-semibold tracking-[0.12em] text-white uppercase transition ${
                                isUploading
                                  ? "opacity-100"
                                  : "opacity-0 group-hover:opacity-100"
                              }`}
                            >
                              {isUploading ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <>
                                  <Upload className="h-3.5 w-3.5" />
                                  Front
                                </>
                              )}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) handleUploadVariantImage(variant.id, file);
                                e.target.value = "";
                              }}
                            />
                          </label>

                          <label
                            title="Click to upload/replace BACK mockup (shown on hover)"
                            className="group relative flex h-24 w-20 cursor-pointer flex-col items-center justify-center overflow-hidden border border-dashed border-neutral-300 bg-neutral-50 p-1 transition hover:border-black"
                          >
                            {variant.backImage ? (
                              <img
                                src={variant.backImage}
                                alt={`${variant.name} back`}
                                className="h-full w-full object-contain mix-blend-multiply transition group-hover:scale-105"
                              />
                            ) : (
                              <div className="flex flex-col items-center text-center text-neutral-400">
                                <Upload className="h-3.5 w-3.5" />
                                <span className="mt-1 text-[8px] font-semibold tracking-[0.1em] uppercase">
                                  Add Back
                                </span>
                              </div>
                            )}
                            <span className="pointer-events-none absolute right-0 bottom-0 left-0 bg-black/75 py-0.5 text-center text-[7.5px] font-bold tracking-[0.14em] text-white uppercase">
                              Back
                            </span>
                            <span
                              className={`absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/70 text-[8.5px] font-semibold tracking-[0.12em] text-white uppercase transition ${
                                uploadingSlot === `variant-${variant.id}-back`
                                  ? "opacity-100"
                                  : "opacity-0 group-hover:opacity-100"
                              }`}
                            >
                              {uploadingSlot === `variant-${variant.id}-back` ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <>
                                  <Upload className="h-3.5 w-3.5" />
                                  Back
                                </>
                              )}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) handleUploadVariantBackImage(variant.id, file);
                                e.target.value = "";
                              }}
                            />
                          </label>
                        </div>

                        <div className="min-w-0 flex-1 space-y-2.5">
                          <div className="flex items-center gap-2">
                            <span
                              className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                              style={{ background: variant.swatchGradient }}
                            />
                            <input
                              type="text"
                              value={variant.name}
                              onChange={(e) =>
                                updateProductDraft((p) => ({
                                  ...p,
                                  variants: p.variants.map((v) =>
                                    v.id === variant.id
                                      ? { ...v, name: e.target.value }
                                      : v
                                  ),
                                }))
                              }
                              className="w-full border-b border-neutral-200 bg-transparent pb-0.5 text-xs font-semibold tracking-[0.1em] text-black uppercase outline-none focus:border-black"
                            />
                          </div>

                          {/* Live Numbering Status Pill */}
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] uppercase ${
                                isSoldOut
                                  ? "bg-red-50 text-red-700"
                                  : "bg-emerald-50 text-emerald-700"
                              }`}
                            >
                              {isSoldOut
                                ? `SOLD OUT (${variant.totalQuantity} of ${variant.totalQuantity})`
                                : `NEXT GARMENT: #${nextPiece} OF ${variant.totalQuantity}`}
                            </span>
                            <span className="text-[10px] text-neutral-500">
                              {remaining} left
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Pre-Order Size Spread Grid (S / M / L / XL) */}
                      <div className="mt-5 border-t border-neutral-200 pt-4">
                        <div className="mb-2.5 flex items-center justify-between">
                          <span className="text-[9px] font-semibold tracking-[0.16em] text-neutral-500 uppercase">
                            Pre-Order Size Spread (Locks Out Automatically at 0)
                          </span>
                          <span className="text-[10px] font-medium text-neutral-500">
                            {variant.soldCount} / {variant.totalQuantity} claimed
                          </span>
                        </div>

                        <div className="grid grid-cols-4 gap-2">
                          {(["S", "M", "L", "XL"] as const).map((sz) => {
                            const bucket = variant.sizeInventory?.[sz] ?? {
                              total: 0,
                              sold: 0,
                            };
                            const szLeft = Math.max(0, bucket.total - bucket.sold);
                            const szOut = szLeft === 0;

                            const updateSizeField = (
                              field: "total" | "sold",
                              rawVal: number
                            ) => {
                              updateProductDraft((p) => ({
                                ...p,
                                variants: p.variants.map((v) => {
                                  if (v.id !== variant.id) return v;
                                  const nextInv = {
                                    ...v.sizeInventory,
                                    [sz]: {
                                      ...v.sizeInventory[sz],
                                      [field]: Math.max(0, rawVal),
                                    },
                                  };
                                  // Ensure sold never exceeds total
                                  if (nextInv[sz].sold > nextInv[sz].total) {
                                    nextInv[sz].sold = nextInv[sz].total;
                                  }
                                  const sums = sumSizeInventory(nextInv);
                                  return {
                                    ...v,
                                    sizeInventory: nextInv,
                                    totalQuantity: sums.totalQuantity,
                                    soldCount: sums.soldCount,
                                  };
                                }),
                              }));
                            };

                            return (
                              <div
                                key={sz}
                                className={`border p-2 ${
                                  szOut
                                    ? "border-red-200 bg-red-50/40"
                                    : "border-neutral-200 bg-[#fafafa]"
                                }`}
                              >
                                <div className="mb-1.5 flex items-center justify-between">
                                  <span className="text-[11px] font-bold text-black">
                                    {sz}
                                  </span>
                                  <span
                                    className={`text-[9px] font-bold uppercase ${
                                      szOut ? "text-red-600" : "text-emerald-700"
                                    }`}
                                  >
                                    {szOut ? "OUT" : `${szLeft} left`}
                                  </span>
                                </div>

                                <div className="space-y-1.5">
                                  <div>
                                    <label className="block text-[8px] tracking-[0.12em] text-neutral-500 uppercase">
                                      Total
                                    </label>
                                    <input
                                      type="number"
                                      min={0}
                                      value={bucket.total}
                                      onChange={(e) =>
                                        updateSizeField(
                                          "total",
                                          Number(e.target.value) || 0
                                        )
                                      }
                                      className="mt-0.5 w-full border border-neutral-300 bg-white px-1.5 py-1 text-xs text-black outline-none focus:border-black"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[8px] tracking-[0.12em] text-neutral-500 uppercase">
                                      Sold
                                    </label>
                                    <input
                                      type="number"
                                      min={0}
                                      max={bucket.total}
                                      value={bucket.sold}
                                      onChange={(e) =>
                                        updateSizeField(
                                          "sold",
                                          Number(e.target.value) || 0
                                        )
                                      }
                                      className="mt-0.5 w-full border border-neutral-300 bg-white px-1.5 py-1 text-xs text-black outline-none focus:border-black"
                                    />
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Swatch Texture Image & Ring Color */}
                      <div className="mt-4 border-t border-neutral-200 pt-4">
                        <label className="block text-[9px] font-semibold tracking-[0.16em] text-neutral-500 uppercase">
                          Circular Swatch Texture &amp; Ring Color
                        </label>
                        <div className="mt-2 flex items-center gap-2.5">
                          <span
                            className="h-9 w-9 shrink-0 overflow-hidden rounded-full"
                            style={{
                              border: `3px solid ${variant.ringColor || variant.hex}`,
                            }}
                          >
                            <img
                              src={variant.swatchImage}
                              alt={`${variant.label} swatch`}
                              className="h-full w-full object-cover"
                            />
                          </span>
                          <input
                            type="color"
                            title="Swatch ring color"
                            value={variant.ringColor || variant.hex}
                            onChange={(e) =>
                              updateProductDraft((p) => ({
                                ...p,
                                variants: p.variants.map((v) =>
                                  v.id === variant.id
                                    ? { ...v, ringColor: e.target.value }
                                    : v
                                ),
                              }))
                            }
                            className="h-8 w-8 shrink-0 cursor-pointer border border-neutral-300 bg-white p-0.5"
                          />
                          <input
                            type="text"
                            value={variant.swatchImage}
                            onChange={(e) =>
                              updateProductDraft((p) => ({
                                ...p,
                                variants: p.variants.map((v) =>
                                  v.id === variant.id
                                    ? { ...v, swatchImage: e.target.value }
                                    : v
                                ),
                              }))
                            }
                            placeholder="Swatch image URL or /images/..."
                            className="min-w-0 flex-1 border border-neutral-300 bg-neutral-50 px-2.5 py-1.5 text-[11px] text-neutral-700 outline-none focus:border-black focus:bg-white"
                          />
                          <label className="inline-flex cursor-pointer items-center gap-1.5 border border-neutral-300 bg-white px-3 py-1.5 text-[10px] font-semibold tracking-[0.14em] text-black uppercase transition hover:border-black hover:bg-neutral-50">
                            {uploadingSlot === `variant-${variant.id}-swatch` ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Upload className="h-3.5 w-3.5" />
                            )}
                            Upload
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file)
                                  handleUploadVariantSwatchImage(variant.id, file);
                                e.target.value = "";
                              }}
                            />
                          </label>
                        </div>
                      </div>

                      {/* 3 Secondary Detail Photos right below (hover to replace) */}
                      <div className="mt-4 border-t border-neutral-200 pt-4">
                        <p className="text-[9px] font-semibold tracking-[0.16em] text-neutral-500 uppercase">
                          3 Secondary Gallery Photos (Hover to Replace)
                        </p>
                        <div className="mt-2.5 grid grid-cols-3 gap-2.5">
                          {([0, 1, 2] as const).map((idx) => {
                            const detailSrc =
                              variant.detailImages?.[idx] ??
                              (idx === 0
                                ? product.siteImages.detailCollar
                                : idx === 1
                                ? product.siteImages.detailModelFemale
                                : product.siteImages.detailModelMale);
                            const detailSlotKey = `variant-${variant.id}-detail-${idx}`;
                            const isDetailUploading = uploadingSlot === detailSlotKey;

                            return (
                              <label
                                key={idx}
                                title={`Click to replace Photo ${idx + 1}`}
                                className="group relative aspect-[3/4] w-full cursor-pointer overflow-hidden border border-neutral-200 bg-neutral-100"
                              >
                                <img
                                  src={detailSrc}
                                  alt={`${variant.label} secondary ${idx + 1}`}
                                  className="h-full w-full object-cover transition group-hover:scale-105"
                                />
                                <span
                                  className={`absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/65 text-[9px] font-semibold tracking-[0.14em] text-white uppercase transition ${
                                    isDetailUploading
                                      ? "opacity-100"
                                      : "opacity-0 group-hover:opacity-100"
                                  }`}
                                >
                                  {isDetailUploading ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <>
                                      <Upload className="h-3.5 w-3.5" />
                                      Replace #{idx + 1}
                                    </>
                                  )}
                                </span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file)
                                      handleUploadVariantDetailImage(
                                        variant.id,
                                        idx,
                                        file
                                      );
                                    e.target.value = "";
                                  }}
                                />
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* ===================================================================
            TAB 2: VISUAL INLINE PAGE COPY EDITOR
        =================================================================== */}
        {activeTab === "copy" && (
          <PageCopyEditor
            product={product}
            onUpdateProduct={updateProductDraft}
          />
        )}

        {/* ===================================================================
            TAB 3: ALL SITE IMAGES (EDITORIAL & CAMERA CUTOUT)
        =================================================================== */}
        {activeTab === "images" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xs font-bold tracking-[0.2em] text-black uppercase">
                  ALL STOREFRONT PHOTOGRAPHY
                </h2>
                <p className="mt-1 text-xs text-neutral-500">
                  Upload any replacement photo to Firebase Storage or paste a direct image
                  URL, then click Save Changes.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateProductDraft((p) => ({
                    ...p,
                    siteImages: { ...DEFAULT_SITE_IMAGES },
                    cameraScreenBox: { ...DEFAULT_CAMERA_SCREEN_BOX },
                  }))
                }
                className="inline-flex items-center gap-1.5 border border-neutral-300 bg-white px-3.5 py-2 text-[10px] font-medium tracking-[0.16em] text-neutral-600 uppercase transition hover:border-black hover:text-black"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset All Defaults
              </button>
            </div>

            {/* Interactive Camera Frame & Manual Screen Cutout Editor */}
            <CameraCutoutEditor
              cameraImage={product.siteImages.cameraViewfinder}
              screenImage={product.siteImages.cameraScreenPhoto}
              box={product.cameraScreenBox}
              uploadingCamera={uploadingSlot === "cameraViewfinder"}
              uploadingScreen={uploadingSlot === "cameraScreenPhoto"}
              onChangeBox={(nextBox) =>
                updateProductDraft((p) => ({ ...p, cameraScreenBox: nextBox }))
              }
              onChangeCameraUrl={(url) =>
                updateProductDraft((p) => ({
                  ...p,
                  siteImages: { ...p.siteImages, cameraViewfinder: url },
                }))
              }
              onChangeScreenUrl={(url) =>
                updateProductDraft((p) => ({
                  ...p,
                  siteImages: { ...p.siteImages, cameraScreenPhoto: url },
                }))
              }
              onUploadCamera={(file) => handleUploadSiteImage("cameraViewfinder", file)}
              onUploadScreen={(file) => handleUploadSiteImage("cameraScreenPhoto", file)}
            />

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {SITE_IMAGE_SLOTS.map((slot) => {
                const currentUrl = product.siteImages[slot.key];
                const isUploading = uploadingSlot === slot.key;

                return (
                  <div
                    key={slot.key}
                    className="flex flex-col border border-neutral-200 bg-white p-4"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <div>
                        <p className="text-[9px] font-medium tracking-[0.18em] text-neutral-400 uppercase">
                          {slot.section}
                        </p>
                        <h3 className="mt-0.5 text-xs font-semibold text-black">
                          {slot.label}
                        </h3>
                      </div>
                      <button
                        type="button"
                        title="Reset to default image"
                        onClick={() =>
                          updateProductDraft((p) => ({
                            ...p,
                            siteImages: {
                              ...p.siteImages,
                              [slot.key]: DEFAULT_SITE_IMAGES[slot.key],
                            },
                          }))
                        }
                        className="rounded p-1 text-neutral-400 transition hover:bg-neutral-100 hover:text-black"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="relative mb-3 h-44 w-full overflow-hidden border border-neutral-100 bg-neutral-100">
                      <img
                        src={currentUrl}
                        alt={slot.label}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="mt-auto space-y-2">
                      {slot.key === "heroStudio" && (
                        <div className="flex items-center justify-between border border-neutral-200 bg-neutral-50 px-2.5 py-2">
                          <span className="text-[10px] font-semibold tracking-[0.12em] text-neutral-700 uppercase">
                            Top Black Bar
                          </span>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={product.showHeroBlackBar !== false}
                            onClick={() =>
                              updateProductDraft((p) => ({
                                ...p,
                                showHeroBlackBar: p.showHeroBlackBar === false,
                              }))
                            }
                            className="inline-flex items-center gap-2 text-[10px] font-semibold tracking-[0.12em] text-neutral-600 uppercase"
                          >
                            <span
                              className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                                product.showHeroBlackBar !== false
                                  ? "bg-black"
                                  : "bg-neutral-300"
                              }`}
                            >
                              <span
                                className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                                  product.showHeroBlackBar !== false
                                    ? "translate-x-3.5"
                                    : "translate-x-0.5"
                                }`}
                              />
                            </span>
                            <span className="w-6 text-left">
                              {product.showHeroBlackBar !== false ? "ON" : "OFF"}
                            </span>
                          </button>
                        </div>
                      )}
                      <input
                        type="text"
                        value={currentUrl}
                        onChange={(e) =>
                          updateProductDraft((p) => ({
                            ...p,
                            siteImages: {
                              ...p.siteImages,
                              [slot.key]: e.target.value,
                            },
                          }))
                        }
                        placeholder="Image URL..."
                        className="w-full border border-neutral-300 bg-neutral-50 px-2.5 py-1.5 text-[11px] text-neutral-700 outline-none focus:border-black focus:bg-white"
                      />

                      <label className="flex w-full cursor-pointer items-center justify-center gap-2 border border-neutral-300 bg-white py-2 text-[10px] font-semibold tracking-[0.16em] text-black uppercase transition hover:border-black hover:bg-neutral-50">
                        {isUploading ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Upload className="h-3.5 w-3.5" />
                        )}
                        {isUploading ? "Uploading..." : "Upload Replacement"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleUploadSiteImage(slot.key, file);
                            e.target.value = "";
                          }}
                        />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ===================================================================
            TAB 4: LIVE ORDERS, SERIALIZED NUMBERS & EASYPOST SHIPPING
        =================================================================== */}
        {activeTab === "orders" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xs font-bold tracking-[0.2em] text-black uppercase">
                SERIALIZED ORDERS &amp; EASYPOST FULFILLMENT ({orders.length})
              </h2>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-neutral-300 bg-white px-3.5 py-1.5 text-[10px] font-medium tracking-[0.12em] text-neutral-700 uppercase">
                <input
                  type="checkbox"
                  checked={easyPostTestMode}
                  onChange={(e) => setEasyPostTestMode(e.target.checked)}
                  className="accent-black"
                />
                EasyPost Test Mode
              </label>
            </div>

            {orders.length === 0 ? (
              <div className="border border-neutral-200 bg-white p-12 text-center text-xs text-neutral-500">
                No orders yet. When a customer acquires a piece through Stripe Checkout,
                their assigned garment number (e.g. #44 of 200) and EasyPost shipping
                controls will appear here live.
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => {
                  const orderRates = order.id ? ratesByOrder[order.id] : undefined;
                  const isBusy = busyOrderId === order.id;

                  return (
                    <div
                      key={order.id}
                      className="border border-neutral-200 bg-white p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <p className="text-sm font-semibold text-black">
                            {order.customerName || "Pending Customer"}{" "}
                            {order.customerEmail && (
                              <span className="font-normal text-neutral-500">
                                · {order.customerEmail}
                              </span>
                            )}
                          </p>
                          <p className="mt-1 text-xs text-neutral-600">
                            {order.shippingAddress || "Address collected via Stripe Checkout"}
                          </p>
                          <p className="mt-1 font-mono text-[10px] text-neutral-400">
                            {order.orderNumber || order.id} ·{" "}
                            {new Date(order.createdAt).toLocaleString()}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => printWorkOrder(order, product.name)}
                            className="inline-flex items-center gap-1.5 border border-neutral-300 bg-white px-3 py-1.5 text-[10px] font-semibold tracking-[0.12em] text-black uppercase transition hover:border-black hover:bg-neutral-50"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            Print Work Order
                          </button>
                          <span className="font-display text-sm font-bold text-black">
                            ${order.amountTotal ?? order.subtotal}USD
                          </span>
                          <select
                            value={order.status}
                            onChange={(e) =>
                              order.id &&
                              updateOrderStatus(
                                order.id,
                                e.target.value as OrderRecord["status"]
                              )
                            }
                            className="border border-neutral-300 bg-white px-3 py-1.5 text-[10px] font-semibold tracking-[0.14em] text-black uppercase outline-none focus:border-black"
                          >
                            <option value="pending">Pending</option>
                            <option value="paid">Paid</option>
                            <option value="fulfilled">Fulfilled</option>
                          </select>
                        </div>
                      </div>

                      {order.assignedPieces && order.assignedPieces.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-2 border-t border-neutral-200 pt-3">
                          {order.assignedPieces.map((p, idx) => (
                            <span
                              key={`${p.variantId}-${p.pieceNumber}-${idx}`}
                              className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-[10px] font-medium text-neutral-800"
                            >
                              <span className="font-mono font-bold text-emerald-700">
                                #{p.pieceNumber} of {p.totalForColor}
                              </span>
                              <span>{p.variantName}</span>
                              <span className="text-neutral-500">Size {p.size}</span>
                            </span>
                          ))}
                        </div>
                      )}

                      {/* EasyPost Shipping & Label Section */}
                      <div className="mt-4 border-t border-neutral-200 pt-3.5">
                        {order.trackingNumber ? (
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2.5 text-xs">
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold tracking-[0.1em] text-emerald-700 uppercase">
                                <Truck className="h-3 w-3" />
                                {order.trackingStatusLabel || "Label Created"}
                              </span>
                              <span className="font-semibold text-black">
                                {order.carrier} {order.service}
                              </span>
                              <span className="font-mono text-[11px] text-neutral-600">
                                {order.trackingNumber}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              {order.labelUrl && (
                                <a
                                  href={order.labelUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 border border-neutral-300 bg-white px-3 py-1.5 text-[10px] font-semibold tracking-[0.12em] text-black uppercase transition hover:border-black"
                                >
                                  <Printer className="h-3 w-3" />
                                  Print Label
                                </a>
                              )}
                              {order.trackingPublicUrl && (
                                <a
                                  href={order.trackingPublicUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 border border-neutral-300 bg-white px-3 py-1.5 text-[10px] font-medium tracking-[0.12em] text-neutral-700 uppercase transition hover:border-black hover:text-black"
                                >
                                  Track
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleRefreshTracking(order)}
                                className="inline-flex items-center gap-1.5 border border-neutral-300 bg-white px-3 py-1.5 text-[10px] font-medium tracking-[0.12em] text-neutral-700 uppercase transition hover:border-black hover:text-black disabled:opacity-50"
                              >
                                <RefreshCw
                                  className={`h-3 w-3 ${isBusy ? "animate-spin" : ""}`}
                                />
                                Refresh
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="text-[10px] text-neutral-600">
                                <span className="font-semibold tracking-[0.14em] text-neutral-500 uppercase">
                                  EASYPOST SHIPPING
                                </span>
                                {order.shippingTier && (
                                  <span className="ml-2 font-medium text-black">
                                    · Customer chose <strong>{order.shippingTier}</strong>
                                    {order.carrier && (
                                      <span className="text-neutral-500">
                                        {" "}
                                        (Cheapest quoted: {order.carrier} {order.service}
                                        {order.rateCost
                                          ? ` · $${order.rateCost.toFixed(2)}`
                                          : ""}
                                        )
                                      </span>
                                    )}
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleFetchRates(order)}
                                className="inline-flex items-center gap-1.5 border border-neutral-300 bg-white px-3.5 py-1.5 text-[10px] font-semibold tracking-[0.14em] text-black uppercase transition hover:border-black hover:bg-neutral-50 disabled:opacity-50"
                              >
                                {isBusy ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Truck className="h-3 w-3" />
                                )}
                                Get EasyPost Rates
                              </button>
                            </div>

                            {orderRates && orderRates.length > 0 && (
                              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {orderRates.slice(0, 6).map((rate) => (
                                  <div
                                    key={rate.id}
                                    className="flex items-center justify-between border border-neutral-200 bg-[#fafafa] px-3 py-2 text-xs"
                                  >
                                    <div>
                                      <p className="font-semibold text-black">
                                        {rate.carrier} · {rate.service}
                                      </p>
                                      <p className="text-[10px] text-neutral-500">
                                        {rate.deliveryDays
                                          ? `Est. ${rate.deliveryDays} day(s)`
                                          : "Standard transit"}
                                      </p>
                                    </div>
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() =>
                                        order.id &&
                                        handleBuyLabel(order.id, rate.shipmentId, rate.id)
                                      }
                                      className="rounded-full bg-[#1c1c1c] px-3.5 py-1 text-[10px] font-semibold tracking-[0.1em] text-white uppercase hover:bg-black disabled:opacity-50"
                                    >
                                      Buy · ${rate.rate.toFixed(2)}
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ===================================================================
            TAB 4: FILM ARCHIVE MODERATION
        =================================================================== */}
        {activeTab === "archive" && (
          <div className="space-y-4">
            <h2 className="font-display text-xs font-bold tracking-[0.2em] text-black uppercase">
              COMMUNITY FILM ARCHIVE ({archive.length})
            </h2>

            {archive.length === 0 ? (
              <div className="border border-neutral-200 bg-white p-12 text-center text-xs text-neutral-500">
                No customer portrait submissions yet. Approved portraits appear in the
                &ldquo;300 PIECES. 300 PERSPECTIVES.&rdquo; section.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {archive.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex flex-col border border-neutral-200 bg-white p-4"
                  >
                    <div className="aspect-[3/4] overflow-hidden bg-neutral-100">
                      <img
                        src={entry.image}
                        alt={entry.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-black uppercase">
                          {entry.pieceNumber} · {entry.name}
                        </p>
                        <p className="text-[11px] text-neutral-500">{entry.location}</p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[9px] font-semibold tracking-[0.14em] uppercase ${
                          entry.status === "approved"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {entry.status}
                      </span>
                    </div>
                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateArchiveStatus(
                            entry.id,
                            entry.status === "approved" ? "pending" : "approved"
                          )
                        }
                        className="flex-1 border border-neutral-300 bg-white py-1.5 text-[10px] font-semibold tracking-[0.14em] text-black uppercase transition hover:border-black hover:bg-neutral-50"
                      >
                        {entry.status === "approved" ? "Unpublish" : "Approve"}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteArchiveEntry(entry.id)}
                        className="border border-neutral-200 px-3 py-1.5 text-neutral-400 transition hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                        aria-label="Delete submission"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ===================================================================
            TAB 5: CASTING CALL LOTTERY SELECTION
        =================================================================== */}
        {activeTab === "casting" && (
          <CastingAdminPanel
            applicants={castingApplicants}
            onToast={showToast}
          />
        )}
      </main>
    </div>
  );
}
