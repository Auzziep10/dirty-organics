import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  updateDoc,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { COLLECTIONS, db, storage } from "./firebase";
import { CastingApplicant, CastingStatus } from "../types/store";

const LOCAL_STORAGE_KEY = "do_casting_applicants_v1";
const LOCAL_EVENT = "do-casting-local-updated";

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
}): Promise<{ id: string; storageMode: "firebase" | "local" }> {
  const createdAt = new Date().toISOString();
  const normalizedInsta = normalizeInstagramHandle(input.instagram);
  const trimmedPhone = input.phone.trim();
  const trimmedEmail = input.email.trim();
  const combinedContact = [trimmedPhone, trimmedEmail].filter(Boolean).join(" · ");
  const safeHandle = normalizedInsta.replace(/[^a-zA-Z0-9_-]/g, "") || "applicant";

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
