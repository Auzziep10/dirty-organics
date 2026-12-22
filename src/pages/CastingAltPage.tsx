import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { gsap } from "gsap";
import { useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  AtSign,
  BadgeCheck,
  Camera,
  Check,
  ChevronRight,
  Loader2,
  Mail,
  Phone,
  Upload,
  X,
} from "lucide-react";
import {
  DEFAULT_NASHVILLE_CITY,
  extractInstagramUsername,
  isValidInstagramHandle,
  prepareCastingPhoto,
  slugifyCityName,
  submitAlternateApplication,
  subscribeToCastingCities,
} from "../lib/castingService";
import { CastingCity } from "../types/store";
import { CastingWheel, CitySearch } from "../components/CastingWheel";
import { OriginalCastingForm } from "./OriginalCastingForm";
import "./casting.css";

interface InstagramSuggestion {
  username: string;
  fullName: string;
  profilePicUrl: string;
  isVerified: boolean;
}

const STEPS = [
  "consent",
  "age",
  "luxury",
  "uploadPhoto",
  "selfie",
  "insta",
  "phone",
  "email",
] as const;
export type CastingStep = (typeof STEPS)[number] | "done";
const AGES = Array.from({ length: 98 }, (_, i) => String(i + 13));

function StepCounter({ step }: { step: number }) {
  const number = String(step).padStart(2, "0");
  const previous = useRef(number);
  const outgoing = useRef<HTMLSpanElement>(null);
  const incoming = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const last = previous.current;
    previous.current = number;
    if (last === number || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!outgoing.current || !incoming.current) return;

    outgoing.current.textContent = last;
    const animation = gsap.timeline()
      .fromTo(outgoing.current,
        { yPercent: 0, opacity: 1 },
        { yPercent: -80, opacity: 0, duration: 0.18, ease: "power1.in" },
      )
      .fromTo(incoming.current.children,
        { yPercent: 85, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.28, stagger: 0.045, ease: "power2.out" },
        0.1,
      );
    return () => { animation.revert(); };
  }, [number]);

  return (
    <span className="cast-count" aria-live="polite" aria-atomic="true">
      <span className="sr-only">Step {step} of {STEPS.length}</span>
      <b aria-hidden="true">
        <span ref={outgoing} className="cast-previous" />
        <span ref={incoming} className="cast-digits">
          {number.split("").map((digit, i) => <span key={i}>{digit}</span>)}
        </span>
      </b>
      <span aria-hidden="true"> / {String(STEPS.length).padStart(2, "0")}</span>
    </span>
  );
}

function ContinueButton({ children = "Continue" }: { children?: React.ReactNode }) {
  return (
    <button type="submit" className="cast-next">
      {children}
      <ArrowRight size={18} />
    </button>
  );
}

function isValidPhone(raw: string): boolean {
  const v = raw.trim();
  if (!/^\+?[\d\s().-]+$/.test(v)) return false;
  const digits = v.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
}

