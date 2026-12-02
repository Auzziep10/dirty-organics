export type GarmentSize = "S" | "M" | "L" | "XL";

export interface ColorVariant {
  id: string;
  name: string; // e.g., "MINERAL INFUSED COAL"
  label: string; // e.g., "COAL"
  hex: string;
  ringColor: string;
  swatchImage: string;
  swatchGradient: string;
  image: string;
  totalQuantity: number; // Total pieces in this color's drop (e.g. 200)
  soldCount: number; // Number of pieces already claimed (next buyer gets soldCount + 1)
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
  updatedAt?: string;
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

export interface AssignedPiece {
  variantId: string;
  variantName: string;
  size: GarmentSize;
  pieceNumber: number;
  totalForColor: number;
}

export interface OrderRecord {
  id?: string;
  customerEmail: string;
  customerName: string;
  shippingAddress: string;
  items: CartItem[];
  assignedPieces: AssignedPiece[];
  subtotal: number;
  status: "pending" | "paid" | "fulfilled";
  createdAt: string;
}
