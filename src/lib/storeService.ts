import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";
import { COLLECTIONS, db } from "./firebase";
import { DEFAULT_ARCHIVE, DEFAULT_PRODUCT } from "../data/defaultStore";
import { ArchiveEntry, OrderRecord, Product } from "../types/store";

export function subscribeToPrimaryProduct(
  onUpdate: (product: Product) => void
): () => void {
  const ref = doc(db, COLLECTIONS.products, DEFAULT_PRODUCT.id);
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        onUpdate({ ...DEFAULT_PRODUCT, ...(snap.data() as Partial<Product>) });
      } else {
        onUpdate(DEFAULT_PRODUCT);
      }
    },
    () => {
      // Fallback gracefully if rules or network prevent read
      onUpdate(DEFAULT_PRODUCT);
    }
  );
}

export function subscribeToArchive(
  onUpdate: (entries: ArchiveEntry[]) => void
): () => void {
  const q = query(
    collection(db, COLLECTIONS.archive),
    where("status", "==", "approved")
  );
  return onSnapshot(
    q,
    (snap) => {
      if (!snap.empty) {
        const docs = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ArchiveEntry, "id">),
        }));
        onUpdate(docs);
      } else {
        onUpdate(DEFAULT_ARCHIVE);
      }
    },
    () => {
      onUpdate(DEFAULT_ARCHIVE);
    }
  );
}

export async function submitArchiveEntry(
  entry: Omit<ArchiveEntry, "id" | "status" | "createdAt">
): Promise<string> {
  const docRef = await addDoc(collection(db, COLLECTIONS.archive), {
    ...entry,
    status: "pending",
    createdAt: new Date().toISOString(),
  });
  return docRef.id;
}

export async function createOrder(order: OrderRecord): Promise<string> {
  const docRef = await addDoc(collection(db, COLLECTIONS.orders), {
    ...order,
    createdAt: new Date().toISOString(),
  });
  return docRef.id;
}
