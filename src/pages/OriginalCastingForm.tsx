import { useEffect, useRef, useState } from "react";
import { Camera, ChevronRight, Loader2, Upload } from "lucide-react";
import type { CastingStep } from "./CastingCallPage";

type City = { name: string; slug: string };
type InputRef = React.RefObject<HTMLInputElement | null>;

interface OriginalCastingProps {
  step: CastingStep;
  cities: City[];
  selectedSlug?: string;
  selectCity: (slug: string) => void;
  consentChecked: boolean;
  setConsentChecked: (checked: boolean) => void;
  openConsent: () => void;
  onConsent: () => void;
  onAge: (age: number) => void;
  onLuxury: (choice: boolean) => void;
  photo: {
    uploadInputRef: InputRef;
    selfieFileInputRef: InputRef;
    videoRef: React.RefObject<HTMLVideoElement | null>;
    photoPreview: string | null;
    selfiePreview: string | null;
    cameraOpen: boolean;
    cameraStarting: boolean;
    handleOpenCamera: () => void;
    handleCaptureFrame: () => void;
    stopCamera: () => void;
    preparePhoto: (file: File, selfie: boolean) => void;
    busy: boolean;
    onContinue: () => void;
  };
  contact: {
    phoneInputRef: InputRef;
    emailInputRef: InputRef;
    phone: string;
    email: string;
    setPhone: (value: string) => void;
    setEmail: (value: string) => void;
    handlePhoneContinue: React.FormEventHandler;
    handleFinalSubmit: React.FormEventHandler;
    submitting: boolean;
  };
  error: string | null;
  setError: (message: string | null) => void;
  children: React.ReactNode;
}

/**
 * Blind-debossed geometric mark matching the minimalist casting mockups.
 * Intentionally unlabelled and non-interactive so talent have no link to
 * the Dirty Organics storefront.
 */
