import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Check,
  Image as ImageIcon,
  Layers,
  Loader2,
  LogIn,
  LogOut,
  Minus,
  Package,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  Camera,
} from "lucide-react";
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { auth, firebaseConfig } from "../lib/firebase";
import {
  deleteArchiveEntry,
  savePrimaryProduct,
  subscribeToAllArchive,
  subscribeToOrders,
  subscribeToPrimaryProduct,
  updateArchiveStatus,
  updateOrderStatus,
  uploadStoreImage,
} from "../lib/storeService";
import { DEFAULT_PRODUCT, DEFAULT_SITE_IMAGES } from "../data/defaultStore";
import {
  ArchiveEntry,
  OrderRecord,
  Product,
  SiteImages,
} from "../types/store";

type AdminTab = "inventory" | "images" | "orders" | "archive";

const SITE_IMAGE_SLOTS: Array<{
  key: keyof SiteImages;
  label: string;
  section: string;
  aspect: string;
}> = [
  { key: "heroStudio", label: "Hero Concrete Studio", section: "01 · Hero", aspect: "aspect-[16/9]" },
  { key: "detailCollar", label: "Detail 1 — Macro Collar", section: "02 · Detail Strip", aspect: "aspect-[3/4]" },
  { key: "detailModelFemale", label: "Detail 2 — Studio Portrait", section: "02 · Detail Strip", aspect: "aspect-[3/4]" },
  { key: "detailModelMale", label: "Detail 3 — Back Drape", section: "02 · Detail Strip", aspect: "aspect-[3/4]" },
  { key: "cottonFieldBw", label: "B&W Cotton Bales & Truck", section: "03 · Origin", aspect: "aspect-[16/9]" },
  { key: "mineralDyes", label: "5 Mineral Pigment Piles", section: "04 · Pigments", aspect: "aspect-[4/3]" },
  { key: "atelierReverse", label: "Deconstructed Atelier Flat-Lay", section: "05 · Construction", aspect: "aspect-[16/9]" },
  { key: "cameraViewfinder", label: "Hasselblad Viewfinder Camera", section: "06 · Film Feature", aspect: "aspect-[3/4]" },
  { key: "lookbook1", label: "Lookbook Portrait #1", section: "07 · Community", aspect: "aspect-[3/4]" },
  { key: "lookbook2", label: "Lookbook Portrait #2", section: "07 · Community", aspect: "aspect-[3/4]" },
  { key: "lookbook3", label: "Lookbook Portrait #3", section: "07 · Community", aspect: "aspect-[3/4]" },
];

