import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { COLLECTIONS, db, storage } from "./firebase";
import { CastingApplicant, CastingCity, CastingStatus } from "../types/store";

const LOCAL_STORAGE_KEY = "do_casting_applicants_v1";
const LOCAL_EVENT = "do-casting-local-updated";
const LOCAL_CITIES_KEY = "do_casting_cities_v1";
const LOCAL_CITIES_EVENT = "do-casting-cities-updated";

export const DEFAULT_CASTING_DOMAIN = "https://dirtylottery.com";

export const DEFAULT_NASHVILLE_CITY: CastingCity = {
  id: "nashville",
  name: "Nashville",
  slug: "nashville",
  isDefault: true,
  active: true,
  createdAt: "2026-12-15T00:00:00.000Z",
};

export function slugifyCityName(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

function readLocalCities(): CastingCity[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_CITIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalCities(list: CastingCity[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_CITIES_KEY, JSON.stringify(list));
    window.dispatchEvent(new Event(LOCAL_CITIES_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

function readLocalApplicants(): CastingApplicant[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalApplicants(list: CastingApplicant[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(list));
    window.dispatchEvent(new Event(LOCAL_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Resizes and compresses an uploaded photo on an offscreen canvas so it uploads
 * quickly over mobile connections and fits safely under Firestore size limits
 * if Storage rules are not yet enabled.
 */
export async function compressCastingPhoto(
  file: File,
  maxDim = 900,
  quality = 0.8
): Promise<{ blob: Blob; dataUrl: string }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read selected image."));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable.");
    ctx.drawImage(img, 0, 0, width, height);

    const dataUrl = canvas.toDataURL("image/jpeg", quality);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Image compression failed."))),
        "image/jpeg",
        quality
      );
    });

    return { blob, dataUrl };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function extractInstagramUsername(raw: string): string {
  const trimmed = raw.trim();
  return trimmed
    .replace(/^(?:https?:\/\/)?(?:www\.)?(?:instagram\.com|instagr\.am)\//i, "")
    .replace(/[/?#].*$/, "")
    .replace(/^@+/, "")
    .replace(/\s+/g, "")
    .trim();
}

export function normalizeInstagramHandle(raw: string): string {
  const username = extractInstagramUsername(raw);
  return username ? `@${username}` : "";
}

/**
 * Enforces Instagram's username rules:
 * 1–30 chars, only letters/numbers/periods/underscores,
 * cannot start or end with a period or contain consecutive periods.
 */
export function isValidInstagramHandle(raw: string): boolean {
  const username = extractInstagramUsername(raw);
  if (!username || username.length > 30) return false;
  if (!/^[a-zA-Z0-9._]+$/.test(username)) return false;
  if (username.startsWith(".") || username.endsWith(".") || username.includes("..")) {
    return false;
  }
  return true;
}

async function uploadCastingPhoto(
  file: File | null,
  fallbackUrl: string,
  safeHandle: string,
  suffix: string
): Promise<string> {
  if (!file) return fallbackUrl;

  const { blob, dataUrl } = await compressCastingPhoto(file, 900, 0.8);
  try {
    const storageRef = ref(
      storage,
      `dirty-organics/casting/${Date.now()}-${safeHandle}-${suffix}.jpg`
    );
    await uploadBytes(storageRef, blob, { contentType: "image/jpeg" });
    return await getDownloadURL(storageRef);
  } catch {
    // If Firebase Storage rules haven't been added yet for dirty-organics/casting,
    // keep a compact compressed data URL so the photo still saves cleanly.
    try {
      const compact = await compressCastingPhoto(file, 600, 0.72);
      return compact.dataUrl;
    } catch {
      return dataUrl;
    }
  }
}

export async function submitCastingApplication(input: {
  age: number;
  lovesLuxuryFashion: boolean;
  photoFile: File | null;
  photoPreviewUrl?: string;
  selfieFile?: File | null;
  selfiePreviewUrl?: string;
  instagram: string;
  phone: string;
  email: string;
  city?: string;
  citySlug?: string;
}): Promise<{ id: string; storageMode: "firebase" | "local" }> {
  const createdAt = new Date().toISOString();
  const normalizedInsta = normalizeInstagramHandle(input.instagram);
  const trimmedPhone = input.phone.trim();
  const trimmedEmail = input.email.trim();
  const combinedContact = [trimmedPhone, trimmedEmail].filter(Boolean).join(" · ");
  const safeHandle = normalizedInsta.replace(/[^a-zA-Z0-9_-]/g, "") || "applicant";
  const resolvedCity = input.city?.trim() || DEFAULT_NASHVILLE_CITY.name;
  const resolvedSlug = input.citySlug?.trim() || slugifyCityName(resolvedCity) || DEFAULT_NASHVILLE_CITY.slug;

  const [photoUrl, selfieUrl] = await Promise.all([
    uploadCastingPhoto(input.photoFile, input.photoPreviewUrl || "", safeHandle, "upload"),
    uploadCastingPhoto(input.selfieFile ?? null, input.selfiePreviewUrl || "", safeHandle, "selfie"),
  ]);

  const payload = {
    consented: true,
    age: input.age,
    lovesLuxuryFashion: input.lovesLuxuryFashion,
    photoUrl,
    ...(selfieUrl ? { selfieUrl } : {}),
    instagram: normalizedInsta,
    phone: trimmedPhone,
    email: trimmedEmail,
    contact: combinedContact,
    city: resolvedCity,
    citySlug: resolvedSlug,
    status: "new" as CastingStatus,
    notes: "",
    createdAt,
  };

  try {
    const docRef = await addDoc(collection(db, COLLECTIONS.casting), payload);
    return { id: docRef.id, storageMode: "firebase" };
  } catch {
    // Graceful local fallback so localhost testing works even before Firestore rules are updated
    const localId = `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const existing = readLocalApplicants();
    writeLocalApplicants([
      { id: localId, ...payload, source: "local" },
      ...existing,
    ]);
    return { id: localId, storageMode: "local" };
  }
}

// Keep both JPEGs with the applicant in one Firestore write. No public storage
// links or temporary blob URLs. Leave ample room for the rest of the document.
export async function prepareCastingPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx || !image.naturalWidth || !image.naturalHeight) throw new Error("Unreadable image");
    for (const size of [900, 720, 540, 360]) {
      const scale = Math.min(1, size / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const jpeg = canvas.toDataURL("image/jpeg", 0.8);
      if (jpeg.startsWith("data:image/jpeg;base64,") && jpeg.length <= 420_000) return jpeg;
    }
    throw new Error("Image too large");
  } finally {
    URL.revokeObjectURL(url);
  }
}

type CastingSubmission = Required<Pick<CastingApplicant,
  "formVariant" | "consented" | "age" | "lovesLuxuryFashion" | "photoUrl" | "selfieUrl" |
  "instagram" | "phone" | "email" | "city" | "citySlug"
>>;

export async function submitAlternateApplication(input: CastingSubmission) {
  const phone = input.phone.trim();
  const email = input.email.trim();
  const instagram = normalizeInstagramHandle(input.instagram);
  if (!input.consented || !input.city.trim() || !input.citySlug || !phone || !email ||
      !isValidInstagramHandle(instagram) || typeof input.lovesLuxuryFashion !== "boolean" ||
      !Number.isInteger(input.age) || input.age < 13 || input.age > 110 ||
      !input.photoUrl || !input.selfieUrl) {
    throw new Error("Incomplete casting application");
  }
  const payload: Omit<CastingApplicant, "id" | "source"> = {
    ...input,
    instagram,
    phone,
    email,
    contact: [phone, email].join(" · "),
    status: "new",
    notes: "",
    createdAt: new Date().toISOString(),
  };
  // Rejections must reach the form. A browser-only save never reaches casting staff.
  return addDoc(collection(db, COLLECTIONS.casting), payload);
}

export function subscribeToCastingApplicants(
  onUpdate: (applicants: CastingApplicant[]) => void
): () => void {
  let remoteDocs: CastingApplicant[] = [];

  const emit = () => {
    const localDocs = readLocalApplicants();
    const merged = new Map<string, CastingApplicant>();
    for (const item of localDocs) {
      merged.set(item.id, { ...item, source: "local" });
    }
    for (const item of remoteDocs) {
      merged.set(item.id, { ...item, source: "firebase" });
    }
    const sorted = Array.from(merged.values()).sort((a, b) =>
      (b.createdAt ?? "").localeCompare(a.createdAt ?? "")
    );
    onUpdate(sorted);
  };

  const handleLocalChange = () => emit();
  if (typeof window !== "undefined") {
    window.addEventListener(LOCAL_EVENT, handleLocalChange);
    window.addEventListener("storage", handleLocalChange);
  }

  const q = query(collection(db, COLLECTIONS.casting));
  const unsubRemote = onSnapshot(
    q,
    (snap) => {
      remoteDocs = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CastingApplicant, "id">),
        source: "firebase" as const,
      }));
      emit();
    },
    () => {
      remoteDocs = [];
      emit();
    }
  );

  // Emit local entries immediately so UI is responsive right away
  emit();

  return () => {
    unsubRemote();
    if (typeof window !== "undefined") {
      window.removeEventListener(LOCAL_EVENT, handleLocalChange);
      window.removeEventListener("storage", handleLocalChange);
    }
  };
}

export async function updateCastingApplicant(
  applicant: Pick<CastingApplicant, "id" | "source">,
  patch: Partial<Pick<CastingApplicant, "status" | "notes">>
): Promise<void> {
  if (applicant.source === "local" || applicant.id.startsWith("local-")) {
    const list = readLocalApplicants().map((item) =>
      item.id === applicant.id ? { ...item, ...patch } : item
    );
    writeLocalApplicants(list);
    return;
  }
  await updateDoc(doc(db, COLLECTIONS.casting, applicant.id), patch);
}

export async function deleteCastingApplicant(
  applicant: Pick<CastingApplicant, "id" | "source">
): Promise<void> {
  if (applicant.source === "local" || applicant.id.startsWith("local-")) {
    const list = readLocalApplicants().filter((item) => item.id !== applicant.id);
    writeLocalApplicants(list);
    return;
  }
  await deleteDoc(doc(db, COLLECTIONS.casting, applicant.id));
}

// ============================================================================
// CASTING CITIES (Multi-City Stealth Routing)
// ============================================================================

export function subscribeToCastingCities(
  onUpdate: (cities: CastingCity[]) => void
): () => void {
  let remoteCities: CastingCity[] = [];
  let hasRemoteSnapshot = false;

  const emit = () => {
    const localCities = readLocalCities();
    const merged = new Map<string, CastingCity>();
    for (const c of localCities) {
      merged.set(c.slug, { ...c, source: "local" });
    }
    for (const c of remoteCities) {
      merged.set(c.slug, { ...c, source: "firebase" });
    }
    let list = Array.from(merged.values());
    // Seed Nashville as the built-in default if no cities have been created yet
    if (list.length === 0) {
      list = [{ ...DEFAULT_NASHVILLE_CITY, source: hasRemoteSnapshot ? "firebase" : "local" }];
    }
    // Sort default city first, then by creation time
    list.sort((a, b) => {
      if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
      return (a.createdAt ?? "").localeCompare(b.createdAt ?? "");
    });
    onUpdate(list);
  };

  const handleLocalChange = () => emit();
  if (typeof window !== "undefined") {
    window.addEventListener(LOCAL_CITIES_EVENT, handleLocalChange);
    window.addEventListener("storage", handleLocalChange);
  }

  const q = query(collection(db, COLLECTIONS.castingCities));
  const unsubRemote = onSnapshot(
    q,
    (snap) => {
      hasRemoteSnapshot = true;
      remoteCities = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CastingCity, "id">),
        source: "firebase" as const,
      }));
      emit();
    },
    () => {
      remoteCities = [];
      emit();
    }
  );

  emit();

  return () => {
    unsubRemote();
    if (typeof window !== "undefined") {
      window.removeEventListener(LOCAL_CITIES_EVENT, handleLocalChange);
      window.removeEventListener("storage", handleLocalChange);
    }
  };
}

export async function createCastingCity(
  input: { name: string; slug?: string; isDefault?: boolean },
  existingCities: CastingCity[]
): Promise<CastingCity> {
  const name = input.name.trim();
  const slug = slugifyCityName(input.slug || name);
  if (!name || !slug) {
    throw new Error("Please enter a valid city name.");
  }

  const shouldBeDefault = Boolean(input.isDefault) || existingCities.length === 0;
  const createdAt = new Date().toISOString();
  const record: Omit<CastingCity, "id" | "source"> = {
    name,
    slug,
    isDefault: shouldBeDefault,
    active: true,
    createdAt,
  };

  try {
    // Ensure Nashville is persisted if this is the first Firestore write alongside it
    const hasOnlySeededNashville =
      existingCities.length === 1 &&
      existingCities[0].slug === DEFAULT_NASHVILLE_CITY.slug &&
      existingCities[0].id === DEFAULT_NASHVILLE_CITY.id &&
      slug !== DEFAULT_NASHVILLE_CITY.slug;

    if (hasOnlySeededNashville) {
      await setDoc(doc(db, COLLECTIONS.castingCities, DEFAULT_NASHVILLE_CITY.slug), {
        name: DEFAULT_NASHVILLE_CITY.name,
        slug: DEFAULT_NASHVILLE_CITY.slug,
        isDefault: !shouldBeDefault,
        active: true,
        createdAt: DEFAULT_NASHVILLE_CITY.createdAt,
      });
    }

    if (shouldBeDefault) {
      await Promise.all(
        existingCities
          .filter((c) => c.slug !== slug && c.isDefault && c.source === "firebase")
          .map((c) =>
            updateDoc(doc(db, COLLECTIONS.castingCities, c.id), { isDefault: false }).catch(
              () => {}
            )
          )
      );
    }

    await setDoc(doc(db, COLLECTIONS.castingCities, slug), record);
    return { id: slug, ...record, source: "firebase" };
  } catch {
    const base = readLocalCities();
    const updated = base
      .filter((c) => c.slug !== slug)
      .map((c) => (shouldBeDefault ? { ...c, isDefault: false } : c));
    const created: CastingCity = { id: slug, ...record, source: "local" };
    writeLocalCities([...updated, created]);
    return created;
  }
}

export async function setDefaultCastingCity(
  target: CastingCity,
  allCities: CastingCity[]
): Promise<void> {
  try {
    // Upsert target as default and unset all other cities in Firestore
    await Promise.all(
      allCities.map((c) =>
        setDoc(
          doc(db, COLLECTIONS.castingCities, c.slug),
          {
            name: c.name,
            slug: c.slug,
            isDefault: c.slug === target.slug,
            active: c.active,
            createdAt: c.createdAt || new Date().toISOString(),
          },
          { merge: true }
        )
      )
    );
  } catch {
    const updated = allCities.map((c) => ({
      ...c,
      isDefault: c.slug === target.slug,
    }));
    writeLocalCities(updated);
  }
}

export async function deleteCastingCity(city: CastingCity): Promise<void> {
  if (city.source === "local") {
    writeLocalCities(readLocalCities().filter((c) => c.slug !== city.slug));
    return;
  }
  await deleteDoc(doc(db, COLLECTIONS.castingCities, city.id));
}