function DebossedEmblem() {
  return (
    <div
      className="flex flex-col items-center gap-[6px] select-none"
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

const WHEEL_ITEM_HEIGHT = 24;
const TRACK_HEIGHT = 84;
const THUMB_HEIGHT = 14;
const STEP_DELTA_PX = 28;

function CityWheelPicker({
  cities,
  selectedSlug,
  onSelect,
}: {
  cities: City[];
  selectedSlug: string;
  onSelect: (slug: string) => void;
}) {
  const wheelAccumRef = useRef(0);
  const wheelResetTimerRef = useRef<number | null>(null);
  const pointerStartYRef = useRef<number | null>(null);
  const pointerAccumRef = useRef(0);
  const didDragRef = useRef(false);

  const n = cities.length;
  const selectedIndex = Math.max(
    0,
    cities.findIndex((c) => c.slug === selectedSlug)
  );

  const stepBy = (delta: number) => {
    if (n <= 1 || delta === 0) return;
    const nextIdx = (((selectedIndex + delta) % n) + n) % n;
    const nextCity = cities[nextIdx];
    if (nextCity) {
      onSelect(nextCity.slug);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (n <= 1) return;
    wheelAccumRef.current += e.deltaY;

    if (wheelResetTimerRef.current !== null) {
      window.clearTimeout(wheelResetTimerRef.current);
    }
    wheelResetTimerRef.current = window.setTimeout(() => {
      wheelAccumRef.current = 0;
    }, 140);

    if (Math.abs(wheelAccumRef.current) >= STEP_DELTA_PX) {
      const dir = wheelAccumRef.current > 0 ? 1 : -1;
      wheelAccumRef.current = 0;
      stepBy(dir);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (n <= 1) return;
    pointerStartYRef.current = e.clientY;
    pointerAccumRef.current = 0;
    didDragRef.current = false;
    // Capture on the option so tapping it still produces a click.
    (e.target as Element).closest("button")?.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStartYRef.current === null || n <= 1) return;
    const dy = e.clientY - pointerStartYRef.current;
    pointerStartYRef.current = e.clientY;
    pointerAccumRef.current += dy;

    if (Math.abs(pointerAccumRef.current) >= 24) {
      didDragRef.current = true;
      // Dragging finger up moves to next city (+1), dragging down moves to previous (-1)
      const dir = pointerAccumRef.current < 0 ? 1 : -1;
      pointerAccumRef.current = 0;
      stepBy(dir);
    }
  };

  const handlePointerEnd = () => {
    pointerStartYRef.current = null;
    pointerAccumRef.current = 0;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (n <= 1) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      stepBy(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      stepBy(-1);
    }
  };

  useEffect(() => {
    return () => {
      if (wheelResetTimerRef.current !== null) {
        window.clearTimeout(wheelResetTimerRef.current);
      }
    };
  }, []);

  // Build visible slots around the selected city (5 rows when 3+ cities, 3 when 2, 1 when 1)
  const offsets = n >= 3 ? [-2, -1, 0, 1, 2] : n === 2 ? [-1, 0, 1] : [0];
  const progress = n <= 1 ? 0.5 : selectedIndex / (n - 1);
  const thumbTop = Math.round(progress * (TRACK_HEIGHT - THUMB_HEIGHT));

  return (
    <div className="relative mt-5 flex items-center justify-center sm:mt-6">
      <div
        role="listbox"
        tabIndex={0}
        aria-label="Select casting call location"
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onKeyDown={handleKeyDown}
        className="flex w-48 touch-none flex-col items-center justify-center select-none outline-none"
        style={{ height: `${WHEEL_ITEM_HEIGHT * 5}px` }}
      >
        {offsets.map((offset) => {
          const idx = (((selectedIndex + offset) % n) + n) % n;
          const city = cities[idx];
          const dist = Math.abs(offset);
          const toneClass =
            dist === 0
              ? "text-[#1A1A1A] font-normal opacity-100"
              : dist === 1
                ? "text-[#1A1A1A] font-light opacity-40 hover:opacity-70"
                : "text-[#1A1A1A] font-light opacity-15 hover:opacity-45";

          return (
            <button
              key={`slot-${offset}`}
              type="button"
              role="option"
              aria-selected={offset === 0}
              onClick={() => {
                if (didDragRef.current) {
                  didDragRef.current = false;
                  return;
                }
                if (offset !== 0) {
                  stepBy(offset);
                }
              }}
              style={{ height: `${WHEEL_ITEM_HEIGHT}px` }}
              className={`flex w-full cursor-pointer items-center justify-center text-[10px] tracking-[0.24em] uppercase transition-opacity duration-150 ${toneClass}`}
            >
              <span className="truncate px-2">{city.name}</span>
            </button>
          );
        })}
      </div>

      {/* Minimalist right-side hairline scroll indicator matching mockup */}
      {n > 1 && (
        <div
          aria-hidden="true"
          className="pointer-events-none relative ml-2 flex items-center justify-center"
          style={{ height: `${TRACK_HEIGHT}px`, width: "6px" }}
        >
          <div className="h-full w-[1px] bg-black/15" />
          <div
            className="absolute left-1/2 w-[2px] -translate-x-1/2 rounded-full bg-[#2B2B2B] transition-[top] duration-150"
            style={{
              height: `${THUMB_HEIGHT}px`,
              top: `${thumbTop}px`,
            }}
          />
        </div>
      )}
    </div>
  );
}

export function OriginalCastingForm({
  step, cities, selectedSlug, selectCity, consentChecked, setConsentChecked,
  openConsent, onConsent, onAge, onLuxury, photo, contact, error, setError, children,
}: OriginalCastingProps) {
  const [age, setAge] = useState("");
  const {
    uploadInputRef, selfieFileInputRef, videoRef, photoPreview, selfiePreview,
    cameraOpen, cameraStarting, handleOpenCamera, handleCaptureFrame, stopCamera,
    preparePhoto, busy, onContinue,
  } = photo;
  const {
    phoneInputRef, phone, setPhone, handlePhoneContinue, emailInputRef,
    email, setEmail, handleFinalSubmit, submitting,
  } = contact;

  const handleAgeSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const value = Number(age);
    if (!Number.isInteger(value) || value < 13 || value > 110) {
      setError("ENTER A VALID AGE");
      return;
    }
    onAge(value);
  };

  const handleFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) preparePhoto(file, step === "selfie");
  };

  return (
    <main className="relative flex min-h-dvh w-full flex-col items-center justify-start overflow-x-clip overscroll-none bg-[#E2E2E2] px-6 pt-[max(20px,calc(50dvh-95px))] pb-4 text-[#1A1A1A] [@media(max-height:560px)]:pt-4">
      <div className="flex w-full max-w-sm flex-col items-center text-center">
        <DebossedEmblem />

        <div className="mt-7 w-full sm:mt-12 [@media(max-height:560px)]:mt-4">
          {/* SCREEN 1: CONSENT */}
          {step === "consent" && (
            <div className="flex flex-col items-center">
              <h1 className="text-[11px] font-light tracking-[0.28em] text-[#1A1A1A] uppercase sm:text-xs">
                LUXURY FASHION CASTING CALL
              </h1>

              <CityWheelPicker
                cities={cities}
                selectedSlug={selectedSlug ?? cities[0].slug}
                onSelect={selectCity}
              />

              <div className="mt-5 flex items-center justify-center gap-2.5 text-left sm:mt-6">
                <input
                  id="casting-consent-checkbox"
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="h-4 w-4 shrink-0 cursor-pointer rounded-[3px] border border-[#555555] bg-white accent-black"
                />
                <span className="text-[9px] font-normal tracking-[0.18em] text-[#333333] uppercase">
                  <label
                    htmlFor="casting-consent-checkbox"
                    className="cursor-pointer select-none"
                  >
                    I HAVE READ THE{" "}
                  </label>
                  <button
                    type="button"
                    onClick={openConsent}
                    className="cursor-pointer font-medium text-black underline underline-offset-4 transition hover:text-neutral-600"
                  >
                    CONSENT FORM
                  </button>
                </span>
              </div>

              <button
                type="button"
                disabled={!consentChecked || !selectedSlug}
                onClick={onConsent}
                className="mt-5 inline-flex h-10 cursor-pointer items-center justify-center rounded-full bg-black px-10 text-[9px] font-medium tracking-[0.26em] text-white uppercase transition hover:bg-neutral-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-[#9E9E9E] disabled:text-white/90 disabled:hover:bg-[#9E9E9E] disabled:active:scale-100 sm:mt-6"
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
                autoFocus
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
                className="mt-5 h-10 w-40 bg-white px-3 text-center text-[16px] font-normal tracking-[0.12em] text-black outline-none transition focus:ring-1 focus:ring-black/25 sm:mt-6 sm:h-9 sm:w-36 sm:text-xs [@media(max-height:560px)]:mt-3"
              />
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
                  onClick={() => onLuxury(true)}
                  className="inline-flex h-8 w-14 cursor-pointer items-center justify-center rounded-full bg-black text-[9px] font-medium tracking-[0.2em] text-white uppercase transition hover:bg-neutral-800 active:scale-[0.97]"
                >
                  Y
                </button>
                <button
                  type="button"
                  onClick={() => onLuxury(false)}
                  className="inline-flex h-8 w-14 cursor-pointer items-center justify-center rounded-full bg-black text-[9px] font-medium tracking-[0.2em] text-white uppercase transition hover:bg-neutral-800 active:scale-[0.97]"
                >
                  N
                </button>
              </div>
            </div>
          )}

          {/* SCREEN 4: UPLOAD A PHOTO */}
          {step === "uploadPhoto" && (
            <div className="flex flex-col items-center">
              <p className="text-[11px] font-light tracking-[0.28em] text-[#1A1A1A] uppercase sm:text-xs">
                UPLOAD A PHOTO
              </p>

              <input
                ref={uploadInputRef}
                type="file"
                accept="image/*"
                disabled={busy}
                onChange={handleFile}
                className="hidden"
              />

              {!photoPreview ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => uploadInputRef.current?.click()}
                  aria-label="Upload a photo"
                  className="mt-8 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-black text-white transition hover:bg-neutral-800 active:scale-[0.96]"
                >
                  <Upload className="h-4 w-4" strokeWidth={1.6} />
                </button>
              ) : (
                <div className="fixed inset-0 z-30 flex flex-col items-center justify-center overflow-y-auto bg-[#E2E2E2] px-6 [@media(max-height:460px)]:justify-start">
                  <p className="text-[11px] font-light tracking-[0.28em] text-[#1A1A1A] uppercase sm:text-xs">
                    UPLOAD A PHOTO
                  </p>
                  <div className="mt-6 h-64 w-64 overflow-hidden bg-white p-1 shadow-sm sm:h-72 sm:w-72">
                    <img
                      src={photoPreview}
                      alt="Your uploaded casting photo preview"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="mt-6 flex items-center gap-6">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => uploadInputRef.current?.click()}
                      className="cursor-pointer text-[9px] font-medium tracking-[0.22em] text-neutral-600 uppercase underline underline-offset-4 transition hover:text-black"
                    >
                      CHANGE
                    </button>
                    <button
                      type="button"
                      disabled={busy || cameraStarting}
                      onClick={onContinue}
                      aria-label="Continue with uploaded photo"
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-black text-white transition hover:bg-neutral-800 active:scale-[0.96]"
                    >
                      <ChevronRight className="h-4 w-4" strokeWidth={1.6} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SCREEN 5: SNAP ME (LIVE SELFIE) */}
          {step === "selfie" && (
            <div className="flex flex-col items-center">
              <p className="text-[11px] font-light tracking-[0.28em] text-[#1A1A1A] uppercase sm:text-xs">
                SNAP ME
              </p>

              <input
                ref={selfieFileInputRef}
                type="file"
                accept="image/*"
                disabled={busy || cameraStarting}
                onChange={handleFile}
                className="hidden"
              />

              {cameraOpen ? (
                <div className="fixed inset-0 z-30 flex flex-col items-center justify-center overflow-y-auto bg-[#E2E2E2] px-6 [@media(max-height:460px)]:justify-start">
                  <p className="text-[11px] font-light tracking-[0.28em] text-[#1A1A1A] uppercase sm:text-xs">
                    SNAP ME
                  </p>
                  <div className="relative mt-6 h-64 w-64 overflow-hidden bg-black p-1 shadow-sm sm:h-72 sm:w-72">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="h-full w-full -scale-x-100 object-cover"
                    />
                  </div>
                  <div className="mt-6 flex items-center gap-6">
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="cursor-pointer text-[9px] font-medium tracking-[0.22em] text-neutral-600 uppercase underline underline-offset-4 transition hover:text-black"
                    >
                      CANCEL
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleCaptureFrame}
                      aria-label="Capture selfie"
                      className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-black text-white ring-2 ring-black ring-offset-2 ring-offset-[#E2E2E2] transition hover:bg-neutral-800 active:scale-[0.95]"
                    >
                      <Camera className="h-4 w-4" strokeWidth={1.6} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        stopCamera();
                        selfieFileInputRef.current?.click();
                      }}
                      className="cursor-pointer text-[9px] font-medium tracking-[0.22em] text-neutral-600 uppercase underline underline-offset-4 transition hover:text-black"
                    >
                      UPLOAD
                    </button>
                  </div>
                </div>
              ) : !selfiePreview ? (
                <button
                  type="button"
                  onClick={handleOpenCamera}
                  disabled={cameraStarting || busy}
                  aria-label="Open selfie camera"
                  className="mt-8 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-black text-white transition hover:bg-neutral-800 active:scale-[0.96] disabled:opacity-50"
                >
                  {cameraStarting || busy ? (
                    <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.6} />
                  ) : (
                    <Camera className="h-4 w-4" strokeWidth={1.6} />
                  )}
                </button>
              ) : (
                <div className="fixed inset-0 z-30 flex flex-col items-center justify-center overflow-y-auto bg-[#E2E2E2] px-6 [@media(max-height:460px)]:justify-start">
                  <p className="text-[11px] font-light tracking-[0.28em] text-[#1A1A1A] uppercase sm:text-xs">
                    SNAP ME
                  </p>
                  <div className="mt-6 h-64 w-64 overflow-hidden bg-white p-1 shadow-sm sm:h-72 sm:w-72">
                    <img
                      src={selfiePreview}
                      alt="Your live selfie preview"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="mt-6 flex items-center gap-6">
                    <button
                      type="button"
                      disabled={busy || cameraStarting}
                      onClick={handleOpenCamera}
                      className="cursor-pointer text-[9px] font-medium tracking-[0.22em] text-neutral-600 uppercase underline underline-offset-4 transition hover:text-black"
                    >
                      RETAKE
                    </button>
                    <button
                      type="button"
                      disabled={busy || cameraStarting}
                      onClick={onContinue}
                      aria-label="Continue with selfie"
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-black text-white transition hover:bg-neutral-800 active:scale-[0.96]"
                    >
                      <ChevronRight className="h-4 w-4" strokeWidth={1.6} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {children}

          {/* SCREEN 7: PHONE */}
          {step === "phone" && (
            <form
              onSubmit={handlePhoneContinue}
              className="flex flex-col items-center"
              noValidate
            >
              <label
                htmlFor="casting-phone"
                className="text-[11px] font-light tracking-[0.28em] text-[#1A1A1A] uppercase sm:text-xs"
              >
                PHONE NUMBER
              </label>
              <input
                ref={phoneInputRef}
                id="casting-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                maxLength={32}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (error) setError(null);
                }}
                className="mt-5 h-10 w-64 bg-white px-3 text-center text-[16px] font-normal tracking-[0.04em] text-black outline-none transition focus:ring-1 focus:ring-black/25 sm:mt-6 sm:h-9 sm:w-56 sm:text-xs sm:tracking-[0.06em] [@media(max-height:560px)]:mt-3"
              />
              <button
                type="submit"
                aria-label="Continue"
                className="mt-5 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-black text-white transition hover:bg-neutral-800 active:scale-[0.96]"
              >
                <ChevronRight className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </form>
          )}

          {/* SCREEN 8: EMAIL */}
          {step === "email" && (
            <form
              onSubmit={handleFinalSubmit}
              className="flex flex-col items-center"
              noValidate
            >
              <label
                htmlFor="casting-email"
                className="text-[11px] font-light tracking-[0.28em] text-[#1A1A1A] uppercase sm:text-xs"
              >
                EMAIL
              </label>
              <input
                ref={emailInputRef}
                id="casting-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={email}
                maxLength={254}
                disabled={submitting}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                className="mt-5 h-10 w-64 bg-white px-3 text-center text-[16px] font-normal tracking-[0.02em] text-black outline-none transition focus:ring-1 focus:ring-black/25 sm:mt-6 sm:h-9 sm:w-56 sm:text-xs sm:tracking-[0.04em] [@media(max-height:560px)]:mt-3"
              />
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

          {error && (
            <div className={`text-[9px] font-medium tracking-[0.2em] text-neutral-600 uppercase ${
              (step === "uploadPhoto" && photoPreview) || (step === "selfie" && (cameraOpen || selfiePreview))
                ? "fixed inset-x-0 bottom-3 z-40 bg-[#E2E2E2] p-2"
                : "mt-3"
            }`} role="alert">
              {error}
              {step === "selfie" && !cameraOpen && (
                <button type="button" className="ml-2 cursor-pointer underline" onClick={() => selfieFileInputRef.current?.click()}>
                  UPLOAD
                </button>
              )}
            </div>
          )}

          {/* SCREEN 9: WE'LL BE IN TOUCH */}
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