export function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<AdminTab>("inventory");
  const [user, setUser] = useState<User | null>(null);
  const [product, setProduct] = useState<Product>(DEFAULT_PRODUCT);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [archive, setArchive] = useState<ArchiveEntry[]>([]);
  const [hasUnsaved, setHasUnsaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, setUser);
    const unsubProduct = subscribeToPrimaryProduct((live) => {
      setProduct((prev) => (hasUnsaved ? prev : live));
    });
    const unsubOrders = subscribeToOrders(setOrders);
    const unsubArchive = subscribeToAllArchive(setArchive);
    return () => {
      unsubAuth();
      unsubProduct();
      unsubOrders();
      unsubArchive();
    };
  }, [hasUnsaved]);

  const showToast = (type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const handleGoogleSignIn = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      showToast("ok", "Signed in with Team Dashboard Firebase account.");
    } catch (err) {
      showToast(
        "err",
        err instanceof Error ? err.message : "Could not sign in with Google."
      );
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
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
      showToast("ok", "Colorway image uploaded. Click Save Changes to publish.");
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

  const totalDropPieces = product.variants.reduce((sum, v) => sum + v.totalQuantity, 0);
  const totalSold = product.variants.reduce((sum, v) => sum + v.soldCount, 0);
  const totalRemaining = Math.max(0, totalDropPieces - totalSold);

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-neutral-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-neutral-800 bg-[#0a0a0a]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-4">
            <div>
              <p className="font-display text-xs font-bold tracking-[0.24em] text-white uppercase">
                DIRTY ORGANICS · ADMIN
              </p>
              <p className="mt-0.5 text-[10px] tracking-[0.14em] text-neutral-500 uppercase">
                FIREBASE · {firebaseConfig.projectId}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {user ? (
              <div className="flex items-center gap-2.5 rounded-full border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-[11px] text-neutral-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                <span className="max-w-[160px] truncate">{user.email}</span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="text-neutral-500 transition hover:text-white"
                  title="Sign out"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="inline-flex items-center gap-1.5 rounded-full border border-neutral-700 px-3.5 py-1.5 text-[10px] font-medium tracking-[0.14em] text-neutral-200 uppercase transition hover:border-white hover:text-white"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign In
              </button>
            )}

            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-800 px-4 py-2 text-[10px] font-medium tracking-[0.16em] text-neutral-300 uppercase transition hover:border-neutral-600 hover:text-white"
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
                  ? "bg-white text-black hover:bg-neutral-200"
                  : "bg-neutral-800 text-neutral-300 hover:bg-neutral-700 hover:text-white"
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
                    ? "border-white text-white"
                    : "border-transparent text-neutral-500 hover:text-neutral-300"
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
            className={`flex items-center gap-2 rounded-full px-5 py-3 text-xs font-medium shadow-xl ${
              toast.type === "ok"
                ? "bg-white text-black"
                : "border border-red-500/40 bg-red-950 text-red-200"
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
              <div className="border border-neutral-800 bg-neutral-950 p-5">
                <p className="text-[10px] tracking-[0.2em] text-neutral-500 uppercase">
                  TOTAL DROP ALLOCATION
                </p>
                <p className="font-display mt-2 text-2xl font-bold text-white">
                  {totalDropPieces} Pieces
                </p>
              </div>
              <div className="border border-neutral-800 bg-neutral-950 p-5">
                <p className="text-[10px] tracking-[0.2em] text-neutral-500 uppercase">
                  CLAIMED / NUMBERED
                </p>
                <p className="font-display mt-2 text-2xl font-bold text-white">
                  {totalSold} Claimed
                </p>
              </div>
              <div className="border border-neutral-800 bg-neutral-950 p-5">
                <p className="text-[10px] tracking-[0.2em] text-neutral-500 uppercase">
                  REMAINING AVAILABLE
                </p>
                <p className="font-display mt-2 text-2xl font-bold text-emerald-400">
                  {totalRemaining} Left
                </p>
              </div>
            </div>

            {/* Global Product Fields */}
            <section className="border border-neutral-800 bg-neutral-950 p-6">
              <h2 className="font-display text-xs font-bold tracking-[0.2em] text-white uppercase">
                PRODUCT SETTINGS
              </h2>
              <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
                <div>
                  <label className="block text-[10px] tracking-[0.16em] text-neutral-400 uppercase">
                    Product Name
                  </label>
                  <input
                    type="text"
                    value={product.name}
                    onChange={(e) =>
                      updateProductDraft((p) => ({ ...p, name: e.target.value }))
                    }
                    className="mt-2 w-full border border-neutral-800 bg-black px-3 py-2 text-sm text-white outline-none focus:border-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] tracking-[0.16em] text-neutral-400 uppercase">
                    Drop Eyebrow
                  </label>
                  <input
                    type="text"
                    value={product.eyebrow}
                    onChange={(e) =>
                      updateProductDraft((p) => ({ ...p, eyebrow: e.target.value }))
                    }
                    className="mt-2 w-full border border-neutral-800 bg-black px-3 py-2 text-sm text-white outline-none focus:border-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] tracking-[0.16em] text-neutral-400 uppercase">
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
                    className="mt-2 w-full border border-neutral-800 bg-black px-3 py-2 text-sm text-white outline-none focus:border-white"
                  />
                </div>
              </div>
            </section>

            {/* Per-Colorway Quantities, Live Piece Numbering & Flat-Lay Image */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xs font-bold tracking-[0.2em] text-white uppercase">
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
                      className="flex flex-col justify-between border border-neutral-800 bg-neutral-950 p-5"
                    >
                      <div className="flex items-start gap-4">
                        {/* Garment Flat-Lay Preview */}
                        <div className="h-24 w-24 shrink-0 overflow-hidden bg-white p-1.5">
                          <img
                            src={variant.image}
                            alt={variant.name}
                            className="h-full w-full object-contain"
                          />
                        </div>

                        <div className="min-w-0 flex-1 space-y-2.5">
                          <div className="flex items-center gap-2">
                            <span
                              className="h-4 w-4 shrink-0 rounded-full border border-white/20"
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
                              className="w-full border-b border-neutral-800 bg-transparent pb-0.5 text-xs font-semibold tracking-[0.1em] text-white uppercase outline-none focus:border-white"
                            />
                          </div>

                          {/* Live Numbering Status Pill */}
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] uppercase ${
                                isSoldOut
                                  ? "bg-red-500/15 text-red-300"
                                  : "bg-emerald-500/15 text-emerald-300"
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

                      {/* Quantity & Sold Controls */}
                      <div className="mt-5 grid grid-cols-2 gap-4 border-t border-neutral-800 pt-4">
                        <div>
                          <label className="block text-[9px] tracking-[0.18em] text-neutral-500 uppercase">
                            Total Pieces Available
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={variant.totalQuantity}
                            onChange={(e) => {
                              const val = Math.max(0, Number(e.target.value) || 0);
                              updateProductDraft((p) => ({
                                ...p,
                                variants: p.variants.map((v) =>
                                  v.id === variant.id
                                    ? {
                                        ...v,
                                        totalQuantity: val,
                                        soldCount: Math.min(v.soldCount, val),
                                      }
                                    : v
                                ),
                              }));
                            }}
                            className="mt-1.5 w-full border border-neutral-800 bg-black px-3 py-2 text-sm text-white outline-none focus:border-white"
                          />
                        </div>

                        <div>
                          <label className="block text-[9px] tracking-[0.18em] text-neutral-500 uppercase">
                            Claimed So Far
                          </label>
                          <div className="mt-1.5 flex items-center border border-neutral-800 bg-black">
                            <button
                              type="button"
                              onClick={() =>
                                updateProductDraft((p) => ({
                                  ...p,
                                  variants: p.variants.map((v) =>
                                    v.id === variant.id
                                      ? { ...v, soldCount: Math.max(0, v.soldCount - 1) }
                                      : v
                                  ),
                                }))
                              }
                              className="px-2.5 py-2 text-neutral-400 hover:text-white"
                              aria-label="Decrease claimed count"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <input
                              type="number"
                              min={0}
                              max={variant.totalQuantity}
                              value={variant.soldCount}
                              onChange={(e) => {
                                const val = Math.max(
                                  0,
                                  Math.min(
                                    variant.totalQuantity,
                                    Number(e.target.value) || 0
                                  )
                                );
                                updateProductDraft((p) => ({
                                  ...p,
                                  variants: p.variants.map((v) =>
                                    v.id === variant.id ? { ...v, soldCount: val } : v
                                  ),
                                }));
                              }}
                              className="w-full bg-transparent text-center text-sm text-white outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateProductDraft((p) => ({
                                  ...p,
                                  variants: p.variants.map((v) =>
                                    v.id === variant.id
                                      ? {
                                          ...v,
                                          soldCount: Math.min(
                                            v.totalQuantity,
                                            v.soldCount + 1
                                          ),
                                        }
                                      : v
                                  ),
                                }))
                              }
                              className="px-2.5 py-2 text-neutral-400 hover:text-white"
                              aria-label="Increase claimed count"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Image Upload / URL Override */}
                      <div className="mt-4 flex items-center gap-2 border-t border-neutral-800 pt-4">
                        <input
                          type="text"
                          value={variant.image}
                          onChange={(e) =>
                            updateProductDraft((p) => ({
                              ...p,
                              variants: p.variants.map((v) =>
                                v.id === variant.id ? { ...v, image: e.target.value } : v
                              ),
                            }))
                          }
                          placeholder="Image URL or /images/..."
                          className="min-w-0 flex-1 border border-neutral-800 bg-black px-2.5 py-1.5 text-[11px] text-neutral-300 outline-none focus:border-white"
                        />
                        <label className="inline-flex cursor-pointer items-center gap-1.5 border border-neutral-700 px-3 py-1.5 text-[10px] font-medium tracking-[0.14em] text-white uppercase transition hover:border-white">
                          {isUploading ? (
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
                              if (file) handleUploadVariantImage(variant.id, file);
                              e.target.value = "";
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* ===================================================================
            TAB 2: ALL SITE IMAGES (11 EDITORIAL & GALLERY SLOTS)
        =================================================================== */}
        {activeTab === "images" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xs font-bold tracking-[0.2em] text-white uppercase">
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
                  }))
                }
                className="inline-flex items-center gap-1.5 border border-neutral-800 px-3.5 py-2 text-[10px] font-medium tracking-[0.16em] text-neutral-400 uppercase transition hover:border-neutral-600 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset All Defaults
              </button>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {SITE_IMAGE_SLOTS.map((slot) => {
                const currentUrl = product.siteImages[slot.key];
                const isUploading = uploadingSlot === slot.key;

                return (
                  <div
                    key={slot.key}
                    className="flex flex-col border border-neutral-800 bg-neutral-950 p-4"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <div>
                        <p className="text-[9px] tracking-[0.18em] text-neutral-500 uppercase">
                          {slot.section}
                        </p>
                        <h3 className="mt-0.5 text-xs font-semibold text-white">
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
                        className="rounded p-1 text-neutral-500 transition hover:bg-neutral-800 hover:text-white"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="relative mb-3 h-44 w-full overflow-hidden bg-neutral-900">
                      <img
                        src={currentUrl}
                        alt={slot.label}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="mt-auto space-y-2">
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
                        className="w-full border border-neutral-800 bg-black px-2.5 py-1.5 text-[11px] text-neutral-300 outline-none focus:border-white"
                      />

                      <label className="flex w-full cursor-pointer items-center justify-center gap-2 border border-neutral-700 py-2 text-[10px] font-semibold tracking-[0.16em] text-white uppercase transition hover:border-white hover:bg-neutral-900">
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
            TAB 3: LIVE ORDERS & ASSIGNED PIECE NUMBERS
        =================================================================== */}
        {activeTab === "orders" && (
          <div className="space-y-4">
            <h2 className="font-display text-xs font-bold tracking-[0.2em] text-white uppercase">
              SERIALIZED ORDERS ({orders.length})
            </h2>

            {orders.length === 0 ? (
              <div className="border border-neutral-800 bg-neutral-950 p-12 text-center text-xs text-neutral-500">
                No orders yet. When a customer acquires a piece, their assigned garment
                number (e.g. #44 of 200) will appear here live.
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="border border-neutral-800 bg-neutral-950 p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {order.customerName}{" "}
                          <span className="font-normal text-neutral-400">
                            · {order.customerEmail}
                          </span>
                        </p>
                        <p className="mt-1 text-xs text-neutral-500">
                          {order.shippingAddress}
                        </p>
                        <p className="mt-1 font-mono text-[10px] text-neutral-600">
                          {order.id} · {new Date(order.createdAt).toLocaleString()}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="font-display text-sm font-bold text-white">
                          ${order.subtotal}USD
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
                          className="border border-neutral-700 bg-black px-3 py-1.5 text-[10px] font-semibold tracking-[0.14em] text-white uppercase outline-none"
                        >
                          <option value="pending">Pending</option>
                          <option value="paid">Paid</option>
                          <option value="fulfilled">Fulfilled</option>
                        </select>
                      </div>
                    </div>

                    {order.assignedPieces && order.assignedPieces.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2 border-t border-neutral-800 pt-3">
                        {order.assignedPieces.map((p, idx) => (
                          <span
                            key={`${p.variantId}-${p.pieceNumber}-${idx}`}
                            className="inline-flex items-center gap-2 rounded-full border border-neutral-700 bg-black px-3 py-1 text-[10px] font-medium text-neutral-200"
                          >
                            <span className="font-mono font-bold text-emerald-400">
                              #{p.pieceNumber} of {p.totalForColor}
                            </span>
                            <span>{p.variantName}</span>
                            <span className="text-neutral-500">Size {p.size}</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ===================================================================
            TAB 4: FILM ARCHIVE MODERATION
        =================================================================== */}
        {activeTab === "archive" && (
          <div className="space-y-4">
            <h2 className="font-display text-xs font-bold tracking-[0.2em] text-white uppercase">
              COMMUNITY FILM ARCHIVE ({archive.length})
            </h2>

            {archive.length === 0 ? (
              <div className="border border-neutral-800 bg-neutral-950 p-12 text-center text-xs text-neutral-500">
                No customer portrait submissions yet. Approved portraits appear in the
                &ldquo;300 PIECES. 300 PERSPECTIVES.&rdquo; section.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {archive.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex flex-col border border-neutral-800 bg-neutral-950 p-4"
                  >
                    <div className="aspect-[3/4] overflow-hidden bg-neutral-900">
                      <img
                        src={entry.image}
                        alt={entry.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-white uppercase">
                          {entry.pieceNumber} · {entry.name}
                        </p>
                        <p className="text-[11px] text-neutral-500">{entry.location}</p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[9px] font-semibold tracking-[0.14em] uppercase ${
                          entry.status === "approved"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-amber-500/15 text-amber-300"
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
                        className="flex-1 border border-neutral-700 py-1.5 text-[10px] font-semibold tracking-[0.14em] text-white uppercase transition hover:border-white"
                      >
                        {entry.status === "approved" ? "Unpublish" : "Approve"}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteArchiveEntry(entry.id)}
                        className="border border-neutral-800 px-3 py-1.5 text-neutral-500 transition hover:border-red-500/40 hover:text-red-400"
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
      </main>
    </div>
  );
}
