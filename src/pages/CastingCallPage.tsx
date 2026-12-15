import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Camera, ChevronRight, Loader2 } from "lucide-react";
import {
  extractInstagramUsername,
  isValidInstagramHandle,
  normalizeInstagramHandle,
  submitCastingApplication,
} from "../lib/castingService";

type CastingStep =
  | "consent"
  | "age"
  | "luxury"
  | "photo"
  | "insta"
  | "contact"
  | "done";

function isValidContact(raw: string): boolean {
  const v = raw.trim();
  if (!v) return false;
  const emailLike = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  const digits = v.replace(/\D/g, "");
  const phoneLike = digits.length >= 7 && digits.length <= 15 && !/[a-zA-Z]/.test(v);
  return emailLike || phoneLike;
}

/**
 * Blind-debossed geometric mark matching the minimalist casting mockups.
 * Intentionally unlabelled and non-interactive so talent have no link to
 * the Dirty Organics storefront.
 */
function DebossedEmblem() {
  return (
    <div
      className="flex flex-col items-center gap-[3.5px] select-none"
      aria-hidden="true"
    >
      {/* Top half-capsule matching brand logo proportions (190x195) */}
      <div
        className="h-[43.5px] w-[42.5px] rounded-b-full"
        style={{
          background: "linear-gradient(180deg, #E5E5E5 0%, #EFEFEF 100%)",
          boxShadow:
            "inset 0 2px 4px rgba(0, 0, 0, 0.16), inset 0 1px 1px rgba(0, 0, 0, 0.10), 0 1px 0 rgba(255, 255, 255, 0.65)",
        }}
      />
      {/* Bottom circle matching brand logo proportions (196x203) */}
      <div
        className="h-[45.5px] w-[44px] rounded-full"
        style={{
          background: "linear-gradient(180deg, #E5E5E5 0%, #EFEFEF 100%)",
          boxShadow:
            "inset 0 2px 4px rgba(0, 0, 0, 0.16), inset 0 1px 1px rgba(0, 0, 0, 0.10), 0 1px 0 rgba(255, 255, 255, 0.65)",
        }}
      />
    </div>
  );
}

