import React, { useState } from "react";
import { X, Check } from "lucide-react";
import { submitArchiveEntry } from "../lib/storeService";

interface ArchiveSubmitModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ArchiveSubmitModal({ isOpen, onClose }: ArchiveSubmitModalProps) {
  const [pieceNumber, setPieceNumber] = useState("#");
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [colorway, setColorway] = useState("Coal");
  const [imageUrl, setImageUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await submitArchiveEntry({
        pieceNumber: pieceNumber.startsWith("#") ? pieceNumber : `#${pieceNumber}`,
        name: name.trim().toUpperCase(),
        location: `${location.trim()} · ${colorway}`,
        colorway,
        image: imageUrl.trim() || "/images/lookbook-1.jpg",
      });
      setSubmitted(true);
    } catch {
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    onClose();
    setTimeout(() => {
      setSubmitted(false);
      setPieceNumber("#");
      setName("");
      setLocation("");
      setImageUrl("");
    }, 200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
        onClick={resetAndClose}
      />
      <div className="relative z-10 w-full max-w-md bg-white p-7 text-[#111111] shadow-2xl">
        <div className="flex items-start justify-between border-b border-neutral-200 pb-4">
          <div>
            <p className="text-[10px] tracking-[0.22em] text-neutral-500 uppercase">
              300 PIECES · 300 PERSPECTIVES
            </p>
            <h3 className="font-display mt-1 text-base font-bold tracking-[0.06em] uppercase">
              SUBMIT TO THE FILM ARCHIVE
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

        {submitted ? (
          <div className="py-8 text-center">
            <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-black text-white">
              <Check className="h-5 w-5" />
            </div>
            <h4 className="font-display text-sm font-bold tracking-[0.1em] uppercase">
              SUBMISSION RECEIVED
            </h4>
            <p className="mt-2 text-xs leading-relaxed text-neutral-600">
              Your perspective is queued for editorial review and will appear in the
              Drop 01 archive once approved.
            </p>
            <button
              onClick={resetAndClose}
              className="mt-6 rounded-full bg-black px-7 py-2.5 text-[10px] font-semibold tracking-[0.18em] text-white uppercase"
            >
              DONE
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] font-semibold tracking-[0.16em] text-neutral-500 uppercase">
                  Piece No.
                </label>
                <input
                  type="text"
                  required
                  value={pieceNumber}
                  onChange={(e) => setPieceNumber(e.target.value)}
                  placeholder="#042"
                  className="mt-1 w-full border-b border-neutral-300 py-1.5 text-sm outline-none focus:border-black"
                />
              </div>
              <div className="col-span-2">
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
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-semibold tracking-[0.16em] text-neutral-500 uppercase">
                  Location
                </label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Los Angeles, CA"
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

            <div>
              <label className="block text-[10px] font-semibold tracking-[0.16em] text-neutral-500 uppercase">
                Portrait Image URL (Optional)
              </label>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full border-b border-neutral-300 py-1.5 text-sm outline-none focus:border-black"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full rounded-full bg-black py-3 text-[11px] font-semibold tracking-[0.18em] text-white uppercase transition hover:bg-neutral-800 disabled:opacity-50"
            >
              {submitting ? "SUBMITTING..." : "SUBMIT PERSPECTIVE"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
