import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  Dices,
  Download,
  ExternalLink,
  LayoutGrid,
  List,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { CastingApplicant, CastingCity, CastingStatus } from "../types/store";
import {
  createCastingCity,
  DEFAULT_CASTING_DOMAIN,
  DEFAULT_NASHVILLE_CITY,
  deleteCastingApplicant,
  deleteCastingCity,
  setDefaultCastingCity,
  slugifyCityName,
  subscribeToCastingCities,
  updateCastingApplicant,
} from "../lib/castingService";

function formLabel(applicant: CastingApplicant) {
  if (applicant.formVariant === "original") return "Centered · /casting-2";
  if (applicant.formVariant === "redesign") return "Redesign · /casting";
  return "";
}

interface CastingAdminPanelProps {
  applicants: CastingApplicant[];
  onToast: (type: "ok" | "err", text: string) => void;
}

const STATUS_BADGE: Record<CastingStatus, string> = {
  new: "bg-neutral-100 text-neutral-700",
  shortlisted: "bg-amber-50 text-amber-800 border border-amber-200",
  selected: "bg-emerald-50 text-emerald-800 border border-emerald-200",
  passed: "bg-neutral-100 text-neutral-400 line-through",
};

export function CastingAdminPanel({
  applicants,
  onToast,
}: CastingAdminPanelProps) {
  const [cities, setCities] = useState<CastingCity[]>([DEFAULT_NASHVILLE_CITY]);
  const [newCityName, setNewCityName] = useState("");
  const [addingCity, setAddingCity] = useState(false);
  const [copiedCitySlug, setCopiedCitySlug] = useState<string | null>(null);
  const [cityFilter, setCityFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<CastingStatus | "all">("all");
  const [luxuryOnly, setLuxuryOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [copiedLink, setCopiedLink] = useState(false);
  const [drawnApplicant, setDrawnApplicant] = useState<CastingApplicant | null>(
    null
  );
  const [lightboxPhoto, setLightboxPhoto] = useState<{
    url: string;
    instagram: string;
  } | null>(null);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});

  useEffect(() => {
    const unsub = subscribeToCastingCities(setCities);
    return () => unsub();
  }, []);

  const defaultCity =
    cities.find((c) => c.isDefault) || cities[0] || DEFAULT_NASHVILLE_CITY;

  const castingUrl = `${DEFAULT_CASTING_DOMAIN}/${defaultCity.slug}`;

  const cityEntryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const a of applicants) {
      const slug = a.citySlug || slugifyCityName(a.city || "") || "nashville";
      counts[slug] = (counts[slug] || 0) + 1;
    }
    return counts;
  }, [applicants]);

  const handleAddCity = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCityName.trim();
    if (!trimmed) return;
    const slug = slugifyCityName(trimmed);
    if (!slug) {
      onToast("err", "Enter a valid city name.");
      return;
    }
    if (cities.some((c) => c.slug === slug)) {
      onToast("err", `${trimmed} already exists.`);
      return;
    }
    setAddingCity(true);
    try {
      const created = await createCastingCity({ name: trimmed, slug }, cities);
      setNewCityName("");
      onToast(
        "ok",
        `Created ${created.name} (${DEFAULT_CASTING_DOMAIN}/${created.slug}).`
      );
    } catch (err) {
      onToast(
        "err",
        err instanceof Error ? err.message : "Could not create city."
      );
    } finally {
      setAddingCity(false);
    }
  };

  const handleSetDefaultCity = async (city: CastingCity) => {
    try {
      await setDefaultCastingCity(city, cities);
      onToast(
        "ok",
        `${DEFAULT_CASTING_DOMAIN}/ now routes to ${city.name}.`
      );
    } catch (err) {
      onToast(
        "err",
        err instanceof Error ? err.message : "Could not update default city."
      );
    }
  };

  const handleDeleteCity = async (city: CastingCity) => {
    if (cities.length <= 1) {
      onToast("err", "At least one casting city must remain.");
      return;
    }
    try {
      await deleteCastingCity(city);
      if (cityFilter === city.slug) setCityFilter("all");
      if (city.isDefault) {
        const nextDefault = cities.find((c) => c.slug !== city.slug);
        if (nextDefault) {
          await setDefaultCastingCity(
            nextDefault,
            cities.filter((c) => c.slug !== city.slug)
          );
        }
      }
      onToast("ok", `Removed city ${city.name}.`);
    } catch (err) {
      onToast(
        "err",
        err instanceof Error ? err.message : "Could not remove city."
      );
    }
  };

  const handleCopyCityLink = async (city: CastingCity) => {
    const url = `${DEFAULT_CASTING_DOMAIN}/${city.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedCitySlug(city.slug);
      onToast("ok", `Copied ${city.name} casting link: ${url}`);
      setTimeout(() => setCopiedCitySlug((prev) => (prev === city.slug ? null : prev)), 2500);
    } catch {
      onToast("err", "Could not copy link to clipboard.");
    }
  };

  const stats = useMemo(() => {
    const total = applicants.length;
    const shortlisted = applicants.filter((a) => a.status === "shortlisted").length;
    const selected = applicants.filter((a) => a.status === "selected").length;
    const luxuryYes = applicants.filter((a) => a.lovesLuxuryFashion).length;
    const luxuryPct = total > 0 ? Math.round((luxuryYes / total) * 100) : 0;
    return { total, shortlisted, selected, luxuryYes, luxuryPct };
  }, [applicants]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applicants.filter((a) => {
      const aCitySlug = a.citySlug || slugifyCityName(a.city || "") || "nashville";
      if (cityFilter !== "all" && aCitySlug !== cityFilter) return false;
      if (statusFilter !== "all" && a.status !== statusFilter) return false;
      if (luxuryOnly && !a.lovesLuxuryFashion) return false;
      if (q) {
        const matchesInsta = a.instagram.toLowerCase().includes(q);
        const matchesCity = (a.city || "Nashville").toLowerCase().includes(q);
        const matchesPhone = (a.phone || "").toLowerCase().includes(q);
        const matchesEmail = (a.email || "").toLowerCase().includes(q);
        const matchesContact = (a.contact || "").toLowerCase().includes(q);
        const matchesAge = String(a.age).includes(q);
        const matchesNotes = (a.notes || "").toLowerCase().includes(q);
        if (
          !matchesInsta &&
          !matchesCity &&
          !matchesPhone &&
          !matchesEmail &&
          !matchesContact &&
          !matchesAge &&
          !matchesNotes
        ) {
          return false;
        }
      }
      return true;
    });
  }, [applicants, cityFilter, statusFilter, luxuryOnly, searchQuery]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(castingUrl);
      setCopiedLink(true);
      onToast("ok", `Copied standalone casting link: ${castingUrl}`);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      onToast("err", "Could not copy link to clipboard.");
    }
  };

  const handleDrawRandom = () => {
    const pool = filtered.filter((a) => a.status !== "passed");
    if (pool.length === 0) {
      onToast("err", "No eligible applicants in the current filter to draw from.");
      return;
    }
    const winner = pool[Math.floor(Math.random() * pool.length)];
    setDrawnApplicant(winner);
  };

  const handleStatusChange = async (
    applicant: CastingApplicant,
    status: CastingStatus
  ) => {
    try {
      await updateCastingApplicant(applicant, { status });
      if (drawnApplicant?.id === applicant.id) {
        setDrawnApplicant({ ...applicant, status });
      }
      onToast("ok", `${applicant.instagram} marked as ${status}.`);
    } catch (err) {
      onToast(
        "err",
        err instanceof Error ? err.message : "Could not update applicant status."
      );
    }
  };

  const handleSaveNotes = async (applicant: CastingApplicant) => {
    const draft = notesDraft[applicant.id];
    if (draft === undefined || draft === (applicant.notes || "")) return;
    try {
      await updateCastingApplicant(applicant, { notes: draft });
      onToast("ok", `Saved note for ${applicant.instagram}.`);
    } catch (err) {
      onToast(
        "err",
        err instanceof Error ? err.message : "Could not save note."
      );
    }
  };

  const handleDelete = async (applicant: CastingApplicant) => {
    try {
      await deleteCastingApplicant(applicant);
      if (drawnApplicant?.id === applicant.id) {
        setDrawnApplicant(null);
      }
      onToast("ok", `Removed ${applicant.instagram}.`);
    } catch (err) {
      onToast(
        "err",
        err instanceof Error ? err.message : "Could not delete applicant."
      );
    }
  };

  const instaUrl = (handle: string) => {
    const clean = handle.replace(/^@+/, "").trim();
    return `https://instagram.com/${encodeURIComponent(clean)}`;
  };

  const contactHref = (contact: string) => {
    const trimmed = contact.trim();
    if (trimmed.includes("@")) return `mailto:${trimmed}`;
    return `tel:${trimmed.replace(/[^+\d]/g, "")}`;
  };

  // Embedded photos stay behind the admin sign-in, including in CSV exports.
  const [linkedPhoto, setLinkedPhoto] = useState(() => new URLSearchParams(window.location.search));
  useEffect(() => {
    const id = linkedPhoto.get("applicant");
    if (!id) return;
    const applicant = applicants.find((a) => a.id === id);
    if (!applicant) return;
    const url = linkedPhoto.get("image") === "selfie" ? applicant.selfieUrl : applicant.photoUrl;
    if (url) setLightboxPhoto({ url, instagram: applicant.instagram });
    setLinkedPhoto(new URLSearchParams());
  }, [applicants, linkedPhoto]);

  const photoLink = (id: string, image: "profile" | "selfie", url?: string) => {
    if (!url) return "";
    if (url.startsWith("http")) return url;
    return window.location.origin + "/admin?" + new URLSearchParams({ tab: "casting", applicant: id, image });
  };

  const handleExportCsv = () => {
    if (filtered.length === 0) {
      onToast("err", "No applicants to export in the current view.");
      return;
    }
    const headers = [
      "Submitted At",
      "City",
      "Status",
      "Instagram",
      "Phone",
      "Email",
      "Age",
      "Loves Luxury Fashion",
      "Consented",
      "Notes",
      "Photo URL",
      "Selfie URL",
      "Casting Form",
    ];
    const escapeCell = (val: string | number | boolean | undefined) => {
      const str = String(val ?? "");
      if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
      return str;
    };
    const rows = filtered.map((a) => {
      const fallbackPhone =
        !a.phone && a.contact && !a.contact.includes("@") ? a.contact : "";
      const fallbackEmail =
        !a.email && a.contact && a.contact.includes("@") ? a.contact : "";
      return [
        a.createdAt ? new Date(a.createdAt).toLocaleString() : "",
        a.city || "Nashville",
        a.status,
        a.instagram,
        a.phone || fallbackPhone,
        a.email || fallbackEmail,
        a.age,
        a.lovesLuxuryFashion ? "Y" : "N",
        a.consented ? "Yes" : "No",
        a.notes || "",
        photoLink(a.id, "profile", a.photoUrl),
        photoLink(a.id, "selfie", a.selfieUrl),
        formLabel(a),
      ]
        .map(escapeCell)
        .join(",");
    });
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `dirty-organics-casting-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onToast("ok", `Exported ${filtered.length} applicant(s) to CSV.`);
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xs font-bold tracking-[0.2em] text-black uppercase">
            CASTING CALL LOTTERY ({applicants.length})
          </h2>
          <p className="mt-1 text-xs text-neutral-500">
            Standalone talent submissions from{" "}
            <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-[11px] text-black">
              /casting
            </code>{" "}
            — isolated from the Dirty Organics storefront.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 border border-neutral-300 bg-white px-3.5 py-2 text-[10px] font-semibold tracking-[0.14em] text-black uppercase transition hover:border-black"
          >
            {copiedLink ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copiedLink ? "Copied Link" : "Copy Casting Link"}
          </button>

          <a
            href="/casting"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 border border-neutral-300 bg-white px-3.5 py-2 text-[10px] font-semibold tracking-[0.14em] text-black uppercase transition hover:border-black"
          >
            Open /casting
            <ExternalLink className="h-3 w-3" />
          </a>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 border border-neutral-300 bg-white px-3.5 py-2 text-[10px] font-semibold tracking-[0.14em] text-black uppercase transition hover:border-black"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={handleDrawRandom}
            className="inline-flex items-center gap-1.5 bg-black px-4 py-2 text-[10px] font-semibold tracking-[0.16em] text-white uppercase transition hover:bg-neutral-800"
          >
            <Dices className="h-3.5 w-3.5" />
            Draw Random Winner
          </button>
        </div>
      </div>

      {/* Casting Cities & Stealth Link Routing */}
      <div className="border border-neutral-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.18em] text-black uppercase">
              <MapPin className="h-3.5 w-3.5" />
              Casting Cities &amp; Links ({cities.length})
            </h3>
            <p className="mt-0.5 text-[11px] text-neutral-500">
              Each city gets its own stealth URL (e.g.{" "}
              <code className="rounded bg-neutral-100 px-1 py-0.5 text-[10px] text-black">
                dirtylottery.com/nashville
              </code>
              ). The root link{" "}
              <code className="rounded bg-neutral-100 px-1 py-0.5 text-[10px] text-black">
                dirtylottery.com/
              </code>{" "}
              routes to whichever city is marked <strong>Default</strong>.
            </p>
          </div>

          <form onSubmit={handleAddCity} className="flex items-center gap-2">
            <input
              type="text"
              value={newCityName}
              onChange={(e) => setNewCityName(e.target.value)}
              placeholder="New city (e.g. Los Angeles)"
              className="h-8 w-48 border border-neutral-300 bg-neutral-50 px-2.5 text-xs text-black outline-none transition focus:border-black focus:bg-white"
            />
            <button
              type="submit"
              disabled={addingCity || !newCityName.trim()}
              className="inline-flex h-8 cursor-pointer items-center gap-1 bg-black px-3 text-[10px] font-semibold tracking-[0.14em] text-white uppercase transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
              Add City
            </button>
          </form>
        </div>

        {newCityName.trim() && (
          <p className="mt-2 text-[10px] text-neutral-500">
            New stealth link preview:{" "}
            <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-black">
              {DEFAULT_CASTING_DOMAIN}/{slugifyCityName(newCityName) || "..."}
            </code>
          </p>
        )}

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {cities.map((city) => {
            const count = cityEntryCounts[city.slug] || 0;
            const cityUrl = `${DEFAULT_CASTING_DOMAIN}/${city.slug}`;
            const isCopied = copiedCitySlug === city.slug;
            return (
              <div
                key={city.slug}
                className={`flex items-center justify-between gap-2 border p-2.5 transition ${
                  city.isDefault
                    ? "border-black bg-neutral-50"
                    : "border-neutral-200 bg-white"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-xs font-semibold text-black">
                      {city.name}
                    </span>
                    {city.isDefault && (
                      <span className="rounded bg-black px-1.5 py-0.5 text-[8px] font-semibold tracking-[0.14em] text-white uppercase">
                        Default
                      </span>
                    )}
                    <span className="text-[10px] text-neutral-400">
                      ({count})
                    </span>
                  </div>
                  <a
                    href={cityUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-0.5 block truncate text-[10px] text-neutral-500 hover:text-black hover:underline"
                  >
                    dirtylottery.com/{city.slug}
                  </a>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleCopyCityLink(city)}
                    title={`Copy ${cityUrl}`}
                    className="inline-flex items-center gap-1 border border-neutral-300 bg-white px-2 py-1 text-[9px] font-semibold tracking-[0.1em] text-black uppercase transition hover:border-black"
                  >
                    {isCopied ? (
                      <Check className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    {isCopied ? "Copied" : "Copy"}
                  </button>
                  {!city.isDefault && (
                    <button
                      type="button"
                      onClick={() => handleSetDefaultCity(city)}
                      title="Route dirtylottery.com/ root URL to this city"
                      className="border border-neutral-200 bg-white p-1 text-neutral-400 transition hover:border-black hover:text-black"
                    >
                      <Star className="h-3 w-3" />
                    </button>
                  )}
                  {cities.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCity(city)}
                      title={`Remove ${city.name}`}
                      className="border border-neutral-200 bg-white p-1 text-neutral-400 transition hover:border-red-300 hover:text-red-600"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="border border-neutral-200 bg-white p-4">
          <p className="text-[10px] font-semibold tracking-[0.16em] text-neutral-400 uppercase">
            Total Entries
          </p>
          <p className="mt-1.5 font-display text-2xl font-light text-black">
            {stats.total}
          </p>
        </div>
        <div className="border border-neutral-200 bg-white p-4">
          <p className="text-[10px] font-semibold tracking-[0.16em] text-neutral-400 uppercase">
            Shortlisted
          </p>
          <p className="mt-1.5 font-display text-2xl font-light text-amber-700">
            {stats.shortlisted}
          </p>
        </div>
        <div className="border border-neutral-200 bg-white p-4">
          <p className="text-[10px] font-semibold tracking-[0.16em] text-neutral-400 uppercase">
            Selected
          </p>
          <p className="mt-1.5 font-display text-2xl font-light text-emerald-700">
            {stats.selected}
          </p>
        </div>
        <div className="border border-neutral-200 bg-white p-4">
          <p className="text-[10px] font-semibold tracking-[0.16em] text-neutral-400 uppercase">
            Loves Luxury (Y)
          </p>
          <p className="mt-1.5 font-display text-2xl font-light text-black">
            {stats.luxuryYes}{" "}
            <span className="text-xs text-neutral-400">({stats.luxuryPct}%)</span>
          </p>
        </div>
      </div>

      {/* Random Lottery Draw Spotlight */}
      {drawnApplicant && (
        <div className="flex flex-wrap items-center justify-between gap-4 border border-black bg-neutral-950 p-5 text-white">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              {drawnApplicant.photoUrl ? (
                <img
                  src={drawnApplicant.photoUrl}
                  alt={drawnApplicant.instagram}
                  className="h-16 w-16 rounded object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded bg-neutral-800 text-xs text-neutral-400">
                  NO IMG
                </div>
              )}
              {drawnApplicant.selfieUrl && (
                <img
                  src={drawnApplicant.selfieUrl}
                  alt={`${drawnApplicant.instagram} selfie`}
                  className="h-16 w-16 rounded object-cover"
                />
              )}
            </div>
            <div>
              <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.2em] text-amber-300 uppercase">
                <Sparkles className="h-3 w-3" />
                Lottery Draw Pick
              </p>
              <p className="mt-1 text-base font-semibold tracking-wide">
                {drawnApplicant.instagram}{" "}
                <span className="text-xs font-normal text-neutral-400">
                  · {drawnApplicant.city || "Nashville"} · Age {drawnApplicant.age} · Luxury Fashion:{" "}
                  {drawnApplicant.lovesLuxuryFashion ? "Y" : "N"}
                  {drawnApplicant.phone ? ` · ${drawnApplicant.phone}` : ""}
                  {drawnApplicant.email ? ` · ${drawnApplicant.email}` : ""}
                  {!drawnApplicant.phone && !drawnApplicant.email && drawnApplicant.contact
                    ? ` · ${drawnApplicant.contact}`
                    : ""}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleStatusChange(drawnApplicant, "selected")}
              className="bg-white px-4 py-2 text-[10px] font-semibold tracking-[0.16em] text-black uppercase transition hover:bg-neutral-200"
            >
              Mark Selected
            </button>
            <button
              type="button"
              onClick={handleDrawRandom}
              className="border border-neutral-700 px-3.5 py-2 text-[10px] font-semibold tracking-[0.14em] text-white uppercase transition hover:border-white"
            >
              Re-Draw
            </button>
            <button
              type="button"
              onClick={() => setDrawnApplicant(null)}
              aria-label="Close draw banner"
              className="p-2 text-neutral-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Filters & Search */}
      <div className="space-y-2.5 border border-neutral-200 bg-white p-3.5">
        <div className="flex flex-wrap items-center gap-1.5 border-b border-neutral-100 pb-2.5">
          <span className="mr-1 text-[10px] font-semibold tracking-[0.14em] text-neutral-400 uppercase">
            City:
          </span>
          <button
            type="button"
            onClick={() => setCityFilter("all")}
            className={`rounded-full px-3 py-1 text-[10px] font-semibold tracking-[0.14em] uppercase transition ${
              cityFilter === "all"
                ? "bg-black text-white"
                : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
            }`}
          >
            All ({applicants.length})
          </button>
          {cities.map((city) => {
            const active = cityFilter === city.slug;
            const count = cityEntryCounts[city.slug] || 0;
            return (
              <button
                key={city.slug}
                type="button"
                onClick={() => setCityFilter(city.slug)}
                className={`rounded-full px-3 py-1 text-[10px] font-semibold tracking-[0.14em] uppercase transition ${
                  active
                    ? "bg-black text-white"
                    : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
                }`}
              >
                {city.name} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["all", "new", "shortlisted", "selected", "passed"] as const).map(
            (st) => {
              const active = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-full px-3 py-1 text-[10px] font-semibold tracking-[0.14em] uppercase transition ${
                    active
                      ? "bg-black text-white"
                      : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
                  }`}
                >
                  {st}
                </button>
              );
            }
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] font-medium text-neutral-700">
            <input
              type="checkbox"
              checked={luxuryOnly}
              onChange={(e) => setLuxuryOnly(e.target.checked)}
              className="h-3.5 w-3.5 accent-black"
            />
            Luxury Fashion = Y
          </label>

          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search @insta, contact, age..."
              className="h-8 w-48 border border-neutral-200 bg-neutral-50 pr-3 pl-8 text-xs text-black outline-none transition focus:border-black focus:bg-white"
            />
          </div>

          <div className="inline-flex border border-neutral-200 bg-neutral-50 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="Grid view"
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] uppercase transition ${
                viewMode === "grid"
                  ? "bg-black text-white"
                  : "text-neutral-500 hover:text-black"
              }`}
            >
              <LayoutGrid className="h-3 w-3" />
              Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              aria-label="Table view"
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] uppercase transition ${
                viewMode === "table"
                  ? "bg-black text-white"
                  : "text-neutral-500 hover:text-black"
              }`}
            >
              <List className="h-3 w-3" />
              Table
            </button>
          </div>
        </div>
        </div>
      </div>

      {/* Applicants Grid or Table */}
      {filtered.length === 0 ? (
        <div className="border border-neutral-200 bg-white p-12 text-center text-xs text-neutral-500">
          {applicants.length === 0
            ? "No casting lottery submissions yet. Share /casting to start collecting talent entries."
            : "No applicants match your current filter."}
        </div>
      ) : viewMode === "table" ? (
        <div className="overflow-x-auto border border-neutral-200 bg-white">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50 text-[10px] font-semibold tracking-[0.14em] text-neutral-500 uppercase">
                <th className="px-4 py-3">Photos</th>
                <th className="px-4 py-3">City</th>
                <th className="px-4 py-3">Instagram</th>
                <th className="px-4 py-3">Phone &amp; Email</th>
                <th className="px-4 py-3">Age</th>
                <th className="px-4 py-3">Luxury</th>
                <th className="px-4 py-3">Consent</th>
                <th className="px-4 py-3">Submitted</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Notes</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filtered.map((applicant) => {
                const noteVal =
                  notesDraft[applicant.id] !== undefined
                    ? notesDraft[applicant.id]
                    : applicant.notes || "";
                return (
                  <tr key={applicant.id} className="hover:bg-neutral-50/70">
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            applicant.photoUrl &&
                            setLightboxPhoto({
                              url: applicant.photoUrl,
                              instagram: `${applicant.instagram} · Photo`,
                            })
                          }
                          className="block h-11 w-11 shrink-0 overflow-hidden bg-neutral-100"
                        >
                          {applicant.photoUrl ? (
                            <img
                              src={applicant.photoUrl}
                              alt={applicant.instagram}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="flex h-full w-full items-center justify-center text-[9px] text-neutral-400">
                              —
                            </span>
                          )}
                        </button>
                        {applicant.selfieUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setLightboxPhoto({
                                url: applicant.selfieUrl!,
                                instagram: `${applicant.instagram} · Selfie`,
                              })
                            }
                            className="block h-11 w-11 shrink-0 overflow-hidden bg-neutral-100"
                          >
                            <img
                              src={applicant.selfieUrl}
                              alt={`${applicant.instagram} selfie`}
                              className="h-full w-full object-cover"
                            />
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span className="inline-block rounded bg-neutral-100 px-2 py-0.5 text-[10px] font-semibold tracking-[0.1em] text-neutral-700 uppercase">
                        {applicant.city || "Nashville"}
                      </span>
                      <div className="text-[10px] text-neutral-500">{formLabel(applicant)}</div>
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-black whitespace-nowrap">
                      <a
                        href={instaUrl(applicant.instagram)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:underline"
                      >
                        {applicant.instagram}
                        <ExternalLink className="h-3 w-3 text-neutral-400" />
                      </a>
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      {applicant.phone || applicant.email ? (
                        <div className="space-y-0.5">
                          {applicant.phone && (
                            <a
                              href={`tel:${applicant.phone.replace(/[^+\d]/g, "")}`}
                              className="block text-neutral-700 hover:text-black hover:underline"
                            >
                              {applicant.phone}
                            </a>
                          )}
                          {applicant.email && (
                            <a
                              href={`mailto:${applicant.email}`}
                              className="block text-[11px] text-neutral-500 hover:text-black hover:underline"
                            >
                              {applicant.email}
                            </a>
                          )}
                        </div>
                      ) : applicant.contact ? (
                        <a
                          href={contactHref(applicant.contact)}
                          className="text-neutral-700 hover:text-black hover:underline"
                        >
                          {applicant.contact}
                        </a>
                      ) : (
                        <span className="text-neutral-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-neutral-700">{applicant.age}</td>
                    <td className="px-4 py-2.5 font-semibold text-black">
                      {applicant.lovesLuxuryFashion ? "Y" : "N"}
                    </td>
                    <td className="px-4 py-2.5 text-neutral-600">
                      {applicant.consented ? "Yes" : "No"}
                    </td>
                    <td className="px-4 py-2.5 text-[11px] text-neutral-500 whitespace-nowrap">
                      {applicant.createdAt
                        ? new Date(applicant.createdAt).toLocaleString([], {
                            month: "short",
                            day: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                          })
                        : "—"}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[9px] font-semibold tracking-[0.14em] uppercase ${
                          STATUS_BADGE[applicant.status]
                        }`}
                      >
                        {applicant.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <input
                        type="text"
                        value={noteVal}
                        onChange={(e) =>
                          setNotesDraft((prev) => ({
                            ...prev,
                            [applicant.id]: e.target.value,
                          }))
                        }
                        onBlur={() => handleSaveNotes(applicant)}
                        placeholder="Add note..."
                        className="h-7 w-36 border border-neutral-200 bg-white px-2 text-[11px] text-black outline-none focus:border-black"
                      />
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            handleStatusChange(applicant, "shortlisted")
                          }
                          className="border border-neutral-300 px-2 py-1 text-[9px] font-semibold tracking-[0.1em] uppercase hover:border-black"
                        >
                          Shortlist
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(applicant, "selected")}
                          className="border border-black bg-black px-2 py-1 text-[9px] font-semibold tracking-[0.1em] text-white uppercase hover:bg-neutral-800"
                        >
                          Select
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(applicant)}
                          aria-label="Delete applicant"
                          className="border border-neutral-200 p-1 text-neutral-400 hover:border-red-300 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((applicant) => {
            const noteVal =
              notesDraft[applicant.id] !== undefined
                ? notesDraft[applicant.id]
                : applicant.notes || "";

            return (
              <div
                key={applicant.id}
                className="flex flex-col border border-neutral-200 bg-white p-4"
              >
                {/* Portraits: Uploaded Photo + Live Selfie */}
                {applicant.selfieUrl ? (
                  <div className="relative grid aspect-[4/3] w-full grid-cols-2 gap-1 bg-neutral-100">
                    <button
                      type="button"
                      onClick={() =>
                        applicant.photoUrl &&
                        setLightboxPhoto({
                          url: applicant.photoUrl,
                          instagram: `${applicant.instagram} · Photo`,
                        })
                      }
                      className="group relative h-full w-full overflow-hidden bg-neutral-100 text-left"
                    >
                      {applicant.photoUrl ? (
                        <img
                          src={applicant.photoUrl}
                          alt={`${applicant.instagram} photo`}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[10px] tracking-[0.14em] text-neutral-400 uppercase">
                          No Photo
                        </div>
                      )}
                      <span className="absolute bottom-1.5 left-1.5 rounded bg-black/65 px-1.5 py-0.5 text-[8px] font-semibold tracking-[0.14em] text-white uppercase">
                        Photo
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxPhoto({
                          url: applicant.selfieUrl!,
                          instagram: `${applicant.instagram} · Selfie`,
                        })
                      }
                      className="group relative h-full w-full overflow-hidden bg-neutral-100 text-left"
                    >
                      <img
                        src={applicant.selfieUrl}
                        alt={`${applicant.instagram} selfie`}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                      />
                      <span className="absolute bottom-1.5 left-1.5 rounded bg-black/65 px-1.5 py-0.5 text-[8px] font-semibold tracking-[0.14em] text-white uppercase">
                        Selfie
                      </span>
                    </button>
                    <span
                      className={`pointer-events-none absolute top-2 right-2 rounded-full px-2.5 py-0.5 text-[9px] font-semibold tracking-[0.14em] uppercase ${
                        STATUS_BADGE[applicant.status]
                      }`}
                    >
                      {applicant.status}
                    </span>
                    {applicant.source === "local" && (
                      <span className="pointer-events-none absolute top-2 left-2 rounded bg-black/75 px-2 py-0.5 text-[9px] font-medium tracking-[0.12em] text-white uppercase">
                        Local Preview
                      </span>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      applicant.photoUrl &&
                      setLightboxPhoto({
                        url: applicant.photoUrl,
                        instagram: applicant.instagram,
                      })
                    }
                    className="group relative aspect-[3/4] w-full overflow-hidden bg-neutral-100 text-left"
                  >
                    {applicant.photoUrl ? (
                      <img
                        src={applicant.photoUrl}
                        alt={applicant.instagram}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[11px] tracking-[0.16em] text-neutral-400 uppercase">
                        No Photo
                      </div>
                    )}
                    <span
                      className={`absolute top-2.5 right-2.5 rounded-full px-2.5 py-0.5 text-[9px] font-semibold tracking-[0.14em] uppercase ${
                        STATUS_BADGE[applicant.status]
                      }`}
                    >
                      {applicant.status}
                    </span>
                    {applicant.source === "local" && (
                      <span className="absolute bottom-2 left-2 rounded bg-black/75 px-2 py-0.5 text-[9px] font-medium tracking-[0.12em] text-white uppercase">
                        Local Preview
                      </span>
                    )}
                  </button>
                )}

                {/* Metadata */}
                <div className="mt-3 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <a
                      href={instaUrl(applicant.instagram)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold tracking-wide text-black hover:underline"
                    >
                      {applicant.instagram}
                      <ExternalLink className="h-3 w-3 text-neutral-400" />
                    </a>
                    {applicant.phone || applicant.email ? (
                      <div className="mt-0.5 space-y-0.5">
                        {applicant.phone && (
                          <a
                            href={`tel:${applicant.phone.replace(/[^+\d]/g, "")}`}
                            className="block truncate text-[11px] text-neutral-600 hover:text-black hover:underline"
                          >
                            {applicant.phone}
                          </a>
                        )}
                        {applicant.email && (
                          <a
                            href={`mailto:${applicant.email}`}
                            className="block truncate text-[11px] text-neutral-500 hover:text-black hover:underline"
                          >
                            {applicant.email}
                          </a>
                        )}
                      </div>
                    ) : (
                      applicant.contact && (
                        <a
                          href={contactHref(applicant.contact)}
                          className="mt-0.5 block truncate text-[11px] text-neutral-600 hover:text-black hover:underline"
                        >
                          {applicant.contact}
                        </a>
                      )
                    )}
                  </div>
                  <span className="shrink-0 text-[11px] font-medium text-neutral-500">
                    Age {applicant.age}
                  </span>
                </div>

                {formLabel(applicant) && (
                  <div className="mt-1.5 text-[10px] text-neutral-500">{formLabel(applicant)}</div>
                )}
                <div className="mt-1.5 flex items-center justify-between text-[10px] tracking-[0.12em] text-neutral-500 uppercase">
                  <span>
                    <strong className="text-black">
                      {applicant.city || "Nashville"}
                    </strong>{" "}
                    · Luxury:{" "}
                    <strong className="text-black">
                      {applicant.lovesLuxuryFashion ? "Y" : "N"}
                    </strong>
                  </span>
                  <span>
                    {applicant.createdAt
                      ? new Date(applicant.createdAt).toLocaleDateString()
                      : ""}
                  </span>
                </div>

                {/* Inline Casting Note */}
                <input
                  type="text"
                  value={noteVal}
                  onChange={(e) =>
                    setNotesDraft((prev) => ({
                      ...prev,
                      [applicant.id]: e.target.value,
                    }))
                  }
                  onBlur={() => handleSaveNotes(applicant)}
                  placeholder="Add casting notes..."
                  className="mt-3 h-8 w-full border border-neutral-200 bg-neutral-50 px-2.5 text-[11px] text-black outline-none transition focus:border-black focus:bg-white"
                />

                {/* Status Actions */}
                <div className="mt-3 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleStatusChange(applicant, "shortlisted")}
                    className={`flex-1 border py-1.5 text-[10px] font-semibold tracking-[0.12em] uppercase transition ${
                      applicant.status === "shortlisted"
                        ? "border-amber-500 bg-amber-50 text-amber-800"
                        : "border-neutral-300 bg-white text-black hover:border-black"
                    }`}
                  >
                    Shortlist
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatusChange(applicant, "selected")}
                    className={`flex-1 border py-1.5 text-[10px] font-semibold tracking-[0.12em] uppercase transition ${
                      applicant.status === "selected"
                        ? "border-black bg-black text-white"
                        : "border-neutral-300 bg-white text-black hover:border-black"
                    }`}
                  >
                    Select
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatusChange(applicant, "passed")}
                    className={`border px-2.5 py-1.5 text-[10px] font-semibold tracking-[0.12em] uppercase transition ${
                      applicant.status === "passed"
                        ? "border-neutral-400 bg-neutral-200 text-neutral-600"
                        : "border-neutral-200 bg-white text-neutral-500 hover:border-neutral-400 hover:text-black"
                    }`}
                  >
                    Pass
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(applicant)}
                    aria-label="Delete applicant"
                    className="border border-neutral-200 p-1.5 text-neutral-400 transition hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Photo Lightbox */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-lg overflow-hidden bg-white p-2"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={lightboxPhoto.url}
              alt={lightboxPhoto.instagram}
              className="max-h-[80vh] w-auto object-contain"
            />
            <div className="mt-2 flex items-center justify-between px-2 py-1">
              <span className="text-xs font-semibold text-black">
                {lightboxPhoto.instagram}
              </span>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="text-[10px] font-semibold tracking-[0.16em] text-neutral-500 uppercase hover:text-black"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