export function CastingCallPage() {
  const [step, setStep] = useState<CastingStep>("consent");
  const [age, setAge] = useState("");
  const [lovesLuxuryFashion, setLovesLuxuryFashion] = useState<boolean | null>(
    null
  );
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [instagram, setInstagram] = useState("");
  const [contact, setContact] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const ageInputRef = useRef<HTMLInputElement | null>(null);
  const instaInputRef = useRef<HTMLInputElement | null>(null);
  const contactInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOpen(false);
    setCameraStarting(false);
  };

  // Keep browser tab neutral so talent don't see Dirty Organics branding
  useEffect(() => {
    const prevTitle = document.title;
    document.title = "LUXURY BRAND CASTING CALL";
    return () => {
      document.title = prevTitle;
    };
  }, []);

  // Auto-focus inputs when stepping into text screens; stop camera if leaving photo step
  useEffect(() => {
    if (step === "age") {
      ageInputRef.current?.focus();
    } else if (step === "insta") {
      instaInputRef.current?.focus();
    } else if (step === "contact") {
      contactInputRef.current?.focus();
    }
    if (step !== "photo") {
      stopCamera();
    }
  }, [step]);

  // Stop camera on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Attach active MediaStream once the <video> element mounts
  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraOpen]);

  // Revoke object URL on unmount or photo change
  useEffect(() => {
    return () => {
      if (photoPreview) {
        URL.revokeObjectURL(photoPreview);
      }
    };
  }, [photoPreview]);

  const handleOpenCamera = async () => {
    setError(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      fileInputRef.current?.click();
      return;
    }

    setCameraStarting(true);
    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1080 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (photoPreview) {
        URL.revokeObjectURL(photoPreview);
        setPhotoPreview(null);
        setPhotoFile(null);
      }
      setCameraOpen(true);
    } catch {
      setCameraStarting(false);
      // Graceful fallback to native camera/file picker if permission denied or no webcam
      fileInputRef.current?.click();
    } finally {
      setCameraStarting(false);
    }
  };

  const handleCaptureFrame = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Mirror horizontally to match the selfie viewfinder
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const captured = new File([blob], `casting-selfie-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        if (photoPreview) {
          URL.revokeObjectURL(photoPreview);
        }
        setPhotoFile(captured);
        setPhotoPreview(URL.createObjectURL(captured));
        stopCamera();
        setError(null);
      },
      "image/jpeg",
      0.9
    );
  };

  const handleConsent = () => {
    setError(null);
    setStep("age");
  };

  const handleAgeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number.parseInt(age.trim(), 10);
    if (!Number.isFinite(parsed) || parsed < 13 || parsed > 110) {
      setError("ENTER A VALID AGE");
      return;
    }
    setError(null);
    setStep("luxury");
  };

  const handleLuxuryChoice = (choice: boolean) => {
    setLovesLuxuryFashion(choice);
    setError(null);
    setStep("photo");
  };

  const handlePhotoSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (photoPreview) {
      URL.revokeObjectURL(photoPreview);
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    setError(null);
  };

  const handlePhotoContinue = () => {
    if (!photoFile) {
      setError("PLEASE SNAP OR UPLOAD A PHOTO");
      return;
    }
    setError(null);
    setStep("insta");
  };

  const handleInstaContinue = (e: React.FormEvent) => {
    e.preventDefault();
    const username = extractInstagramUsername(instagram);
    if (!username) {
      setError("ENTER YOUR INSTAGRAM HANDLE");
      return;
    }
    if (!isValidInstagramHandle(username)) {
      setError("ENTER A VALID INSTAGRAM HANDLE");
      return;
    }
    setInstagram(username);
    setError(null);
    setStep("contact");
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidContact(contact)) {
      setError("ENTER A VALID PHONE OR EMAIL");
      return;
    }
    const normalized = normalizeInstagramHandle(instagram);
    setError(null);
    setSubmitting(true);
    try {
      await submitCastingApplication({
        age: Number.parseInt(age.trim(), 10),
        lovesLuxuryFashion: Boolean(lovesLuxuryFashion),
        photoFile,
        instagram: normalized,
        contact: contact.trim(),
      });
      setStep("done");
    } catch (err) {
      setError(
        err instanceof Error ? err.message.toUpperCase() : "COULD NOT SUBMIT"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="relative flex min-h-dvh w-full flex-col items-center justify-start bg-[#E2E2E2] px-6 pt-[clamp(64px,30dvh,260px)] pb-12 text-[#1A1A1A]">
      <div className="flex w-full max-w-sm flex-col items-center text-center">
        <DebossedEmblem />

        <div className="mt-14 w-full">
          {/* SCREEN 1: CONSENT */}
          {step === "consent" && (
            <div className="flex flex-col items-center">
              <h1 className="text-[11px] font-light tracking-[0.28em] text-[#1A1A1A] uppercase sm:text-xs">
                LUXURY BRAND CASTING CALL
              </h1>
              <button
                type="button"
                onClick={handleConsent}
                className="mt-7 inline-flex h-9 cursor-pointer items-center justify-center rounded-full bg-black px-8 text-[9px] font-medium tracking-[0.24em] text-white uppercase transition hover:bg-neutral-800 active:scale-[0.98]"
              >
                I CONSENT
              </button>
            </div>
          )}

          {/* SCREEN 2: AGE */}
          {step === "age" && (
            <form
              onSubmit={handleAgeSubmit}
              className="flex flex-col items-center"
              noValidate
            >
              <label
                htmlFor="casting-age"
                className="text-[11px] font-light tracking-[0.28em] text-[#1A1A1A] uppercase sm:text-xs"
              >
                AGE
              </label>
              <input
                ref={ageInputRef}
                id="casting-age"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="off"
                maxLength={3}
                value={age}
                onChange={(e) => {
                  setAge(e.target.value.replace(/[^0-9]/g, ""));
                  if (error) setError(null);
                }}
                className="mt-6 h-9 w-36 bg-white px-3 text-center text-xs font-normal tracking-[0.14em] text-black outline-none transition focus:ring-1 focus:ring-black/25"
              />
              {error && (
                <p className="mt-3 text-[9px] font-medium tracking-[0.2em] text-neutral-600 uppercase">
                  {error}
                </p>
              )}
              <button
                type="submit"
                aria-label="Continue"
                className="mt-5 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-black text-white transition hover:bg-neutral-800 active:scale-[0.96]"
              >
                <ChevronRight className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </form>
          )}

          {/* SCREEN 3: I LOVE LUXURY FASHION */}
          {step === "luxury" && (
            <div className="flex flex-col items-center">
              <p className="text-[11px] font-light tracking-[0.28em] text-[#1A1A1A] uppercase sm:text-xs">
                I LOVE LUXURY FASHION
              </p>
              <div className="mt-7 flex items-center justify-center gap-6">
                <button
                  type="button"
                  onClick={() => handleLuxuryChoice(true)}
                  className="inline-flex h-8 w-14 cursor-pointer items-center justify-center rounded-full bg-black text-[9px] font-medium tracking-[0.2em] text-white uppercase transition hover:bg-neutral-800 active:scale-[0.97]"
                >
                  Y
                </button>
                <button
                  type="button"
                  onClick={() => handleLuxuryChoice(false)}
                  className="inline-flex h-8 w-14 cursor-pointer items-center justify-center rounded-full bg-black text-[9px] font-medium tracking-[0.2em] text-white uppercase transition hover:bg-neutral-800 active:scale-[0.97]"
                >
                  N
                </button>
              </div>
            </div>
          )}

          {/* SCREEN 4: SNAP ME */}
          {step === "photo" && (
            <div className="flex flex-col items-center">
              <p className="text-[11px] font-light tracking-[0.28em] text-[#1A1A1A] uppercase sm:text-xs">
                SNAP ME
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="user"
                onChange={handlePhotoSelected}
                className="hidden"
              />

              {cameraOpen ? (
                <div className="mt-6 flex flex-col items-center">
                  <div className="relative h-64 w-64 overflow-hidden bg-black p-1 shadow-sm sm:h-72 sm:w-72">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="h-full w-full -scale-x-100 object-cover"
                    />
                  </div>
                  <div className="mt-5 flex items-center gap-5">
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="cursor-pointer text-[9px] font-medium tracking-[0.22em] text-neutral-600 uppercase underline underline-offset-4 transition hover:text-black"
                    >
                      CANCEL
                    </button>
                    <button
                      type="button"
                      onClick={handleCaptureFrame}
                      aria-label="Capture photo"
                      className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-black text-white ring-2 ring-black ring-offset-2 ring-offset-[#E2E2E2] transition hover:bg-neutral-800 active:scale-[0.95]"
                    >
                      <Camera className="h-4 w-4" strokeWidth={1.6} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        stopCamera();
                        fileInputRef.current?.click();
                      }}
                      className="cursor-pointer text-[9px] font-medium tracking-[0.22em] text-neutral-600 uppercase underline underline-offset-4 transition hover:text-black"
                    >
                      UPLOAD
                    </button>
                  </div>
                </div>
              ) : !photoPreview ? (
                <button
                  type="button"
                  onClick={handleOpenCamera}
                  disabled={cameraStarting}
                  aria-label="Open camera"
                  className="mt-8 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-black text-white transition hover:bg-neutral-800 active:scale-[0.96] disabled:opacity-50"
                >
                  {cameraStarting ? (
                    <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.6} />
                  ) : (
                    <Camera className="h-4 w-4" strokeWidth={1.6} />
                  )}
                </button>
              ) : (
                <div className="mt-6 flex flex-col items-center">
                  <div className="h-44 w-44 overflow-hidden bg-white p-1 shadow-sm">
                    <img
                      src={photoPreview}
                      alt="Your casting photo preview"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="mt-4 flex items-center gap-4">
                    <button
                      type="button"
                      onClick={handleOpenCamera}
                      className="cursor-pointer text-[9px] font-medium tracking-[0.22em] text-neutral-600 uppercase underline underline-offset-4 transition hover:text-black"
                    >
                      RETAKE
                    </button>
                    <button
                      type="button"
                      onClick={handlePhotoContinue}
                      aria-label="Continue with photo"
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-black text-white transition hover:bg-neutral-800 active:scale-[0.96]"
                    >
                      <ChevronRight className="h-4 w-4" strokeWidth={1.6} />
                    </button>
                  </div>
                </div>
              )}

              {error && (
                <p className="mt-3 text-[9px] font-medium tracking-[0.2em] text-neutral-600 uppercase">
                  {error}
                </p>
              )}
            </div>
          )}

          {/* SCREEN 5: INSTA */}
          {step === "insta" && (() => {
            const cleanUsername = extractInstagramUsername(instagram);
            const canVerify = isValidInstagramHandle(cleanUsername);
            return (
              <form
                onSubmit={handleInstaContinue}
                className="flex flex-col items-center"
                noValidate
              >
                <label
                  htmlFor="casting-insta"
                  className="text-[11px] font-light tracking-[0.28em] text-[#1A1A1A] uppercase sm:text-xs"
                >
                  INSTA
                </label>
                <div className="relative mt-6 flex h-9 w-48 items-center bg-white transition focus-within:ring-1 focus-within:ring-black/25">
                  <span
                    className="pointer-events-none select-none pl-3 text-xs font-normal text-neutral-400"
                    aria-hidden="true"
                  >
                    @
                  </span>
                  <input
                    ref={instaInputRef}
                    id="casting-insta"
                    type="text"
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    maxLength={120}
                    placeholder="username"
                    value={instagram}
                    onChange={(e) => {
                      const raw = e.target.value;
                      // If user pastes a full Instagram URL, extract just the username
                      const looksLikeUrl =
                        /(?:instagram\.com|instagr\.am)\//i.test(raw);
                      const cleaned = (
                        looksLikeUrl
                          ? extractInstagramUsername(raw)
                          : raw.replace(/^@+/, "")
                      )
                        .replace(/[^a-zA-Z0-9._]/g, "")
                        .slice(0, 30);
                      setInstagram(cleaned);
                      if (error) setError(null);
                    }}
                    className="h-full w-full bg-transparent pr-3 pl-1 text-left text-xs font-normal tracking-[0.06em] text-black placeholder:text-neutral-300 outline-none"
                  />
                </div>
                {canVerify && !error && (
                  <a
                    href={`https://www.instagram.com/${encodeURIComponent(cleanUsername)}/`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2.5 inline-flex items-center gap-0.5 text-[9px] font-medium tracking-[0.18em] text-neutral-500 uppercase transition hover:text-black"
                  >
                    <span>CONFIRM @{cleanUsername}</span>
                    <ArrowUpRight className="h-2.5 w-2.5" strokeWidth={1.8} />
                  </a>
                )}
                {error && (
                  <p className="mt-3 text-[9px] font-medium tracking-[0.2em] text-neutral-600 uppercase">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  aria-label="Continue"
                  className="mt-5 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-black text-white transition hover:bg-neutral-800 active:scale-[0.96]"
                >
                  <ChevronRight className="h-4 w-4" strokeWidth={1.6} />
                </button>
              </form>
            );
          })()}

          {/* SCREEN 6: PHONE OR EMAIL */}
          {step === "contact" && (
            <form
              onSubmit={handleFinalSubmit}
              className="flex flex-col items-center"
              noValidate
            >
              <label
                htmlFor="casting-contact"
                className="text-[11px] font-light tracking-[0.28em] text-[#1A1A1A] uppercase sm:text-xs"
              >
                PHONE OR EMAIL
              </label>
              <input
                ref={contactInputRef}
                id="casting-contact"
                type="text"
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={contact}
                onChange={(e) => {
                  setContact(e.target.value);
                  if (error) setError(null);
                }}
                className="mt-6 h-9 w-56 bg-white px-3 text-center text-xs font-normal tracking-[0.04em] text-black outline-none transition focus:ring-1 focus:ring-black/25"
              />
              {error && (
                <p className="mt-3 text-[9px] font-medium tracking-[0.2em] text-neutral-600 uppercase">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={submitting}
                aria-label="Submit application"
                className="mt-5 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-black text-white transition hover:bg-neutral-800 active:scale-[0.96] disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.6} />
                ) : (
                  <ChevronRight className="h-4 w-4" strokeWidth={1.6} />
                )}
              </button>
            </form>
          )}

          {/* SCREEN 6: WE'LL BE IN TOUCH */}
          {step === "done" && (
            <div className="flex flex-col items-center">
              <p className="text-[11px] font-light tracking-[0.28em] text-[#1A1A1A] uppercase sm:text-xs">
                WE&apos;LL BE IN TOUCH
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
