import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Camera,
  Check,
  ExternalLink,
  Loader2,
  LogOut,
  Package,
  Shield,
  Smartphone,
  Truck,
  Upload,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  submitArchiveEntry,
  subscribeToCustomerArchive,
  subscribeToCustomerOrders,
  uploadArchivePhoto,
} from "../lib/storeService";
import { ArchiveEntry, OrderRecord } from "../types/store";

export function AccountPage() {
  const {
    user,
    profile,
    isAdmin,
    loading,
    openAuthModal,
    signOut,
    updateCustomerProfile,
  } = useAuth();

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [myArchive, setMyArchive] = useState<ArchiveEntry[]>([]);

  // Profile fields
  const [displayName, setDisplayName] = useState("");
  const [handle, setHandle] = useState("");
  const [city, setCity] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  // Dirty Archive upload form
  const [pieceNumber, setPieceNumber] = useState("");
  const [colorway, setColorway] = useState("Coal");
  const [location, setLocation] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>("");
  const [uploadingArchive, setUploadingArchive] = useState(false);
  const [archiveNotice, setArchiveNotice] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // iOS App waitlist
  const [joiningWaitlist, setJoiningWaitlist] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.name || "");
      setHandle(profile.handle || "");
      setCity(profile.city || "");
      if (profile.city && !location) setLocation(profile.city);
    }
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    const unsubOrders = subscribeToCustomerOrders(user.uid, user.email, setOrders);
    const unsubArchive = subscribeToCustomerArchive(user.uid, setMyArchive);
    return () => {
      unsubOrders();
      unsubArchive();
    };
  }, [user]);

  // All serialized pieces owned by this customer across their paid/fulfilled orders
  const ownedPieces = orders.flatMap((o) => o.assignedPieces || []);

  useEffect(() => {
    if (!pieceNumber && ownedPieces.length > 0) {
      const first = ownedPieces[0];
      setPieceNumber(`NO. ${String(first.pieceNumber).padStart(3, "0")} / ${first.totalForColor}`);
      setColorway(first.variantName.replace("MINERAL INFUSED ", ""));
    }
  }, [ownedPieces.length]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateCustomerProfile({
        name: displayName.trim(),
        handle: handle.trim().replace(/^@/, ""),
        city: city.trim(),
      });
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 2500);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSelectPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleUploadArchive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!photoFile) {
      setArchiveNotice({ type: "err", text: "Please select a photo to upload." });
      return;
    }
    setUploadingArchive(true);
    setArchiveNotice(null);
    try {
      const imageUrl = await uploadArchivePhoto(user.uid, photoFile);
      const formattedPiece = pieceNumber.trim() || "NO. 001 / 200";
      const cleanCity = (location.trim() || city.trim() || "WORLDWIDE").toUpperCase();
      const cleanColor = colorway.trim().toUpperCase();

      await submitArchiveEntry({
        userId: user.uid,
        userEmail: user.email || "",
        handle: handle.trim() ? `@${handle.trim().replace(/^@/, "")}` : "",
        pieceNumber: formattedPiece.toUpperCase(),
        name: (displayName.trim() || user.displayName || "").toUpperCase(),
        location: `${cleanColor} - ${cleanCity}`,
        colorway: cleanColor,
        image: imageUrl,
      });

      setPhotoFile(null);
      setPhotoPreview("");
      setArchiveNotice({
        type: "ok",
        text: "Uploaded to The Dirty Archive! Once approved, your portrait goes live.",
      });
    } catch (err) {
      setArchiveNotice({
        type: "err",
        text:
          err instanceof Error
            ? `Upload failed: ${err.message}`
            : "Could not upload photo. Check Firebase Storage rules.",
      });
    } finally {
      setUploadingArchive(false);
    }
  };

  const handleJoinIosWaitlist = async () => {
    setJoiningWaitlist(true);
    try {
      await updateCustomerProfile({ iosWaitlist: true });
    } finally {
      setJoiningWaitlist(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fafafa]">
        <Loader2 className="h-5 w-5 animate-spin text-black" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#fafafa] px-6 text-center text-[#111111]">
        <p className="text-[10px] font-semibold tracking-[0.24em] text-neutral-500 uppercase">
          DIRTY ORGANICS · MEMBER PROFILE
        </p>
        <h1 className="font-display mt-2 text-2xl font-extrabold tracking-tight uppercase">
          SIGN IN TO YOUR ARCHIVE
        </h1>
        <p className="mt-3 max-w-sm text-xs leading-relaxed text-neutral-600">
          View your serialized pieces, track EasyPost deliveries, upload your photo to The
          Dirty Archive, and claim early access to The Dirty Lens iOS app.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={openAuthModal}
            className="rounded-full bg-[#1c1c1c] px-8 py-3 text-[10.5px] font-semibold tracking-[0.18em] text-white uppercase transition hover:bg-black"
          >
            SIGN IN / CREATE PROFILE
          </button>
          <Link
            to="/"
            className="rounded-full border border-neutral-300 bg-white px-7 py-3 text-[10.5px] font-semibold tracking-[0.18em] text-black uppercase transition hover:border-black"
          >
            BACK TO STORE
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fafafa] text-[#111111]">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-neutral-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.22em] text-black uppercase"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            DIRTY ORGANICS
          </Link>

          <div className="flex items-center gap-3">
            {isAdmin && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 rounded-full border border-neutral-300 bg-white px-3.5 py-1.5 text-[10px] font-semibold tracking-[0.14em] text-black uppercase transition hover:border-black"
              >
                <Shield className="h-3 w-3" />
                Admin
              </Link>
            )}
            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-300 bg-white px-3.5 py-1.5 text-[10px] font-medium tracking-[0.14em] text-neutral-600 uppercase transition hover:border-black hover:text-black"
            >
              <LogOut className="h-3 w-3" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-6 py-10">
        {/* Profile Header + iOS App Promo Banner */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Customer Profile Card */}
          <form
            onSubmit={handleSaveProfile}
            className="border border-neutral-200 bg-white p-6 lg:col-span-7"
          >
            <p className="text-[9.5px] font-semibold tracking-[0.2em] text-neutral-400 uppercase">
              MEMBER PROFILE
            </p>
            <h1 className="font-display mt-1 text-xl font-extrabold tracking-tight uppercase">
              {profile?.name || user.email}
            </h1>
            <p className="text-xs text-neutral-500">{user.email}</p>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-[9.5px] font-semibold tracking-[0.14em] text-neutral-500 uppercase">
                  Name
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="mt-1 w-full border border-neutral-300 bg-white px-2.5 py-1.5 text-xs text-black outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="block text-[9.5px] font-semibold tracking-[0.14em] text-neutral-500 uppercase">
                  Social Handle
                </label>
                <input
                  type="text"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  placeholder="@yourhandle"
                  className="mt-1 w-full border border-neutral-300 bg-white px-2.5 py-1.5 text-xs text-black outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="block text-[9.5px] font-semibold tracking-[0.14em] text-neutral-500 uppercase">
                  City
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Los Angeles"
                  className="mt-1 w-full border border-neutral-300 bg-white px-2.5 py-1.5 text-xs text-black outline-none focus:border-black"
                />
              </div>
            </div>

            <div className="mt-4 flex items-center gap-3">
              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-full bg-[#1c1c1c] px-5 py-2 text-[10px] font-semibold tracking-[0.16em] text-white uppercase transition hover:bg-black disabled:opacity-50"
              >
                {savingProfile ? "Saving..." : "Save Profile"}
              </button>
              {profileSaved && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                  <Check className="h-3.5 w-3.5" />
                  Saved
                </span>
              )}
            </div>
          </form>

          {/* THE DIRTY LENS iOS App Promo Card */}
          <div className="flex flex-col justify-between bg-black p-6 text-white lg:col-span-5">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1 text-[9px] font-semibold tracking-[0.18em] text-neutral-300 uppercase">
                <Smartphone className="h-3 w-3" />
                iOS App · Coming Soon
              </div>
              <h2 className="font-display mt-3 text-lg font-extrabold tracking-[0.02em] uppercase">
                THE DIRTY LENS
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-neutral-400">
                Authentic socials, zero algorithms. Verify your serialized garment, shoot
                unfiltered medium-format frames in the wild, and connect directly with the
                other 199 owners.
              </p>
            </div>

            <div className="mt-6">
              {profile?.iosWaitlist ? (
                <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-[10px] font-semibold tracking-[0.14em] text-emerald-300 uppercase">
                  <Check className="h-3.5 w-3.5" />
                  On the iOS Early Access List
                </div>
              ) : (
                <button
                  type="button"
                  disabled={joiningWaitlist}
                  onClick={handleJoinIosWaitlist}
                  className="w-full rounded-full bg-white py-2.5 text-[10px] font-bold tracking-[0.16em] text-black uppercase transition hover:bg-neutral-200 disabled:opacity-50"
                >
                  {joiningWaitlist ? "JOINING..." : "CLAIM iOS EARLY ACCESS"}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ===================================================================
            MY ORDERS & SERIALIZED PIECES
        =================================================================== */}
        <section className="border border-neutral-200 bg-white p-6">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 text-black" />
            <h2 className="font-display text-xs font-bold tracking-[0.2em] text-black uppercase">
              MY ORDERS &amp; SERIALIZED PIECES ({orders.length})
            </h2>
          </div>

          {orders.length === 0 ? (
            <div className="mt-5 border border-dashed border-neutral-200 py-10 text-center">
              <p className="text-xs text-neutral-500">
                No orders linked to <span className="font-semibold text-black">{user.email}</span> yet.
              </p>
              <Link
                to="/#shop"
                className="mt-4 inline-block rounded-full bg-[#1c1c1c] px-6 py-2 text-[10px] font-semibold tracking-[0.16em] text-white uppercase hover:bg-black"
              >
                ACQUIRE YOUR PIECE
              </Link>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="border border-neutral-200 bg-[#fafafa] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs font-bold text-black">
                        {order.orderNumber || order.id?.slice(0, 10).toUpperCase()}
                      </p>
                      <p className="text-[11px] text-neutral-500">
                        {new Date(order.createdAt).toLocaleDateString()} · $
                        {order.amountTotal ?? order.subtotal}USD
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-[9.5px] font-bold tracking-[0.14em] uppercase ${
                        order.status === "fulfilled"
                          ? "bg-emerald-50 text-emerald-700"
                          : order.status === "paid"
                          ? "bg-black text-white"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>

                  {/* Assigned Serialized Pieces */}
                  {order.assignedPieces && order.assignedPieces.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {order.assignedPieces.map((p, idx) => (
                        <span
                          key={`${p.variantId}-${p.pieceNumber}-${idx}`}
                          className="inline-flex items-center gap-2 rounded-full border border-neutral-300 bg-white px-3 py-1 text-[10px] font-semibold text-black"
                        >
                          <span className="font-mono text-emerald-700">
                            NO. {String(p.pieceNumber).padStart(3, "0")} / {p.totalForColor}
                          </span>
                          <span>{p.variantName}</span>
                          <span className="text-neutral-500">Size {p.size}</span>
                        </span>
                      ))}
                    </div>
                  )}

                  {/* EasyPost Tracking if Shipped */}
                  {order.trackingNumber && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200 pt-3 text-xs">
                      <span className="inline-flex items-center gap-1.5 text-neutral-700">
                        <Truck className="h-3.5 w-3.5 text-black" />
                        <strong>{order.carrier}</strong> · {order.trackingStatusLabel || "Shipped"} ·{" "}
                        <span className="font-mono text-[11px]">{order.trackingNumber}</span>
                      </span>
                      {order.trackingPublicUrl && (
                        <a
                          href={order.trackingPublicUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[10px] font-semibold tracking-[0.12em] text-black uppercase underline"
                        >
                          Track Package
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ===================================================================
            UPLOAD TO THE DIRTY ARCHIVE (AUTHENTIC SOCIALS)
        =================================================================== */}
        <section className="border border-neutral-200 bg-white p-6">
          <div className="flex items-center gap-2">
            <Camera className="h-4 w-4 text-black" />
            <h2 className="font-display text-xs font-bold tracking-[0.2em] text-black uppercase">
              UPLOAD TO THE DIRTY ARCHIVE
            </h2>
          </div>
          <p className="mt-1.5 text-xs text-neutral-500">
            Share an unfiltered shot wearing your piece in the wild. Approved portraits
            appear in the public 200 Pieces. 200 Perspectives. lookbook and sync to your
            upcoming Dirty Lens iOS profile.
          </p>

          <form
            onSubmit={handleUploadArchive}
            className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-12"
          >
            {/* Photo Drop/Picker */}
            <div className="md:col-span-5">
              <label className="flex aspect-[3/4] w-full cursor-pointer flex-col items-center justify-center overflow-hidden border border-dashed border-neutral-300 bg-[#fafafa] transition hover:border-black">
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt="Preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="px-6 text-center">
                    <Upload className="mx-auto h-6 w-6 text-neutral-400" />
                    <p className="mt-2.5 text-[10.5px] font-semibold tracking-[0.14em] text-black uppercase">
                      SELECT PORTRAIT PHOTO
                    </p>
                    <p className="mt-1 text-[10px] text-neutral-500">
                      JPG, PNG, or HEIC · Portrait 3:4 recommended
                    </p>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleSelectPhoto}
                />
              </label>
            </div>

            {/* Metadata Fields */}
            <div className="flex flex-col justify-between space-y-4 md:col-span-7">
              <div className="space-y-4">
                {ownedPieces.length > 0 && (
                  <div>
                    <p className="text-[9.5px] font-semibold tracking-[0.14em] text-neutral-500 uppercase">
                      Quick-Fill From Your Owned Pieces
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {ownedPieces.map((p, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => {
                            setPieceNumber(
                              `NO. ${String(p.pieceNumber).padStart(3, "0")} / ${
                                p.totalForColor
                              }`
                            );
                            setColorway(p.variantName.replace("MINERAL INFUSED ", ""));
                          }}
                          className="rounded-full border border-neutral-300 bg-white px-3 py-1 text-[10px] font-semibold text-black hover:border-black"
                        >
                          NO. {String(p.pieceNumber).padStart(3, "0")} · {p.variantName}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-[9.5px] font-semibold tracking-[0.14em] text-neutral-500 uppercase">
                      Garment Number
                    </label>
                    <input
                      type="text"
                      required
                      value={pieceNumber}
                      onChange={(e) => setPieceNumber(e.target.value)}
                      placeholder="NO. 044 / 200"
                      className="mt-1.5 w-full border border-neutral-300 bg-white px-3 py-2 text-xs text-black outline-none focus:border-black"
                    />
                  </div>
                  <div>
                    <label className="block text-[9.5px] font-semibold tracking-[0.14em] text-neutral-500 uppercase">
                      Colorway
                    </label>
                    <select
                      value={colorway}
                      onChange={(e) => setColorway(e.target.value)}
                      className="mt-1.5 w-full border border-neutral-300 bg-white px-3 py-2 text-xs text-black outline-none focus:border-black"
                    >
                      <option value="Coal">Coal</option>
                      <option value="Bone">Bone</option>
                      <option value="Atlantic">Atlantic</option>
                      <option value="Light Smoke">Light Smoke</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[9.5px] font-semibold tracking-[0.14em] text-neutral-500 uppercase">
                    Location (Shot In)
                  </label>
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="REYKJAVIK / NEW YORK / LOS ANGELES"
                    className="mt-1.5 w-full border border-neutral-300 bg-white px-3 py-2 text-xs text-black outline-none focus:border-black"
                  />
                </div>
              </div>

              <div>
                {archiveNotice && (
                  <p
                    className={`mb-3 text-xs font-medium ${
                      archiveNotice.type === "ok" ? "text-emerald-700" : "text-red-600"
                    }`}
                  >
                    {archiveNotice.text}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={uploadingArchive}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1c1c1c] py-3 text-[10.5px] font-semibold tracking-[0.18em] text-white uppercase transition hover:bg-black disabled:opacity-50"
                >
                  {uploadingArchive ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      UPLOADING TO ARCHIVE...
                    </>
                  ) : (
                    <>
                      <Upload className="h-3.5 w-3.5" />
                      SUBMIT TO THE DIRTY ARCHIVE
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>

          {/* Customer's Past Archive Uploads */}
          {myArchive.length > 0 && (
            <div className="mt-8 border-t border-neutral-200 pt-6">
              <p className="text-[10px] font-bold tracking-[0.18em] text-neutral-500 uppercase">
                YOUR ARCHIVE SUBMISSIONS ({myArchive.length})
              </p>
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                {myArchive.map((entry) => (
                  <div key={entry.id} className="border border-neutral-200 p-2">
                    <div className="aspect-[3/4] overflow-hidden bg-neutral-100">
                      <img
                        src={entry.image}
                        alt={entry.pieceNumber}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <p className="mt-2 text-[10px] font-bold text-black uppercase">
                      {entry.pieceNumber}
                    </p>
                    <p className="text-[9.5px] text-neutral-500 uppercase">
                      {entry.location}
                    </p>
                    <span
                      className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-[8.5px] font-semibold tracking-[0.12em] uppercase ${
                        entry.status === "approved"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {entry.status === "approved" ? "Published" : "Pending Review"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
