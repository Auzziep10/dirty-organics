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
  DEFAULT_CAMERA_SCREEN_BOX,
  DEFAULT_PRODUCT,
  DEFAULT_SITE_COPY,
  DEFAULT_SITE_IMAGES,
} from "../data/defaultStore";
import {
  ArchiveEntry,
  AssignedPiece,
  CartItem,
  GarmentSize,
  OrderRecord,
  Product,
  SizeInventory,
  StructuredAddress,
} from "../types/store";

const ALL_SIZES: GarmentSize[] = ["S", "M", "L", "XL"];
const PRODUCT_CACHE_KEY = "dirty-organics:primary-product-v1";

export function getCachedPrimaryProduct(): Product | null {
  try {
    if (typeof window === "undefined") return null;
    const raw = window.localStorage.getItem(PRODUCT_CACHE_KEY);
    if (!raw) return null;
    return mergeProduct(JSON.parse(raw) as Partial<Product>);
  } catch {
    return null;
  }
}

function cachePrimaryProduct(product: Product): void {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(PRODUCT_CACHE_KEY, JSON.stringify(product));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function sumSizeInventory(inv: SizeInventory): {
  totalQuantity: number;
  soldCount: number;
} {
  let totalQuantity = 0;
  let soldCount = 0;
  for (const s of ALL_SIZES) {
    totalQuantity += Math.max(0, Number(inv[s]?.total) || 0);
    soldCount += Math.max(0, Number(inv[s]?.sold) || 0);
  }
  return { totalQuantity, soldCount };
}

function mergeProduct(raw?: Partial<Product>): Product {
  if (!raw) return DEFAULT_PRODUCT;
  return {
    ...DEFAULT_PRODUCT,
    ...raw,
    variants:
      Array.isArray(raw.variants) && raw.variants.length > 0
        ? raw.variants.map((v, i) => {
            const fallback =
              DEFAULT_PRODUCT.variants[i] ?? DEFAULT_PRODUCT.variants[0];
            const sizeInventory: SizeInventory = {
              S: v.sizeInventory?.S ?? fallback.sizeInventory.S,
              M: v.sizeInventory?.M ?? fallback.sizeInventory.M,
              L: v.sizeInventory?.L ?? fallback.sizeInventory.L,
              XL: v.sizeInventory?.XL ?? fallback.sizeInventory.XL,
            };
            const sums = v.sizeInventory
              ? sumSizeInventory(sizeInventory)
              : {
                  totalQuantity: v.totalQuantity ?? fallback.totalQuantity,
                  soldCount: v.soldCount ?? fallback.soldCount,
                };
            return {
              ...fallback,
              ...v,
              sizeInventory,
              totalQuantity: sums.totalQuantity,
              soldCount: sums.soldCount,
              detailImages:
                Array.isArray(v.detailImages) && v.detailImages.length === 3
                  ? (v.detailImages as [string, string, string])
                  : fallback.detailImages,
            };
          })
        : DEFAULT_PRODUCT.variants,
    siteImages: {
      ...DEFAULT_SITE_IMAGES,
      ...(raw.siteImages ?? {}),
    },
    siteCopy: {
      ...DEFAULT_SITE_COPY,
      ...(raw.siteCopy ?? {}),
    },
    cameraScreenBox: {
      ...DEFAULT_CAMERA_SCREEN_BOX,
      ...(raw.cameraScreenBox ?? {}),
    },
    showHeroBlackBar:
      typeof raw.showHeroBlackBar === "boolean"
        ? raw.showHeroBlackBar
        : DEFAULT_PRODUCT.showHeroBlackBar,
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
        const merged = mergeProduct(snap.data() as Partial<Product>);
        cachePrimaryProduct(merged);
        onUpdate(merged);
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
  cachePrimaryProduct(product);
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

export async function createPendingOrder(input: {
  items: CartItem[];
  subtotal: number;
  userId?: string;
  customerEmail?: string;
  customerName?: string;
  shipping?: StructuredAddress | null;
  shippingAddress?: string;
  shippingTier?: string;
  carrier?: string;
  service?: string;
  rateCost?: number;
  easyPostShipmentId?: string;
}): Promise<{ orderId: string; orderNumber: string }> {
  const orderNumber = `DO-${Date.now().toString(36).toUpperCase()}`;
  const docRef = await addDoc(collection(db, COLLECTIONS.orders), {
    orderNumber,
    userId: input.userId || undefined,
    customerEmail: input.customerEmail || "",
    customerName: input.customerName || "",
    shippingAddress: input.shippingAddress || "",
    shipping: input.shipping ?? null,
    shippingTier: input.shippingTier || undefined,
    carrier: input.carrier || undefined,
    service: input.service || undefined,
    rateCost: input.rateCost ?? undefined,
    easyPostShipmentId: input.easyPostShipmentId || undefined,
    items: input.items,
    assignedPieces: [],
    subtotal: input.subtotal,
    status: "pending",
    createdAt: new Date().toISOString(),
  } satisfies Omit<OrderRecord, "id">);

  return { orderId: docRef.id, orderNumber };
}

/**
 * Called after Stripe verifies payment: atomically transitions order pending -> paid
 * and assigns the exact next serialized garment number(s) per colorway.
 */
export async function finalizePaidOrderAndAssignPieces(input: {
  orderId: string;
  email?: string | null;
  name?: string | null;
  amountTotal?: number;
  currency?: string;
  stripePaymentIntent?: string | null;
  shipping?: StructuredAddress | null;
}): Promise<OrderRecord | null> {
  const productRef = doc(db, COLLECTIONS.products, DEFAULT_PRODUCT.id);
  const orderRef = doc(db, COLLECTIONS.orders, input.orderId);

  return runTransaction(db, async (tx) => {
    const orderSnap = await tx.get(orderRef);
    if (!orderSnap.exists()) return null;
    const currentOrder = orderSnap.data() as OrderRecord;

    // Idempotent: if already paid & assigned, just return existing record
    if (currentOrder.status !== "pending" && currentOrder.assignedPieces?.length > 0) {
      return { ...currentOrder, id: input.orderId };
    }

    const prodSnap = await tx.get(productRef);
    const currentProduct = prodSnap.exists()
      ? mergeProduct(prodSnap.data() as Partial<Product>)
      : mergeProduct();

    const updatedVariants = currentProduct.variants.map((v) => ({
      ...v,
      sizeInventory: {
        S: { ...v.sizeInventory.S },
        M: { ...v.sizeInventory.M },
        L: { ...v.sizeInventory.L },
        XL: { ...v.sizeInventory.XL },
      },
    }));
    const pieces: AssignedPiece[] = [];

    for (const item of currentOrder.items) {
      const variant = updatedVariants.find((v) => v.id === item.variantId);
      if (!variant) continue;
      const sizeBucket = variant.sizeInventory[item.size];
      for (let i = 0; i < item.quantity; i++) {
        if (sizeBucket) {
          sizeBucket.sold = Math.min(sizeBucket.total, sizeBucket.sold + 1);
        }
        variant.soldCount = Math.min(variant.totalQuantity, variant.soldCount + 1);
        pieces.push({
          variantId: variant.id,
          variantName: variant.name,
          size: item.size,
          pieceNumber: variant.soldCount,
          totalForColor: variant.totalQuantity,
        });
      }
      const sums = sumSizeInventory(variant.sizeInventory);
      variant.totalQuantity = sums.totalQuantity;
      variant.soldCount = sums.soldCount;
    }

    tx.set(
      productRef,
      {
        ...currentProduct,
        variants: updatedVariants,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );

    const formattedAddress = input.shipping
      ? [
          input.shipping.line1,
          input.shipping.line2,
          `${input.shipping.city}, ${input.shipping.state} ${input.shipping.postal_code}`,
          input.shipping.country !== "US" ? input.shipping.country : "",
        ]
          .filter(Boolean)
          .join(", ")
      : currentOrder.shippingAddress || "";

    const updateFields: Partial<OrderRecord> = {
      status: "paid",
      paidAt: new Date().toISOString(),
      customerEmail: input.email || currentOrder.customerEmail || "",
      customerName: input.name || currentOrder.customerName || "",
      shipping: input.shipping ?? currentOrder.shipping ?? null,
      shippingAddress: formattedAddress,
      amountTotal: input.amountTotal ?? currentOrder.subtotal,
      currency: input.currency || "usd",
      stripePaymentIntent: input.stripePaymentIntent || undefined,
      assignedPieces: pieces,
    };

    tx.update(orderRef, updateFields);
    return { ...currentOrder, ...updateFields, id: input.orderId };
  });
}

export async function updateOrderShipping(
  orderId: string,
  shippingData: Partial<OrderRecord>
): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.orders, orderId), shippingData);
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

export async function uploadArchivePhoto(
  userId: string,
  file: File
): Promise<string> {
  const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storageRef = ref(
    storage,
    `dirty-organics/archive/${userId}/${Date.now()}-${cleanName}`
  );
  await uploadBytes(storageRef, file, { contentType: file.type });
  return getDownloadURL(storageRef);
}

export function subscribeToCustomerOrders(
  userId: string,
  email: string | null | undefined,
  onUpdate: (orders: OrderRecord[]) => void
): () => void {
  const byUid = new Map<string, OrderRecord>();
  const byEmail = new Map<string, OrderRecord>();

  const emit = () => {
    const merged = new Map<string, OrderRecord>();
    byUid.forEach((v, k) => merged.set(k, v));
    byEmail.forEach((v, k) => merged.set(k, v));
    const list = Array.from(merged.values()).sort((a, b) =>
      (b.createdAt ?? "").localeCompare(a.createdAt ?? "")
    );
    onUpdate(list);
  };

  const unsubUid = onSnapshot(
    query(collection(db, COLLECTIONS.orders), where("userId", "==", userId)),
    (snap) => {
      byUid.clear();
      snap.docs.forEach((d) =>
        byUid.set(d.id, { id: d.id, ...(d.data() as Omit<OrderRecord, "id">) })
      );
      emit();
    },
    () => emit()
  );

  let unsubEmail: (() => void) | null = null;
  if (email) {
    unsubEmail = onSnapshot(
      query(collection(db, COLLECTIONS.orders), where("customerEmail", "==", email)),
      (snap) => {
        byEmail.clear();
        snap.docs.forEach((d) =>
          byEmail.set(d.id, { id: d.id, ...(d.data() as Omit<OrderRecord, "id">) })
        );
        emit();
      },
      () => emit()
    );
  }

  return () => {
    unsubUid();
    if (unsubEmail) unsubEmail();
  };
}

export function subscribeToCustomerArchive(
  userId: string,
  onUpdate: (entries: ArchiveEntry[]) => void
): () => void {
  const q = query(
    collection(db, COLLECTIONS.archive),
    where("userId", "==", userId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const docs = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<ArchiveEntry, "id">) }))
        .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
      onUpdate(docs);
    },
    () => onUpdate([])
  );
}

export async function deleteArchiveEntry(entryId: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTIONS.archive, entryId));
}
