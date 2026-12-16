import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { ArrowUpRight, BadgeCheck, Camera, ChevronRight, Loader2, Upload, X } from "lucide-react";
import {
  DEFAULT_NASHVILLE_CITY,
  extractInstagramUsername,
  isValidInstagramHandle,
  normalizeInstagramHandle,
  slugifyCityName,
  submitCastingApplication,
  subscribeToCastingCities,
} from "../lib/castingService";
import { CastingCity } from "../types/store";

interface InstagramSuggestion {
  username: string;
  fullName: string;
  profilePicUrl: string;
  isVerified: boolean;
}

type CastingStep =
  | "consent"
  | "age"
  | "luxury"
  | "uploadPhoto"
  | "selfie"
  | "insta"
  | "phone"
  | "email"
  | "done";

function isValidPhone(raw: string): boolean {
  const v = raw.trim();
  if (!v || /[a-zA-Z]/.test(v)) return false;
  const digits = v.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
}

function isValidEmail(raw: string): boolean {
  const v = raw.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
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
  cities: CastingCity[];
  selectedSlug: string;
  onSelect: (slug: string) => void;
}) {
  const wheelAccumRef = useRef(0);
  const wheelResetTimerRef = useRef<number | null>(null);
  const pointerStartYRef = useRef<number | null>(null);
  const pointerAccumRef = useRef(0);
  const didDragRef = useRef(false);

  // Arrange cities so the default city sits in the middle of the order
  // (putting the scroll tick centered on initial load like the mockup)
  const orderedCities = useMemo(() => {
    if (cities.length <= 2) return cities;
    const defIdx = cities.findIndex((c) => c.isDefault);
    if (defIdx < 0) return cities;
    const targetMid = Math.floor(cities.length / 2);
    const shift = (defIdx - targetMid + cities.length) % cities.length;
    return [...cities.slice(shift), ...cities.slice(0, shift)];
  }, [cities]);

  const n = orderedCities.length;
  const selectedIndex = Math.max(
    0,
    orderedCities.findIndex((c) => c.slug === selectedSlug)
  );

  const stepBy = (delta: number) => {
    if (n <= 1 || delta === 0) return;
    const nextIdx = (((selectedIndex + delta) % n) + n) % n;
    const nextCity = orderedCities[nextIdx];
    if (nextCity) {
      onSelect(nextCity.slug);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (n <= 1) return;
    e.preventDefault();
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
    e.currentTarget.setPointerCapture(e.pointerId);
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

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStartYRef.current !== null) {
      pointerStartYRef.current = null;
      pointerAccumRef.current = 0;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if capture was already released
      }
    }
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
          const city = orderedCities[idx];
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

export function CastingCallPage() {
  const { citySlug: routeCitySlug } = useParams<{ citySlug?: string }>();
  const [searchParams] = useSearchParams();
  const [cities, setCities] = useState<CastingCity[]>([DEFAULT_NASHVILLE_CITY]);
  const [selectedCitySlug, setSelectedCitySlug] = useState<string | null>(null);
  const [step, setStep] = useState<CastingStep>("consent");
  const [consentChecked, setConsentChecked] = useState(false);
  const [consentModalOpen, setConsentModalOpen] = useState(false);
  const [age, setAge] = useState("");
  const [lovesLuxuryFashion, setLovesLuxuryFashion] = useState<boolean | null>(
    null
  );
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [selfieFile, setSelfieFile] = useState<File | null>(null);
  const [selfiePreview, setSelfiePreview] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [instagram, setInstagram] = useState("");
  const [instaSuggestions, setInstaSuggestions] = useState<InstagramSuggestion[]>(
    []
  );
  const [instaSearching, setInstaSearching] = useState(false);
  const [instaSearchFallback, setInstaSearchFallback] = useState(false);
  const [instaDropdownOpen, setInstaDropdownOpen] = useState(false);
  const [instaActiveIndex, setInstaActiveIndex] = useState(-1);
  const [instaPickedHandle, setInstaPickedHandle] = useState<string | null>(
    null
  );
  const [brokenAvatars, setBrokenAvatars] = useState<Record<string, boolean>>(
    {}
  );
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const selfieFileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const ageInputRef = useRef<HTMLInputElement | null>(null);
  const instaInputRef = useRef<HTMLInputElement | null>(null);
  const instaBoxRef = useRef<HTMLDivElement | null>(null);
  const phoneInputRef = useRef<HTMLInputElement | null>(null);
  const emailInputRef = useRef<HTMLInputElement | null>(null);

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

  // Subscribe to configured casting cities so root & /:citySlug links resolve dynamically
  useEffect(() => {
    const unsub = subscribeToCastingCities(setCities);
    return () => unsub();
  }, []);

  const availableCities = useMemo(() => {
    const rawSlug = (routeCitySlug || searchParams.get("city") || "")
      .trim()
      .toLowerCase();
    const cleanedSlug =
      rawSlug && rawSlug !== "casting" && rawSlug !== "lottery"
        ? slugifyCityName(rawSlug)
        : "";
    if (cleanedSlug && !cities.some((c) => c.slug === cleanedSlug)) {
      const formatted = cleanedSlug
        .split("-")
        .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
        .join(" ");
      return [
        ...cities,
        {
          id: cleanedSlug,
          name: formatted || DEFAULT_NASHVILLE_CITY.name,
          slug: cleanedSlug,
          isDefault: false,
          active: true,
          createdAt: new Date().toISOString(),
        },
      ];
    }
    return cities;
  }, [cities, routeCitySlug, searchParams]);

  const initialCitySlug = useMemo(() => {
    const rawSlug = (routeCitySlug || searchParams.get("city") || "")
      .trim()
      .toLowerCase();
    const cleanedSlug =
      rawSlug && rawSlug !== "casting" && rawSlug !== "lottery"
        ? slugifyCityName(rawSlug)
        : "";
    if (cleanedSlug) return cleanedSlug;
    const defaultCity =
      availableCities.find((c) => c.isDefault) ||
      availableCities[0] ||
      DEFAULT_NASHVILLE_CITY;
    return defaultCity.slug;
  }, [availableCities, routeCitySlug, searchParams]);

  const activeCity = useMemo(() => {
    const targetSlug = selectedCitySlug || initialCitySlug;
    const match = availableCities.find((c) => c.slug === targetSlug);
    if (match) return { name: match.name, slug: match.slug };
    const fallback =
      availableCities.find((c) => c.isDefault) ||
      availableCities[0] ||
      DEFAULT_NASHVILLE_CITY;
    return { name: fallback.name, slug: fallback.slug };
  }, [availableCities, selectedCitySlug, initialCitySlug]);

  // Keep browser tab neutral so talent don't see Dirty Organics branding
  useEffect(() => {
    const prevTitle = document.title;
    document.title = "LUXURY FASHION CASTING CALL";
    return () => {
      document.title = prevTitle;
    };
  }, []);

  // Auto-focus inputs when stepping into text screens; stop camera if leaving selfie step
  useEffect(() => {
    if (step === "age") {
      ageInputRef.current?.focus();
    } else if (step === "insta") {
      instaInputRef.current?.focus();
    } else if (step === "phone") {
      phoneInputRef.current?.focus();
    } else if (step === "email") {
      emailInputRef.current?.focus();
    }
    if (step !== "selfie") {
      stopCamera();
    }
  }, [step]);

  // Stop camera on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Debounced live Instagram handle autocomplete via /api/instagram/search
  useEffect(() => {
    if (step !== "insta") return;
    const q = extractInstagramUsername(instagram);
    if (q.length < 3 || (instaPickedHandle && q.toLowerCase() === instaPickedHandle.toLowerCase())) {
      setInstaSuggestions([]);
      setInstaDropdownOpen(false);
      setInstaSearching(false);
      setInstaSearchFallback(false);
      setInstaActiveIndex(-1);
      return;
    }

    const controller = new AbortController();
    setInstaSearchFallback(false);
    const timer = window.setTimeout(async () => {
      setInstaSearching(true);
      setInstaDropdownOpen(true);
      try {
        const res = await fetch(
          `/api/instagram/search?q=${encodeURIComponent(q)}`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error("Search unavailable");
        const data = (await res.json()) as {
          configured?: boolean;
          users?: InstagramSuggestion[];
        };
        const list = Array.isArray(data.users) ? data.users : [];
        setInstaSuggestions(list);
        if (data.configured === false || list.length === 0) {
          setInstaDropdownOpen(false);
          setInstaSearchFallback(true);
        } else {
          setInstaDropdownOpen(true);
          setInstaSearchFallback(false);
        }
        setInstaActiveIndex(-1);
      } catch (err) {
        if ((err as Error)?.name !== "AbortError") {
          setInstaSuggestions([]);
          setInstaDropdownOpen(false);
          setInstaSearchFallback(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setInstaSearching(false);
        }
      }
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [instagram, step, instaPickedHandle]);

  // Close autocomplete dropdown when clicking outside
  useEffect(() => {
    if (!instaDropdownOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (instaBoxRef.current && !instaBoxRef.current.contains(e.target as Node)) {
        setInstaDropdownOpen(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, [instaDropdownOpen]);

  const handleSelectInstaSuggestion = (user: InstagramSuggestion) => {
    setInstagram(user.username);
    setInstaPickedHandle(user.username);
    setInstaSuggestions([]);
    setInstaDropdownOpen(false);
    setInstaSearchFallback(false);
    setInstaActiveIndex(-1);
    setError(null);
    instaInputRef.current?.focus();
  };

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
      selfieFileInputRef.current?.click();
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
      if (selfiePreview) {
        URL.revokeObjectURL(selfiePreview);
        setSelfiePreview(null);
        setSelfieFile(null);
      }
      setCameraOpen(true);
    } catch {
      setCameraStarting(false);
      // Graceful fallback to native camera/file picker if permission denied or no webcam
      selfieFileInputRef.current?.click();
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
        if (selfiePreview) {
          URL.revokeObjectURL(selfiePreview);
        }
        setSelfieFile(captured);
        setSelfiePreview(URL.createObjectURL(captured));
        stopCamera();
        setError(null);
      },
      "image/jpeg",
      0.9
    );
  };

  const handleConsent = () => {
    if (!consentChecked) return;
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
    setStep("uploadPhoto");
  };

  const handleUploadPhotoSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (photoPreview) {
      URL.revokeObjectURL(photoPreview);
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    setError(null);
  };

  const handleUploadPhotoContinue = () => {
    if (!photoFile) {
      setError("PLEASE UPLOAD A PHOTO");
      return;
    }
    setError(null);
    setStep("selfie");
  };

  const handleSelfieSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (selfiePreview) {
      URL.revokeObjectURL(selfiePreview);
    }
    setSelfieFile(file);
    setSelfiePreview(URL.createObjectURL(file));
    setError(null);
  };

  const handleSelfieContinue = () => {
    if (!selfieFile) {
      setError("PLEASE SNAP A SELFIE");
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
    setStep("phone");
  };

  const handlePhoneContinue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidPhone(phone)) {
      setError("ENTER A VALID PHONE NUMBER");
      return;
    }
    setError(null);
    setStep("email");
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      setError("ENTER A VALID EMAIL");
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
        selfieFile,
        instagram: normalized,
        phone: phone.trim(),
        email: email.trim(),
        city: activeCity.name,
        citySlug: activeCity.slug,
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
    <main className="relative flex h-dvh w-full flex-col items-center justify-start overflow-hidden overscroll-none bg-[#E2E2E2] px-6 pt-[max(20px,calc(50dvh-95px))] pb-4 text-[#1A1A1A] [@media(max-height:560px)]:pt-4">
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
                cities={availableCities}
                selectedSlug={activeCity.slug}
                onSelect={(slug) => setSelectedCitySlug(slug)}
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
                    onClick={() => setConsentModalOpen(true)}
                    className="cursor-pointer font-medium text-black underline underline-offset-4 transition hover:text-neutral-600"
                  >
                    CONSENT FORM
                  </button>
                </span>
              </div>

              <button
                type="button"
                disabled={!consentChecked}
                onClick={handleConsent}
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
                className="mt-5 h-10 w-40 bg-white px-3 text-center text-[16px] font-normal tracking-[0.12em] text-black outline-none transition focus:ring-1 focus:ring-black/25 sm:mt-6 sm:h-9 sm:w-36 sm:text-xs [@media(max-height:560px)]:mt-3"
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
                onChange={handleUploadPhotoSelected}
                className="hidden"
              />

              {!photoPreview ? (
                <button
                  type="button"
                  onClick={() => uploadInputRef.current?.click()}
                  aria-label="Upload a photo"
                  className="mt-8 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-black text-white transition hover:bg-neutral-800 active:scale-[0.96]"
                >
                  <Upload className="h-4 w-4" strokeWidth={1.6} />
                </button>
              ) : (
                <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#E2E2E2] px-6">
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
                      onClick={() => uploadInputRef.current?.click()}
                      className="cursor-pointer text-[9px] font-medium tracking-[0.22em] text-neutral-600 uppercase underline underline-offset-4 transition hover:text-black"
                    >
                      CHANGE
                    </button>
                    <button
                      type="button"
                      onClick={handleUploadPhotoContinue}
                      aria-label="Continue with uploaded photo"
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
                capture="user"
                onChange={handleSelfieSelected}
                className="hidden"
              />

              {cameraOpen ? (
                <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#E2E2E2] px-6">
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
                  disabled={cameraStarting}
                  aria-label="Open selfie camera"
                  className="mt-8 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-black text-white transition hover:bg-neutral-800 active:scale-[0.96] disabled:opacity-50"
                >
                  {cameraStarting ? (
                    <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.6} />
                  ) : (
                    <Camera className="h-4 w-4" strokeWidth={1.6} />
                  )}
                </button>
              ) : (
                <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#E2E2E2] px-6">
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
                      onClick={handleOpenCamera}
                      className="cursor-pointer text-[9px] font-medium tracking-[0.22em] text-neutral-600 uppercase underline underline-offset-4 transition hover:text-black"
                    >
                      RETAKE
                    </button>
                    <button
                      type="button"
                      onClick={handleSelfieContinue}
                      aria-label="Continue with selfie"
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
                <div ref={instaBoxRef} className="relative mt-5 w-64 sm:mt-6 sm:w-56 [@media(max-height:560px)]:mt-3">
                  <div className="flex h-10 w-full items-center bg-white transition focus-within:ring-1 focus-within:ring-black/25 sm:h-9">
                    <span
                      className="pointer-events-none select-none pl-3 text-[16px] font-normal text-neutral-400 sm:text-xs"
                      aria-hidden="true"
                    >
                      @
                    </span>
                    <input
                      ref={instaInputRef}
                      id="casting-insta"
                      type="text"
                      role="combobox"
                      aria-expanded={instaDropdownOpen && instaSuggestions.length > 0}
                      aria-autocomplete="list"
                      aria-controls="insta-suggestions-list"
                      autoComplete="off"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      maxLength={120}
                      placeholder="username"
                      value={instagram}
                      onFocus={() => {
                        if (instaSuggestions.length > 0) {
                          setInstaDropdownOpen(true);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (!instaDropdownOpen || instaSuggestions.length === 0) return;
                        if (e.key === "ArrowDown") {
                          e.preventDefault();
                          setInstaActiveIndex((prev) =>
                            prev < instaSuggestions.length - 1 ? prev + 1 : 0
                          );
                        } else if (e.key === "ArrowUp") {
                          e.preventDefault();
                          setInstaActiveIndex((prev) =>
                            prev > 0 ? prev - 1 : instaSuggestions.length - 1
                          );
                        } else if (e.key === "Escape") {
                          e.preventDefault();
                          setInstaDropdownOpen(false);
                        } else if (e.key === "Enter" && instaActiveIndex >= 0) {
                          e.preventDefault();
                          handleSelectInstaSuggestion(instaSuggestions[instaActiveIndex]);
                        }
                      }}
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
                        setInstaPickedHandle(null);
                        if (error) setError(null);
                      }}
                      className="h-full w-full bg-transparent pr-2 pl-1 text-left text-[16px] font-normal tracking-[0.04em] text-black placeholder:text-neutral-300 outline-none sm:text-xs sm:tracking-[0.06em]"
                    />
                    {instaSearching && (
                      <Loader2
                        className="mr-2.5 h-3 w-3 shrink-0 animate-spin text-neutral-400"
                        strokeWidth={1.8}
                      />
                    )}
                  </div>

                  {instaDropdownOpen && (instaSuggestions.length > 0 || instaSearching) && (
                    <ul
                      id="insta-suggestions-list"
                      role="listbox"
                      className="absolute top-full right-0 left-0 z-30 mt-1 max-h-44 overflow-y-auto border border-black/10 bg-white text-left shadow-md sm:max-h-56"
                    >
                      {instaSuggestions.length === 0 && instaSearching ? (
                        <li className="flex items-center justify-center gap-2 px-3 py-3 text-[9px] font-medium tracking-[0.2em] text-neutral-400 uppercase">
                          <Loader2 className="h-3 w-3 animate-spin" strokeWidth={1.8} />
                          <span>Searching Instagram...</span>
                        </li>
                      ) : (
                        instaSuggestions.map((u, idx) => {
                          const isActive = idx === instaActiveIndex;
                          const showImg =
                            Boolean(u.profilePicUrl) && !brokenAvatars[u.username];
                          return (
                            <li key={u.username} role="option" aria-selected={isActive}>
                              <button
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  handleSelectInstaSuggestion(u);
                                }}
                                onMouseEnter={() => setInstaActiveIndex(idx)}
                                className={`flex w-full cursor-pointer items-center gap-2.5 px-3 py-2 text-left transition ${
                                  isActive ? "bg-neutral-100" : "hover:bg-neutral-50"
                                }`}
                              >
                                {showImg ? (
                                  <img
                                    src={u.profilePicUrl}
                                    alt=""
                                    onError={() =>
                                      setBrokenAvatars((prev) => ({
                                        ...prev,
                                        [u.username]: true,
                                      }))
                                    }
                                    className="h-7 w-7 shrink-0 rounded-full bg-neutral-100 object-cover"
                                  />
                                ) : (
                                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-neutral-200 text-[10px] font-medium text-neutral-600 uppercase">
                                    {u.username.charAt(0)}
                                  </span>
                                )}
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1">
                                    <span className="truncate text-[11px] font-medium tracking-[0.03em] text-black">
                                      @{u.username}
                                    </span>
                                    {u.isVerified && (
                                      <BadgeCheck
                                        className="h-3 w-3 shrink-0 text-neutral-600"
                                        strokeWidth={2}
                                      />
                                    )}
                                  </div>
                                  {u.fullName && (
                                    <p className="truncate text-[10px] text-neutral-500">
                                      {u.fullName}
                                    </p>
                                  )}
                                </div>
                              </button>
                            </li>
                          );
                        })
                      )}
                    </ul>
                  )}
                </div>
                {canVerify && !error && !instaDropdownOpen && !instaSearching && instaSearchFallback && (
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
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (error) setError(null);
                }}
                className="mt-5 h-10 w-64 bg-white px-3 text-center text-[16px] font-normal tracking-[0.04em] text-black outline-none transition focus:ring-1 focus:ring-black/25 sm:mt-6 sm:h-9 sm:w-56 sm:text-xs sm:tracking-[0.06em] [@media(max-height:560px)]:mt-3"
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
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                className="mt-5 h-10 w-64 bg-white px-3 text-center text-[16px] font-normal tracking-[0.02em] text-black outline-none transition focus:ring-1 focus:ring-black/25 sm:mt-6 sm:h-9 sm:w-56 sm:text-xs sm:tracking-[0.04em] [@media(max-height:560px)]:mt-3"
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

      {/* CASTING CALL CONSENT FORM MODAL */}
      {consentModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="casting-consent-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-5 py-8 backdrop-blur-[2px]"
          onClick={() => setConsentModalOpen(false)}
        >
          <div
            className="flex max-h-[82dvh] w-full max-w-md flex-col bg-[#F5F5F5] text-left text-[#1A1A1A] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-black/10 px-6 py-4">
              <h2
                id="casting-consent-title"
                className="text-[10px] font-medium tracking-[0.26em] text-black uppercase"
              >
                CASTING CALL CONSENT &amp; RELEASE
              </h2>
              <button
                type="button"
                onClick={() => setConsentModalOpen(false)}
                aria-label="Close consent form"
                className="cursor-pointer p-1 text-neutral-500 transition hover:text-black"
              >
                <X className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </div>

            <div className="space-y-4 overflow-y-auto px-6 py-5 text-[11px] leading-relaxed text-neutral-700">
              <p>
                By submitting an application to this private luxury fashion
                casting call (&ldquo;Casting&rdquo;), you voluntarily agree to
                the following terms:
              </p>

              <div>
                <p className="text-[10px] font-semibold tracking-[0.18em] text-black uppercase">
                  1. Voluntary Submission &amp; Eligibility
                </p>
                <p className="mt-1">
                  You confirm that all information you provide—including your
                  age, uploaded photograph, live selfie, Instagram handle, phone
                  number, and email address—is accurate and belongs to you. If
                  you are under 18 years of age, you confirm you have the
                  permission of a parent or legal guardian to apply.
                </p>
              </div>

              <div>
                <p className="text-[10px] font-semibold tracking-[0.18em] text-black uppercase">
                  2. Use of Photos &amp; Casting Materials
                </p>
                <p className="mt-1">
                  You grant the casting directors, creative team, and production
                  partners permission to store, review, and internally share
                  your submitted photographs, selfie, and public social media
                  profile strictly for casting evaluation, talent selection, and
                  production planning. Any commercial campaign photography,
                  video, or public usage if you are selected will be governed by
                  a separate talent release agreement prior to filming or
                  shooting.
                </p>
              </div>

              <div>
                <p className="text-[10px] font-semibold tracking-[0.18em] text-black uppercase">
                  3. No Guarantee of Selection
                </p>
                <p className="mt-1">
                  Submitting an application does not guarantee selection,
                  callback, booking, or compensation. All casting decisions are
                  made at the sole discretion of the production team.
                </p>
              </div>

              <div>
                <p className="text-[10px] font-semibold tracking-[0.18em] text-black uppercase">
                  4. Confidentiality
                </p>
                <p className="mt-1">
                  You agree to treat any non-public campaign details, shoot
                  dates, locations, or brand information shared with you during
                  the casting or callback process as strictly confidential.
                </p>
              </div>

              <div>
                <p className="text-[10px] font-semibold tracking-[0.18em] text-black uppercase">
                  5. Contact &amp; Data Privacy
                </p>
                <p className="mt-1">
                  You consent to being contacted by the casting team via phone,
                  SMS, email, or Instagram regarding your application,
                  callbacks, or scheduling. Your personal details will not be
                  sold to third parties, and you may request removal of your
                  submission at any time.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-black/10 px-6 py-4">
              <button
                type="button"
                onClick={() => setConsentModalOpen(false)}
                className="cursor-pointer text-[9px] font-medium tracking-[0.22em] text-neutral-500 uppercase transition hover:text-black"
              >
                CLOSE
              </button>
              <button
                type="button"
                onClick={() => {
                  setConsentChecked(true);
                  setConsentModalOpen(false);
                }}
                className="inline-flex h-8 cursor-pointer items-center justify-center rounded-full bg-black px-6 text-[9px] font-medium tracking-[0.22em] text-white uppercase transition hover:bg-neutral-800 active:scale-[0.98]"
              >
                I AGREE
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
