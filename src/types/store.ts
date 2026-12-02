export type GarmentSize = "S" | "M" | "L" | "XL" | "XXL";

export interface ColorVariant {
  id: string;
  name: string;
  label: string;
  hex: string;
  swatchGradient: string;
  image: string;
  stock: number;
}

export interface MineralDye {
  id: string;
  name: string;
  hex: string;
  swatchGradient: string;
}

export interface Product {
  id: string;
  eyebrow: string;
  name: string;
  subtitle: string;
  price: number;
  currency: string;
  description: string;
  editionTotal: number;
  editionRemaining: number;
  editionCaption: string;
  shippingNote: string;
  sizes: GarmentSize[];
  variants: ColorVariant[];
  detailImages: {
    collar: string;
    modelFemale: string;
    modelMale: string;
  };
}

export interface ArchiveEntry {
  id: string;
  pieceNumber: string;
  name: string;
  location: string;
  colorway: string;
  image: string;
  status: "approved" | "pending";
  createdAt?: string;
}

export interface CartItem {
  productId: string;
  productName: string;
  variantId: string;
  variantName: string;
  variantHex: string;
  size: GarmentSize;
  price: number;
  quantity: number;
  image: string;
}

export interface OrderRecord {
  customerEmail: string;
  customerName: string;
  shippingAddress: string;
  items: CartItem[];
  subtotal: number;
  status: "pending" | "paid" | "fulfilled";
  createdAt: string;
}
