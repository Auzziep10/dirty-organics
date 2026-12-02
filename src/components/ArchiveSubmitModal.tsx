import React, { useState } from "react";
import { Link } from "react-router-dom";
import { X, Check, Upload, Loader2, Smartphone } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { submitArchiveEntry, uploadArchivePhoto } from "../lib/storeService";

interface ArchiveSubmitModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ArchiveSubmitModal({ isOpen, onClose }: ArchiveSubmitModalProps) {
  const { user, profile, openAuthModal } = useAuth();
  const [pieceNumber, setPieceNumber] = useState("NO. ");
  const [name, setName] = useState(profile?.name || "");
  const [location, setLocation] = useState(profile?.city || "");
  const [colorway, setColorway] = useState("Coal");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!photoFile) {
      setError("Please select a photo to upload.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const imageUrl = await uploadArchivePhoto(user.uid, photoFile);
      await submitArchiveEntry({
        userId: user.uid,
        userEmail: user.email || "",
        handle: profile?.handle ? `@${profile.handle}` : "",
        pieceNumber: pieceNumber.trim().toUpperCase(),
        name: name.trim().toUpperCase(),
        location: `${colorway.toUpperCase()} - ${location.trim().toUpperCase()}`,
        colorway: colorway.toUpperCase(),
        image: imageUrl,
      });
      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not upload photo to The Dirty Archive."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    onClose();
    setTimeout(() => {
      setSubmitted(false);
      setPieceNumber("NO. ");
      setPhotoFile(null);
      setPhotoPreview("");
      setError(null);
    }, 200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
        onClick={resetAndClose}
      />
      <div className="relative z-10 max-h-[90vh] w-full max-w-md overflow-y-auto bg-white p-7 text-[#111111] shadow-2xl">
        <div className="flex items-start justify-between border-b border-neutral-200 pb-4">
          <div>
            <p className="text-[10px] tracking-[0.22em] text-neutral-500 uppercase">
              200 PIECES · 200 PERSPECTIVES
            </p>
            <h3 className="font-display mt-1 text-base font-extrabold tracking-[0.04em] uppercase">
              THE DIRTY ARCHIVE
            </h3>
          </div>
          <button
            onClick={resetAndClose}
            aria-label="Close modal"
            className="rounded-full p-1.5 text-neutral-500 transition hover:bg-neutral-100 hover:text-black"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!user ? (
          <div className="py-6 text-center">
            <div className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-3 py-1 text-[9.5px] font-semibold tracking-[0.16em] text-black uppercase">
              <Smartphone className="h-3 w-3" />
              THE DIRTY LENS · iOS APP COMING SOON
            </div>
            <h4 className="font-display text-sm font-extrabold tracking-[0.06em] uppercase">
              SIGN IN TO UPLOAD YOUR PERSPECTIVE
            </h4>
            <p className="mt-2 text-xs leading-relaxed text-neutral-600">
              Create your Dirty Organics profile to view your serialized pieces, upload
              portraits directly to The Dirty Archive, and reserve early access to our
              authentic-socials iOS app.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                openAuthModal();
              }}
              className="mt-6 w-full rounded-full bg-[#1c1c1c] py-3 text-[10.5px] font-semibold tracking-[0.18em] text-white uppercase hover:bg-black"
            >
              SIGN IN / CREATE PROFILE
            </button>
          </div>
        ) : submitted ? (
          <div className="py-8 text-center">
            <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-black text-white">
              <Check className="h-5 w-5" />
            </div>
            <h4 className="font-display text-sm font-bold tracking-[0.1em] uppercase">
              SUBMISSION RECEIVED
            </h4>
            <p className="mt-2 text-xs leading-relaxed text-neutral-600">
              Your perspective is queued for editorial review and will appear in The Dirty
              Archive once approved.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link
                to="/account"
                onClick={resetAndClose}
                className="rounded-full bg-black px-6 py-2.5 text-[10px] font-semibold tracking-[0.16em] text-white uppercase"
              >
                VIEW IN PROFILE
              </Link>
              <button
                onClick={resetAndClose}
                className="rounded-full border border-neutral-300 px-6 py-2.5 text-[10px] font-semibold tracking-[0.16em] text-black uppercase"
              >
                DONE
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <label className="flex h-44 w-full cursor-pointer flex-col items-center justify-center overflow-hidden border border-dashed border-neutral-300 bg-[#fafafa] transition hover:border-black">
              {photoPreview ? (
                <img
                  src={photoPreview}
                  alt="Preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="text-center">
                  <Upload className="mx-auto h-5 w-5 text-neutral-400" />
                  <p className="mt-2 text-[10px] font-semibold tracking-[0.14em] text-black uppercase">
                    UPLOAD PORTRAIT PHOTO
                  </p>
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setPhotoFile(f);
                    setPhotoPreview(URL.createObjectURL(f));
                  }
                }}
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-semibold tracking-[0.16em] text-neutral-500 uppercase">
                  Piece No.
                </label>
                <input
                  type="text"
                  required
                  value={pieceNumber}
                  onChange={(e) => setPieceNumber(e.target.value)}
                  placeholder="NO. 044 / 200"
                  className="mt-1 w-full border-b border-neutral-300 py-1.5 text-sm outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold tracking-[0.16em] text-neutral-500 uppercase">
                  Colorway
                </label>
                <select
                  value={colorway}
                  onChange={(e) => setColorway(e.target.value)}
                  className="mt-1 w-full border-b border-neutral-300 bg-transparent py-1.5 text-sm outline-none focus:border-black"
                >
                  <option value="Coal">Coal</option>
                  <option value="Bone">Bone</option>
                  <option value="Atlantic">Atlantic</option>
                  <option value="Light Smoke">Light Smoke</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-semibold tracking-[0.16em] text-neutral-500 uppercase">
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Elena M."
                  className="mt-1 w-full border-b border-neutral-300 py-1.5 text-sm outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold tracking-[0.16em] text-neutral-500 uppercase">
                  City
                </label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Los Angeles"
                  className="mt-1 w-full border-b border-neutral-300 py-1.5 text-sm outline-none focus:border-black"
                />
              </div>
            </div>

            {error && <p className="text-xs font-medium text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#1c1c1c] py-3 text-[10.5px] font-semibold tracking-[0.18em] text-white uppercase transition hover:bg-black disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {submitting ? "UPLOADING..." : "SUBMIT TO THE DIRTY ARCHIVE"}
            </button>

            <p className="text-center text-[10px] text-neutral-500">
              Manage all your orders &amp; uploads in your{" "}
              <Link
                to="/account"
                onClick={resetAndClose}
                className="font-semibold text-black underline"
              >
                Member Profile
              </Link>
              .
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
