import { useLayoutEffect, useRef, useState } from "react";
import { Check, MapPin, Search, X } from "lucide-react";
import type { CastingCity } from "../types/store";

const ROW = 44;

interface WheelProps {
  label: string;
  options: string[];
  index: number;
  onPick: (index: number) => void;
  numeric?: boolean;
}

export function CastingWheel({ label, options, index, onPick, numeric }: WheelProps) {
  const list = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; top: number } | null>(null);
  const dragged = useRef(false);
  const lastScrollIndex = useRef(-1);
  const digits = useRef({ text: "", time: 0 });

  // Follow external changes (search or keyboard) without interrupting native touch momentum.
  useLayoutEffect(() => {
    if (list.current && index !== lastScrollIndex.current) {
      list.current.scrollTop = index * ROW;
      lastScrollIndex.current = index;
    }
  }, [index]);

  function pick(i: number) {
    const next = Math.max(0, Math.min(options.length - 1, i));
    if (list.current) list.current.scrollTop = next * ROW;
    lastScrollIndex.current = next;
    onPick(next);
  }

  return (
    <div
      className={numeric ? "cast-wheel cast-age" : "cast-wheel"}
      style={{ "--row": ROW + "px" } as React.CSSProperties}
    >
      <div className="cast-selection" aria-hidden="true">
        {!numeric && <MapPin size={17} />}
        {!numeric && <Check size={17} />}
      </div>
      <div
        ref={list}
        className="cast-scroll"
        tabIndex={0}
        role={numeric ? "spinbutton" : "listbox"}
        aria-label={label}
        aria-valuemin={numeric ? Number(options[0]) : undefined}
        aria-valuemax={numeric ? Number(options.at(-1)) : undefined}
        aria-valuenow={numeric ? Number(options[index]) : undefined}
        aria-activedescendant={numeric ? undefined : "cast-city-" + index}
        onKeyDown={(event) => {
          const keys: Record<string, number> = {
            ArrowUp: index - 1,
            ArrowDown: index + 1,
            Home: 0,
            End: options.length - 1,
            PageUp: index - 5,
            PageDown: index + 5,
          };
          if (Object.hasOwn(keys, event.key)) {
            event.preventDefault();
            pick(keys[event.key]);
          } else if (numeric && /^\d$/.test(event.key)) {
            const time = Date.now();
            const text = (time - digits.current.time < 900 ? digits.current.text : "") + event.key;
            digits.current = { text, time };
            if (options.includes(text)) pick(options.indexOf(text));
          }
        }}
        onScroll={(event) => {
          const i = Math.max(
            0,
            Math.min(options.length - 1, Math.round(event.currentTarget.scrollTop / ROW)),
          );
          if (i !== lastScrollIndex.current) {
            lastScrollIndex.current = i;
            onPick(i);
          }
        }}
        onPointerDown={(event) => {
          dragged.current = false;
          if (event.pointerType !== "mouse" || event.button !== 0) return;
          drag.current = { y: event.clientY, top: event.currentTarget.scrollTop };
        }}
        onPointerMove={(event) => {
          if (!drag.current || !event.buttons) return;
          const dy = drag.current.y - event.clientY;
          if (Math.abs(dy) < 5 && !dragged.current) return;
          dragged.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
          event.currentTarget.scrollTop = drag.current.top + Math.round(dy / ROW) * ROW;
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
      >
        {options.map((option, i) => (
          <div
            key={i}
            id={numeric ? undefined : "cast-city-" + i}
            role={numeric ? undefined : "option"}
            aria-hidden={numeric || undefined}
            aria-selected={numeric ? undefined : i === index}
            className={i === index ? "is-picked" : ""}
            onClick={() => {
              if (!dragged.current) pick(i);
            }}
          >
            {option}
          </div>
        ))}
      </div>
    </div>
  );
}

const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[-\s]+/g, " ")
    .trim();

export function CitySearch({
  cities,
  query,
  onQuery,
  onSelect,
}: {
  cities: Pick<CastingCity, "name" | "slug">[];
  query: string;
  onQuery: (text: string) => void;
  onSelect: (slug: string) => void;
}) {
  const [highlight, setHighlight] = useState(0);
  const term = fold(query);
  const matches = cities
    .filter((city) => fold(city.name).includes(term) || fold(city.slug).includes(term))
    .sort((a, b) => Number(fold(b.name).startsWith(term)) - Number(fold(a.name).startsWith(term)));
  const active = highlight < matches.length ? highlight : 0;
  const open = !!term && !!matches.length;

  return (
    <div className="cast-search">
      <div className="cast-field">
        <Search size={18} aria-hidden />
        <input
          role="combobox"
          aria-label="Search casting cities"
          placeholder="Search casting cities"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? "cast-results" : undefined}
          aria-activedescendant={open ? "cast-match-" + active : undefined}
          value={query}
          onChange={(e) => {
            onQuery(e.target.value);
            setHighlight(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") onQuery("");
            if (!open) return;
            if (e.key === "Enter") onSelect(matches[active].slug);
            if (e.key === "ArrowUp" || e.key === "ArrowDown") {
              e.preventDefault();
              const next =
                (active + (e.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length;
              setHighlight(next);
              document.getElementById("cast-match-" + next)?.scrollIntoView({ block: "nearest" });
            }
          }}
        />
        {query && (
          <button type="button" aria-label="Clear search" onClick={() => onQuery("")}>
            <X size={17} />
          </button>
        )}
      </div>
      {open && (
        <ul
          id="cast-results"
          role="listbox"
          aria-label="Matching locations"
          className="cast-results"
        >
          {matches.map((city, i) => (
            <li
              key={city.slug}
              role="option"
              id={"cast-match-" + i}
              aria-selected={active === i}
              onMouseEnter={() => setHighlight(i)}
              onClick={() => onSelect(city.slug)}
            >
              <MapPin size={16} />
              {city.name}
            </li>
          ))}
        </ul>
      )}
      {!!query.trim() && !open && (
        <p role="status" className="cast-help">
          No matching casting calls. Try another city or clear your search.
        </p>
      )}
    </div>
  );
}
