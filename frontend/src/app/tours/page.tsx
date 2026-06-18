"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type Difficulty = "Easy" | "Moderate" | "Challenging";
type Badge = "Best Seller" | "Discount" | "New" | "Top Rated" | "Featured" | "Adventure" | "Limited";

interface Tour {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  destination: string;
  country: string;
  continent: string;
  price: number;
  originalPrice?: number;
  duration: number;          // days
  groupSize: number;
  rating: number;
  reviewCount: number;
  difficulty: Difficulty;
  badge?: Badge;
  badgeColor: string;
  gradient: string;
  emoji: string;
  includes: string[];
  highlights: string[];
  departureMonths: string[];
  availableSlots: number;
}

interface FilterState {
  search: string;
  destination: string;
  priceMin: number;
  priceMax: number;
  durations: number[];       // selected day-buckets
  ratings: number[];         // selected minimum ratings  e.g. [4,5]
  difficulties: Difficulty[];
  continents: string[];
  includes: string[];
}

interface SortOption {
  label: string;
  value: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────

const PRICE_MIN_ABSOLUTE = 0;
const PRICE_MAX_ABSOLUTE = 6000;
const PAGE_SIZE = 6;

const DURATION_BUCKETS: { label: string; min: number; max: number; id: number }[] = [
  { id: 1, label: "1–4 Days",   min: 1,  max: 4  },
  { id: 2, label: "5–7 Days",   min: 5,  max: 7  },
  { id: 3, label: "8–14 Days",  min: 8,  max: 14 },
  { id: 4, label: "15+ Days",   min: 15, max: 999 },
];

const CONTINENTS = ["Asia", "Europe", "Africa", "Americas", "Middle East", "Oceania"];

const INCLUDES_OPTIONS = ["Flights", "Hotel", "Meals", "Guide", "Transfers", "Insurance"];

const SORT_OPTIONS: SortOption[] = [
  { label: "Recommended",    value: "recommended"   },
  { label: "Price: Low→High", value: "price_asc"    },
  { label: "Price: High→Low", value: "price_desc"   },
  { label: "Top Rated",      value: "rating_desc"   },
  { label: "Duration: Short", value: "duration_asc" },
  { label: "Most Reviews",   value: "reviews_desc"  },
];

const INITIAL_FILTERS: FilterState = {
  search:      "",
  destination: "",
  priceMin:    PRICE_MIN_ABSOLUTE,
  priceMax:    PRICE_MAX_ABSOLUTE,
  durations:   [],
  ratings:     [],
  difficulties: [],
  continents:  [],
  includes:    [],
};

// ─────────────────────────────────────────────────────────────────────────────
// Mock data  (12 tours so pagination is visible)
// ─────────────────────────────────────────────────────────────────────────────

const ALL_TOURS: Tour[] = [
  {
    id: 1,
    title: "European Highlights",
    subtitle: "Paris · Rome · Barcelona",
    description: "An iconic 10-day sweep across Europe's most storied capitals. Marvel at the Eiffel Tower, toss a coin in the Trevi Fountain, and sip sangria on Las Ramblas.",
    destination: "Paris", country: "Multi-country", continent: "Europe",
    price: 2499, originalPrice: 2899,
    duration: 10, groupSize: 14, rating: 4.9, reviewCount: 312,
    difficulty: "Easy",
    badge: "Best Seller", badgeColor: "bg-amber-400 text-amber-900",
    gradient: "from-blue-600 to-indigo-800", emoji: "🗼",
    includes: ["Hotel", "Guide", "Transfers"],
    highlights: ["Eiffel Tower sunset", "Vatican Museums", "Sagrada Família"],
    departureMonths: ["Apr", "May", "Jun", "Sep", "Oct"],
    availableSlots: 4,
  },
  {
    id: 2,
    title: "Japan Cherry Blossom",
    subtitle: "Tokyo · Kyoto · Osaka",
    description: "Chase the sakura bloom through ancient Shinto shrines, neon-lit izakayas, and bullet-train countryside. The definitive spring Japan experience.",
    destination: "Tokyo", country: "Japan", continent: "Asia",
    price: 3199,
    duration: 12, groupSize: 12, rating: 5.0, reviewCount: 489,
    difficulty: "Easy",
    badge: "Top Rated", badgeColor: "bg-pink-400 text-pink-900",
    gradient: "from-pink-500 to-purple-700", emoji: "🌸",
    includes: ["Hotel", "Meals", "Guide", "Transfers"],
    highlights: ["Fushimi Inari gates", "Arashiyama bamboo grove", "Dotonbori nightlife"],
    departureMonths: ["Mar", "Apr"],
    availableSlots: 6,
  },
  {
    id: 3,
    title: "South-East Asia Explorer",
    subtitle: "Bangkok · Bali · Singapore",
    description: "From Bangkok's golden temples to Bali's terraced rice paddies and Singapore's futuristic skyline — three iconic destinations, one unforgettable fortnight.",
    destination: "Bangkok", country: "Multi-country", continent: "Asia",
    price: 1899, originalPrice: 2299,
    duration: 14, groupSize: 16, rating: 4.8, reviewCount: 218,
    difficulty: "Easy",
    badge: "Discount", badgeColor: "bg-emerald-400 text-emerald-900",
    gradient: "from-teal-500 to-cyan-700", emoji: "🌴",
    includes: ["Hotel", "Flights", "Guide"],
    highlights: ["Wat Phra Kaew", "Tegallalang Rice Terrace", "Gardens by the Bay"],
    departureMonths: ["Jan", "Feb", "Nov", "Dec"],
    availableSlots: 9,
  },
  {
    id: 4,
    title: "Moroccan Desert Journey",
    subtitle: "Marrakech · Sahara · Fez",
    description: "Lose yourself in the labyrinthine medinas of Marrakech and Fez, sleep under a billion stars in a Sahara camp, and ride a camel at dawn.",
    destination: "Marrakech", country: "Morocco", continent: "Africa",
    price: 1399,
    duration: 8, groupSize: 10, rating: 4.7, reviewCount: 175,
    difficulty: "Moderate",
    badge: "New", badgeColor: "bg-rose-400 text-rose-900",
    gradient: "from-orange-500 to-rose-700", emoji: "🐪",
    includes: ["Hotel", "Meals", "Guide", "Transfers"],
    highlights: ["Djemaa el-Fna square", "Erg Chebbi dunes", "Blue city of Chefchaouen"],
    departureMonths: ["Mar", "Apr", "Oct", "Nov"],
    availableSlots: 11,
  },
  {
    id: 5,
    title: "Patagonia Adventure Trek",
    subtitle: "Torres del Paine · El Calafate",
    description: "Hike the legendary W circuit through granite spires, turquoise glacial lakes, and howling Patagonian winds. A bucket-list wilderness challenge.",
    destination: "Torres del Paine", country: "Chile", continent: "Americas",
    price: 2899,
    duration: 11, groupSize: 8, rating: 4.9, reviewCount: 143,
    difficulty: "Challenging",
    badge: "Adventure", badgeColor: "bg-sky-400 text-sky-900",
    gradient: "from-sky-600 to-blue-900", emoji: "🏔️",
    includes: ["Hotel", "Guide", "Meals"],
    highlights: ["Torres lookout sunrise", "Grey Glacier", "Perito Moreno Glacier"],
    departureMonths: ["Nov", "Dec", "Jan", "Feb"],
    availableSlots: 3,
  },
  {
    id: 6,
    title: "Egyptian Wonders",
    subtitle: "Cairo · Luxor · Aswan",
    description: "Journey along the Nile from the Pyramids of Giza to the temples of Karnak and Philae. Ancient history comes alive at every step.",
    destination: "Cairo", country: "Egypt", continent: "Africa",
    price: 1699,
    duration: 9, groupSize: 14, rating: 4.8, reviewCount: 261,
    difficulty: "Easy",
    badge: "Featured", badgeColor: "bg-yellow-400 text-yellow-900",
    gradient: "from-yellow-500 to-amber-700", emoji: "🏛️",
    includes: ["Hotel", "Guide", "Meals", "Transfers"],
    highlights: ["Giza Pyramids & Sphinx", "Valley of the Kings", "Abu Simbel"],
    departureMonths: ["Oct", "Nov", "Dec", "Jan", "Feb", "Mar"],
    availableSlots: 7,
  },
  {
    id: 7,
    title: "Iceland Ring Road",
    subtitle: "Reykjavík · Golden Circle · Glaciers",
    description: "Drive the entire Ring Road and witness geysers, waterfalls, black-sand beaches, and — if you're lucky — the ethereal Northern Lights.",
    destination: "Reykjavík", country: "Iceland", continent: "Europe",
    price: 3499,
    duration: 10, groupSize: 12, rating: 4.9, reviewCount: 198,
    difficulty: "Moderate",
    badge: "Limited", badgeColor: "bg-violet-400 text-violet-900",
    gradient: "from-violet-600 to-indigo-900", emoji: "🌌",
    includes: ["Hotel", "Flights", "Guide", "Transfers"],
    highlights: ["Northern Lights hunt", "Geysir & Gullfoss", "Jökulsárlón glacier lagoon"],
    departureMonths: ["Sep", "Oct", "Nov", "Feb", "Mar"],
    availableSlots: 2,
  },
  {
    id: 8,
    title: "African Safari Classic",
    subtitle: "Masai Mara · Serengeti · Ngorongoro",
    description: "Witness the Great Migration and the Big Five in their natural habitat. Expert naturalist guides ensure every game drive is an extraordinary story.",
    destination: "Nairobi", country: "Kenya / Tanzania", continent: "Africa",
    price: 4299,
    duration: 9, groupSize: 8, rating: 5.0, reviewCount: 334,
    difficulty: "Easy",
    badge: "Best Seller", badgeColor: "bg-amber-400 text-amber-900",
    gradient: "from-green-600 to-emerald-900", emoji: "🦁",
    includes: ["Hotel", "Flights", "Meals", "Guide", "Transfers"],
    highlights: ["Great Migration crossing", "Ngorongoro Crater", "Masai village visit"],
    departureMonths: ["Jul", "Aug", "Sep"],
    availableSlots: 5,
  },
  {
    id: 9,
    title: "Maldives Luxury Escape",
    subtitle: "Overwater Bungalows · Reef Diving",
    description: "Absolute seclusion in your own overwater villa. Snorkel pristine reefs at dawn, enjoy spa rituals at sunset, and dine under the Milky Way.",
    destination: "Malé", country: "Maldives", continent: "Asia",
    price: 5499, originalPrice: 5999,
    duration: 7, groupSize: 4, rating: 5.0, reviewCount: 127,
    difficulty: "Easy",
    badge: "Discount", badgeColor: "bg-emerald-400 text-emerald-900",
    gradient: "from-cyan-400 to-blue-700", emoji: "🏝️",
    includes: ["Hotel", "Flights", "Meals", "Transfers"],
    highlights: ["Private overwater villa", "Manta ray snorkelling", "Sunset dolphin cruise"],
    departureMonths: ["Dec", "Jan", "Feb", "Mar", "Apr"],
    availableSlots: 2,
  },
  {
    id: 10,
    title: "Machu Picchu & Sacred Valley",
    subtitle: "Lima · Cusco · Machu Picchu",
    description: "Trek the classic Inca Trail or take the panoramic train to the Lost City of the Incas. Pre-Columbian culture and breathtaking Andean scenery await.",
    destination: "Cusco", country: "Peru", continent: "Americas",
    price: 2199,
    duration: 8, groupSize: 10, rating: 4.8, reviewCount: 203,
    difficulty: "Moderate",
    badge: "Featured", badgeColor: "bg-yellow-400 text-yellow-900",
    gradient: "from-lime-600 to-green-800", emoji: "🗿",
    includes: ["Hotel", "Guide", "Meals"],
    highlights: ["Sun Gate sunrise", "Sacred Valley markets", "Huayna Picchu climb"],
    departureMonths: ["May", "Jun", "Jul", "Aug", "Sep"],
    availableSlots: 8,
  },
  {
    id: 11,
    title: "Amalfi Coast & Cinque Terre",
    subtitle: "Naples · Positano · Cinque Terre",
    description: "Sail between pastel fishing villages clinging to dramatic cliffs. Swim in crystal-clear bays, eat fresh seafood, and fall in love with la dolce vita.",
    destination: "Naples", country: "Italy", continent: "Europe",
    price: 2799, originalPrice: 3199,
    duration: 7, groupSize: 12, rating: 4.9, reviewCount: 276,
    difficulty: "Easy",
    badge: "Discount", badgeColor: "bg-emerald-400 text-emerald-900",
    gradient: "from-blue-400 to-indigo-700", emoji: "⛵",
    includes: ["Hotel", "Meals", "Transfers"],
    highlights: ["Positano cliff walk", "Boat trip to Capri", "Vernazza sunset"],
    departureMonths: ["May", "Jun", "Sep", "Oct"],
    availableSlots: 6,
  },
  {
    id: 12,
    title: "Dubai & Abu Dhabi Discovery",
    subtitle: "Dubai · Abu Dhabi · Desert Safari",
    description: "From the Burj Khalifa's dizzying observation deck to dune bashing at sunset, experience the ultimate contrast of modern ambition and ancient Bedouin culture.",
    destination: "Dubai", country: "UAE", continent: "Middle East",
    price: 1599,
    duration: 6, groupSize: 16, rating: 4.7, reviewCount: 189,
    difficulty: "Easy",
    badge: "New", badgeColor: "bg-rose-400 text-rose-900",
    gradient: "from-orange-400 to-red-700", emoji: "🏙️",
    includes: ["Hotel", "Guide", "Transfers"],
    highlights: ["Burj Khalifa 148th floor", "Desert dune bashing", "Sheikh Zayed Mosque"],
    departureMonths: ["Oct", "Nov", "Dec", "Jan", "Feb", "Mar"],
    availableSlots: 12,
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Utility helpers
// ─────────────────────────────────────────────────────────────────────────────

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

function formatPrice(n: number): string {
  return "$" + n.toLocaleString("en-US");
}

function activeFilterCount(f: FilterState): number {
  return (
    (f.destination ? 1 : 0) +
    (f.priceMin > PRICE_MIN_ABSOLUTE || f.priceMax < PRICE_MAX_ABSOLUTE ? 1 : 0) +
    f.durations.length +
    f.ratings.length +
    f.difficulties.length +
    f.continents.length +
    f.includes.length
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────

// ── Stars ──────────────────────────────────────────────────────────────────
function StarRow({ rating, size = "sm" }: { rating: number; size?: "sm" | "xs" }) {
  const sz = size === "xs" ? "w-3 h-3" : "w-3.5 h-3.5";
  return (
    <span className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <svg
          key={s}
          className={`${sz} ${s <= Math.round(rating) ? "text-amber-400" : "text-slate-600"}`}
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </span>
  );
}

// ── Price-range dual-thumb slider ──────────────────────────────────────────
function PriceSlider({
  min, max, absMin, absMax,
  onChange,
}: {
  min: number; max: number;
  absMin: number; absMax: number;
  onChange: (min: number, max: number) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const range = absMax - absMin;
  const leftPct  = ((min  - absMin) / range) * 100;
  const rightPct = ((max  - absMin) / range) * 100;

  const getVal = (clientX: number): number => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return absMin;
    const pct = clamp((clientX - rect.left) / rect.width, 0, 1);
    return Math.round((absMin + pct * range) / 100) * 100;
  };

  const startDrag = (thumb: "lo" | "hi") => (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    const move = (ev: MouseEvent | TouchEvent) => {
      const x = "touches" in ev ? ev.touches[0].clientX : ev.clientX;
      const v = getVal(x);
      if (thumb === "lo") onChange(clamp(v, absMin, max - 100), max);
      else                 onChange(min, clamp(v, min + 100, absMax));
    };
    const up = () => { window.removeEventListener("mousemove", move); window.removeEventListener("mouseup", up); window.removeEventListener("touchmove", move); window.removeEventListener("touchend", up); };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    window.addEventListener("touchmove", move, { passive: false });
    window.addEventListener("touchend", up);
  };

  return (
    <div className="px-1 mt-2">
      {/* Track */}
      <div ref={trackRef} className="relative h-1.5 bg-slate-700 rounded-full">
        {/* Fill */}
        <div
          className="absolute h-full bg-gradient-to-r from-sky-500 to-blue-500 rounded-full"
          style={{ left: `${leftPct}%`, right: `${100 - rightPct}%` }}
        />
        {/* Lo thumb */}
        <button
          onMouseDown={startDrag("lo")}
          onTouchStart={startDrag("lo")}
          style={{ left: `${leftPct}%` }}
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-white border-2 border-sky-500 shadow-md cursor-grab active:cursor-grabbing focus:outline-none focus:ring-2 focus:ring-sky-400/50 hover:scale-110 transition-transform"
          aria-label="Minimum price"
        />
        {/* Hi thumb */}
        <button
          onMouseDown={startDrag("hi")}
          onTouchStart={startDrag("hi")}
          style={{ left: `${rightPct}%` }}
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-white border-2 border-sky-500 shadow-md cursor-grab active:cursor-grabbing focus:outline-none focus:ring-2 focus:ring-sky-400/50 hover:scale-110 transition-transform"
          aria-label="Maximum price"
        />
      </div>
      {/* Labels */}
      <div className="flex justify-between mt-3 text-xs text-slate-400">
        <span className="font-semibold text-white">{formatPrice(min)}</span>
        <span className="font-semibold text-white">{formatPrice(max)}</span>
      </div>
    </div>
  );
}

// ── Filter section accordion ────────────────────────────────────────────────
function FilterSection({
  title, defaultOpen = true, children,
}: {
  title: string; defaultOpen?: boolean; children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-slate-800 pb-5 mb-5 last:border-0 last:mb-0 last:pb-0">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center justify-between w-full text-left mb-3 group"
      >
        <span className="text-sm font-semibold text-slate-200 group-hover:text-white transition-colors">
          {title}
        </span>
        <svg
          className={`w-4 h-4 text-slate-500 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && <div className="animate-fade-in">{children}</div>}
    </div>
  );
}

// ── Checkbox pill ────────────────────────────────────────────────────────────
function CheckPill({
  label, checked, onChange, count,
}: {
  label: string; checked: boolean; onChange: () => void; count?: number;
}) {
  return (
    <label className="flex items-center gap-2.5 cursor-pointer group py-1">
      <div
        className={`w-4 h-4 rounded flex-shrink-0 border flex items-center justify-center transition-all duration-150
          ${checked
            ? "bg-sky-500 border-sky-500"
            : "border-slate-600 group-hover:border-slate-400 bg-slate-800"}`}
        onClick={onChange}
      >
        {checked && (
          <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        )}
      </div>
      <span
        className={`text-sm select-none transition-colors duration-150 flex-1
          ${checked ? "text-white" : "text-slate-400 group-hover:text-slate-300"}`}
        onClick={onChange}
      >
        {label}
      </span>
      {count !== undefined && (
        <span className="text-xs text-slate-600 tabular-nums">{count}</span>
      )}
    </label>
  );
}

// ── Filter Sidebar ──────────────────────────────────────────────────────────
function FilterSidebar({
  filters, onChange, onReset, tourCounts,
}: {
  filters: FilterState;
  onChange: <K extends keyof FilterState>(key: K, val: FilterState[K]) => void;
  onReset: () => void;
  tourCounts: Record<string, number>;
}) {
  const activeCount = activeFilterCount(filters);

  const toggleArray = <T,>(arr: T[], val: T): T[] =>
    arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];

  return (
    <aside className="flex flex-col gap-0">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <svg className="w-5 h-5 text-sky-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z" />
          </svg>
          <h2 className="font-bold text-white">Filters</h2>
          {activeCount > 0 && (
            <span className="w-5 h-5 rounded-full bg-sky-500 text-white text-xs flex items-center justify-center font-bold">
              {activeCount}
            </span>
          )}
        </div>
        {activeCount > 0 && (
          <button
            onClick={onReset}
            className="text-xs text-sky-400 hover:text-sky-300 font-medium transition-colors"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Destination search */}
      <FilterSection title="Destination">
        <div className="relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Search destinations…"
            value={filters.destination}
            onChange={(e) => onChange("destination", e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-3 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500/40 transition-all"
          />
        </div>
      </FilterSection>

      {/* Price range */}
      <FilterSection title="Budget (per person)">
        <PriceSlider
          min={filters.priceMin} max={filters.priceMax}
          absMin={PRICE_MIN_ABSOLUTE} absMax={PRICE_MAX_ABSOLUTE}
          onChange={(lo, hi) => { onChange("priceMin", lo); onChange("priceMax", hi); }}
        />
      </FilterSection>

      {/* Duration */}
      <FilterSection title="Duration">
        {DURATION_BUCKETS.map((b) => (
          <CheckPill
            key={b.id}
            label={b.label}
            checked={filters.durations.includes(b.id)}
            onChange={() => onChange("durations", toggleArray(filters.durations, b.id))}
            count={tourCounts[`dur_${b.id}`]}
          />
        ))}
      </FilterSection>

      {/* Star rating */}
      <FilterSection title="Star Rating">
        {[5, 4, 3].map((r) => (
          <CheckPill
            key={r}
            label={`${r}★ & above`}
            checked={filters.ratings.includes(r)}
            onChange={() => onChange("ratings", toggleArray(filters.ratings, r))}
            count={tourCounts[`rating_${r}`]}
          />
        ))}
      </FilterSection>

      {/* Difficulty */}
      <FilterSection title="Difficulty" defaultOpen={false}>
        {(["Easy", "Moderate", "Challenging"] as Difficulty[]).map((d) => (
          <CheckPill
            key={d}
            label={d}
            checked={filters.difficulties.includes(d)}
            onChange={() => onChange("difficulties", toggleArray(filters.difficulties, d))}
            count={tourCounts[`diff_${d}`]}
          />
        ))}
      </FilterSection>

      {/* Continent */}
      <FilterSection title="Region" defaultOpen={false}>
        {CONTINENTS.map((c) => (
          <CheckPill
            key={c}
            label={c}
            checked={filters.continents.includes(c)}
            onChange={() => onChange("continents", toggleArray(filters.continents, c))}
            count={tourCounts[`cont_${c}`]}
          />
        ))}
      </FilterSection>

      {/* Includes */}
      <FilterSection title="Tour Includes" defaultOpen={false}>
        {INCLUDES_OPTIONS.map((inc) => (
          <CheckPill
            key={inc}
            label={inc}
            checked={filters.includes.includes(inc)}
            onChange={() => onChange("includes", toggleArray(filters.includes, inc))}
          />
        ))}
      </FilterSection>
    </aside>
  );
}

// ── Tour Card ───────────────────────────────────────────────────────────────
function TourCard({ tour }: { tour: Tour }) {
  const [saved, setSaved] = useState(false);
  const discount = tour.originalPrice
    ? Math.round(((tour.originalPrice - tour.price) / tour.originalPrice) * 100)
    : 0;

  const difficultyColor: Record<Difficulty, string> = {
    Easy:        "text-emerald-400 bg-emerald-400/10",
    Moderate:    "text-amber-400  bg-amber-400/10",
    Challenging: "text-rose-400   bg-rose-400/10",
  };

  const slotUrgent = tour.availableSlots <= 3;

  return (
    <article className="group relative flex flex-col bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden hover:border-slate-600 hover:-translate-y-1 hover:shadow-2xl transition-all duration-300">

      {/* ── Thumbnail ─────────────────────────────────────────────── */}
      <div className={`relative h-52 bg-gradient-to-br ${tour.gradient} overflow-hidden flex-shrink-0`}>
        {/* Decorative blobs */}
        <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-6 -left-6 w-24 h-24 rounded-full bg-black/20 blur-xl" />

        {/* Emoji centrepiece */}
        <div className="absolute inset-0 flex items-center justify-center text-6xl group-hover:scale-110 transition-transform duration-500">
          {tour.emoji}
        </div>

        {/* Top-left badge */}
        {tour.badge && (
          <span className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-bold ${tour.badgeColor} z-10`}>
            {tour.badge}
          </span>
        )}

        {/* Discount chip */}
        {discount > 0 && (
          <span className="absolute top-3 left-3 mt-7 px-2 py-0.5 rounded-full text-xs font-bold bg-red-500 text-white z-10">
            -{discount}%
          </span>
        )}

        {/* Duration pill */}
        <span className="absolute top-3 right-12 px-2.5 py-1 bg-black/50 backdrop-blur-sm text-white text-xs rounded-full font-medium z-10">
          ⏱ {tour.duration}d
        </span>

        {/* Wishlist */}
        <button
          onClick={(e) => { e.preventDefault(); setSaved((s) => !s); }}
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center z-10 hover:scale-110 transition-transform"
          aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
        >
          <svg className={`w-4 h-4 transition-colors ${saved ? "text-rose-500 fill-current" : "text-white"}`} fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
        </button>

        {/* Shine on hover */}
        <div className="absolute inset-0 bg-card-shine opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      </div>

      {/* ── Body ──────────────────────────────────────────────────── */}
      <div className="flex flex-col flex-1 p-5 gap-3">

        {/* Title */}
        <div>
          <h3 className="text-white font-bold text-base leading-snug group-hover:text-sky-300 transition-colors duration-200 line-clamp-1">
            {tour.title}
          </h3>
          <p className="text-slate-400 text-xs mt-0.5">{tour.subtitle}</p>
        </div>

        {/* Description */}
        <p className="text-slate-500 text-xs leading-relaxed line-clamp-2">{tour.description}</p>

        {/* Meta chips */}
        <div className="flex flex-wrap gap-1.5 text-xs">
          <span className={`px-2 py-0.5 rounded-full font-medium ${difficultyColor[tour.difficulty]}`}>
            {tour.difficulty}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400">
            👥 Max {tour.groupSize}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400">
            📍 {tour.country}
          </span>
        </div>

        {/* Includes */}
        <div className="flex flex-wrap gap-1">
          {tour.includes.map((inc) => (
            <span key={inc} className="flex items-center gap-1 text-[11px] text-emerald-400">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              {inc}
            </span>
          ))}
        </div>

        {/* Rating */}
        <div className="flex items-center gap-2">
          <StarRow rating={tour.rating} />
          <span className="text-amber-400 text-xs font-bold">{tour.rating}</span>
          <span className="text-slate-600 text-xs">({tour.reviewCount.toLocaleString()})</span>
        </div>

        {/* Availability warning */}
        {slotUrgent && (
          <p className="text-[11px] text-rose-400 font-medium animate-pulse">
            🔥 Only {tour.availableSlots} spot{tour.availableSlots !== 1 ? "s" : ""} left!
          </p>
        )}

        {/* Price + CTA */}
        <div className="mt-auto pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            {tour.originalPrice && (
              <p className="text-slate-600 text-xs line-through">{formatPrice(tour.originalPrice)}</p>
            )}
            <p className="text-white font-extrabold text-xl leading-tight">
              {formatPrice(tour.price)}
              <span className="text-slate-500 text-xs font-normal"> /person</span>
            </p>
          </div>
          <Link
            href={`/tours/${tour.id}`}
            className="flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-xl
              bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500
              text-white text-xs font-bold
              active:scale-95 transition-all duration-200
              shadow-lg shadow-blue-900/40"
          >
            View Details
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </Link>
        </div>
      </div>
    </article>
  );
}

// ── Tour Card Skeleton ───────────────────────────────────────────────────────
function TourCardSkeleton() {
  return (
    <div className="flex flex-col bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
      <div className="h-52 skeleton" />
      <div className="p-5 space-y-3">
        <div className="h-4 w-3/4 skeleton rounded-lg" />
        <div className="h-3 w-1/2 skeleton rounded-lg" />
        <div className="h-3 w-full skeleton rounded-lg" />
        <div className="h-3 w-5/6 skeleton rounded-lg" />
        <div className="flex gap-2 mt-2">
          <div className="h-5 w-16 skeleton rounded-full" />
          <div className="h-5 w-16 skeleton rounded-full" />
        </div>
        <div className="h-10 skeleton rounded-xl mt-4" />
      </div>
    </div>
  );
}

// ── Pagination ──────────────────────────────────────────────────────────────
function Pagination({
  current, total, onChange,
}: {
  current: number; total: number; onChange: (p: number) => void;
}) {
  if (total <= 1) return null;

  const pages: (number | "…")[] = [];
  if (total <= 7) {
    for (let i = 1; i <= total; i++) pages.push(i);
  } else {
    pages.push(1);
    if (current > 3)  pages.push("…");
    for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) pages.push(i);
    if (current < total - 2) pages.push("…");
    pages.push(total);
  }

