import {
  ArchiveEntry,
  CameraScreenBox,
  MineralDye,
  Product,
  SiteCopy,
  SiteImages,
} from "../types/store";

export const DEFAULT_CAMERA_SCREEN_BOX: CameraScreenBox = {
  enabled: true,
  left: 23.2,
  top: 35.94,
  width: 38.4,
  height: 28.8,
  borderRadius: 0,
  showCrosshair: true,
  photoZoom: 1,
  photoX: 50,
  photoY: 50,
  photoFit: "cover",
};

export const DEFAULT_SITE_IMAGES: SiteImages = {
  heroStudio: "/images/hero-studio.jpg",
  detailCollar: "/images/detail-collar.jpg",
  detailModelFemale: "/images/detail-model-female.jpg",
  detailModelMale: "/images/detail-model-male.jpg",
  cottonFieldBw: "/images/cotton-field-bw.jpg",
  mineralDyes: "/images/mineral-dyes.jpg",
  atelierReverse: "/images/atelier-reverse.jpg",
  cameraViewfinder: "/images/camera-body.jpg",
  cameraScreenPhoto: "/images/camera-screen-default.jpg",
  lookbook1: "/images/lookbook-1.jpg",
  lookbook2: "/images/lookbook-2.jpg",
  lookbook3: "/images/lookbook-3.jpg",
};

export const DEFAULT_SITE_COPY: SiteCopy = {
  brandWordmark: "DIRTY ORGANICS",
  buyBoxLimitedPrefix: "Intentionally oversized. Individually numbered.",
  buyBoxBoldLine: "Made in small batches. Never in excess.",
  buyBoxCtaLabel: "ACQUIRE YOUR PIECE",
  buyBoxPriceFootnote: "INDIVIDUALLY NUMBERED. LIMITED PRODUCTION.",
  accordionDetails:
    "100% American-grown regenerative organic cotton. Heavyweight 500 GSM reverse-knit French terry with exterior looped texture, reinforced flatlock seams, heavy 2×2 ribbed collar/cuffs/hem, and an individually numbered interior edition stamp.",
  accordionSizeFit:
    "Intentionally oversized boxy cut with dropped shoulders and structured drape. Pre-shrunk during our mineral dye bath. Choose your standard size for the intended silhouette, or size down for a closer fit.",
  accordionCare:
    "Machine wash cold separately with mild natural detergent. Lay flat or hang dry in shade. Mineral pigments naturally evolve and soften with each wash.",

  counterEyebrow: "DIRTY ORGANICS - Batch No. 001",
  counterSubhead: "LIMITED BY DESIGN",
  counterLine1: "We believe in making fewer things, better.",
  counterLine2: "Individually numbered.  Intentionally limited.",
  counterBoldLine: "Made in small batches.  Never in excess.",

  originEyebrow: "DIRTY ORGANICS x SOUTHERN GROWN",
  originHeading: "IT ALL BEGINS IN THE DIRT.",
  originParagraph1:
    "Every garment begins somewhere. Ours begins with American soil and the families who cultivate it.",
  originParagraph2:
    "Through our partnership with Southern Grown, we source organic cotton from American farms. With every garment sold, we contribute to the foundation's mission of giving back to American farming families.",
  originBoldLine: "Rooted in the land. Invested in its people.",
  originLinkLabel: "SOUTHERNGROWN.ORG",
  originLinkUrl: "https://southerngrown.org",

  dyeEyebrow: "THE ART - OF MINERAL DYEING",
  dyeHeading: "COLOR, UNEARTHED.",
  dyeParagraph1: "Inspired by the earth. Defined by its imperfections.",
  dyeParagraph2:
    "Our mineral-dye process brings depth, dimension and a naturally nuanced character to our organic cotton.",
  dyeParagraph3:
    "Subtle variations in tone make each garment distinctly its own.",
  dyeBoldLine: "No two exactly alike. Never intended to be.",
  dyeScienceBody:
    "Raw mineral pigments are milled to micro-fine particles and bonded directly to unbleached organic cotton fibers in a low-impact bath — eliminating synthetic azo dyes while allowing natural patina over time.",
  dyeStep1: "1. MINERAL SELECTION",
  dyeStep2: "2. PARTICLE REFINEMENT",
  dyeStep3: "3. FIBER INTEGRATION",

  constructionEyebrow: "THE ART - OF CONSTRUCTION",
  constructionHeading: "BUILT IN REVERSE.",
  constructionLine1: "What is traditionally concealed, we intentionally expose.",
  constructionLine2:
    "Heavyweight organic French Terry. Exposed seams. Intricate cotton loops. A familiar silhouette, reimagined from the inside out.",
  constructionLine3: "Constructed in limited batches.",
  constructionBoldLine: "Nothing hidden. Nothing ordinary.",

  filmHeading: "YOU ARE 1 OF 200.",
  filmBody: "We made it.  You give it life.",
  filmBoldLine: "Become apart of The Dirty Archive.",
  filmCaption: "Capture you in the wild.",
  filmCtaLabel: "LAUNCH THE DIRTY LENS",

  archiveEyebrow: "THE DIRTY ARCHIVE",
  archiveHeading: "200 PIECES.  200 PERSPECTIVES.",
  archiveSubtitle: "Never worn the same way twice.",
  archiveCtaLabel: "VIEW THE DIRTY ARCHIVE",
};

