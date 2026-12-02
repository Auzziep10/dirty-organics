import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, ShoppingBag } from "lucide-react";
import { DEFAULT_ARCHIVE, DEFAULT_PRODUCT, MINERAL_DYES } from "../data/defaultStore";
import { subscribeToArchive, subscribeToPrimaryProduct } from "../lib/storeService";
import { ArchiveEntry, GarmentSize, Product } from "../types/store";
import { useCart } from "../context/CartContext";
import { CartDrawer } from "../components/CartDrawer";
import { ArchiveSubmitModal } from "../components/ArchiveSubmitModal";

type AccordionKey = "details" | "sizeFit" | "care" | "sizeChart";

const SIZE_CHART_ROWS = [
  { size: "S", chest: '22.5"', length: '26.5"', shoulder: '22.0"', sleeve: '23.0"' },
  { size: "M", chest: '24.0"', length: '27.5"', shoulder: '23.0"', sleeve: '23.5"' },
  { size: "L", chest: '25.5"', length: '28.5"', shoulder: '24.0"', sleeve: '24.0"' },
  { size: "XL", chest: '27.0"', length: '29.5"', shoulder: '25.0"', sleeve: '24.5"' },
];

export function Storefront() {
  const [product, setProduct] = useState<Product>(DEFAULT_PRODUCT);
  const [archive, setArchive] = useState<ArchiveEntry[]>(DEFAULT_ARCHIVE);
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    DEFAULT_PRODUCT.variants[0].id
  );
  const [selectedSize, setSelectedSize] = useState<GarmentSize>("L");
  const [openAccordion, setOpenAccordion] = useState<AccordionKey | null>(null);
  const [archiveModalOpen, setArchiveModalOpen] = useState(false);

  const { addItem, openCart, totalCount } = useCart();

  useEffect(() => {
    const unsubProduct = subscribeToPrimaryProduct(setProduct);
    const unsubArchive = subscribeToArchive(setArchive);
    return () => {
      unsubProduct();
      unsubArchive();
    };
  }, []);

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];

  const remainingForColor = Math.max(
    0,
    activeVariant.totalQuantity - activeVariant.soldCount
  );
  const isSoldOut = remainingForColor === 0;
  const nextPieceNumber = Math.min(
    activeVariant.totalQuantity,
    activeVariant.soldCount + 1
  );

  // Total live remaining across the active colorway or full drop
  const totalDropPieces = product.variants.reduce((sum, v) => sum + v.totalQuantity, 0);
  const totalDropRemaining = product.variants.reduce(
    (sum, v) => sum + Math.max(0, v.totalQuantity - v.soldCount),
    0
  );

  const toggleAccordion = (key: AccordionKey) => {
    setOpenAccordion((prev) => (prev === key ? null : key));
  };

  const handleAcquirePiece = () => {
    if (isSoldOut) return;
    addItem({
      productId: product.id,
      productName: product.name,
      variantId: activeVariant.id,
      variantName: activeVariant.name,
      variantHex: activeVariant.hex,
      size: selectedSize,
      price: product.price,
      image: activeVariant.image,
    });
  };

  const lookbookImages = [
    product.siteImages.lookbook1,
    product.siteImages.lookbook2,
    product.siteImages.lookbook3,
  ];

  return (
    <div className="min-h-screen w-full bg-white text-[#111111]">
      {/* =====================================================================
          1. FULL-BLEED HERO + TOP OVERLAY BAR
      ===================================================================== */}
      <header className="relative w-full overflow-hidden bg-[#1b1a18]">
        <nav className="absolute inset-x-0 top-0 z-20 flex items-center justify-between bg-black/55 px-6 py-3 backdrop-blur-[2px] md:px-10">
          <a
            href="#top"
            className="font-display text-[11px] font-bold tracking-[0.26em] text-white uppercase"
          >
            DIRTY ORGANICS
          </a>

          <div className="flex items-center gap-6">
            <a
              href="#shop"
              className="hidden text-[10px] font-medium tracking-[0.2em] text-white/80 uppercase transition hover:text-white sm:inline-block"
            >
              Drop 01
            </a>
            <a
              href="#origin"
              className="hidden text-[10px] font-medium tracking-[0.2em] text-white/80 uppercase transition hover:text-white sm:inline-block"
            >
              Origin
            </a>
            <a
              href="#archive"
              className="hidden text-[10px] font-medium tracking-[0.2em] text-white/80 uppercase transition hover:text-white sm:inline-block"
            >
              Archive
            </a>
            <button
              onClick={openCart}
              aria-label="Open bag"
              className="relative flex items-center gap-1.5 text-[10px] font-medium tracking-[0.2em] text-white uppercase transition hover:opacity-80"
            >
              <ShoppingBag className="h-3.5 w-3.5 stroke-[1.75]" />
              <span>BAG{totalCount > 0 ? ` (${totalCount})` : ""}</span>
            </button>
          </div>
        </nav>

        <div
          id="top"
          className="relative aspect-[16/10] w-full max-h-[82vh] min-h-[420px] sm:aspect-[16/9]"
        >
          <img
            src={product.siteImages.heroStudio}
            alt="Dirty Organics concrete studio with pigment-dyed crewnecks in dappled sunlight"
            className="h-full w-full object-cover object-center"
          />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/45 to-transparent" />
        </div>
      </header>

      <main>
        {/* ===================================================================
            2. PRODUCT SHOWCASE / LIVE SERIALIZED BUY BOX (PURE WHITE)
        =================================================================== */}
        <section id="shop" className="w-full bg-white px-6 pt-16 pb-12 md:px-10 md:pt-20">
          <div className="mx-auto grid max-w-[1040px] grid-cols-1 items-start gap-10 md:grid-cols-12 md:gap-12">
            {/* Left: Large Isolated Crewneck Flat-Lay */}
            <div className="flex items-center justify-center md:col-span-6 md:pt-6">
              <div className="relative aspect-[4/3] w-full max-w-[520px] bg-white">
                <img
                  src={activeVariant.image}
                  alt={`${product.name} in ${activeVariant.name}`}
                  className="h-full w-full object-contain mix-blend-multiply transition-opacity duration-300"
                />
              </div>
            </div>

            {/* Right: Exact Reference Buy Box with Montserrat Typography, Textured Ring Swatches, Accordions, Size Squares & Live Piece Number */}
            <div className="md:col-span-6">
              <p className="text-[11px] font-normal tracking-[0.04em] text-[#555555] uppercase">
                {product.eyebrow}
              </p>
              <h1 className="font-display mt-2 text-[28px] leading-[1.08] font-extrabold tracking-[-0.01em] text-black uppercase sm:text-[34px]">
                {product.name}
              </h1>
              <p className="mt-2.5 text-[13.5px] font-bold tracking-[0.005em] text-black whitespace-pre-wrap">
                {product.subtitle}
              </p>

              {/* 4 Circular Macro French-Terry Swatches with 5px Color-Matched Rings & Soft Active Glow */}
              <div className="mt-7 grid max-w-[420px] grid-cols-4 gap-3 sm:gap-4">
                {product.variants.map((variant) => {
                  const isActive = variant.id === activeVariant.id;
                  const variantSoldOut = variant.soldCount >= variant.totalQuantity;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariantId(variant.id)}
                      className="group flex flex-col items-center gap-3"
                      aria-label={`Select color ${variant.name}`}
                      aria-pressed={isActive}
                    >
                      <span
                        className={`relative flex h-[70px] w-[70px] items-center justify-center overflow-hidden rounded-full transition duration-300 sm:h-[82px] sm:w-[82px] ${
                          isActive
                            ? "shadow-[0_6px_26px_rgba(0,0,0,0.32)] scale-[1.02]"
                            : "hover:shadow-[0_4px_16px_rgba(0,0,0,0.14)]"
                        }`}
                        style={{
                          border: `5px solid ${variant.ringColor || variant.hex}`,
                        }}
                      >
                        <img
                          src={variant.swatchImage}
                          alt={`${variant.label} French terry fabric texture`}
                          className={`h-full w-full object-cover ${
                            variantSoldOut ? "opacity-40" : ""
                          }`}
                        />
                      </span>
                      <span
                        className={`text-[10px] font-semibold tracking-[0.04em] uppercase transition sm:text-[10.5px] ${
                          isActive
                            ? "text-black"
                            : "text-[#222222] group-hover:text-black"
                        }`}
                      >
                        {variant.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Editorial Copy Block matching Image 2 */}
              <div className="mt-7 space-y-3.5 text-[13px] leading-[1.6] text-[#2b2b2b]">
                <p>{product.description}</p>
                <p>
                  Intentionally oversized. Individually numbered.{" "}
                  <strong className="font-bold text-black">
                    Limited to {activeVariant.totalQuantity} pieces.
                  </strong>
                </p>
                <p className="font-bold text-black">
                  Made in small batches. Never in excess.
                </p>
              </div>

              {/* 4 Expandable Accordion Rows matching Image 2 */}
              <div className="mt-6 divide-y divide-neutral-400 border-t border-b border-neutral-400">
                {/* DETAILS */}
                <div>
                  <button
                    type="button"
                    onClick={() => toggleAccordion("details")}
                    className="flex w-full items-center justify-between py-3 text-left text-[10px] font-medium tracking-[0.14em] text-neutral-700 uppercase transition hover:text-black"
                  >
                    <span>DETAILS</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 stroke-[1.4] text-neutral-500 transition-transform ${
                        openAccordion === "details" ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {openAccordion === "details" && (
                    <div className="pb-3.5 text-[11.5px] leading-relaxed text-neutral-600">
                      100% American-grown regenerative organic cotton. Heavyweight 500 GSM
                      reverse-knit French terry with exterior looped texture, reinforced
                      flatlock seams, heavy 2×2 ribbed collar/cuffs/hem, and an individually
                      numbered interior edition stamp.
                    </div>
                  )}
                </div>

                {/* SIZE & FIT */}
                <div>
                  <button
                    type="button"
                    onClick={() => toggleAccordion("sizeFit")}
                    className="flex w-full items-center justify-between py-3 text-left text-[10px] font-medium tracking-[0.14em] text-neutral-700 uppercase transition hover:text-black"
                  >
                    <span>SIZE &amp; FIT</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 stroke-[1.4] text-neutral-500 transition-transform ${
                        openAccordion === "sizeFit" ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {openAccordion === "sizeFit" && (
                    <div className="pb-3.5 text-[11.5px] leading-relaxed text-neutral-600">
                      Intentionally oversized boxy cut with dropped shoulders and structured
                      drape. Pre-shrunk during our mineral dye bath. Choose your standard
                      size for the intended silhouette, or size down for a closer fit.
                    </div>
                  )}
                </div>

                {/* CARE */}
                <div>
                  <button
                    type="button"
                    onClick={() => toggleAccordion("care")}
                    className="flex w-full items-center justify-between py-3 text-left text-[10px] font-medium tracking-[0.14em] text-neutral-700 uppercase transition hover:text-black"
                  >
                    <span>CARE</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 stroke-[1.4] text-neutral-500 transition-transform ${
                        openAccordion === "care" ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {openAccordion === "care" && (
                    <div className="pb-3.5 text-[11.5px] leading-relaxed text-neutral-600">
                      Machine wash cold separately with mild natural detergent. Lay flat or
                      hang dry in shade. Mineral pigments naturally evolve and soften with
                      each wash.
                    </div>
                  )}
                </div>

                {/* SIZE CHART */}
                <div>
                  <button
                    type="button"
                    onClick={() => toggleAccordion("sizeChart")}
                    className="flex w-full items-center justify-between py-3 text-left text-[10px] font-medium tracking-[0.14em] text-neutral-700 uppercase transition hover:text-black"
                  >
                    <span>SIZE CHART</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 stroke-[1.4] text-neutral-500 transition-transform ${
                        openAccordion === "sizeChart" ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {openAccordion === "sizeChart" && (
                    <div className="pb-4">
                      <table className="w-full border-collapse text-left text-[11px]">
                        <thead>
                          <tr className="border-b border-neutral-300 text-[9px] tracking-[0.16em] text-neutral-500 uppercase">
                            <th className="py-1.5">Size</th>
                            <th className="py-1.5">Chest</th>
                            <th className="py-1.5">Length</th>
                            <th className="py-1.5">Shoulder</th>
                            <th className="py-1.5">Sleeve</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-200 text-neutral-700">
                          {SIZE_CHART_ROWS.map((row) => (
                            <tr key={row.size}>
                              <td className="py-1.5 font-semibold text-black">{row.size}</td>
                              <td className="py-1.5">{row.chest}</td>
                              <td className="py-1.5">{row.length}</td>
                              <td className="py-1.5">{row.shoulder}</td>
                              <td className="py-1.5">{row.sleeve}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              {/* Square Size Boxes (S M L XL) + Wide Pill CTA ("ACQUIRE YOUR PIECE") */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <div
                  className="flex items-center gap-2"
                  role="radiogroup"
                  aria-label="Select garment size"
                >
                  {product.sizes.map((size) => {
                    const isSelected = selectedSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        disabled={isSoldOut}
                        onClick={() => setSelectedSize(size)}
                        aria-pressed={isSelected}
                        className={`flex h-11 w-11 items-center justify-center rounded-[3px] border text-[11px] font-medium transition ${
                          isSoldOut
                            ? "cursor-not-allowed border-neutral-200 text-neutral-300"
                            : isSelected
                            ? "border-[#1c1c1c] bg-[#1c1c1c] text-white"
                            : "border-neutral-400 bg-white text-neutral-700 hover:border-black hover:text-black"
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={isSoldOut}
                  onClick={handleAcquirePiece}
                  className={`flex-1 min-w-[180px] rounded-full py-3.5 px-6 text-[10px] font-medium tracking-[0.18em] uppercase transition ${
                    isSoldOut
                      ? "cursor-not-allowed bg-neutral-200 text-neutral-500"
                      : "bg-[#1c1c1c] text-white hover:bg-black active:scale-[0.99]"
                  }`}
                >
                  {isSoldOut ? "EDITION SOLD OUT" : "ACQUIRE YOUR PIECE"}
                </button>
              </div>

              {/* Bottom Live Serialized Garment Number & Price Row matching Image 2 */}
              <div className="mt-5 flex items-end justify-between gap-4">
                <div>
                  <p className="text-[9px] font-medium tracking-[0.12em] text-neutral-500 uppercase">
                    INDIVIDUALLY NUMBERED. LIMITED PRODUCTION.
                  </p>
                  <p className="font-display mt-1 text-[17px] font-medium tracking-tight text-black">
                    ${product.price}
                    {product.currency}
                  </p>
                </div>

                <div className="text-right">
                  <p className="inline-flex items-center justify-end gap-1.5 text-[9px] font-medium tracking-[0.12em] text-neutral-500 uppercase">
                    {!isSoldOut && (
                      <span
                        className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500"
                        title="Live drop availability"
                      />
                    )}
                    <span>{activeVariant.name}</span>
                  </p>
                  <p className="font-display mt-1 text-[17px] font-medium tracking-tight text-black">
                    {isSoldOut
                      ? `SOLD OUT (${activeVariant.totalQuantity} of ${activeVariant.totalQuantity})`
                      : `${nextPieceNumber} of ${activeVariant.totalQuantity}`}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* =================================================================
              3. 3-COLUMN PRODUCT DETAIL GALLERY + LIVE EDITION COUNTER
          ================================================================= */}
          <div className="mx-auto mt-14 max-w-[1040px]">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <div className="aspect-[3/4] overflow-hidden bg-[#eaeaea]">
                <img
                  src={product.siteImages.detailCollar}
                  alt="Macro reverse-knit French terry collar and matte woven neck label"
                  className="h-full w-full object-cover transition duration-500 hover:scale-[1.02]"
                />
              </div>
              <div className="aspect-[3/4] overflow-hidden bg-[#eaeaea]">
                <img
                  src={product.siteImages.detailModelFemale}
                  alt="Studio portrait wearing The Inside Crew"
                  className="h-full w-full object-cover transition duration-500 hover:scale-[1.02]"
                />
              </div>
              <div className="aspect-[3/4] overflow-hidden bg-[#eaeaea]">
                <img
                  src={product.siteImages.detailModelMale}
                  alt="Back view studio drape of The Inside Crew"
                  className="h-full w-full object-cover transition duration-500 hover:scale-[1.02]"
                />
              </div>
            </div>

            {/* Centered Live Edition Counter */}
            <div className="mx-auto max-w-md py-14 text-center md:py-16">
              <p className="text-[9px] font-semibold tracking-[0.26em] text-neutral-400 uppercase">
                LIVE DROP REMAINING · {totalDropPieces} TOTAL PIECES
              </p>
              <p className="font-display mt-2 text-3xl font-bold tracking-tight text-black sm:text-4xl">
                {totalDropRemaining}
              </p>
              <p className="mt-2.5 text-[11px] leading-[1.7] text-neutral-500">
                {product.editionCaption}
              </p>
            </div>
          </div>
        </section>

        {/* ===================================================================
            4. DARK EDITORIAL BANNER — "IT ALL BEGINS IN THE DIRT."
               + SEAMLESS FULL-WIDTH B&W COTTON FIELD PHOTO
        =================================================================== */}
        <section id="origin" className="w-full bg-black text-white">
          <div className="mx-auto max-w-xl px-6 py-16 text-center md:py-20">
            <p className="text-[9px] font-medium tracking-[0.28em] text-neutral-500 uppercase">
              01 · THE ORIGIN
            </p>
            <h2 className="font-display mt-3 text-lg font-bold tracking-[0.1em] text-white uppercase sm:text-xl">
              IT ALL BEGINS IN THE DIRT.
            </h2>
            <p className="mt-4 text-[11.5px] leading-[1.8] text-neutral-400">
              Every garment starts as long-staple regenerative organic cotton cultivated
              in living, pesticide-free soil. Harvested cleanly, unbleached at the core,
              and spun into dense 500 GSM yarn built to outlast trends and seasons.
            </p>
            <p className="mt-5 text-[9px] font-semibold tracking-[0.24em] text-neutral-300 uppercase">
              100% ORGANIC COTTON · AMERICAN GROWN
            </p>
          </div>

          <div className="w-full overflow-hidden bg-neutral-950">
            <img
              src={product.siteImages.cottonFieldBw}
              alt="Black and white photograph of stacked organic cotton bales and a vintage pickup truck in a harvested field"
              className="aspect-[16/9] max-h-[680px] w-full object-cover object-center"
            />
          </div>
        </section>

        {/* ===================================================================
            5. RAW MINERAL DYES FEATURE (WHITE 2-COLUMN SPLIT)
        =================================================================== */}
        <section className="w-full bg-white px-6 py-16 md:px-10 md:py-24">
          <div className="mx-auto grid max-w-[1040px] grid-cols-1 items-center gap-12 md:grid-cols-12">
            <div className="md:col-span-5">
              <p className="text-[9px] font-semibold tracking-[0.26em] text-neutral-400 uppercase">
                02 · THE PIGMENT
              </p>
              <h2 className="font-display mt-2.5 text-lg font-bold tracking-[0.08em] text-black uppercase sm:text-xl">
                EARTH-DRAWN DYES.
              </h2>
              <p className="mt-4 text-[11.5px] leading-[1.8] text-neutral-600">
                Instead of harsh petrochemical colorants, each lot is garment-dyed in raw
                earth clays, iron oxides, and botanical mineral pigments. No two pieces
                absorb pigment identically — creating subtle tonal highs and lows along
                every reverse seam.
              </p>

              <div className="mt-7 border-t border-neutral-900 pt-4">
                <ul className="space-y-1.5 text-[10px] font-medium tracking-[0.16em] text-neutral-700 uppercase">
                  <li>· ZERO SYNTHETIC AZO DYES</li>
                  <li>· LOW-IMPACT COLD PIGMENT BATH</li>
                  <li>· EVOLVING NATURAL WASH PATINA</li>
                </ul>
              </div>
            </div>

            <div className="md:col-span-7">
              <div className="mx-auto max-w-[480px]">
                <img
                  src={product.siteImages.mineralDyes}
                  alt="Five vertical piles of raw natural mineral earth pigment powders"
                  className="aspect-[4/3] w-full object-contain mix-blend-multiply"
                />

                <div className="mt-5 grid grid-cols-5 gap-2 px-4 sm:px-8">
                  {MINERAL_DYES.map((dye) => (
                    <div key={dye.id} className="flex flex-col items-center gap-1.5">
                      <span
                        className="h-6 w-6 rounded-full border border-black/10 shadow-inner"
                        style={{ background: dye.swatchGradient }}
                      />
                      <span className="text-[8px] font-semibold tracking-[0.16em] text-neutral-500 uppercase">
                        {dye.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================
            6. DARK EDITORIAL BANNER — "BUILT IN REVERSE."
               + SEAMLESS FULL-WIDTH OVERHEAD ATELIER FLAT-LAY
        =================================================================== */}
        <section className="w-full bg-black text-white">
          <div className="mx-auto max-w-xl px-6 py-16 text-center md:py-20">
            <p className="text-[9px] font-medium tracking-[0.28em] text-neutral-500 uppercase">
              03 · THE CONSTRUCTION
            </p>
            <h2 className="font-display mt-3 text-lg font-bold tracking-[0.1em] text-white uppercase sm:text-xl">
              BUILT IN REVERSE.
            </h2>
            <p className="mt-4 text-[11.5px] leading-[1.8] text-neutral-400">
              We inverted traditional heavyweight French terry — exposing the raw looped
              cotton grain on the exterior to catch earth pigment in high relief, while
              keeping the smooth jersey knit flush against your skin. Finished with
              reinforced flatlock seams and heavy 2×2 ribbing.
            </p>
          </div>

          <div className="w-full overflow-hidden bg-[#6b655e]">
            <img
              src={product.siteImages.atelierReverse}
              alt="Overhead flat-lay of deconstructed crewneck sweatshirt pattern pieces on a linen atelier workbench"
              className="aspect-[16/9] max-h-[680px] w-full object-cover object-center"
            />
          </div>
        </section>

        {/* ===================================================================
            7. MEDIUM-FORMAT CAMERA FEATURE — "YOU, KEPT ON FILM."
        =================================================================== */}
        <section className="w-full bg-white px-6 py-20 text-center md:py-28">
          <div className="mx-auto max-w-lg">
            <h2 className="font-display text-lg font-bold tracking-[0.1em] text-black uppercase sm:text-xl">
              YOU, KEPT ON FILM.
            </h2>
            <p className="mt-3 text-[11.5px] leading-[1.8] text-neutral-500">
              Every serialized piece in Drop 01 is an invitation into our permanent visual
              record. Wear it into the world, capture a frame, and claim your place in
              the Dirty Organics lookbook.
            </p>

            <div className="mx-auto my-10 max-w-[340px]">
              <img
                src={product.siteImages.cameraViewfinder}
                alt="Overhead vintage Hasselblad medium-format waist-level viewfinder camera showing a portrait in the viewfinder"
                className="mx-auto w-full object-contain mix-blend-multiply"
              />
            </div>

            <p className="text-[9px] font-semibold tracking-[0.24em] text-neutral-400 uppercase">
              ARCHIVE SUBMISSION · DROP 01
            </p>
            <button
              type="button"
              onClick={() => setArchiveModalOpen(true)}
              className="mt-3.5 rounded-full bg-[#1c1c1c] px-8 py-2.5 text-[10px] font-semibold tracking-[0.2em] text-white uppercase transition hover:bg-black"
            >
              SUBMIT YOURS
            </button>
          </div>
        </section>

        {/* ===================================================================
            8. DARK COMMUNITY LOOKBOOK — "300 PIECES. 300 PERSPECTIVES."
        =================================================================== */}
        <section id="archive" className="w-full bg-black px-6 py-20 text-white md:px-10 md:py-28">
          <div className="mx-auto max-w-[1040px]">
            <div className="text-center">
              <p className="text-[9px] font-medium tracking-[0.28em] text-neutral-500 uppercase">
                THE COMMUNITY ARCHIVE
              </p>
              <h2 className="font-display mt-2.5 text-lg font-bold tracking-[0.1em] text-white uppercase sm:text-2xl">
                300 PIECES. 300 PERSPECTIVES.
              </h2>
              <p className="mt-2.5 text-[11px] tracking-[0.06em] text-neutral-400">
                Documented by the people wearing Drop 01 around the world.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-3 md:gap-8">
              {archive.slice(0, 3).map((entry, idx) => {
                const resolvedImg =
                  entry.id.startsWith("archive-") && lookbookImages[idx]
                    ? lookbookImages[idx]
                    : entry.image;
                return (
                  <article key={entry.id} className="group">
                    <div className="aspect-[3/4] overflow-hidden bg-neutral-900">
                      <img
                        src={resolvedImg}
                        alt={`${entry.name} wearing Dirty Organics (${entry.pieceNumber})`}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="mt-3 text-left">
                      <p className="text-[10px] font-semibold tracking-[0.16em] text-white uppercase">
                        {entry.pieceNumber} · {entry.name}
                      </p>
                      <p className="mt-0.5 text-[10px] tracking-[0.08em] text-neutral-500">
                        {entry.location}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="mt-14 text-center">
              <a
                href="#shop"
                className="inline-block rounded-full bg-white px-8 py-2.5 text-[10px] font-semibold tracking-[0.2em] text-black uppercase transition hover:bg-neutral-200"
              >
                ACQUIRE YOUR PIECE
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* =====================================================================
          9. MINIMAL WHITE FOOTER STRIP
      ===================================================================== */}
      <footer className="w-full bg-white px-6 py-12 md:px-10">
        <div className="mx-auto flex max-w-[1040px] flex-col items-center justify-between gap-4 border-t border-neutral-100 pt-8 sm:flex-row">
          <p className="font-display text-[10px] font-bold tracking-[0.24em] text-black uppercase">
            DIRTY ORGANICS
          </p>
          <div className="flex items-center gap-6 text-[9px] font-medium tracking-[0.2em] text-neutral-400 uppercase">
            <a href="#shop" className="transition hover:text-black">
              Shop
            </a>
            <a href="#origin" className="transition hover:text-black">
              Origin
            </a>
            <a href="#archive" className="transition hover:text-black">
              Archive
            </a>
            <Link to="/admin" className="transition hover:text-black">
              Admin
            </Link>
          </div>
          <p className="text-[9px] tracking-[0.18em] text-neutral-400 uppercase">
            © {new Date().getFullYear()} DIRTY ORGANICS
          </p>
        </div>
      </footer>

      {/* Interactive Overlays */}
      <CartDrawer product={product} />
      <ArchiveSubmitModal
        isOpen={archiveModalOpen}
        onClose={() => setArchiveModalOpen(false)}
      />
    </div>
  );
}