  const btn = "w-9 h-9 rounded-xl text-sm font-medium flex items-center justify-center transition-all duration-150";

  return (
    <nav aria-label="Pagination" className="flex items-center gap-1.5">
      <button
        onClick={() => onChange(current - 1)}
        disabled={current === 1}
        className={`${btn} bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed`}
        aria-label="Previous page"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      {pages.map((p, i) =>
        p === "…" ? (
          <span key={`ellipsis-${i}`} className="w-9 h-9 flex items-center justify-center text-slate-600 text-sm">
            …
          </span>
        ) : (
          <button
            key={p}
            onClick={() => onChange(p as number)}
            className={`${btn} ${
              p === current
                ? "bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-lg shadow-blue-900/40"
                : "bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white"
            }`}
            aria-current={p === current ? "page" : undefined}
          >
            {p}
          </button>
        )
      )}

      <button
        onClick={() => onChange(current + 1)}
        disabled={current === total}
        className={`${btn} bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed`}
        aria-label="Next page"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </button>
    </nav>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────────────────────────

export default function ToursPage() {
  const [filters, setFilters]           = useState<FilterState>(INITIAL_FILTERS);
  const [sort, setSort]                 = useState<string>("recommended");
  const [page, setPage]                 = useState(1);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [isLoading, setIsLoading]       = useState(false);
  const [viewMode, setViewMode]         = useState<"grid" | "list">("grid");

  // Simulate async filter transition
  const triggerLoad = useCallback(() => {
    setIsLoading(true);
    setTimeout(() => setIsLoading(false), 400);
  }, []);

  const updateFilter = useCallback(<K extends keyof FilterState>(key: K, val: FilterState[K]) => {
    setFilters((f) => ({ ...f, [key]: val }));
    setPage(1);
    triggerLoad();
  }, [triggerLoad]);

  const resetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
    setPage(1);
    triggerLoad();
  }, [triggerLoad]);

