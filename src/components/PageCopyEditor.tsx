import { RotateCcw, ShoppingBag, User as UserIcon } from "lucide-react";
import { DEFAULT_PRODUCT, DEFAULT_SITE_COPY } from "../data/defaultStore";
import { Product, SiteCopy } from "../types/store";

interface PageCopyEditorProps {
  product: Product;
  onUpdateProduct: (updater: (prev: Product) => Product) => void;
}

const editableLight =
  "w-full rounded border border-dashed border-transparent bg-transparent px-1.5 py-0.5 outline-none transition hover:border-neutral-300 hover:bg-neutral-50/70 focus:border-black focus:bg-white focus:ring-1 focus:ring-black/10";

const editableDark =
  "w-full rounded border border-dashed border-transparent bg-transparent px-1.5 py-0.5 outline-none transition hover:border-white/25 hover:bg-white/5 focus:border-white focus:bg-white/10";

export function PageCopyEditor({ product, onUpdateProduct }: PageCopyEditorProps) {
  const c = product.siteCopy;

  const setCopy = <K extends keyof SiteCopy>(key: K, value: SiteCopy[K]) => {
    onUpdateProduct((p) => ({
      ...p,
      siteCopy: {
        ...p.siteCopy,
        [key]: value,
      },
    }));
  };

  const resetKeys = (keys: Array<keyof SiteCopy>) => {
    onUpdateProduct((p) => {
      const next = { ...p.siteCopy };
      for (const k of keys) next[k] = DEFAULT_SITE_COPY[k];
      return { ...p, siteCopy: next };
    });
  };

  const activeVariant = product.variants[0] ?? DEFAULT_PRODUCT.variants[0];

  return (
    <div className="space-y-6">
      {/* Header & Quick Jump Pills */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xs font-bold tracking-[0.2em] text-black uppercase">
            VISUAL PAGE COPY EDITOR
          </h2>
          <p className="mt-1 text-xs text-neutral-500">
            Click directly on any headline, paragraph, button, or accordion below to edit
            it in place — styled just like the live page. Click{" "}
            <strong className="text-black">Save Changes</strong> when done.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onUpdateProduct((p) => ({
              ...p,
              eyebrow: DEFAULT_PRODUCT.eyebrow,
              name: DEFAULT_PRODUCT.name,
              subtitle: DEFAULT_PRODUCT.subtitle,
              description: DEFAULT_PRODUCT.description,
              siteCopy: { ...DEFAULT_SITE_COPY },
            }))
          }
          className="inline-flex items-center gap-1.5 border border-neutral-300 bg-white px-3.5 py-2 text-[10px] font-medium tracking-[0.16em] text-neutral-600 uppercase transition hover:border-black hover:text-black"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset All Copy
        </button>
      </div>

      {/* Quick Section Jump Bar */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { id: "copy-hero", label: "01 Hero" },
          { id: "copy-buybox", label: "02 Buy Box" },
          { id: "copy-counter", label: "03 Counter" },
          { id: "copy-origin", label: "04 Origin" },
          { id: "copy-dyes", label: "05 Color Unearthed" },
          { id: "copy-construction", label: "06 Built In Reverse" },
          { id: "copy-film", label: "07 Camera" },
          { id: "copy-archive", label: "08 Dirty Archive" },
        ].map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className="rounded-full border border-neutral-200 bg-white px-3 py-1 text-[10px] font-semibold tracking-[0.12em] text-neutral-600 uppercase transition hover:border-black hover:text-black"
          >
            {item.label}
          </a>
        ))}
      </div>

      {/* =====================================================================
          01 · HERO TOP BAND
      ===================================================================== */}
      <section
        id="copy-hero"
        className="overflow-hidden border border-neutral-200 bg-white shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 bg-neutral-50 px-4 py-2">
          <span className="text-[10px] font-bold tracking-[0.16em] text-neutral-500 uppercase">
            01 · HERO TOP BAR
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              role="switch"
              aria-checked={product.showHeroBlackBar !== false}
              onClick={() =>
                onUpdateProduct((p) => ({
                  ...p,
                  showHeroBlackBar: p.showHeroBlackBar === false,
                }))
              }
              className="inline-flex items-center gap-2 text-[10px] font-semibold tracking-[0.12em] text-neutral-700 uppercase"
            >
              <span>Black Bar</span>
              <span
                className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                  product.showHeroBlackBar !== false ? "bg-black" : "bg-neutral-300"
                }`}
              >
                <span
                  className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                    product.showHeroBlackBar !== false
                      ? "translate-x-3.5"
                      : "translate-x-0.5"
                  }`}
                />
              </span>
              <span className="w-6 text-left text-[9.5px] text-neutral-500">
                {product.showHeroBlackBar !== false ? "ON" : "OFF"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                resetKeys(["brandWordmark"]);
                onUpdateProduct((p) => ({ ...p, showHeroBlackBar: true }));
              }}
              className="inline-flex items-center gap-1 text-[10px] text-neutral-500 hover:text-black"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>
        </div>

        <div className="relative h-40 w-full overflow-hidden bg-[#1b1a18]">
          <img
            src={product.siteImages.heroStudio}
            alt="Hero preview"
            className="h-full w-full object-cover object-top opacity-85"
          />
          <div
            className={`absolute inset-x-0 top-5 flex h-[24px] items-center justify-between px-6 transition-colors ${
              product.showHeroBlackBar !== false
                ? "bg-black/95"
                : "bg-transparent [text-shadow:0_1px_4px_rgba(0,0,0,0.65)]"
            }`}
          >
            <input
              type="text"
              value={c.brandWordmark}
              onChange={(e) => setCopy("brandWordmark", e.target.value)}
              aria-label="Top bar wordmark"
              placeholder="WORDMARK (OPTIONAL)"
              className="font-display max-w-md border border-dashed border-white/30 bg-transparent px-1 text-[22px] leading-none font-normal tracking-[0.04em] text-white uppercase placeholder:text-[11px] placeholder:tracking-[0.14em] placeholder:text-white/45 outline-none focus:border-white focus:bg-white/10"
            />
            <div className="pointer-events-none flex items-center gap-4 text-[9.5px] font-medium tracking-[0.16em] text-white/85 uppercase drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)]">
              <span className="flex items-center gap-1.5">
                <UserIcon className="h-3.5 w-3.5 stroke-[1.6]" />
                PROFILE
              </span>
              <span className="flex items-center gap-1.5">
                <ShoppingBag className="h-3.5 w-3.5 stroke-[1.6]" />
                (1)
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          02 · PRODUCT BUY BOX (EXACT SIDE-BY-SIDE VISUAL PREVIEW)
      ===================================================================== */}
      <section
        id="copy-buybox"
        className="overflow-hidden border border-neutral-200 bg-white shadow-xs"
      >
        <div className="flex items-center justify-between border-b border-neutral-200 bg-neutral-50 px-4 py-2">
          <span className="text-[10px] font-bold tracking-[0.16em] text-neutral-500 uppercase">
            02 · PRODUCT BUY BOX &amp; ACCORDIONS
          </span>
          <button
            type="button"
            onClick={() => {
              onUpdateProduct((p) => ({
                ...p,
                eyebrow: DEFAULT_PRODUCT.eyebrow,
                name: DEFAULT_PRODUCT.name,
                subtitle: DEFAULT_PRODUCT.subtitle,
                description: DEFAULT_PRODUCT.description,
              }));
              resetKeys([
                "buyBoxLimitedPrefix",
                "buyBoxBoldLine",
                "buyBoxCtaLabel",
                "buyBoxPriceFootnote",
                "accordionDetails",
                "accordionSizeFit",
                "accordionCare",
              ]);
            }}
            className="inline-flex items-center gap-1 text-[10px] text-neutral-500 hover:text-black"
          >
            <RotateCcw className="h-3 w-3" /> Reset
          </button>
        </div>

        <div className="grid grid-cols-1 items-start gap-8 p-6 md:grid-cols-12 md:p-8">
          {/* Left Visual Anchor */}
          <div className="flex flex-col items-center justify-center md:col-span-5">
            <img
              src={activeVariant.image}
              alt="Garment preview"
              className="aspect-[5/4] w-full max-w-[340px] object-contain mix-blend-multiply"
            />
            <p className="mt-2 text-[10px] text-neutral-400">
              Preview only — edit garment images in Drop &amp; Quantities
            </p>
          </div>

          {/* Right Inline-Editable Buy Box */}
          <div className="space-y-2 md:col-span-7">
            <input
              type="text"
              value={product.eyebrow}
              onChange={(e) =>
                onUpdateProduct((p) => ({ ...p, eyebrow: e.target.value }))
              }
              className={`${editableLight} text-[10px] font-normal tracking-[0.04em] text-[#666666] uppercase`}
            />
            <input
              type="text"
              value={product.name}
              onChange={(e) => onUpdateProduct((p) => ({ ...p, name: e.target.value }))}
              className={`${editableLight} font-display text-[24px] font-extrabold tracking-[-0.01em] text-black uppercase`}
            />
            <input
              type="text"
              value={product.subtitle}
              onChange={(e) =>
                onUpdateProduct((p) => ({ ...p, subtitle: e.target.value }))
              }
              className={`${editableLight} text-[12px] font-bold text-black`}
            />

            {/* Mini Swatch Reference Strip */}
            <div className="flex items-center gap-3 py-2 pl-1.5">
              {product.variants.map((v) => (
                <span
                  key={v.id}
                  className="h-8 w-8 overflow-hidden rounded-full"
                  style={{ border: `3px solid ${v.ringColor || v.hex}` }}
                >
                  <img
                    src={v.swatchImage}
                    alt={v.label}
                    className="h-full w-full object-cover"
                  />
                </span>
              ))}
            </div>

            <textarea
              rows={3}
              value={product.description}
              onChange={(e) =>
                onUpdateProduct((p) => ({ ...p, description: e.target.value }))
              }
              className={`${editableLight} text-[11.5px] leading-[1.6] text-[#333333]`}
            />

            <div className="flex flex-wrap items-center gap-1.5">
              <input
                type="text"
                value={c.buyBoxLimitedPrefix}
                onChange={(e) => setCopy("buyBoxLimitedPrefix", e.target.value)}
                className={`${editableLight} flex-1 text-[11.5px] text-[#333333]`}
              />
              <span className="shrink-0 text-[11.5px] font-bold text-black">
                Limited to {activeVariant.totalQuantity} pieces.
              </span>
            </div>

            <input
              type="text"
              value={c.buyBoxBoldLine}
              onChange={(e) => setCopy("buyBoxBoldLine", e.target.value)}
              className={`${editableLight} text-[11.5px] font-bold text-black`}
            />

            {/* Inline Accordions */}
            <div className="mt-3 space-y-2.5 border-t border-b border-neutral-200 py-3">
              <div>
                <span className="block px-1.5 text-[9px] font-semibold tracking-[0.12em] text-neutral-500 uppercase">
                  DETAILS (EXPANDED TEXT)
                </span>
                <textarea
                  rows={2}
                  value={c.accordionDetails}
                  onChange={(e) => setCopy("accordionDetails", e.target.value)}
                  className={`${editableLight} mt-0.5 text-[11px] text-neutral-600`}
                />
              </div>
              <div>
                <span className="block px-1.5 text-[9px] font-semibold tracking-[0.12em] text-neutral-500 uppercase">
                  SIZE &amp; FIT (EXPANDED TEXT)
                </span>
                <textarea
                  rows={2}
                  value={c.accordionSizeFit}
                  onChange={(e) => setCopy("accordionSizeFit", e.target.value)}
                  className={`${editableLight} mt-0.5 text-[11px] text-neutral-600`}
                />
              </div>
              <div>
                <span className="block px-1.5 text-[9px] font-semibold tracking-[0.12em] text-neutral-500 uppercase">
                  CARE (EXPANDED TEXT)
                </span>
                <textarea
                  rows={2}
                  value={c.accordionCare}
                  onChange={(e) => setCopy("accordionCare", e.target.value)}
                  className={`${editableLight} mt-0.5 text-[11px] text-neutral-600`}
                />
              </div>
            </div>

            {/* Button & Footnote Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex-1 min-w-[200px]">
                <input
                  type="text"
                  value={c.buyBoxPriceFootnote}
                  onChange={(e) => setCopy("buyBoxPriceFootnote", e.target.value)}
                  className={`${editableLight} text-[8.5px] font-medium tracking-[0.04em] text-[#555555] uppercase`}
                />
                <p className="px-1.5 text-[13px] font-semibold text-black">
                  ${product.price}
                  {product.currency}
                </p>
              </div>
              <div className="rounded-full bg-[#1f1f1f] px-4 py-1.5">
                <input
                  type="text"
                  value={c.buyBoxCtaLabel}
                  onChange={(e) => setCopy("buyBoxCtaLabel", e.target.value)}
                  className="w-40 bg-transparent text-center text-[9.5px] font-medium tracking-[0.1em] text-white uppercase outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          03 · EDITION COUNTER (WHITE CENTERED PREVIEW)
      ===================================================================== */}
      <section
        id="copy-counter"
        className="overflow-hidden border border-neutral-200 bg-white shadow-xs"
      >
        <div className="flex items-center justify-between border-b border-neutral-200 bg-neutral-50 px-4 py-2">
          <span className="text-[10px] font-bold tracking-[0.16em] text-neutral-500 uppercase">
            03 · EDITION COUNTER (BELOW 3 DETAIL PHOTOS)
          </span>
          <button
            type="button"
            onClick={() =>
              resetKeys([
                "counterEyebrow",
                "counterSubhead",
                "counterLine1",
                "counterLine2",
                "counterBoldLine",
              ])
            }
            className="inline-flex items-center gap-1 text-[10px] text-neutral-500 hover:text-black"
          >
            <RotateCcw className="h-3 w-3" /> Reset
          </button>
        </div>

        <div className="mx-auto max-w-md space-y-1.5 px-6 py-10 text-center">
          <input
            type="text"
            value={c.counterEyebrow}
            onChange={(e) => setCopy("counterEyebrow", e.target.value)}
            className={`${editableLight} text-center text-[11px] text-[#444444]`}
          />
          <p className="font-display py-1 text-[38px] leading-none font-extrabold text-black">
            {activeVariant.totalQuantity}
          </p>
          <input
            type="text"
            value={c.counterSubhead}
            onChange={(e) => setCopy("counterSubhead", e.target.value)}
            className={`${editableLight} text-center text-[11px] font-bold tracking-[0.03em] text-black uppercase`}
          />
          <input
            type="text"
            value={c.counterLine1}
            onChange={(e) => setCopy("counterLine1", e.target.value)}
            className={`${editableLight} text-center text-[11.5px] text-[#555555]`}
          />
          <input
            type="text"
            value={c.counterLine2}
            onChange={(e) => setCopy("counterLine2", e.target.value)}
            className={`${editableLight} text-center text-[11.5px] text-[#555555]`}
          />
          <input
            type="text"
            value={c.counterBoldLine}
            onChange={(e) => setCopy("counterBoldLine", e.target.value)}
            className={`${editableLight} text-center text-[11.5px] font-bold text-black`}
          />
        </div>
      </section>

      {/* =====================================================================
          04 · ORIGIN BANNER (BLACK CENTERED PREVIEW)
      ===================================================================== */}
      <section
        id="copy-origin"
        className="overflow-hidden border border-neutral-200 bg-black text-white shadow-xs"
      >
        <div className="flex items-center justify-between border-b border-neutral-800 bg-neutral-950 px-4 py-2">
          <span className="text-[10px] font-bold tracking-[0.16em] text-neutral-400 uppercase">
            04 · ORIGIN BANNER (BLACK SECTION)
          </span>
          <button
            type="button"
            onClick={() =>
              resetKeys([
                "originEyebrow",
                "originHeading",
                "originParagraph1",
                "originParagraph2",
                "originBoldLine",
                "originLinkLabel",
                "originLinkUrl",
              ])
            }
            className="inline-flex items-center gap-1 text-[10px] text-neutral-400 hover:text-white"
          >
            <RotateCcw className="h-3 w-3" /> Reset
          </button>
        </div>

        <div className="mx-auto max-w-2xl space-y-2.5 px-6 py-12 text-center">
          <input
            type="text"
            value={c.originEyebrow}
            onChange={(e) => setCopy("originEyebrow", e.target.value)}
            className={`${editableDark} text-center text-[10.5px] tracking-[0.06em] text-neutral-300`}
          />
          <input
            type="text"
            value={c.originHeading}
            onChange={(e) => setCopy("originHeading", e.target.value)}
            className={`${editableDark} font-display text-center text-[26px] font-extrabold tracking-[0.02em] text-white uppercase`}
          />
          <textarea
            rows={2}
            value={c.originParagraph1}
            onChange={(e) => setCopy("originParagraph1", e.target.value)}
            className={`${editableDark} text-center text-[12px] leading-[1.6] text-neutral-300`}
          />
          <textarea
            rows={2}
            value={c.originParagraph2}
            onChange={(e) => setCopy("originParagraph2", e.target.value)}
            className={`${editableDark} text-center text-[12px] leading-[1.6] text-neutral-300`}
          />
          <input
            type="text"
            value={c.originBoldLine}
            onChange={(e) => setCopy("originBoldLine", e.target.value)}
            className={`${editableDark} text-center text-[12px] font-bold text-white`}
          />
          <div className="mx-auto flex max-w-md flex-col items-center gap-1.5 pt-2 sm:flex-row">
            <input
              type="text"
              value={c.originLinkLabel}
              onChange={(e) => setCopy("originLinkLabel", e.target.value)}
              placeholder="Link label"
              className={`${editableDark} text-center text-[10.5px] font-semibold tracking-[0.06em] text-white uppercase underline`}
            />
            <input
              type="text"
              value={c.originLinkUrl}
              onChange={(e) => setCopy("originLinkUrl", e.target.value)}
              placeholder="https://..."
              className={`${editableDark} text-center text-[10.5px] text-neutral-400`}
            />
          </div>
        </div>
      </section>

      {/* =====================================================================
          05 · MINERAL DYEING — COLOR, UNEARTHED (WHITE 2-COLUMN PREVIEW)
      ===================================================================== */}
      <section
        id="copy-dyes"
        className="overflow-hidden border border-neutral-200 bg-white shadow-xs"
      >
        <div className="flex items-center justify-between border-b border-neutral-200 bg-neutral-50 px-4 py-2">
          <span className="text-[10px] font-bold tracking-[0.16em] text-neutral-500 uppercase">
            05 · MINERAL DYEING — COLOR, UNEARTHED.
          </span>
          <button
            type="button"
            onClick={() =>
              resetKeys([
                "dyeEyebrow",
                "dyeHeading",
                "dyeParagraph1",
                "dyeParagraph2",
                "dyeParagraph3",
                "dyeBoldLine",
                "dyeScienceBody",
                "dyeStep1",
                "dyeStep2",
                "dyeStep3",
              ])
            }
            className="inline-flex items-center gap-1 text-[10px] text-neutral-500 hover:text-black"
          >
            <RotateCcw className="h-3 w-3" /> Reset
          </button>
        </div>

        <div className="grid grid-cols-1 items-center gap-8 p-6 md:grid-cols-12 md:p-8">
          <div className="space-y-2 md:col-span-6">
            <input
              type="text"
              value={c.dyeEyebrow}
              onChange={(e) => setCopy("dyeEyebrow", e.target.value)}
              className={`${editableLight} text-[10px] text-[#555555] uppercase`}
            />
            <input
              type="text"
              value={c.dyeHeading}
              onChange={(e) => setCopy("dyeHeading", e.target.value)}
              className={`${editableLight} font-display text-[24px] font-extrabold text-black uppercase`}
            />
            <input
              type="text"
              value={c.dyeParagraph1}
              onChange={(e) => setCopy("dyeParagraph1", e.target.value)}
              className={`${editableLight} text-[11.5px] text-[#333333]`}
            />
            <textarea
              rows={2}
              value={c.dyeParagraph2}
              onChange={(e) => setCopy("dyeParagraph2", e.target.value)}
              className={`${editableLight} text-[11.5px] text-[#333333]`}
            />
            <input
              type="text"
              value={c.dyeParagraph3}
              onChange={(e) => setCopy("dyeParagraph3", e.target.value)}
              className={`${editableLight} text-[11.5px] text-[#333333]`}
            />
            <input
              type="text"
              value={c.dyeBoldLine}
              onChange={(e) => setCopy("dyeBoldLine", e.target.value)}
              className={`${editableLight} text-[11.5px] font-bold text-black`}
            />

            <div className="border-t border-b border-neutral-200 py-2.5">
              <span className="block px-1.5 text-[9px] font-semibold tracking-[0.12em] text-neutral-500 uppercase">
                THE SCIENCE (EXPANDED ACCORDION TEXT)
              </span>
              <textarea
                rows={2}
                value={c.dyeScienceBody}
                onChange={(e) => setCopy("dyeScienceBody", e.target.value)}
                className={`${editableLight} mt-0.5 text-[11px] text-neutral-600`}
              />
            </div>

            <div className="space-y-1 pt-1">
              <input
                type="text"
                value={c.dyeStep1}
                onChange={(e) => setCopy("dyeStep1", e.target.value)}
                className={`${editableLight} text-[10px] font-bold tracking-[0.04em] text-black uppercase`}
              />
              <input
                type="text"
                value={c.dyeStep2}
                onChange={(e) => setCopy("dyeStep2", e.target.value)}
                className={`${editableLight} text-[10px] font-bold tracking-[0.04em] text-black uppercase`}
              />
              <input
                type="text"
                value={c.dyeStep3}
                onChange={(e) => setCopy("dyeStep3", e.target.value)}
                className={`${editableLight} text-[10px] font-bold tracking-[0.04em] text-black uppercase`}
              />
            </div>
          </div>

          <div className="flex items-center justify-center md:col-span-6">
            <img
              src={product.siteImages.mineralDyes}
              alt="Mineral dyes preview"
              className="aspect-[4/3] w-full max-w-[380px] object-contain mix-blend-multiply"
            />
          </div>
        </div>
      </section>

      {/* =====================================================================
          06 · CONSTRUCTION BANNER — BUILT IN REVERSE (BLACK CENTERED PREVIEW)
      ===================================================================== */}
      <section
        id="copy-construction"
        className="overflow-hidden border border-neutral-200 bg-black text-white shadow-xs"
      >
        <div className="flex items-center justify-between border-b border-neutral-800 bg-neutral-950 px-4 py-2">
          <span className="text-[10px] font-bold tracking-[0.16em] text-neutral-400 uppercase">
            06 · CONSTRUCTION BANNER (BLACK SECTION)
          </span>
          <button
            type="button"
            onClick={() =>
              resetKeys([
                "constructionEyebrow",
                "constructionHeading",
                "constructionLine1",
                "constructionLine2",
                "constructionLine3",
                "constructionBoldLine",
              ])
            }
            className="inline-flex items-center gap-1 text-[10px] text-neutral-400 hover:text-white"
          >
            <RotateCcw className="h-3 w-3" /> Reset
          </button>
        </div>

        <div className="mx-auto max-w-2xl space-y-2.5 px-6 py-12 text-center">
          <input
            type="text"
            value={c.constructionEyebrow}
            onChange={(e) => setCopy("constructionEyebrow", e.target.value)}
            className={`${editableDark} text-center text-[10.5px] tracking-[0.06em] text-neutral-300 uppercase`}
          />
          <input
            type="text"
            value={c.constructionHeading}
            onChange={(e) => setCopy("constructionHeading", e.target.value)}
            className={`${editableDark} font-display text-center text-[26px] font-extrabold tracking-[0.02em] text-white uppercase`}
          />
          <input
            type="text"
            value={c.constructionLine1}
            onChange={(e) => setCopy("constructionLine1", e.target.value)}
            className={`${editableDark} text-center text-[12px] text-neutral-300`}
          />
          <textarea
            rows={2}
            value={c.constructionLine2}
            onChange={(e) => setCopy("constructionLine2", e.target.value)}
            className={`${editableDark} text-center text-[12px] text-neutral-300`}
          />
          <input
            type="text"
            value={c.constructionLine3}
            onChange={(e) => setCopy("constructionLine3", e.target.value)}
            className={`${editableDark} text-center text-[12px] text-neutral-300`}
          />
          <input
            type="text"
            value={c.constructionBoldLine}
            onChange={(e) => setCopy("constructionBoldLine", e.target.value)}
            className={`${editableDark} text-center text-[12px] font-bold text-white`}
          />
        </div>
      </section>

      {/* =====================================================================
          07 · CAMERA SECTION — YOU ARE 1 OF 200 (WHITE CENTERED PREVIEW)
      ===================================================================== */}
      <section
        id="copy-film"
        className="overflow-hidden border border-neutral-200 bg-white shadow-xs"
      >
        <div className="flex items-center justify-between border-b border-neutral-200 bg-neutral-50 px-4 py-2">
          <span className="text-[10px] font-bold tracking-[0.16em] text-neutral-500 uppercase">
            07 · CAMERA SECTION (YOU ARE 1 OF 200.)
          </span>
          <button
            type="button"
            onClick={() =>
              resetKeys([
                "filmHeading",
                "filmBody",
                "filmBoldLine",
                "filmCaption",
                "filmCtaLabel",
              ])
            }
            className="inline-flex items-center gap-1 text-[10px] text-neutral-500 hover:text-black"
          >
            <RotateCcw className="h-3 w-3" /> Reset
          </button>
        </div>

        <div className="mx-auto max-w-lg space-y-2 px-6 py-10 text-center">
          <input
            type="text"
            value={c.filmHeading}
            onChange={(e) => setCopy("filmHeading", e.target.value)}
            className={`${editableLight} font-display text-center text-[24px] font-extrabold text-black uppercase`}
          />
          <input
            type="text"
            value={c.filmBody}
            onChange={(e) => setCopy("filmBody", e.target.value)}
            className={`${editableLight} text-center text-[11.5px] text-[#555555]`}
          />
          <input
            type="text"
            value={c.filmBoldLine}
            onChange={(e) => setCopy("filmBoldLine", e.target.value)}
            className={`${editableLight} text-center text-[11.5px] font-bold text-black`}
          />

          <div className="py-4">
            <img
              src={product.siteImages.cameraViewfinder}
              alt="Camera preview"
              className="mx-auto h-44 object-contain mix-blend-multiply"
            />
          </div>

          <input
            type="text"
            value={c.filmCaption}
            onChange={(e) => setCopy("filmCaption", e.target.value)}
            className={`${editableLight} text-center text-[11.5px] text-[#444444]`}
          />
          <div className="pt-1">
            <div className="inline-block rounded-full bg-[#222222] px-5 py-1.5">
              <input
                type="text"
                value={c.filmCtaLabel}
                onChange={(e) => setCopy("filmCtaLabel", e.target.value)}
                className="w-44 bg-transparent text-center text-[9px] font-medium tracking-[0.08em] text-white uppercase outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          08 · COMMUNITY ARCHIVE (BLACK CENTERED PREVIEW)
      ===================================================================== */}
      <section
        id="copy-archive"
        className="overflow-hidden border border-neutral-200 bg-black text-white shadow-xs"
      >
        <div className="flex items-center justify-between border-b border-neutral-800 bg-neutral-950 px-4 py-2">
          <span className="text-[10px] font-bold tracking-[0.16em] text-neutral-400 uppercase">
            08 · THE DIRTY ARCHIVE (BLACK SECTION)
          </span>
          <button
            type="button"
            onClick={() =>
              resetKeys([
                "archiveEyebrow",
                "archiveHeading",
                "archiveSubtitle",
                "archiveCtaLabel",
              ])
            }
            className="inline-flex items-center gap-1 text-[10px] text-neutral-400 hover:text-white"
          >
            <RotateCcw className="h-3 w-3" /> Reset
          </button>
        </div>

        <div className="mx-auto max-w-2xl space-y-2.5 px-6 py-12 text-center">
          <input
            type="text"
            value={c.archiveEyebrow}
            onChange={(e) => setCopy("archiveEyebrow", e.target.value)}
            className={`${editableDark} text-center text-[10px] tracking-[0.06em] text-neutral-300 uppercase`}
          />
          <input
            type="text"
            value={c.archiveHeading}
            onChange={(e) => setCopy("archiveHeading", e.target.value)}
            className={`${editableDark} font-display text-center text-[26px] font-extrabold tracking-[0.02em] text-white uppercase`}
          />
          <input
            type="text"
            value={c.archiveSubtitle}
            onChange={(e) => setCopy("archiveSubtitle", e.target.value)}
            className={`${editableDark} text-center text-[11.5px] font-bold text-white`}
          />

          <div className="grid grid-cols-3 gap-4 py-6">
            {[
              product.siteImages.lookbook1,
              product.siteImages.lookbook2,
              product.siteImages.lookbook3,
            ].map((src, i) => (
              <div key={i} className="aspect-[3/4] overflow-hidden bg-neutral-900 opacity-80">
                <img src={src} alt={`Lookbook ${i + 1}`} className="h-full w-full object-cover" />
              </div>
            ))}
          </div>

          <div className="inline-block rounded-full bg-white px-5 py-1.5">
            <input
              type="text"
              value={c.archiveCtaLabel}
              onChange={(e) => setCopy("archiveCtaLabel", e.target.value)}
              className="w-44 bg-transparent text-center text-[9px] font-bold tracking-[0.08em] text-black uppercase outline-none"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
