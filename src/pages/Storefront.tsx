import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, ShoppingBag, User as UserIcon } from "lucide-react";
import { DEFAULT_ARCHIVE, DEFAULT_PRODUCT } from "../data/defaultStore";
import {
  getCachedPrimaryProduct,
  subscribeToArchive,
  subscribeToPrimaryProduct,
} from "../lib/storeService";
import { ArchiveEntry, GarmentSize, Product } from "../types/store";
import { useAuth } from "../context/AuthContext";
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
  const [initialCache] = useState<Product | null>(() => getCachedPrimaryProduct());
  const [product, setProduct] = useState<Product>(
    () => initialCache ?? DEFAULT_PRODUCT
  );
  const [productLoaded, setProductLoaded] = useState<boolean>(
    () => initialCache !== null
  );
  const [heroImgLoaded, setHeroImgLoaded] = useState<boolean>(false);
  const [archive, setArchive] = useState<ArchiveEntry[]>(DEFAULT_ARCHIVE);
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    () => (initialCache ?? DEFAULT_PRODUCT).variants[0].id
  );
  const [selectedSize, setSelectedSize] = useState<GarmentSize>("L");
  const [showBackMobile, setShowBackMobile] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<AccordionKey | null>(null);
  const [scienceOpen, setScienceOpen] = useState(false);
  const [archiveModalOpen, setArchiveModalOpen] = useState(false);

  const { user, openAuthModal } = useAuth();
  const { addItem, openCart, totalCount } = useCart();

  useEffect(() => {
    const unsubProduct = subscribeToPrimaryProduct((next) => {
      setProduct(next);
      setProductLoaded(true);
    });
    const unsubArchive = subscribeToArchive(setArchive);
    return () => {
      unsubProduct();
      unsubArchive();
    };
  }, []);

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];

  const getRemainingForSize = (size: GarmentSize) => {
    const bucket = activeVariant.sizeInventory?.[size];
    if (!bucket) return Math.max(0, activeVariant.totalQuantity - activeVariant.soldCount);
    return Math.max(0, bucket.total - bucket.sold);
  };

  // Auto-select first available size if current size is sold out for the chosen color
  useEffect(() => {
    if (getRemainingForSize(selectedSize) === 0) {
      const firstAvailable = product.sizes.find((s) => getRemainingForSize(s) > 0);
      if (firstAvailable) setSelectedSize(firstAvailable);
    }
  }, [activeVariant.id, product]);

  const remainingForColor = Math.max(
    0,
    activeVariant.totalQuantity - activeVariant.soldCount
  );
  const remainingForSelectedSize = getRemainingForSize(selectedSize);
  const isColorSoldOut = remainingForColor === 0;
  const isSelectedSizeSoldOut = remainingForSelectedSize === 0;
  const isSoldOut = isColorSoldOut || isSelectedSizeSoldOut;
  const nextPieceNumber = Math.min(
    activeVariant.totalQuantity,
    activeVariant.soldCount + 1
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
          1. FULL-BLEED HERO + SIGNATURE FLOATING BLACK BAND
      ===================================================================== */}
      <header id="top" className="relative w-full overflow-hidden bg-[#1b1a18]">
        {/* Hero Architectural Studio Image (replaceable from /admin -> All Site Images) */}
        <div className="relative aspect-[16/9] w-full max-h-[86vh] min-h-[420px]">
          {productLoaded && (
            <img
              src={product.siteImages.heroStudio}
              alt="Dirty Organics concrete studio with pigment-dyed crewnecks in dappled sunlight"
              onLoad={() => setHeroImgLoaded(true)}
              onError={() => setHeroImgLoaded(true)}
              className={`h-full w-full object-cover object-center transition-opacity duration-500 ${
                heroImgLoaded ? "opacity-100" : "opacity-0"
              }`}
            />
          )}

          {/* Signature floating black horizontal band matching exact cap-height of DIRTY ORGANICS */}
          <nav
            className={`absolute inset-x-0 top-[5.2%] z-20 flex h-[15.5px] items-center justify-between overflow-visible px-6 transition-colors duration-200 sm:h-[19.5px] md:h-[22.5px] md:px-11 ${
              product.showHeroBlackBar !== false
                ? "bg-black/95"
                : "bg-transparent [text-shadow:0_1px_4px_rgba(0,0,0,0.65)]"
            }`}
          >
            <a
              href="#top"
              className="font-display translate-y-[0.5px] text-[22px] leading-none font-normal tracking-[0.04em] text-white uppercase sm:text-[28px] md:text-[32px]"
            >
              {product.siteCopy.brandWordmark}
            </a>

            <div
              className={`flex items-center gap-4 ${
                product.showHeroBlackBar === false
                  ? "drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)]"
                  : ""
              }`}
            >
              {user ? (
                <Link
                  to="/account"
                  aria-label="Member profile"
                  className="flex items-center gap-1.5 text-[9.5px] font-medium tracking-[0.16em] text-white/85 uppercase transition hover:text-white"
                >
                  <UserIcon className="h-3.5 w-3.5 stroke-[1.6]" />
                  <span className="hidden sm:inline">PROFILE</span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={openAuthModal}
                  aria-label="Sign in"
                  className="flex items-center gap-1.5 text-[9.5px] font-medium tracking-[0.16em] text-white/85 uppercase transition hover:text-white"
                >
                  <UserIcon className="h-3.5 w-3.5 stroke-[1.6]" />
                  <span className="hidden sm:inline">SIGN IN</span>
                </button>
              )}

              <button
                onClick={openCart}
                aria-label="Open bag"
                className="flex items-center gap-1.5 text-[10px] font-medium tracking-[0.18em] text-white/85 uppercase transition hover:text-white"
              >
                <ShoppingBag className="h-3.5 w-3.5 stroke-[1.6]" />
                {totalCount > 0 && <span>({totalCount})</span>}
              </button>
            </div>
          </nav>
        </div>
      </header>

      <main>
        {/* ===================================================================
            2. PRODUCT SHOWCASE / LIVE SERIALIZED BUY BOX (PURE WHITE)
        =================================================================== */}
        <section id="shop" className="w-full bg-white px-6 pt-12 pb-12 md:px-12 md:pt-14">
          <div className="mx-auto grid max-w-[1220px] grid-cols-1 items-center gap-10 md:grid-cols-12 md:gap-12">
            {/* Left: Large Commanding Isolated Crewneck Flat-Lay (Hover / Tap for Back View) */}
            <div className="flex items-center justify-center md:col-span-7">
              <div
                onClick={() => {
                  if (activeVariant.backImage) setShowBackMobile((v) => !v);
                }}
                className={`group relative aspect-[5/4] w-full max-w-[680px] bg-white ${
                  activeVariant.backImage ? "cursor-pointer" : ""
                }`}
              >
                <img
                  src={activeVariant.image}
                  alt={`${product.name} in ${activeVariant.name} — Front`}
                  className={`h-full w-full object-contain mix-blend-multiply transition-opacity duration-300 ${
                    activeVariant.backImage
                      ? showBackMobile
                        ? "opacity-0 group-hover:opacity-0"
                        : "opacity-100 group-hover:opacity-0"
                      : "opacity-100"
                  }`}
                />
                {activeVariant.backImage && (
                  <img
                    src={activeVariant.backImage}
                    alt={`${product.name} in ${activeVariant.name} — Back`}
                    className={`absolute inset-0 h-full w-full object-contain mix-blend-multiply transition-opacity duration-300 ${
                      showBackMobile
                        ? "opacity-100"
                        : "opacity-0 group-hover:opacity-100"
                    }`}
                  />
                )}
              </div>
            </div>

            {/* Right: Compact Precision Buy Box matching Reference Viewport Fit */}
            <div className="mx-auto w-full max-w-[400px] md:col-span-5 md:mx-0">
              <p className="text-[9px] font-normal tracking-[0.04em] text-[#666666] uppercase">
                {product.eyebrow}
              </p>
              <h1 className="font-display mt-1 text-[22px] leading-[1.08] font-extrabold tracking-[-0.01em] text-black uppercase sm:text-[25px]">
                {product.name}
              </h1>
              <p className="mt-1.5 text-[11px] font-bold tracking-[0.005em] text-black whitespace-pre-wrap">
                {product.subtitle}
              </p>

              {/* 4 Circular Macro French-Terry Swatches with 4px Color-Matched Rings & Soft Active Glow */}
              <div className="mt-5 grid grid-cols-4 gap-3">
                {product.variants.map((variant) => {
                  const isActive = variant.id === activeVariant.id;
                  const variantSoldOut = variant.soldCount >= variant.totalQuantity;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariantId(variant.id)}
                      className="group flex flex-col items-center gap-2"
                      aria-label={`Select color ${variant.name}`}
                      aria-pressed={isActive}
                    >
                      <span
                        className={`relative flex h-[60px] w-[60px] items-center justify-center overflow-hidden rounded-full transition duration-300 sm:h-[66px] sm:w-[66px] ${
                          isActive
                            ? "shadow-[0_6px_22px_rgba(0,0,0,0.32)] scale-[1.02]"
                            : "hover:shadow-[0_4px_14px_rgba(0,0,0,0.14)]"
                        }`}
                        style={{
                          border: `4px solid ${variant.ringColor || variant.hex}`,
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
                        className={`text-[8.5px] font-semibold tracking-[0.04em] uppercase transition ${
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

              {/* Editorial Copy Block */}
              <div className="mt-5 space-y-2.5 text-[10.5px] leading-[1.55] text-[#333333]">
                <p>{product.description}</p>
                <p>
                  {product.siteCopy.buyBoxLimitedPrefix}{" "}
                  <strong className="font-bold text-black">
                    Limited to {activeVariant.totalQuantity} pieces.
                  </strong>
                </p>
                <p className="font-bold text-black">
                  {product.siteCopy.buyBoxBoldLine}
                </p>
              </div>

              {/* 4 Expandable Accordion Rows */}
              <div className="mt-5 divide-y divide-neutral-300 border-t border-b border-neutral-300">
                {/* DETAILS */}
                <div>
                  <button
                    type="button"
                    onClick={() => toggleAccordion("details")}
                    className="flex w-full items-center justify-between py-2.5 text-left text-[8.5px] font-medium tracking-[0.06em] text-neutral-600 uppercase transition hover:text-black"
                  >
                    <span>DETAILS</span>
                    <ChevronDown
                      className={`h-3 w-3 stroke-[1.4] text-neutral-500 transition-transform ${
                        openAccordion === "details" ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {openAccordion === "details" && (
                    <div className="pb-3 text-[10.5px] leading-relaxed text-neutral-600">
                      {product.siteCopy.accordionDetails}
                    </div>
                  )}
                </div>

                {/* SIZE & FIT */}
                <div>
                  <button
                    type="button"
                    onClick={() => toggleAccordion("sizeFit")}
                    className="flex w-full items-center justify-between py-2.5 text-left text-[8.5px] font-medium tracking-[0.06em] text-neutral-600 uppercase transition hover:text-black"
                  >
                    <span>SIZE &amp; FIT</span>
                    <ChevronDown
                      className={`h-3 w-3 stroke-[1.4] text-neutral-500 transition-transform ${
                        openAccordion === "sizeFit" ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {openAccordion === "sizeFit" && (
                    <div className="pb-3 text-[10.5px] leading-relaxed text-neutral-600">
                      {product.siteCopy.accordionSizeFit}
                    </div>
                  )}
                </div>

                {/* CARE */}
                <div>
                  <button
                    type="button"
                    onClick={() => toggleAccordion("care")}
                    className="flex w-full items-center justify-between py-2.5 text-left text-[8.5px] font-medium tracking-[0.06em] text-neutral-600 uppercase transition hover:text-black"
                  >
                    <span>CARE</span>
                    <ChevronDown
                      className={`h-3 w-3 stroke-[1.4] text-neutral-500 transition-transform ${
                        openAccordion === "care" ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {openAccordion === "care" && (
                    <div className="pb-3 text-[10.5px] leading-relaxed text-neutral-600">
                      {product.siteCopy.accordionCare}
                    </div>
                  )}
                </div>

                {/* SIZE CHART */}
                <div>
                  <button
                    type="button"
                    onClick={() => toggleAccordion("sizeChart")}
                    className="flex w-full items-center justify-between py-2.5 text-left text-[8.5px] font-medium tracking-[0.06em] text-neutral-600 uppercase transition hover:text-black"
                  >
                    <span>SIZE CHART</span>
                    <ChevronDown
                      className={`h-3 w-3 stroke-[1.4] text-neutral-500 transition-transform ${
                        openAccordion === "sizeChart" ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {openAccordion === "sizeChart" && (
                    <div className="pb-3">
                      <table className="w-full border-collapse text-left text-[10px]">
                        <thead>
                          <tr className="border-b border-neutral-300 text-[8.5px] tracking-[0.12em] text-neutral-500 uppercase">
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

              {/* Square Size Boxes (S M L XL) + Compact Pill CTA ("ACQUIRE YOUR PIECE") */}
              <div className="mt-4 flex items-center justify-between gap-2.5">
                <div
                  className="flex items-center gap-1.5"
                  role="radiogroup"
                  aria-label="Select garment size"
                >
                  {product.sizes.map((size) => {
                    const sizeRemaining = getRemainingForSize(size);
                    const sizeOut = sizeRemaining === 0;
                    const isSelected = selectedSize === size && !sizeOut;
                    return (
                      <button
                        key={size}
                        type="button"
                        disabled={sizeOut}
                        title={
                          sizeOut
                            ? `Size ${size} sold out`
                            : `${sizeRemaining} left in Size ${size}`
                        }
                        onClick={() => setSelectedSize(size)}
                        aria-pressed={isSelected}
                        className={`flex h-[34px] w-[42px] items-center justify-center rounded-[3px] border text-[9.5px] font-medium transition ${
                          sizeOut
                            ? "cursor-not-allowed border-neutral-200 bg-neutral-50 text-neutral-300 line-through"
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
                  className={`flex-1 max-w-[170px] rounded-full py-2.5 px-4 text-[8.5px] font-medium tracking-[0.1em] uppercase transition ${
                    isSoldOut
                      ? "cursor-not-allowed bg-neutral-200 text-neutral-500"
                      : "bg-[#1f1f1f] text-white hover:bg-black active:scale-[0.99]"
                  }`}
                >
                  {isColorSoldOut
                    ? "EDITION SOLD OUT"
                    : isSelectedSizeSoldOut
                    ? `SIZE ${selectedSize} SOLD OUT`
                    : product.siteCopy.buyBoxCtaLabel}
                </button>
              </div>

              {/* Bottom Live Serialized Garment Number & Price Row */}
              <div className="mt-3.5 flex items-end justify-between gap-4">
                <div>
                  <p className="text-[7.5px] font-medium tracking-[0.04em] text-[#555555] uppercase">
                    {product.siteCopy.buyBoxPriceFootnote}
                  </p>
                  <p className="font-display mt-0.5 text-[13.5px] font-semibold tracking-tight text-black">
                    ${product.price}
                    {product.currency}
                  </p>
                </div>

                <div className="text-right">
                  <p className="inline-flex items-center justify-end gap-1.5 text-[7.5px] font-medium tracking-[0.04em] text-[#555555] uppercase">
                    {!isSoldOut && (
                      <span
                        className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500"
                        title="Live drop availability"
                      />
                    )}
                    <span>
                      {activeVariant.name} · SIZE {selectedSize}
                    </span>
                  </p>
                  <p className="font-display mt-0.5 text-[13.5px] font-medium tracking-tight text-black">
                    {isColorSoldOut
                      ? `SOLD OUT (${activeVariant.totalQuantity} of ${activeVariant.totalQuantity})`
                      : `${nextPieceNumber} of ${activeVariant.totalQuantity}`}
                  </p>
                  <p
                    className={`mt-0.5 text-[8.5px] font-semibold tracking-[0.04em] uppercase ${
                      isSelectedSizeSoldOut
                        ? "text-red-600"
                        : remainingForSelectedSize <= 5
                        ? "text-amber-700"
                        : "text-neutral-500"
                    }`}
                  >
                    {isSelectedSizeSoldOut
                      ? `0 available in Size ${selectedSize}`
                      : `${remainingForSelectedSize} available in Size ${selectedSize}`}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* =================================================================
              3. 3-COLUMN PRODUCT DETAIL GALLERY (PER-COLORWAY) + EDITION COUNTER
          ================================================================= */}
          <div className="mx-auto mt-12 max-w-[1220px]">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {(
                activeVariant.detailImages ?? [
                  product.siteImages.detailCollar,
                  product.siteImages.detailModelFemale,
                  product.siteImages.detailModelMale,
                ]
              ).map((imgSrc, idx) => (
                <div key={idx} className="aspect-[3/4] overflow-hidden bg-[#eaeaea]">
                  <img
                    src={imgSrc}
                    alt={`${product.name} in ${activeVariant.name} — detail ${idx + 1}`}
                    className="h-full w-full object-cover transition duration-500 hover:scale-[1.02]"
                  />
                </div>
              ))}
            </div>

            {/* Centered Edition Counter (reflects selected colorway quantity) */}
            <div className="mx-auto max-w-md py-14 text-center md:py-16">
              <p className="text-[10.5px] font-normal tracking-[0.02em] text-[#444444]">
                {product.siteCopy.counterEyebrow}
              </p>
              <p className="font-display mt-2 text-[36px] leading-none font-extrabold tracking-[-0.02em] text-black sm:text-[42px]">
                {activeVariant.totalQuantity}
              </p>
              <p className="mt-2 text-[10.5px] font-bold tracking-[0.03em] text-black uppercase">
                {product.siteCopy.counterSubhead}
              </p>
              <p className="mt-3 text-[11px] leading-[1.6] text-[#555555] whitespace-pre-wrap">
                {product.siteCopy.counterLine1}
                <br />
                {product.siteCopy.counterLine2}
              </p>
              <p className="mt-3.5 text-[11px] font-bold text-black whitespace-pre-wrap">
                {product.siteCopy.counterBoldLine}
              </p>
            </div>
          </div>
        </section>

        {/* ===================================================================
            4. DARK EDITORIAL BANNER — "IT ALL BEGINS IN THE DIRT."
               + SEAMLESS FULL-WIDTH B&W COTTON FIELD PHOTO
        =================================================================== */}
        <section id="origin" className="w-full bg-black text-white">
          <div className="mx-auto max-w-2xl px-6 py-16 text-center md:py-20">
            <p className="text-[10.5px] font-normal tracking-[0.06em] text-neutral-300">
              {product.siteCopy.originEyebrow}
            </p>
            <h2 className="font-display mt-3 text-[24px] font-extrabold tracking-[0.02em] text-white uppercase sm:text-[28px]">
              {product.siteCopy.originHeading}
            </h2>
            <p className="mt-6 text-[11.5px] leading-[1.65] text-neutral-300">
              {product.siteCopy.originParagraph1}
            </p>
            <p className="mt-4 text-[11.5px] leading-[1.65] text-neutral-300 whitespace-pre-line">
              {product.siteCopy.originParagraph2}
            </p>
            <p className="mt-5 text-[11.5px] font-bold text-white">
              {product.siteCopy.originBoldLine}
            </p>
            <a
              href={product.siteCopy.originLinkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-block text-[10px] font-semibold tracking-[0.06em] text-white uppercase underline decoration-white/80 underline-offset-4 transition hover:text-neutral-300"
            >
              {product.siteCopy.originLinkLabel}
            </a>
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
            5. RAW MINERAL DYES FEATURE — "COLOR, UNEARTHED." (WHITE 2-COLUMN SPLIT)
        =================================================================== */}
        <section className="w-full bg-white px-6 py-16 md:px-12 md:py-24">
          <div className="mx-auto grid max-w-[1220px] grid-cols-1 items-center gap-12 md:grid-cols-12">
            <div className="max-w-[380px] md:col-span-5">
              <p className="text-[10px] font-normal tracking-[0.04em] text-[#555555] uppercase">
                {product.siteCopy.dyeEyebrow}
              </p>
              <h2 className="font-display mt-2 text-[22px] font-extrabold tracking-[-0.01em] text-black uppercase sm:text-[26px]">
                {product.siteCopy.dyeHeading}
              </h2>

              <div className="mt-5 space-y-3.5 text-[11.5px] leading-[1.6] text-[#333333]">
                <p>{product.siteCopy.dyeParagraph1}</p>
                <p>{product.siteCopy.dyeParagraph2}</p>
                <p>{product.siteCopy.dyeParagraph3}</p>
                <p className="font-bold text-black">{product.siteCopy.dyeBoldLine}</p>
              </div>

              {/* Expandable THE SCIENCE accordion */}
              <div className="mt-7 border-t border-b border-neutral-300">
                <button
                  type="button"
                  onClick={() => setScienceOpen((prev) => !prev)}
                  className="flex w-full items-center justify-between py-3 text-left text-[8.5px] font-medium tracking-[0.08em] text-neutral-600 uppercase transition hover:text-black"
                >
                  <span>THE SCIENCE</span>
                  <ChevronDown
                    className={`h-3 w-3 stroke-[1.4] text-neutral-500 transition-transform ${
                      scienceOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {scienceOpen && (
                  <div className="pb-3.5 text-[10.5px] leading-relaxed text-neutral-600">
                    {product.siteCopy.dyeScienceBody}
                  </div>
                )}
              </div>

              {/* 3 Numbered Bold Process Steps */}
              <ol className="mt-6 space-y-3.5 text-[9.5px] font-bold tracking-[0.04em] text-black uppercase">
                <li>{product.siteCopy.dyeStep1}</li>
                <li>{product.siteCopy.dyeStep2}</li>
                <li>{product.siteCopy.dyeStep3}</li>
              </ol>
            </div>

            <div className="md:col-span-7">
              <img
                src={product.siteImages.mineralDyes}
                alt="Five vertical piles of raw natural mineral earth pigment powders and swatches"
                className="block h-auto w-full object-contain mix-blend-multiply"
              />
            </div>
          </div>
        </section>

        {/* ===================================================================
            6. DARK EDITORIAL BANNER — "BUILT IN REVERSE."
               + SEAMLESS FULL-WIDTH OVERHEAD ATELIER FLAT-LAY
        =================================================================== */}
        <section className="w-full bg-black text-white">
          <div className="mx-auto max-w-2xl px-6 py-16 text-center md:py-20">
            <p className="text-[10.5px] font-normal tracking-[0.06em] text-neutral-300 uppercase">
              {product.siteCopy.constructionEyebrow}
            </p>
            <h2 className="font-display mt-3 text-[24px] font-extrabold tracking-[0.02em] text-white uppercase sm:text-[28px]">
              {product.siteCopy.constructionHeading}
            </h2>
            <p className="mt-6 text-[11.5px] leading-[1.65] text-neutral-300">
              {product.siteCopy.constructionLine1}
            </p>
            <p className="mt-3.5 text-[11.5px] leading-[1.65] text-neutral-300">
              {product.siteCopy.constructionLine2}
            </p>
            <p className="mt-3.5 text-[11.5px] leading-[1.65] text-neutral-300">
              {product.siteCopy.constructionLine3}
            </p>
            <p className="mt-4 text-[11.5px] font-bold text-white">
              {product.siteCopy.constructionBoldLine}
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
            7. MEDIUM-FORMAT CAMERA FEATURE — "YOU ARE 1 OF 200."
        =================================================================== */}
        <section className="w-full bg-white px-6 py-20 text-center md:py-24">
          <div className="mx-auto max-w-xl">
            <h2 className="font-display text-[22px] font-extrabold tracking-[0.02em] text-black uppercase sm:text-[26px]">
              {product.siteCopy.filmHeading}
            </h2>
            <p className="mt-3 text-[11px] font-normal text-[#555555] whitespace-pre-wrap">
              {product.siteCopy.filmBody}
            </p>
            <p className="mt-2 text-[11px] font-bold text-black">
              {product.siteCopy.filmBoldLine}
            </p>

            {/* Layered Camera + Admin-Cutout Viewfinder Screen Image */}
            <div className="relative mx-auto my-10 w-full max-w-[460px] sm:max-w-[540px]">
              <img
                src={product.siteImages.cameraViewfinder}
                alt="Overhead vintage Hasselblad medium-format waist-level viewfinder camera"
                className="block w-full select-none mix-blend-multiply"
              />
              {/* Swappable photo locked inside the admin-defined cutout rectangle */}
              {product.cameraScreenBox.enabled && (
                <div
                  className="pointer-events-none absolute overflow-hidden bg-black"
                  style={{
                    left: `${product.cameraScreenBox.left}%`,
                    top: `${product.cameraScreenBox.top}%`,
                    width: `${product.cameraScreenBox.width}%`,
                    height: `${product.cameraScreenBox.height}%`,
                    borderRadius: `${product.cameraScreenBox.borderRadius}px`,
                  }}
                >
                  {product.siteImages.cameraScreenPhoto && (
                    <img
                      src={product.siteImages.cameraScreenPhoto}
                      alt="Dirty Archive portrait inside camera viewfinder"
                      className="h-full w-full"
                      style={{
                        objectFit: product.cameraScreenBox.photoFit ?? "cover",
                        objectPosition: `${product.cameraScreenBox.photoX ?? 50}% ${product.cameraScreenBox.photoY ?? 50}%`,
                        transform: `scale(${product.cameraScreenBox.photoZoom ?? 1})`,
                        transformOrigin:
                          (product.cameraScreenBox.photoZoom ?? 1) < 1
                            ? "50% 50%"
                            : `${product.cameraScreenBox.photoX ?? 50}% ${product.cameraScreenBox.photoY ?? 50}%`,
                      }}
                    />
                  )}
                  {product.cameraScreenBox.showCrosshair &&
                    product.siteImages.cameraScreenPhoto !==
                      "/images/camera-screen-default.jpg" && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="absolute h-[1px] w-[42%] bg-black/75" />
                        <span className="absolute h-[42%] w-[1px] bg-black/75" />
                      </div>
                    )}
                </div>
              )}
            </div>

            <p className="text-[11px] font-normal text-[#444444]">
              {product.siteCopy.filmCaption}
            </p>
            <button
              type="button"
              onClick={() => setArchiveModalOpen(true)}
              className="mt-3.5 rounded-full bg-[#222222] px-7 py-2.5 text-[8.5px] font-medium tracking-[0.08em] text-white uppercase transition hover:bg-black"
            >
              {product.siteCopy.filmCtaLabel}
            </button>
          </div>
        </section>

        {/* ===================================================================
            8. DARK COMMUNITY LOOKBOOK — "200 PIECES. 200 PERSPECTIVES."
        =================================================================== */}
        <section id="archive" className="w-full bg-black px-6 py-20 text-white md:px-10 md:py-24">
          <div className="mx-auto max-w-[1040px]">
            <div className="text-center">
              <p className="text-[10px] font-normal tracking-[0.06em] text-neutral-300 uppercase">
                {product.siteCopy.archiveEyebrow}
              </p>
              <h2 className="font-display mt-3 text-[24px] font-extrabold tracking-[0.02em] text-white uppercase whitespace-pre-wrap sm:text-[28px]">
                {product.siteCopy.archiveHeading}
              </h2>
              <p className="mt-4 text-[11.5px] font-bold text-white">
                {product.siteCopy.archiveSubtitle}
              </p>
            </div>

            <div className="mt-14 grid grid-cols-1 gap-8 sm:grid-cols-3 md:gap-12">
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
                        alt={`${entry.pieceNumber} ${entry.location}`}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="mt-3.5 text-left">
                      <p className="text-[10px] font-bold tracking-[0.04em] text-white uppercase">
                        {entry.pieceNumber}
                        {entry.name ? ` · ${entry.name}` : ""}
                      </p>
                      <p className="mt-0.5 text-[9.5px] font-normal tracking-[0.04em] text-neutral-400 uppercase">
                        {entry.location}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="mt-14 text-center">
              <button
                type="button"
                onClick={() => setArchiveModalOpen(true)}
                className="inline-block rounded-full bg-white px-7 py-2.5 text-[8.5px] font-bold tracking-[0.08em] text-black uppercase transition hover:bg-neutral-200"
              >
                {product.siteCopy.archiveCtaLabel}
              </button>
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
            <Link to="/account" className="transition hover:text-black">
              Profile
            </Link>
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
