import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ShoppingBag } from "lucide-react";
import { DEFAULT_ARCHIVE, DEFAULT_PRODUCT, MINERAL_DYES } from "../data/defaultStore";
import { subscribeToArchive, subscribeToPrimaryProduct } from "../lib/storeService";
import { ArchiveEntry, GarmentSize, Product } from "../types/store";
import { useCart } from "../context/CartContext";
import { CartDrawer } from "../components/CartDrawer";
import { SizeGuideModal } from "../components/SizeGuideModal";
import { ArchiveSubmitModal } from "../components/ArchiveSubmitModal";

export function Storefront() {
  const [product, setProduct] = useState<Product>(DEFAULT_PRODUCT);
  const [archive, setArchive] = useState<ArchiveEntry[]>(DEFAULT_ARCHIVE);
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    DEFAULT_PRODUCT.variants[0].id
  );
  const [selectedSize, setSelectedSize] = useState<GarmentSize>("L");
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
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

  const handleAddToCart = () => {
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

  return (
    <div className="min-h-screen w-full bg-white text-[#111111]">
      {/* =====================================================================
          1. FULL-BLEED HERO + TOP OVERLAY BAR
      ===================================================================== */}
      <header className="relative w-full overflow-hidden bg-[#1b1a18]">
        {/* Top thin dark translucent nav strip matching the reference */}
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

        {/* Hero Architectural Studio Image */}
        <div
          id="top"
          className="relative aspect-[16/10] w-full max-h-[82vh] min-h-[420px] sm:aspect-[16/9]"
        >
          <img
            src="/images/hero-studio.jpg"
            alt="Dirty Organics concrete studio with pigment-dyed crewnecks in dappled sunlight"
            className="h-full w-full object-cover object-center"
          />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/45 to-transparent" />
        </div>
      </header>

      <main>
        {/* ===================================================================
            2. PRODUCT SHOWCASE / BUY BOX (PURE WHITE)
        =================================================================== */}
        <section id="shop" className="w-full bg-white px-6 pt-16 pb-12 md:px-10 md:pt-20">
          <div className="mx-auto grid max-w-[980px] grid-cols-1 items-center gap-10 md:grid-cols-12 md:gap-12">
            {/* Left: Large Isolated Crewneck Flat-Lay */}
            <div className="flex items-center justify-center md:col-span-7">
              <div className="relative aspect-[4/3] w-full max-w-[540px] bg-white">
                <img
                  src={activeVariant.image}
                  alt={`${product.name} in ${activeVariant.name}`}
                  className="h-full w-full object-contain mix-blend-multiply transition-opacity duration-300"
                />
              </div>
            </div>

            {/* Right: Minimalist Editorial Buy Box */}
            <div className="md:col-span-5">
              <p className="text-[9px] font-semibold tracking-[0.24em] text-neutral-400 uppercase">
                {product.eyebrow}
              </p>
              <h1 className="font-display mt-1.5 text-xl font-bold tracking-[0.04em] text-black uppercase sm:text-2xl">
                {product.name}
              </h1>
              <p className="mt-1 text-[10px] tracking-[0.16em] text-neutral-500 uppercase">
                {product.subtitle}
              </p>

              {/* 4 Circular Textured Fabric Swatches */}
              <div className="mt-6 flex items-center gap-4">
                {product.variants.map((variant) => {
                  const isActive = variant.id === activeVariant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariantId(variant.id)}
                      className="group flex flex-col items-center gap-1.5"
                      aria-label={`Select color ${variant.name}`}
                      aria-pressed={isActive}
                    >
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-full p-[2px] transition ${
                          isActive
                            ? "ring-1 ring-black ring-offset-2"
                            : "ring-1 ring-transparent hover:ring-neutral-300 hover:ring-offset-2"
                        }`}
                      >
                        <span
                          className="h-full w-full rounded-full border border-black/10 shadow-inner"
                          style={{ background: variant.swatchGradient }}
                        />
                      </span>
                      <span
                        className={`text-[8px] font-semibold tracking-[0.18em] uppercase transition ${
                          isActive
                            ? "text-black"
                            : "text-neutral-400 group-hover:text-neutral-700"
                        }`}
                      >
                        {variant.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Short Editorial Product Description */}
              <p className="mt-6 text-[11.5px] leading-[1.7] text-neutral-600">
                {product.description}
              </p>

              {/* Minimalist Hairline Selectors (Size & Colorway) */}
              <div className="mt-6 divide-y divide-neutral-200 border-t border-b border-neutral-200">
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-[10px] font-medium tracking-[0.18em] text-neutral-500 uppercase">
                    SIZE
                  </span>
                  <div className="flex items-center gap-1" role="radiogroup" aria-label="Select size">
                    {product.sizes.map((s) => {
                      const active = selectedSize === s;
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setSelectedSize(s)}
                          aria-pressed={active}
                          className={`px-2 py-0.5 text-[11px] tracking-[0.1em] uppercase transition ${
                            active
                              ? "font-bold text-black underline decoration-black underline-offset-4"
                              : "font-medium text-neutral-400 hover:text-black"
                          }`}
                        >
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between py-2.5">
                  <span className="text-[10px] font-medium tracking-[0.18em] text-neutral-500 uppercase">
                    COLORWAY
                  </span>
                  <span className="text-[11px] font-semibold tracking-[0.12em] text-black uppercase">
                    {activeVariant.name}
                  </span>
                </div>
              </div>

              {/* Price + Solid Black Pill CTA */}
              <div className="mt-5 flex items-center justify-between gap-4">
                <div>
                  <span className="font-display text-base font-bold text-black">
                    ${product.price}
                  </span>
                  <span className="ml-1 text-[10px] tracking-[0.14em] text-neutral-400 uppercase">
                    {product.currency}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="rounded-full bg-black px-8 py-2.5 text-[10px] font-semibold tracking-[0.2em] text-white uppercase transition hover:bg-neutral-800 active:scale-[0.98]"
                >
                  ADD TO CART
                </button>
              </div>

              {/* Micro Footer Copy */}
              <div className="mt-4 flex items-center justify-between text-[9px] tracking-[0.16em] text-neutral-400 uppercase">
                <span>{product.shippingNote}</span>
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="underline decoration-neutral-300 underline-offset-4 transition hover:text-black hover:decoration-black"
                >
                  SIZE GUIDE
                </button>
              </div>
            </div>
          </div>

          {/* =================================================================
              3. 3-COLUMN PRODUCT DETAIL GALLERY + EDITION COUNTER (300)
          ================================================================= */}
          <div className="mx-auto mt-14 max-w-[980px]">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <div className="aspect-[3/4] overflow-hidden bg-[#eaeaea]">
                <img
                  src={product.detailImages.collar}
                  alt="Macro reverse-knit French terry collar and matte woven neck label"
                  className="h-full w-full object-cover transition duration-500 hover:scale-[1.02]"
                />
              </div>
              <div className="aspect-[3/4] overflow-hidden bg-[#eaeaea]">
                <img
                  src={product.detailImages.modelFemale}
                  alt="Studio portrait wearing The Inside Crew in Ash"
                  className="h-full w-full object-cover transition duration-500 hover:scale-[1.02]"
                />
              </div>
              <div className="aspect-[3/4] overflow-hidden bg-[#eaeaea]">
                <img
                  src={product.detailImages.modelMale}
                  alt="Back view studio drape of The Inside Crew in Ash"
                  className="h-full w-full object-cover transition duration-500 hover:scale-[1.02]"
                />
              </div>
            </div>

            {/* Centered Serialized Edition Counter */}
            <div className="mx-auto max-w-md py-14 text-center md:py-16">
              <p className="text-[9px] font-semibold tracking-[0.26em] text-neutral-400 uppercase">
                LIMITED EDITION RUN
              </p>
              <p className="font-display mt-2 text-3xl font-bold tracking-tight text-black sm:text-4xl">
                {product.editionRemaining}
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
              100% ORGANIC COTTON · TEXAS GROWN
            </p>
          </div>

          <div className="w-full overflow-hidden bg-neutral-950">
            <img
              src="/images/cotton-field-bw.jpg"
              alt="Black and white photograph of stacked organic cotton bales and a vintage pickup truck in a harvested field"
              className="aspect-[16/9] max-h-[680px] w-full object-cover object-center"
            />
          </div>
        </section>

        {/* ===================================================================
            5. RAW MINERAL DYES FEATURE (WHITE 2-COLUMN SPLIT)
        =================================================================== */}
        <section className="w-full bg-white px-6 py-16 md:px-10 md:py-24">
          <div className="mx-auto grid max-w-[980px] grid-cols-1 items-center gap-12 md:grid-cols-12">
            {/* Left Copy & Specs */}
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

              {/* Hairline divider + 3 minimalist specs */}
              <div className="mt-7 border-t border-neutral-900 pt-4">
                <ul className="space-y-1.5 text-[10px] font-medium tracking-[0.16em] text-neutral-700 uppercase">
                  <li>· ZERO SYNTHETIC AZO DYES</li>
                  <li>· LOW-IMPACT COLD PIGMENT BATH</li>
                  <li>· EVOLVING NATURAL WASH PATINA</li>
                </ul>
              </div>
            </div>

            {/* Right: 5 Mineral Pigment Piles + 5 Aligned Circular Swatches */}
            <div className="md:col-span-7">
              <div className="mx-auto max-w-[480px]">
                <img
                  src="/images/mineral-dyes.jpg"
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
              src="/images/atelier-reverse.jpg"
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

            {/* Centerpiece Overhead Hasselblad Viewfinder Camera */}
            <div className="mx-auto my-10 max-w-[340px]">
              <img
                src="/images/camera-viewfinder.jpg"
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
              className="mt-3.5 rounded-full bg-black px-8 py-2.5 text-[10px] font-semibold tracking-[0.2em] text-white uppercase transition hover:bg-neutral-800"
            >
              SUBMIT YOURS
            </button>
          </div>
        </section>

        {/* ===================================================================
            8. DARK COMMUNITY LOOKBOOK — "300 PIECES. 300 PERSPECTIVES."
        =================================================================== */}
        <section id="archive" className="w-full bg-black px-6 py-20 text-white md:px-10 md:py-28">
          <div className="mx-auto max-w-[980px]">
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

            {/* 3-Column Portrait Grid */}
            <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-3 md:gap-8">
              {archive.slice(0, 3).map((entry) => (
                <article key={entry.id} className="group">
                  <div className="aspect-[3/4] overflow-hidden bg-neutral-900">
                    <img
                      src={entry.image}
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
              ))}
            </div>

            {/* Centered White Pill CTA */}
            <div className="mt-14 text-center">
              <a
                href="#shop"
                className="inline-block rounded-full bg-white px-8 py-2.5 text-[10px] font-semibold tracking-[0.2em] text-black uppercase transition hover:bg-neutral-200"
              >
                CLAIM YOUR PIECE
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* =====================================================================
          9. MINIMAL WHITE FOOTER STRIP (MATCHING REFERENCE WHITE BOTTOM BAND)
      ===================================================================== */}
      <footer className="w-full bg-white px-6 py-12 md:px-10">
        <div className="mx-auto flex max-w-[980px] flex-col items-center justify-between gap-4 border-t border-neutral-100 pt-8 sm:flex-row">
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
      <CartDrawer />
      <SizeGuideModal isOpen={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} />
      <ArchiveSubmitModal
        isOpen={archiveModalOpen}
        onClose={() => setArchiveModalOpen(false)}
      />
    </div>
  );
}