function isValidEmail(raw: string): boolean {
  const v = raw.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

export default function CastingAltPage({ previewRedesign = false }: { previewRedesign?: boolean }) {
  const variant = import.meta.env.DEV && previewRedesign ? "redesign" : "original";
  // A new variant must start with a fresh form, including photos and consent.
  return <CastingSession key={variant} variant={variant} />;
}

type Variant = "original" | "redesign";

function CastingSession({ variant }: { variant: Variant }) {
  const original = import.meta.env.PROD || variant === "original";
  const { citySlug: routeCitySlug } = useParams<{ citySlug?: string }>();
  const [searchParams] = useSearchParams();
  const [cities, setCities] = useState<CastingCity[]>([DEFAULT_NASHVILLE_CITY]);
  const [selectedCitySlug, setSelectedCitySlug] = useState<string | null>(null);
  const [step, setStep] = useState<CastingStep>("consent");
  const [consentChecked, setConsentChecked] = useState(false);
  const consentDialog = useRef<HTMLDialogElement>(null);
  const [cityQuery, setCityQuery] = useState("");
  const [age, setAge] = useState(24);
  const [photoBusy, setPhotoBusy] = useState(false);
  const cameraRequest = useRef(0);
  const [lovesLuxuryFashion, setLovesLuxuryFashion] = useState<boolean | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [selfiePreview, setSelfiePreview] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [instagram, setInstagram] = useState("");
  const [instaSuggestions, setInstaSuggestions] = useState<InstagramSuggestion[]>([]);
  const [instaSearching, setInstaSearching] = useState(false);
  const [instaSearchFallback, setInstaSearchFallback] = useState(false);
  const [instaDropdownOpen, setInstaDropdownOpen] = useState(false);
  const [instaActiveIndex, setInstaActiveIndex] = useState(-1);
  const [instaPickedHandle, setInstaPickedHandle] = useState<string | null>(null);
  const [brokenAvatars, setBrokenAvatars] = useState<Record<string, boolean>>({});
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const selfieFileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const instaInputRef = useRef<HTMLInputElement | null>(null);
  const instaBoxRef = useRef<HTMLDivElement | null>(null);
  const phoneInputRef = useRef<HTMLInputElement | null>(null);
  const emailInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = () => {
    cameraRequest.current++;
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

  // Keep existing standalone city links working even before the live list arrives.
  const route = (routeCitySlug || searchParams.get("city") || "").trim().toLowerCase();
  const requestedCity = route === "casting" || route === "lottery" ? "" : slugifyCityName(route);
  const initialCitySlug = requestedCity || cities.find((c) => c.isDefault)?.slug || cities[0].slug;
  const wheelCities = useMemo(() => {
    const ordered = cities.map(({ name, slug }) => ({ name, slug }));
    let first = ordered.findIndex((city) => city.slug === initialCitySlug);
    if (first < 0) {
      const name = initialCitySlug
        .split("-")
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ");
      first = ordered.length;
      ordered.push({ name, slug: initialCitySlug });
    }

    if (original) {
      // Rotate around the default without changing which cities are neighbors.
      const index = cities.findIndex((city) => city.isDefault);
      if (ordered.length <= 2 || index < 0) return ordered;
      const shift = (index - Math.floor(ordered.length / 2) + ordered.length) % ordered.length;
      return [...ordered.slice(shift), ...ordered.slice(0, shift)];
    }

    const middle = Math.floor(ordered.length / 2);
    const [initial] = ordered.splice(first, 1);
    ordered.splice(middle, 0, initial);
    return ordered;
  }, [cities, initialCitySlug, original]);

  const activeCity = wheelCities.find((c) => c.slug === (selectedCitySlug || initialCitySlug));
  useEffect(() => {
    if (step === "consent" && !activeCity) {
      setSelectedCitySlug(null);
      setConsentChecked(false);
      setError("That city is no longer available. Choose another city.");
    }
  }, [activeCity, step]);
  const selectCity = (slug: string) => {
    setSelectedCitySlug(slug);
    setCityQuery("");
    setError(null);
  };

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
    if (step === "insta") {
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
    if (step !== "insta") {
      setInstaSearching(false);
      setInstaDropdownOpen(false);
      return;
    }
    const q = extractInstagramUsername(instagram);
    if (
      q.length < 3 ||
      !isValidInstagramHandle(q) ||
      (instaPickedHandle && q.toLowerCase() === instaPickedHandle.toLowerCase())
    ) {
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
        const res = await fetch(`/api/instagram/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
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

  useEffect(() => {
    if (instaDropdownOpen && instaActiveIndex >= 0) {
      document.getElementById("insta-" + instaActiveIndex)?.scrollIntoView({ block: "nearest" });
    }
  }, [instaActiveIndex, instaDropdownOpen]);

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

  const preparePhoto = async (file: File, selfie: boolean) => {
    setPhotoBusy(true);
    setError(null);
    try {
      const jpeg = await prepareCastingPhoto(file);
      if (selfie) setSelfiePreview(jpeg);
      else setPhotoPreview(jpeg);
    } catch {
      setError("We couldn’t read this photo. Try a JPEG or PNG.");
    } finally {
      setPhotoBusy(false);
    }
  };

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

    stopCamera();
    const request = cameraRequest.current;
    setCameraStarting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1080 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      if (cameraRequest.current !== request) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      setCameraOpen(true);
    } catch {
      if (cameraRequest.current === request)
        setError("Camera unavailable. Choose a selfie from your library.");
    } finally {
      if (cameraRequest.current === request) setCameraStarting(false);
    }
  };

  const handleCaptureFrame = () => {
    const video = videoRef.current;
    if (!video?.videoWidth || !video.videoHeight) {
      setError("The camera is still starting. Try again in a moment.");
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setError("Camera unavailable. Choose a selfie from your library.");
      return;
    }

    // Mirror horizontally to match the selfie viewfinder
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    setPhotoBusy(true);
    canvas.toBlob(
      (blob) => {
        stopCamera();
        if (!blob) {
          setPhotoBusy(false);
          setError("Couldn’t capture your selfie. Please try again.");
          return;
        }
        void preparePhoto(new File([blob], "selfie.jpg", { type: "image/jpeg" }), true);
      },
      "image/jpeg",
      0.92,
    );
  };

  const advance = (next: CastingStep) => {
    setError(null);
    setStep(next);
  };

  const handleInstaContinue = (e: React.FormEvent) => {
    e.preventDefault();
    const username = extractInstagramUsername(instagram);
    if (!username) {
      setError("Enter your Instagram handle.");
      return;
    }
    if (!isValidInstagramHandle(username)) {
      setError("Enter a valid Instagram handle.");
      return;
    }
    setInstagram(username);
    setError(null);
    setStep("phone");
  };

  const handlePhoneContinue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidPhone(phone)) {
      setError("Enter a valid phone number.");
      return;
    }
    setError(null);
    setStep("email");
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (submitting) return;
    if (!activeCity || !consentChecked) {
      setSelectedCitySlug(null);
      setConsentChecked(false);
      advance("consent");
      setError("Please confirm your casting city and consent.");
      return;
    }
    if (!photoPreview || !selfiePreview || lovesLuxuryFashion === null) {
      advance(!photoPreview ? "uploadPhoto" : !selfiePreview ? "selfie" : "luxury");
      return;
    }
    if (navigator.onLine === false) {
      setError("You’re offline. Reconnect and submit again.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await submitAlternateApplication({
        formVariant: variant,
        consented: consentChecked,
        age,
        lovesLuxuryFashion,
        photoUrl: photoPreview,
        selfieUrl: selfiePreview,
        instagram,
        phone,
        email,
        city: activeCity.name,
        citySlug: activeCity.slug,
      });
      setStep("done");
      setSelfiePreview(null);
      setPhotoPreview(null);
    } catch {
      setError("Your application wasn’t saved. Your answers are still here. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const current = step === "done" ? STEPS.length : STEPS.indexOf(step);
  const selfie = step === "selfie";
  const preview = selfie ? selfiePreview : photoPreview;
  const busy = submitting || photoBusy;
  const goBack = () => {
    if (cameraOpen || cameraStarting) stopCamera();
    else if (current > 0) advance(STEPS[current - 1]);
  };

  const confirmCity = () => {
    if (!consentChecked || !activeCity || cityQuery.trim()) return;
    selectCity(activeCity.slug);
    advance("age");
  };

  const chooseLuxury = (choice: boolean) => {
    setLovesLuxuryFashion(choice);
    advance("uploadPhoto");
  };

  const cleanUsername = extractInstagramUsername(instagram);
  const canVerify = isValidInstagramHandle(cleanUsername);
  const instagramStep = step === "insta" && (
    <form
      onSubmit={handleInstaContinue}
      className="flex flex-col items-center"
      noValidate
    >
      {original ? (
        <label htmlFor="casting-insta" className="text-[11px] font-light tracking-[0.28em] sm:text-xs">INSTA</label>
      ) : (
        <h1><label htmlFor="casting-insta">Your Instagram</label></h1>
      )}
      <div ref={instaBoxRef} className={original ? "relative mt-5 w-64 sm:mt-6 sm:w-56 [@media(max-height:560px)]:mt-3" : "w-full"}>
        <div className={original ? "flex h-10 w-full items-center bg-white transition focus-within:ring-1 focus-within:ring-black/25 sm:h-9" : "cast-field"}>
          {original ? <span className="pl-3 text-neutral-400 sm:text-xs" aria-hidden>@</span> : <AtSign size={18} aria-hidden />}
          <input
            ref={instaInputRef}
            className={original ? "h-full w-full bg-transparent pr-2 pl-1 text-left text-[16px] font-normal tracking-[0.04em] text-black placeholder:text-neutral-300 outline-none sm:text-xs sm:tracking-[0.06em]" : undefined}
            id="casting-insta"
            type="text"
            role="combobox"
            aria-expanded={
              instaDropdownOpen && (instaSearching || instaSuggestions.length > 0)
            }
            aria-autocomplete="list"
            aria-controls={instaDropdownOpen ? "insta-suggestions-list" : undefined}
            aria-activedescendant={
              instaDropdownOpen && instaActiveIndex >= 0
                ? "insta-" + instaActiveIndex
                : undefined
            }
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
                  prev < instaSuggestions.length - 1 ? prev + 1 : 0,
                );
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setInstaActiveIndex((prev) =>
                  prev > 0 ? prev - 1 : instaSuggestions.length - 1,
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
              // Normalize on Continue so pasted and typed profile links both work.
              const cleaned = raw.replace(/^@+/, "");
              setInstaDropdownOpen(false);
              setInstaSearching(false);
              setInstaSearchFallback(false);
              setInstaSuggestions([]);
              setInstaActiveIndex(-1);
              setInstagram(cleaned);
              setInstaPickedHandle(null);
              if (error) setError(null);
            }}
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
            className={original ? "absolute top-full right-0 left-0 z-30 mt-1 max-h-44 overflow-y-auto border border-black/10 bg-white text-left shadow-md sm:max-h-56" : "cast-results text-left"}
          >
            {instaSuggestions.length === 0 && instaSearching ? (
              <li className="flex items-center justify-center gap-2 px-3 py-3 text-xs font-medium tracking-[0.2em] text-neutral-400 uppercase">
                <Loader2 className="h-3 w-3 animate-spin" strokeWidth={1.8} />
                <span>Searching Instagram...</span>
              </li>
            ) : (
              instaSuggestions.map((u, idx) => {
                const isActive = idx === instaActiveIndex;
                const showImg = Boolean(u.profilePicUrl) && !brokenAvatars[u.username];
                return (
                  <li
                    key={u.username}
                    id={"insta-" + idx}
                    role="option"
                    aria-selected={isActive}
                  >
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handleSelectInstaSuggestion(u)}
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
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-neutral-200 text-xs font-medium text-neutral-600 uppercase">
                          {u.username.charAt(0)}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <span className="truncate text-sm font-medium tracking-[0.03em] text-black">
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
                          <p className="truncate text-xs text-neutral-500">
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
      {canVerify &&
        !error &&
        !instaDropdownOpen &&
        !instaSearching &&
        instaSearchFallback && (
          <a
            href={`https://www.instagram.com/${encodeURIComponent(cleanUsername)}/`}
            target="_blank"
            rel="noopener noreferrer"
            className={original ? "mt-2.5 inline-flex items-center gap-0.5 text-[9px] font-medium tracking-[0.18em] text-neutral-500 uppercase transition hover:text-black" : "mt-3 inline-flex max-w-full items-center gap-1 text-sm text-neutral-700"}
          >
            <span className="truncate">{original ? "Confirm" : "Check"} @{cleanUsername}</span>
            <ArrowUpRight className="h-2.5 w-2.5" strokeWidth={1.8} />
          </a>
        )}
      {original ? (
        <button type="submit" aria-label="Continue" className="mt-5 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-black text-white transition hover:bg-neutral-800 active:scale-[0.96]">
          <ChevronRight className="h-4 w-4" strokeWidth={1.6} />
        </button>
      ) : <ContinueButton />}
    </form>
  );

  const consentModal = (
    <dialog
      ref={consentDialog}
      aria-labelledby="casting-consent-title"
      className={original
        ? "m-auto w-full max-w-[488px] bg-transparent px-5 backdrop:bg-black/50 backdrop:backdrop-blur-sm [&_h2]:text-[10px] [&_p.font-semibold]:text-[10px] [&_button]:text-[9px] [&_button.h-12]:h-8 [&_.space-y-4]:text-[11px] [&>div]:rounded-none"
        : "m-auto w-full max-w-md bg-transparent px-3 backdrop:bg-black/50 backdrop:backdrop-blur-sm"}
      onClick={() => consentDialog.current?.close()}
    >
      <div
        className="flex max-h-[82dvh] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-[#F5F5F5] text-left text-[#1A1A1A] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-black/10 px-6 py-4">
          <h2
            id="casting-consent-title"
            className="text-xs font-medium tracking-[0.26em] text-black uppercase"
          >
            CASTING CALL CONSENT &amp; RELEASE
          </h2>
          <button
            type="button"
            onClick={() => consentDialog.current?.close()}
            aria-label="Close consent form"
            className="cursor-pointer p-1 text-neutral-500 transition hover:text-black"
          >
            <X className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-6 py-5 text-sm leading-relaxed text-neutral-700">
          <p>
            By submitting an application to this private luxury fashion casting call
            (&ldquo;Casting&rdquo;), you voluntarily agree to the following terms:
          </p>

          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-black uppercase">
              1. Voluntary Submission &amp; Eligibility
            </p>
            <p className="mt-1">
              You confirm that all information you provide—including your age, uploaded
              photograph, live selfie, Instagram handle, phone number, and email address—is
              accurate and belongs to you. If you are under 18 years of age, you confirm you have
              the permission of a parent or legal guardian to apply.
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-black uppercase">
              2. Use of Photos &amp; Casting Materials
            </p>
            <p className="mt-1">
              You grant the casting directors, creative team, and production partners permission
              to store, review, and internally share your submitted photographs, selfie, and
              public social media profile strictly for casting evaluation, talent selection, and
              production planning. Any commercial campaign photography, video, or public usage if
              you are selected will be governed by a separate talent release agreement prior to
              filming or shooting.
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-black uppercase">
              3. No Guarantee of Selection
            </p>
            <p className="mt-1">
              Submitting an application does not guarantee selection, callback, booking, or
              compensation. All casting decisions are made at the sole discretion of the
              production team.
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-black uppercase">
              4. Confidentiality
            </p>
            <p className="mt-1">
              You agree to treat any non-public campaign details, shoot dates, locations, or brand
              information shared with you during the casting or callback process as strictly
              confidential.
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-black uppercase">
              5. Contact &amp; Data Privacy
            </p>
            <p className="mt-1">
              You consent to being contacted by the casting team via phone, SMS, email, or
              Instagram regarding your application, callbacks, or scheduling. Your personal
              details will not be sold to third parties, and you may request removal of your
              submission at any time.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-black/10 px-6 py-4">
          <button
            type="button"
            onClick={() => consentDialog.current?.close()}
            className="cursor-pointer text-xs font-medium tracking-[0.22em] text-neutral-500 uppercase transition hover:text-black"
          >
            CLOSE
          </button>
          <button
            type="button"
            onClick={() => {
              setConsentChecked(true);
              consentDialog.current?.close();
            }}
            className="inline-flex h-12 cursor-pointer items-center justify-center rounded-full bg-black px-6 text-xs font-medium tracking-[0.22em] text-white uppercase transition hover:bg-neutral-800 active:scale-[0.98]"
          >
            I AGREE
          </button>
        </div>
      </div>
    </dialog>
  );

  if (original) {
    return (
      <OriginalCastingForm
        step={step}
        cities={wheelCities}
        selectedSlug={activeCity?.slug}
        selectCity={selectCity}
        consentChecked={consentChecked}
        setConsentChecked={setConsentChecked}
        openConsent={() => consentDialog.current?.showModal()}
        onConsent={confirmCity}
        onAge={(value) => {
          setAge(value);
          advance("luxury");
        }}
        onLuxury={chooseLuxury}
        photo={{ uploadInputRef, selfieFileInputRef, videoRef, photoPreview, selfiePreview,
          cameraOpen, cameraStarting, handleOpenCamera, handleCaptureFrame, stopCamera,
          preparePhoto, busy, onContinue: () => advance(selfie ? "insta" : "selfie") }}
        contact={{ phoneInputRef, phone, setPhone, handlePhoneContinue,
          emailInputRef, email, setEmail, handleFinalSubmit, submitting }}
        error={error}
        setError={setError}
      >
        {instagramStep}
        {consentModal}
      </OriginalCastingForm>
    );
  }

  return (
    <main className="casting">
      <header className="cast-heading">
        <div className="cast-emblem" aria-hidden="true" />
        {step === "consent" && <h1 className="cast-brand">Luxury Fashion Casting Call</h1>}
      </header>
      <section className="cast-panel" aria-label="Casting application">
        <div className="cast-step" key={step}>
          {step === "consent" && (
            <>
              <CastingWheel
                label="Casting city"
                options={wheelCities.map((c) => c.name)}
                index={activeCity ? wheelCities.indexOf(activeCity) : 0}
                onPick={(i) => selectCity(wheelCities[i].slug)}
              />
              <CitySearch
                query={cityQuery}
                onQuery={setCityQuery}
                cities={wheelCities}
                onSelect={selectCity}
              />
              <div className="cast-consent">
                <input
                  id="casting-consent-checkbox"
                  type="checkbox"
                  checked={consentChecked}
                  aria-label="I have read the consent form"
                  onChange={(e) => setConsentChecked(e.target.checked)}
                />
                <span>
                  <label htmlFor="casting-consent-checkbox">I have read the </label>
                  <button type="button" onClick={() => consentDialog.current?.showModal()}>
                    consent form
                  </button>
                </span>
              </div>
              <button
                type="button"
                className="cast-next"
                disabled={!consentChecked || !activeCity || !!cityQuery.trim()}
                onClick={confirmCity}
              >
                I consent <ArrowRight size={18} />
              </button>
            </>
          )}

          {step === "age" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                advance("luxury");
              }}
            >
              <h1>Age</h1>
              <CastingWheel
                label="Age"
                options={AGES}
                index={age - 13}
                numeric
                onPick={(i) => setAge(i + 13)}
              />
              <ContinueButton>I’m {age} years old</ContinueButton>
            </form>
          )}

          {step === "luxury" && (
            <>
              <h1>
                Do you love
                <br />
                luxury fashion?
              </h1>
              <div className="cast-pair">
                {[true, false].map((choice) => (
                  <button
                    key={String(choice)}
                    type="button"
                    className="cast-next"
                    aria-pressed={lovesLuxuryFashion === choice}
                    onClick={() => chooseLuxury(choice)}
                  >
                    {choice ? "Yes" : "No"}
                    {lovesLuxuryFashion === choice && <Check size={16} />}
                  </button>
                ))}
              </div>
            </>
          )}

          {(step === "uploadPhoto" || selfie) && (
            <>
              <h1>{selfie ? "Add a selfie" : "Your profile photo"}</h1>
              <input
                ref={selfie ? selfieFileInputRef : uploadInputRef}
                type="file"
                accept="image/*"
                hidden
                disabled={busy || cameraStarting}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void preparePhoto(file, selfie);
                }}
              />
              <div
                className={cameraOpen || preview ? "cast-portrait" : "cast-portrait cast-photo-picker"}
              >
                {cameraOpen ? (
                  <video ref={videoRef} autoPlay playsInline muted />
                ) : preview ? (
                  <img src={preview} alt={selfie ? "Your selfie" : "Your profile photo"} />
                ) : (
                  <button
                    type="button"
                    disabled={busy || cameraStarting}
                    onClick={selfie ? handleOpenCamera : () => uploadInputRef.current?.click()}
                  >
                    {cameraStarting || busy ? (
                      <Loader2 className="animate-spin" />
                    ) : selfie ? (
                      <Camera />
                    ) : (
                      <Upload />
                    )}
                    {busy
                      ? "Preparing photo…"
                      : cameraStarting
                        ? "Starting camera…"
                        : selfie
                          ? "Open camera"
                          : "Choose photo"}
                  </button>
                )}
              </div>
              {cameraOpen ? (
                <button
                  type="button"
                  className="cast-next"
                  onClick={handleCaptureFrame}
                  disabled={busy}
                >
                  <Camera size={18} /> Capture selfie
                </button>
              ) : (
                preview && (
                  <button
                    type="button"
                    className="cast-next"
                    disabled={busy || cameraStarting}
                    onClick={() => advance(selfie ? "insta" : "selfie")}
                  >
                    {busy ? "Preparing photo…" : "Use this photo"} <ArrowRight size={18} />
                  </button>
                )
              )}
              <div className="cast-actions">
                {selfie && preview && !cameraOpen && (
                  <button
                    type="button"
                    disabled={busy || cameraStarting}
                    onClick={handleOpenCamera}
                  >
                    Retake
                  </button>
                )}
                {(selfie || preview) && (
                  <button
                    type="button"
                    disabled={busy || cameraStarting}
                    onClick={() => {
                      stopCamera();
                      (selfie ? selfieFileInputRef : uploadInputRef).current?.click();
                    }}
                  >
                    {preview ? "Change photo" : "Choose from library"}
                  </button>
                )}
              </div>
            </>
          )}

          {instagramStep}

          {(step === "phone" || step === "email") && (
            <form onSubmit={step === "phone" ? handlePhoneContinue : handleFinalSubmit} noValidate>
              <h1>
                <label htmlFor={"casting-" + step}>
                  {step === "phone" ? "Your phone number" : "Your email"}
                </label>
              </h1>
              <div className="cast-field">
                {step === "phone" ? (
                  <>
                    <Phone size={18} aria-hidden />
                    <input
                      ref={phoneInputRef}
                      id="casting-phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="(555) 123-4567"
                      value={phone}
                      maxLength={32}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        setError(null);
                      }}
                    />
                  </>
                ) : (
                  <>
                    <Mail size={18} aria-hidden />
                    <input
                      ref={emailInputRef}
                      id="casting-email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      autoCapitalize="none"
                      spellCheck={false}
                      value={email}
                      maxLength={254}
                      disabled={submitting}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setError(null);
                      }}
                    />
                  </>
                )}
              </div>
              {step === "phone" ? (
                <ContinueButton />
              ) : (
                <button type="submit" className="cast-next" disabled={submitting}>
                  {submitting ? (
                    <>
                      Saving application <Loader2 size={18} className="animate-spin" />
                    </>
                  ) : (
                    <>
                      Submit application <ArrowRight size={18} />
                    </>
                  )}
                </button>
              )}
              {submitting && (
                <p role="status" className="cast-help">
                  Keep this page open until your application is confirmed.
                </p>
              )}
            </form>
          )}

          {step === "done" && (
            <div role="status">
              <Check className="mx-auto mb-6 rounded-full bg-black p-3 text-white" size={48} />
              <h1>Application received</h1>
            </div>
          )}
          {error && (
            <p className="cast-error" role="alert">
              {error}
            </p>
          )}
        </div>
        {current > 0 && step !== "done" && (
          <button type="button" className="cast-back" disabled={busy} onClick={goBack}>
            <ArrowLeft size={16} /> {cameraOpen || cameraStarting ? "Cancel camera" : "Back"}
          </button>
        )}
      </section>
      {step !== "done" && <StepCounter step={current + 1} />}

      {consentModal}
    </main>
  );
}
