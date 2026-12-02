import { ArchiveEntry, MineralDye, Product, SiteImages } from "../types/store";

export const DEFAULT_SITE_IMAGES: SiteImages = {
  heroStudio: "/images/hero-studio.jpg",
  detailCollar: "/images/detail-collar.jpg",
  detailModelFemale: "/images/detail-model-female.jpg",
  detailModelMale: "/images/detail-model-male.jpg",
  cottonFieldBw: "/images/cotton-field-bw.jpg",
  mineralDyes: "/images/mineral-dyes.jpg",
  atelierReverse: "/images/atelier-reverse.jpg",
  cameraViewfinder: "/images/camera-viewfinder.jpg",
  lookbook1: "/images/lookbook-1.jpg",
  lookbook2: "/images/lookbook-2.jpg",
  lookbook3: "/images/lookbook-3.jpg",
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
      totalQuantity: 200,
      soldCount: 11, // Next buyer receives 12 of 200
    },
  ],
  siteImages: DEFAULT_SITE_IMAGES,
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
    id: "archive-042",
    pieceNumber: "#042",
    name: "ELENA M.",
    location: "Scottish Highlands · Coal",
    colorway: "Coal",
    image: "/images/lookbook-1.jpg",
    status: "approved",
  },
  {
    id: "archive-118",
    pieceNumber: "#118",
    name: "MARCUS K.",
    location: "Los Angeles, CA · Light Smoke",
    colorway: "Light Smoke",
    image: "/images/lookbook-2.jpg",
    status: "approved",
  },
  {
    id: "archive-207",
    pieceNumber: "#207",
    name: "DEVON R.",
    location: "Brooklyn, NY · Atlantic",
    colorway: "Atlantic",
    image: "/images/lookbook-3.jpg",
    status: "approved",
  },
];
