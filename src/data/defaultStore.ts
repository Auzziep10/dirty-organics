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
  eyebrow: "DROP 01 · SERIALIZED EDITION",
  name: "THE INSIDE CREW",
  subtitle: "500 GSM ORGANIC FRENCH TERRY · MINERAL DYED",
  price: 349,
  currency: "USD",
  description:
    "Designed so well, we flipped it inside out. Crafted from American-grown organic cotton, exposing the natural texture of French Terry. Mineral dyed for a character uniquely its own.",
  editionTotal: 200,
  editionCaption:
    "Individually numbered garments in Drop 01. Once a colorway is claimed, it is archived permanently.",
  sizes: ["S", "M", "L", "XL"],
  variants: [
    {
      id: "coal",
      name: "MINERAL INFUSED COAL",
      label: "COAL",
      hex: "#3A3B3D",
      swatchGradient:
        "radial-gradient(circle at 35% 35%, #5D5F62 0%, #3C3E41 55%, #26282A 100%)",
      image: "/images/crew-ash.jpg",
      totalQuantity: 200,
      soldCount: 43, // Next buyer receives 44 of 200
    },
    {
      id: "sand",
      name: "RAW EARTH SAND",
      label: "SAND",
      hex: "#E4D6C0",
      swatchGradient:
        "radial-gradient(circle at 35% 35%, #F2E7D5 0%, #DFCEB4 55%, #C9B596 100%)",
      image: "/images/crew-sand.jpg",
      totalQuantity: 200,
      soldCount: 18, // Next buyer receives 19 of 200
    },
    {
      id: "slate",
      name: "MINERAL SLATE BLUE",
      label: "SLATE",
      hex: "#586F80",
      swatchGradient:
        "radial-gradient(circle at 35% 35%, #758D9E 0%, #556C7D 55%, #3C4F5E 100%)",
      image: "/images/crew-slate.jpg",
      totalQuantity: 200,
      soldCount: 27, // Next buyer receives 28 of 200
    },
    {
      id: "stone",
      name: "CHALK MINERAL STONE",
      label: "STONE",
      hex: "#D9D7D2",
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
    id: "charcoal",
    name: "CHARCOAL",
    hex: "#3A3B3D",
    swatchGradient:
      "radial-gradient(circle at 35% 35%, #595B5E 0%, #37393B 60%, #232426 100%)",
  },
  {
    id: "sand",
    name: "SAND",
    hex: "#E5D5B9",
    swatchGradient:
      "radial-gradient(circle at 35% 35%, #F2E6CE 0%, #DFCCA9 60%, #C7B28E 100%)",
  },
  {
    id: "slate",
    name: "SLATE",
    hex: "#576E80",
    swatchGradient:
      "radial-gradient(circle at 35% 35%, #738B9E 0%, #52697B 60%, #3B4E5C 100%)",
  },
  {
    id: "chalk",
    name: "CHALK",
    hex: "#D7D6D3",
    swatchGradient:
      "radial-gradient(circle at 35% 35%, #EAE9E6 0%, #D0CFCC 60%, #B8B6B2 100%)",
  },
  {
    id: "clay",
    name: "CLAY",
    hex: "#CBB496",
    swatchGradient:
      "radial-gradient(circle at 35% 35%, #DFCAAD 0%, #C6AD8C 60%, #A98E6C 100%)",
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
    location: "Los Angeles, CA · Stone",
    colorway: "Stone",
    image: "/images/lookbook-2.jpg",
    status: "approved",
  },
  {
    id: "archive-207",
    pieceNumber: "#207",
    name: "DEVON R.",
    location: "Brooklyn, NY · Slate",
    colorway: "Slate",
    image: "/images/lookbook-3.jpg",
    status: "approved",
  },
];
