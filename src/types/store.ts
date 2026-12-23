export type GarmentSize = "S" | "M" | "L" | "XL";

export interface SizeStock {
  total: number;
  sold: number;
}

export type SizeInventory = Record<GarmentSize, SizeStock>;

export interface ColorVariant {
  id: string;
  name: string; // e.g., "MINERAL INFUSED COAL"
  label: string; // e.g., "COAL"
  hex: string;
  ringColor: string;
  swatchImage: string;
  swatchGradient: string;
  image: string;
  backImage?: string;
  detailImages?: [string, string, string];
  sizeInventory: SizeInventory;
  totalQuantity: number; // Sum of S+M+L+XL totals (e.g. 200)
  soldCount: number; // Sum of S+M+L+XL sold (next buyer gets soldCount + 1)
}

export interface SiteImages {
  heroStudio: string;
  detailCollar: string;
  detailModelFemale: string;
  detailModelMale: string;
  cottonFieldBw: string;
  mineralDyes: string;
  atelierReverse: string;
  cameraViewfinder: string;
  cameraScreenPhoto: string;
  lookbook1: string;
  lookbook2: string;
  lookbook3: string;
}

export interface SiteCopy {
  brandWordmark: string;
  buyBoxLimitedPrefix: string;
  buyBoxBoldLine: string;
  buyBoxCtaLabel: string;
  buyBoxPriceFootnote: string;
  accordionDetails: string;
  accordionSizeFit: string;
  accordionCare: string;

  counterEyebrow: string;
  counterSubhead: string;
  counterLine1: string;
  counterLine2: string;
  counterBoldLine: string;

  originEyebrow: string;
  originHeading: string;
  originParagraph1: string;
  originParagraph2: string;
  originBoldLine: string;
  originLinkLabel: string;
  originLinkUrl: string;

  dyeEyebrow: string;
  dyeHeading: string;
  dyeParagraph1: string;
  dyeParagraph2: string;
  dyeParagraph3: string;
  dyeBoldLine: string;
  dyeScienceBody: string;
  dyeStep1: string;
  dyeStep2: string;
  dyeStep3: string;

  constructionEyebrow: string;
  constructionHeading: string;
  constructionLine1: string;
  constructionLine2: string;
  constructionLine3: string;
  constructionBoldLine: string;

  filmHeading: string;
  filmBody: string;
  filmBoldLine: string;
  filmCaption: string;
  filmCtaLabel: string;

  archiveEyebrow: string;
  archiveHeading: string;
  archiveSubtitle: string;
  archiveCtaLabel: string;
}

export interface MineralDye {
  id: string;
  name: string;
  hex: string;
  swatchGradient: string;
}

export interface CameraScreenBox {
  enabled: boolean;
  left: number; // percentage 0-100
  top: number; // percentage 0-100
  width: number; // percentage 0-100
  height: number; // percentage 0-100
  borderRadius: number; // px
  showCrosshair: boolean;
  photoZoom: number; // scale multiplier 0.5 - 4
  photoX: number; // horizontal crop/focal position 0-100%
  photoY: number; // vertical crop/focal position 0-100%
  photoFit: "cover" | "contain"; // fill vs fit inside screen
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
  editionCaption: string;
  sizes: GarmentSize[];
  variants: ColorVariant[];
  siteImages: SiteImages;
  siteCopy: SiteCopy;
  cameraScreenBox: CameraScreenBox;
  showHeroBlackBar: boolean;
  updatedAt?: string;
}

export interface CustomerProfile {
  uid: string;
  email: string;
  name: string;
  handle?: string;
  city?: string;
  iosWaitlist?: boolean;
  role: "customer";
  createdAt: string;
}

export interface ArchiveEntry {
  id: string;
  userId?: string;
  userEmail?: string;
  handle?: string;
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

export interface AssignedPiece {
  variantId: string;
  variantName: string;
  size: GarmentSize;
  pieceNumber: number;
  totalForColor: number;
}

export interface StructuredAddress {
  name?: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
}

export interface OrderRecord {
  id?: string;
  orderNumber?: string;
  userId?: string;
  customerEmail: string;
  customerName: string;
  shippingAddress: string;
  shipping?: StructuredAddress | null;
  items: CartItem[];
  assignedPieces: AssignedPiece[];
  subtotal: number;
  amountTotal?: number;
  currency?: string;
  stripePaymentIntent?: string;
  paidAt?: string;
  trackingNumber?: string;
  shippingTier?: string;
  carrier?: string;
  service?: string;
  rateCost?: number;
  labelUrl?: string;
  easyPostShipmentId?: string;
  easyPostTrackerId?: string | null;
  trackingPublicUrl?: string | null;
  trackingStatus?: string;
  trackingStatusLabel?: string;
  status: "pending" | "paid" | "fulfilled";
  createdAt: string;
}

export type CastingStatus = "new" | "shortlisted" | "selected" | "passed";

export interface CastingCity {
  id: string;
  name: string;
  slug: string;
  isDefault: boolean;
  active: boolean;
  createdAt: string;
  source?: "firebase" | "local";
}

export interface CastingApplicant {
  formVariant?: "original" | "redesign";
  id: string;
  consented: boolean;
  age: number;
  lovesLuxuryFashion: boolean;
  photoUrl: string;
  selfieUrl?: string;
  instagram: string;
  phone?: string;
  email?: string;
  contact?: string;
  city?: string;
  citySlug?: string;
  status: CastingStatus;
  notes?: string;
  createdAt: string;
  source?: "firebase" | "local";
}