  // Counts for filter labels
  const tourCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    DURATION_BUCKETS.forEach((b) => {
      counts[`dur_${b.id}`] = ALL_TOURS.filter((t) => t.duration >= b.min && t.duration <= b.max).length;
    });
    [3, 4, 5].forEach((r) => {
      counts[`rating_${r}`] = ALL_TOURS.filter((t) => t.rating >= r).length;
    });
    (["Easy", "Moderate", "Challenging"] as Difficulty[]).forEach((d) => {
      counts[`diff_${d}`] = ALL_TOURS.filter((t) => t.difficulty === d).length;
    });
    CONTINENTS.forEach((c) => {
      counts[`cont_${c}`] = ALL_TOURS.filter((t) => t.continent === c).length;
    });
    return counts;
  }, []);

  // Filter pipeline
  const filtered = useMemo(() => {
    let tours = [...ALL_TOURS];

    if (filters.search.trim()) {
      const q = filters.search.toLowerCase();
      tours = tours.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.subtitle.toLowerCase().includes(q) ||
          t.destination.toLowerCase().includes(q) ||
          t.country.toLowerCase().includes(q)
      );
    }

    if (filters.destination.trim()) {
      const q = filters.destination.toLowerCase();
      tours = tours.filter(
        (t) =>
          t.destination.toLowerCase().includes(q) ||
          t.country.toLowerCase().includes(q) ||
          t.continent.toLowerCase().includes(q)
      );
    }

    tours = tours.filter(
      (t) => t.price >= filters.priceMin && t.price <= filters.priceMax
    );

    if (filters.durations.length) {
      tours = tours.filter((t) =>
        filters.durations.some((bid) => {
          const b = DURATION_BUCKETS.find((x) => x.id === bid)!;
          return t.duration >= b.min && t.duration <= b.max;
        })
      );
    }

    if (filters.ratings.length) {
      const minRating = Math.min(...filters.ratings);
      tours = tours.filter((t) => t.rating >= minRating);
    }

    if (filters.difficulties.length) {
      tours = tours.filter((t) => filters.difficulties.includes(t.difficulty));
    }

    if (filters.continents.length) {
      tours = tours.filter((t) => filters.continents.includes(t.continent));
    }

    if (filters.includes.length) {
      tours = tours.filter((t) =>
        filters.includes.every((inc) => t.includes.includes(inc))
      );
    }

    // Sort
    switch (sort) {
      case "price_asc":     tours.sort((a, b) => a.price - b.price); break;
      case "price_desc":    tours.sort((a, b) => b.price - a.price); break;
      case "rating_desc":   tours.sort((a, b) => b.rating - a.rating); break;
      case "duration_asc":  tours.sort((a, b) => a.duration - b.duration); break;
      case "reviews_desc":  tours.sort((a, b) => b.reviewCount - a.reviewCount); break;
    }

    return tours;
  }, [filters, sort]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Scroll to top on page change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [page]);

  const handlePageChange = (p: number) => {
    setPage(p);
    triggerLoad();
  };

  const activeCount = activeFilterCount(filters);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">

      {/* ── Top nav bar ─────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 flex-shrink-0">
            <span className="text-xl">✈️</span>
            <span className="font-bold text-white hidden sm:block">
              Travel<span className="bg-gradient-to-r from-sky-400 to-blue-500 bg-clip-text text-transparent">AI</span>
            </span>
          </Link>

          {/* Global search */}
          <div className="flex-1 max-w-md relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search tours, destinations…"
              value={filters.search}
              onChange={(e) => updateFilter("search", e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-4 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500/30 transition-all"
            />
            {filters.search && (
              <button onClick={() => updateFilter("search", "")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>

          <nav className="flex items-center gap-2 text-sm text-slate-400">
            <Link href="/"      className="hover:text-white transition-colors px-2 hidden md:block">Home</Link>
            <Link href="/tours" className="text-sky-400 font-medium px-2">Tours</Link>
            <Link href="/hotels" className="hover:text-white transition-colors px-2 hidden md:block">Hotels</Link>
          </nav>
        </div>
      </header>

      {/* ── Page hero banner ────────────────────────────────────────── */}
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 to-slate-950 border-b border-slate-800 py-10">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "radial-gradient(rgba(148,163,184,0.4) 1px, transparent 1px)", backgroundSize: "28px 28px" }} />
        <div className="absolute top-0 right-1/4 w-72 h-72 rounded-full bg-sky-600/10 blur-3xl" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-sky-400 text-sm font-medium mb-2">
                <Link href="/" className="hover:text-sky-300 transition-colors">Home</Link>
                <span>/</span>
                <span className="text-white">Tours</span>
              </div>
              <h1 className="text-3xl md:text-4xl font-extrabold text-white">
                Explore All{" "}
                <span className="bg-gradient-to-r from-sky-400 to-blue-500 bg-clip-text text-transparent">
                  Tour Packages
                </span>
              </h1>
              <p className="mt-2 text-slate-400 text-sm">
                {ALL_TOURS.length} hand-curated tours across {CONTINENTS.length} regions
              </p>
            </div>
            {/* Quick-stats */}
            <div className="flex gap-4 text-center flex-shrink-0">
              {[
                { n: "800+", label: "Tours" },
                { n: "120+", label: "Countries" },
                { n: "50K+", label: "Travellers" },
              ].map((s) => (
                <div key={s.label} className="bg-slate-800/60 rounded-xl px-4 py-2.5 border border-slate-700">
                  <div className="text-lg font-bold text-white">{s.n}</div>
                  <div className="text-xs text-slate-400">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Body: sidebar + grid ────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">

          {/* ── DESKTOP SIDEBAR ──────────────────────────────────────── */}
          <div className="hidden lg:block w-64 xl:w-72 flex-shrink-0">
            <div className="sticky top-20 bg-slate-900 border border-slate-800 rounded-2xl p-6 max-h-[calc(100vh-6rem)] overflow-y-auto scrollbar-thin">
              <FilterSidebar
                filters={filters}
                onChange={updateFilter}
                onReset={resetFilters}
                tourCounts={tourCounts}
              />
            </div>
          </div>

          {/* ── MAIN CONTENT ─────────────────────────────────────────── */}
          <div className="flex-1 min-w-0">

            {/* Toolbar row */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div className="flex items-center gap-3">
                {/* Mobile filter trigger */}
                <button
                  onClick={() => setMobileFilterOpen(true)}
                  className="lg:hidden flex items-center gap-2 px-4 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm text-slate-300 hover:text-white hover:border-slate-600 transition-all"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z" />
                  </svg>
                  Filters
                  {activeCount > 0 && (
                    <span className="w-5 h-5 rounded-full bg-sky-500 text-white text-xs flex items-center justify-center font-bold">
                      {activeCount}
                    </span>
                  )}
                </button>

                {/* Result count */}
                <p className="text-slate-400 text-sm">
                  <span className="text-white font-semibold">{filtered.length}</span>{" "}
                  {filtered.length === 1 ? "tour" : "tours"} found
                </p>
              </div>

              <div className="flex items-center gap-2">
                {/* View toggle */}
                <div className="flex items-center bg-slate-800 rounded-xl p-0.5 border border-slate-700">
                  {(["grid", "list"] as const).map((v) => (
                    <button
                      key={v}
                      onClick={() => setViewMode(v)}
                      className={`p-2 rounded-lg transition-all ${viewMode === v ? "bg-slate-700 text-white" : "text-slate-500 hover:text-white"}`}
                      aria-label={`${v} view`}
                    >
                      {v === "grid" ? (
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 16 16">
                          <path d="M1 2.5A1.5 1.5 0 012.5 1h3A1.5 1.5 0 017 2.5v3A1.5 1.5 0 015.5 7h-3A1.5 1.5 0 011 5.5v-3zm8 0A1.5 1.5 0 0110.5 1h3A1.5 1.5 0 0115 2.5v3A1.5 1.5 0 0113.5 7h-3A1.5 1.5 0 019 5.5v-3zm-8 8A1.5 1.5 0 012.5 9h3A1.5 1.5 0 017 10.5v3A1.5 1.5 0 015.5 15h-3A1.5 1.5 0 011 13.5v-3zm8 0A1.5 1.5 0 0110.5 9h3a1.5 1.5 0 011.5 1.5v3a1.5 1.5 0 01-1.5 1.5h-3A1.5 1.5 0 019 13.5v-3z" />
                        </svg>
                      ) : (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                        </svg>
                      )}
                    </button>
                  ))}
                </div>

                {/* Sort dropdown */}
                <div className="relative">
                  <select
                    value={sort}
                    onChange={(e) => { setSort(e.target.value); setPage(1); triggerLoad(); }}
                    className="appearance-none bg-slate-800 border border-slate-700 rounded-xl pl-3 pr-8 py-2 text-sm text-white outline-none focus:border-sky-500 cursor-pointer hover:border-slate-600 transition-colors"
                  >
                    {SORT_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                  <svg className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500 pointer-events-none" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Active filter chips */}
            {activeCount > 0 && (
              <div className="flex flex-wrap gap-2 mb-5">
                {filters.destination && (
                  <FilterChip label={`📍 ${filters.destination}`} onRemove={() => updateFilter("destination", "")} />
                )}
                {(filters.priceMin > PRICE_MIN_ABSOLUTE || filters.priceMax < PRICE_MAX_ABSOLUTE) && (
                  <FilterChip
                    label={`💰 ${formatPrice(filters.priceMin)} – ${formatPrice(filters.priceMax)}`}
                    onRemove={() => { updateFilter("priceMin", PRICE_MIN_ABSOLUTE); updateFilter("priceMax", PRICE_MAX_ABSOLUTE); }}
                  />
                )}
                {filters.durations.map((d) => (
                  <FilterChip
                    key={d}
                    label={`⏱ ${DURATION_BUCKETS.find((b) => b.id === d)?.label}`}
                    onRemove={() => updateFilter("durations", filters.durations.filter((x) => x !== d))}
                  />
                ))}
                {filters.ratings.map((r) => (
                  <FilterChip key={r} label={`★ ${r}+`} onRemove={() => updateFilter("ratings", filters.ratings.filter((x) => x !== r))} />
                ))}
                {filters.difficulties.map((d) => (
                  <FilterChip key={d} label={d} onRemove={() => updateFilter("difficulties", filters.difficulties.filter((x) => x !== d))} />
                ))}
                {filters.continents.map((c) => (
                  <FilterChip key={c} label={`🌍 ${c}`} onRemove={() => updateFilter("continents", filters.continents.filter((x) => x !== c))} />
                ))}
                {filters.includes.map((inc) => (
                  <FilterChip key={inc} label={`✓ ${inc}`} onRemove={() => updateFilter("includes", filters.includes.filter((x) => x !== inc))} />
                ))}
                <button onClick={resetFilters} className="text-xs text-rose-400 hover:text-rose-300 font-medium px-1">
                  Clear all
                </button>
              </div>
            )}

            {/* Grid / List */}
            {isLoading ? (
              <div className={`grid gap-6 ${viewMode === "grid" ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3" : "grid-cols-1"}`}>
                {Array.from({ length: PAGE_SIZE }).map((_, i) => <TourCardSkeleton key={i} />)}
              </div>
            ) : filtered.length === 0 ? (
              <EmptyState onReset={resetFilters} />
            ) : (
              <div className={`grid gap-6 ${viewMode === "grid" ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3" : "grid-cols-1"}`}>
                {paginated.map((tour) => (
                  <TourCard key={tour.id} tour={tour} />
                ))}
              </div>
            )}

            {/* Pagination + summary */}
            {!isLoading && filtered.length > 0 && (
              <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4">
                <p className="text-slate-500 text-sm">
                  Showing{" "}
                  <span className="text-white font-medium">{(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)}</span>
                  {" "}of{" "}
                  <span className="text-white font-medium">{filtered.length}</span> tours
                </p>
                <Pagination current={page} total={totalPages} onChange={handlePageChange} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── MOBILE FILTER DRAWER ──────────────────────────────────────── */}
      {mobileFilterOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40"
            onClick={() => setMobileFilterOpen(false)}
          />
          {/* Drawer */}
          <div className="fixed bottom-0 left-0 right-0 z-50 bg-slate-900 rounded-t-3xl border-t border-slate-800 max-h-[85vh] flex flex-col animate-fade-up">
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-10 h-1 bg-slate-700 rounded-full" />
            </div>
            {/* Drawer header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800">
              <h2 className="font-bold text-white">Filters</h2>
              <button onClick={() => setMobileFilterOpen(false)} className="text-slate-400 hover:text-white p-1">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            {/* Scrollable content */}
            <div className="flex-1 overflow-y-auto px-5 py-4">
              <FilterSidebar
                filters={filters}
                onChange={updateFilter}
                onReset={resetFilters}
                tourCounts={tourCounts}
              />
            </div>
            {/* Apply button */}
            <div className="px-5 py-4 border-t border-slate-800">
              <button
                onClick={() => setMobileFilterOpen(false)}
                className="w-full py-3 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500
                  text-white font-bold rounded-xl transition-all duration-200 active:scale-95"
              >
                Show {filtered.length} {filtered.length === 1 ? "Tour" : "Tours"}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Micro-components
// ─────────────────────────────────────────────────────────────────────────────

function FilterChip({ label, onRemove }: { label?: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-300 text-xs font-medium">
      {label}
      <button onClick={onRemove} className="hover:text-white transition-colors" aria-label="Remove filter">
        <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </span>
  );
}

function EmptyState({ onReset }: { onReset: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center gap-5">
      <span className="text-6xl">🗺️</span>
      <div>
        <h3 className="text-xl font-bold text-white mb-2">No tours match your filters</h3>
        <p className="text-slate-400 text-sm max-w-xs mx-auto">
          Try adjusting your budget, duration, or destination filters to find more results.
        </p>
      </div>
      <button
        onClick={onReset}
        className="px-6 py-2.5 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500
          text-white font-semibold rounded-xl transition-all duration-200 active:scale-95"
      >
        Clear All Filters
      </button>
    </div>
  );
}