export const DEFAULT_PRODUCT: Product = {
  id: "the-inside-crew",
  eyebrow: "DIRTY ORGANICS | BATCH NO.001",
  name: "THE INVERSE CREW",
  subtitle: "Organic + Non-toxic.   Mineral Dyed.   Southern Grown.",
  price: 349,
  currency: "USD",
  description:
    "Designed so well, we flipped it inside out. Crafted from American-grown organic cotton, exposing the natural texture of French Terry. Mineral dyed for a character uniquely its own.",
  editionTotal: 200,
  editionCaption:
    "Individually numbered garments in Batch No.001. Once a colorway is claimed, it is archived permanently.",
  sizes: ["S", "M", "L", "XL"],
  variants: [
    {
      id: "coal",
      name: "MINERAL INFUSED COAL",
      label: "COAL",
      hex: "#4A4C4F",
      ringColor: "#606060",
      swatchImage: "/images/swatch-coal.jpg",
      swatchGradient:
        "radial-gradient(circle at 35% 35%, #5D5F62 0%, #3C3E41 55%, #26282A 100%)",
      image: "/images/crew-ash.jpg",
      detailImages: [
        "/images/detail-collar.jpg",
        "/images/detail-model-female.jpg",
        "/images/detail-model-male.jpg",
      ],
      sizeInventory: {
        S: { total: 30, sold: 6 },
        M: { total: 60, sold: 14 },
        L: { total: 70, sold: 16 },
        XL: { total: 40, sold: 7 },
      },
      totalQuantity: 200,
      soldCount: 43, // Next buyer receives 44 of 200
    },
    {
      id: "bone",
      name: "MINERAL INFUSED BONE",
      label: "BONE",
      hex: "#E6D8C0",
      ringColor: "#EFE3CA",
      swatchImage: "/images/swatch-sand.jpg",
      swatchGradient:
        "radial-gradient(circle at 35% 35%, #F2E7D5 0%, #DFCEB4 55%, #C9B596 100%)",
      image: "/images/crew-sand.jpg",
      detailImages: [
        "/images/detail-collar.jpg",
        "/images/detail-model-female.jpg",
        "/images/detail-model-male.jpg",
      ],
      sizeInventory: {
        S: { total: 30, sold: 3 },
        M: { total: 60, sold: 6 },
        L: { total: 70, sold: 6 },
        XL: { total: 40, sold: 3 },
      },
      totalQuantity: 200,
      soldCount: 18, // Next buyer receives 19 of 200
    },
    {
      id: "atlantic",
      name: "MINERAL INFUSED ATLANTIC",
      label: "ATLANTIC",
      hex: "#5C7475",
      ringColor: "#5C7475",
      swatchImage: "/images/swatch-slate.jpg",
      swatchGradient:
        "radial-gradient(circle at 35% 35%, #758D9E 0%, #556C7D 55%, #3C4F5E 100%)",
      image: "/images/crew-slate.jpg",
      detailImages: [
        "/images/detail-collar.jpg",
        "/images/detail-model-female.jpg",
        "/images/detail-model-male.jpg",
      ],
      sizeInventory: {
        S: { total: 30, sold: 4 },
        M: { total: 60, sold: 8 },
        L: { total: 70, sold: 10 },
        XL: { total: 40, sold: 5 },
      },
      totalQuantity: 200,
      soldCount: 27, // Next buyer receives 28 of 200
    },
    {
      id: "light-smoke",
      name: "MINERAL INFUSED LIGHT SMOKE",
      label: "LIGHT SMOKE",
      hex: "#DCD9D3",
      ringColor: "#ECE7E1",
      swatchImage: "/images/swatch-stone.jpg",
      swatchGradient:
        "radial-gradient(circle at 35% 35%, #ECEAE5 0%, #D4D2CC 55%, #BCB9B2 100%)",
      image: "/images/crew-stone.jpg",
      detailImages: [
        "/images/detail-collar.jpg",
        "/images/detail-model-female.jpg",
        "/images/detail-model-male.jpg",
      ],
      sizeInventory: {
        S: { total: 30, sold: 2 },
        M: { total: 60, sold: 3 },
        L: { total: 70, sold: 4 },
        XL: { total: 40, sold: 2 },
      },
      totalQuantity: 200,
      soldCount: 11, // Next buyer receives 12 of 200
    },
  ],
  siteImages: DEFAULT_SITE_IMAGES,
  siteCopy: DEFAULT_SITE_COPY,
  cameraScreenBox: DEFAULT_CAMERA_SCREEN_BOX,
  showHeroBlackBar: true,
};

