import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { COLLECTIONS, db, storage } from "./firebase";
import {
  DEFAULT_ARCHIVE,
  DEFAULT_PRODUCT,
  DEFAULT_SITE_COPY,
  DEFAULT_SITE_IMAGES,
} from "../data/defaultStore";
import {
  ArchiveEntry,
  AssignedPiece,
  CartItem,
  OrderRecord,
  Product,
} from "../types/store";

function mergeProduct(raw?: Partial<Product>): Product {
  if (!raw) return DEFAULT_PRODUCT;
  return {
    ...DEFAULT_PRODUCT,
    ...raw,
    variants:
      Array.isArray(raw.variants) && raw.variants.length > 0
        ? raw.variants.map((v, i) => ({
            ...(DEFAULT_PRODUCT.variants[i] ?? DEFAULT_PRODUCT.variants[0]),
            ...v,
          }))
        : DEFAULT_PRODUCT.variants,
    siteImages: {
      ...DEFAULT_SITE_IMAGES,
      ...(raw.siteImages ?? {}),
    },
    siteCopy: {
      ...DEFAULT_SITE_COPY,
      ...(raw.siteCopy ?? {}),
    },
  };
}

export function subscribeToPrimaryProduct(
  onUpdate: (product: Product) => void
): () => void {
  const productRef = doc(db, COLLECTIONS.products, DEFAULT_PRODUCT.id);
  return onSnapshot(
    productRef,
    (snap) => {
      if (snap.exists()) {
        onUpdate(mergeProduct(snap.data() as Partial<Product>));
      } else {
        onUpdate(DEFAULT_PRODUCT);
      }
    },
    () => {
      onUpdate(DEFAULT_PRODUCT);
    }
  );
}

export async function savePrimaryProduct(product: Product): Promise<void> {
  const productRef = doc(db, COLLECTIONS.products, DEFAULT_PRODUCT.id);
  await setDoc(
    productRef,
    {
      ...product,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
}

export async function uploadStoreImage(
  file: File,
  slotKey: string
): Promise<string> {
  const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storageRef = ref(
    storage,
    `dirty-organics/images/${slotKey}-${Date.now()}-${cleanName}`
  );
  await uploadBytes(storageRef, file, { contentType: file.type });
  return getDownloadURL(storageRef);
}

/**
 * Atomically reserves the exact next serialized piece number(s) per colorway
 * inside a Firestore transaction, updates soldCount live, and logs the order.
 */
export async function claimPiecesAndCreateOrder(input: {
  customerName: string;
  customerEmail: string;
  shippingAddress: string;
  items: CartItem[];
  subtotal: number;
}): Promise<{ orderId: string; assignedPieces: AssignedPiece[] }> {
  const productRef = doc(db, COLLECTIONS.products, DEFAULT_PRODUCT.id);
  const orderRef = doc(collection(db, COLLECTIONS.orders));

  const assignedPieces = await runTransaction(db, async (tx) => {
    const snap = await tx.get(productRef);
    const current = snap.exists()
      ? mergeProduct(snap.data() as Partial<Product>)
      : mergeProduct();

    const updatedVariants = current.variants.map((v) => ({ ...v }));
    const pieces: AssignedPiece[] = [];

    for (const item of input.items) {
      const variant = updatedVariants.find((v) => v.id === item.variantId);
      if (!variant) {
        throw new Error(`Colorway "${item.variantName}" is no longer available.`);
      }
      const remaining = Math.max(0, variant.totalQuantity - variant.soldCount);
      if (item.quantity > remaining) {
        throw new Error(
          `Only ${remaining} piece(s) left in ${variant.name}.`
        );
      }
      for (let i = 0; i < item.quantity; i++) {
        variant.soldCount += 1;
        pieces.push({
          variantId: variant.id,
          variantName: variant.name,
          size: item.size,
          pieceNumber: variant.soldCount,
          totalForColor: variant.totalQuantity,
        });
      }
    }

    tx.set(
      productRef,
      {
        ...current,
        variants: updatedVariants,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );

    const orderDoc: Omit<OrderRecord, "id"> = {
      customerName: input.customerName,
      customerEmail: input.customerEmail,
      shippingAddress: input.shippingAddress,
      items: input.items,
      assignedPieces: pieces,
      subtotal: input.subtotal,
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    tx.set(orderRef, orderDoc);
    return pieces;
  });

  return { orderId: orderRef.id, assignedPieces };
}

export function subscribeToOrders(
  onUpdate: (orders: OrderRecord[]) => void
): () => void {
  const q = query(
    collection(db, COLLECTIONS.orders),
    orderBy("createdAt", "desc")
  );
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<OrderRecord, "id">),
        }))
      );
    },
    () => {
      onUpdate([]);
    }
  );
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderRecord["status"]
): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.orders, orderId), { status });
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

export function subscribeToAllArchive(
  onUpdate: (entries: ArchiveEntry[]) => void
): () => void {
  const q = query(collection(db, COLLECTIONS.archive));
  return onSnapshot(
    q,
    (snap) => {
      const docs = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ArchiveEntry, "id">),
      }));
      docs.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
      onUpdate(docs);
    },
    () => {
      onUpdate([]);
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

export async function updateArchiveStatus(
  entryId: string,
  status: "approved" | "pending"
): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.archive, entryId), { status });
}

export async function deleteArchiveEntry(entryId: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTIONS.archive, entryId));
}
