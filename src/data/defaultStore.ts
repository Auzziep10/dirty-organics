import { ArchiveEntry, MineralDye, Product } from "../types/store";

export const DEFAULT_PRODUCT: Product = {
  id: "the-inside-crew",
  eyebrow: "DROP 01 · SERIALIZED EDITION",
  name: "THE INSIDE CREW",
  subtitle: "500 GSM ORGANIC FRENCH TERRY · MINERAL DYED",
  price: 148,
  currency: "USD",
  description:
    "Cut and sewn inside-out from 500 GSM regenerative organic cotton. Garment-dyed in raw earth pigments for a living patina that softens and deepens with every wear.",
  editionTotal: 300,
  editionRemaining: 300,
  editionCaption:
    "Three hundred individually numbered garments in Drop 01. Once this dye lot is claimed, it is archived permanently.",
  shippingNote: "FREE US SHIPPING · SHIPS IN 3–5 DAYS",
  sizes: ["S", "M", "L", "XL", "XXL"],
  variants: [
    {
      id: "ash",
      name: "Ash",
      label: "ASH",
      hex: "#46484A",
      swatchGradient:
        "radial-gradient(circle at 35% 35%, #65676A 0%, #444649 55%, #2D2F31 100%)",
      image: "/images/crew-ash.jpg",
      stock: 92,
    },
    {
      id: "sand",
      name: "Raw Sand",
      label: "SAND",
      hex: "#E4D6C0",
      swatchGradient:
        "radial-gradient(circle at 35% 35%, #F2E7D5 0%, #DFCEB4 55%, #C9B596 100%)",
      image: "/images/crew-sand.jpg",
      stock: 74,
    },
    {
      id: "slate",
      name: "Mineral Slate",
      label: "SLATE",
      hex: "#586F80",
      swatchGradient:
        "radial-gradient(circle at 35% 35%, #758D9E 0%, #556C7D 55%, #3C4F5E 100%)",
      image: "/images/crew-slate.jpg",
      stock: 68,
    },
    {
      id: "stone",
      name: "Chalk Stone",
      label: "STONE",
      hex: "#D9D7D2",
      swatchGradient:
        "radial-gradient(circle at 35% 35%, #ECEAE5 0%, #D4D2CC 55%, #BCB9B2 100%)",
      image: "/images/crew-stone.jpg",
      stock: 66,
    },
  ],
  detailImages: {
    collar: "/images/detail-collar.jpg",
    modelFemale: "/images/detail-model-female.jpg",
    modelMale: "/images/detail-model-male.jpg",
  },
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
    location: "Scottish Highlands · Ash",
    colorway: "Ash",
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