export const MINERAL_DYES: MineralDye[] = [
  {
    id: "coal",
    name: "COAL",
    hex: "#3A3B3D",
    swatchGradient:
      "radial-gradient(circle at 35% 35%, #595B5E 0%, #37393B 60%, #232426 100%)",
  },
  {
    id: "bone",
    name: "BONE",
    hex: "#E5D5B9",
    swatchGradient:
      "radial-gradient(circle at 35% 35%, #F2E6CE 0%, #DFCCA9 60%, #C7B28E 100%)",
  },
  {
    id: "atlantic",
    name: "ATLANTIC",
    hex: "#5C7475",
    swatchGradient:
      "radial-gradient(circle at 35% 35%, #738B9E 0%, #52697B 60%, #3B4E5C 100%)",
  },
  {
    id: "light-smoke",
    name: "LIGHT SMOKE",
    hex: "#D7D6D3",
    swatchGradient:
      "radial-gradient(circle at 35% 35%, #EAE9E6 0%, #D0CFCC 60%, #B8B6B2 100%)",
  },
  {
    id: "sandstone",
    name: "SANDSTONE",
    hex: "#D5BFA0",
    swatchGradient:
      "radial-gradient(circle at 35% 35%, #E7D5BA 0%, #D1B896 60%, #B79C78 100%)",
  },
];

export const DEFAULT_ARCHIVE: ArchiveEntry[] = [
  {
    id: "archive-152",
    pieceNumber: "NO. 152 / 200",
    name: "",
    location: "COAL - REYKJAVIK",
    colorway: "Coal",
    image: "/images/lookbook-1.jpg",
    status: "approved",
  },
  {
    id: "archive-047",
    pieceNumber: "NO. 047 / 200",
    name: "",
    location: "LIGHT SMOKE - NEW YORK",
    colorway: "Light Smoke",
    image: "/images/lookbook-2.jpg",
    status: "approved",
  },
  {
    id: "archive-012",
    pieceNumber: "NO. 012 / 200",
    name: "",
    location: "ATLANTIC - LOS ANGELES",
    colorway: "Atlantic",
    image: "/images/lookbook-3.jpg",
    status: "approved",
  },
];
