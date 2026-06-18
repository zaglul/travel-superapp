"use client";

import {
  Calendar,
  ChevronDown,
  MapPin,
  Minus,
  Plus,
  Search,
  Sliders,
  Sparkles,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface Destination {
  city: string;
  country: string;
  emoji: string;
  tag: string;
  tagColor: string;
}

interface GuestCounts {
  adults: number;
  children: number;
  rooms: number;
}

interface PriceRange {
  min: number;
  max: number;
}

interface DateRange {
  checkIn: Date | null;
  checkOut: Date | null;
}

interface SearchPayload {
  destination: string;
  checkIn: string | null;
  checkOut: string | null;
  guests: GuestCounts;
  priceRange: PriceRange;
  aiPrompt: string | null;
}

interface AIPrompt {
  label: string;
  destination: string;
  priceMax: number;
  tag: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Static data
// ─────────────────────────────────────────────────────────────────────────────

const POPULAR_DESTINATIONS: Destination[] = [
  { city: "Paris",         country: "France",       emoji: "🗼", tag: "Romance",   tagColor: "bg-rose-500/15 text-rose-400"    },
  { city: "Bali",          country: "Indonesia",    emoji: "🌴", tag: "Beach",     tagColor: "bg-teal-500/15 text-teal-400"    },
  { city: "Tokyo",         country: "Japan",        emoji: "🌸", tag: "Culture",   tagColor: "bg-pink-500/15 text-pink-400"    },
  { city: "Cox's Bazar",   country: "Bangladesh",   emoji: "🏖️", tag: "Beach",    tagColor: "bg-sky-500/15 text-sky-400"      },
  { city: "Santorini",     country: "Greece",       emoji: "🏛️", tag: "Scenic",   tagColor: "bg-indigo-500/15 text-indigo-400"},
  { city: "Dubai",         country: "UAE",          emoji: "🏙️", tag: "Luxury",   tagColor: "bg-amber-500/15 text-amber-400"  },
  { city: "Reykjavík",     country: "Iceland",      emoji: "🌌", tag: "Adventure", tagColor: "bg-violet-500/15 text-violet-400"},
  { city: "Marrakech",     country: "Morocco",      emoji: "🕌", tag: "Culture",   tagColor: "bg-orange-500/15 text-orange-400"},
  { city: "New York",      country: "USA",          emoji: "🗽", tag: "City",      tagColor: "bg-slate-500/15 text-slate-400"  },
  { city: "Machu Picchu",  country: "Peru",         emoji: "🏔️", tag: "Trek",     tagColor: "bg-green-500/15 text-green-400"  },
  { city: "Maldives",      country: "Maldives",     emoji: "🐠", tag: "Resort",    tagColor: "bg-cyan-500/15 text-cyan-400"    },
  { city: "Serengeti",     country: "Tanzania",     emoji: "🦁", tag: "Safari",    tagColor: "bg-yellow-500/15 text-yellow-400"},
];

const AI_PROMPTS: AIPrompt[] = [
  { label: "🌴 Adventure on a budget",    destination: "Bali",        priceMax: 800,  tag: "Under $800" },
  { label: "🏔️ Honeymoon in mountains",  destination: "Santorini",   priceMax: 3000, tag: "Romantic"   },
  { label: "🕌 Historic cultural tour",   destination: "Marrakech",   priceMax: 1500, tag: "Cultural"   },
];

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const DAYS   = ["Su","Mo","Tu","We","Th","Fr","Sa"];

const MAX_PRICE = 5000;
const MIN_PRICE = 0;

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function fmtDate(d: Date): string {
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

function fmtShort(d: Date): string {
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function inRange(d: Date, start: Date | null, end: Date | null): boolean {
  if (!start || !end) return false;
  const t = d.getTime();
  return t > start.getTime() && t < end.getTime();
}

function startOfMonth(y: number, m: number): Date {
  return new Date(y, m, 1);
}

function daysInMonth(y: number, m: number): number {
  return new Date(y, m + 1, 0).getDate();
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

// ─────────────────────────────────────────────────────────────────────────────
// Custom hook: close on outside click
// ─────────────────────────────────────────────────────────────────────────────

function useClickOutside<T extends HTMLElement>(cb: () => void) {
  const ref = useRef<T>(null);
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) cb();
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [cb]);
  return ref;
}

// ─────────────────────────────────────────────────────────────────────────────
// Mini Calendar
// ─────────────────────────────────────────────────────────────────────────────

function MiniCalendar({
  value,
  selectingEnd,
  checkIn,
  checkOut,
  onSelect,
}: {
  value: DateRange;
  selectingEnd: boolean;
  checkIn: Date | null;
  checkOut: Date | null;
  onSelect: (d: Date) => void;
}) {
  const today = useMemo(() => { const d = new Date(); d.setHours(0,0,0,0); return d; }, []);
  const [cursor, setCursor] = useState({ y: today.getFullYear(), m: today.getMonth() });

  const firstDay = startOfMonth(cursor.y, cursor.m).getDay();
  const totalDays = daysInMonth(cursor.y, cursor.m);

  const prevMonth = () =>
    setCursor((c) => c.m === 0 ? { y: c.y - 1, m: 11 } : { y: c.y, m: c.m - 1 });
  const nextMonth = () =>
    setCursor((c) => c.m === 11 ? { y: c.y + 1, m: 0 } : { y: c.y, m: c.m + 1 });

  const cells = useMemo(() => {
    const arr: (Date | null)[] = Array(firstDay).fill(null);
    for (let d = 1; d <= totalDays; d++) {
      arr.push(new Date(cursor.y, cursor.m, d));
    }
    // pad to 6 rows × 7
    while (arr.length % 7 !== 0) arr.push(null);
    return arr;
  }, [cursor, firstDay, totalDays]);

  return (
    <div className="w-72 select-none">
      {/* Month nav */}
      <div className="flex items-center justify-between mb-4">
        <button onClick={prevMonth}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-700 transition-colors">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <span className="text-white font-bold text-sm">
          {MONTHS[cursor.m]} {cursor.y}
        </span>
        <button onClick={nextMonth}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-700 transition-colors">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 mb-1">
        {DAYS.map((d) => (
          <span key={d} className="text-center text-[10px] font-bold text-slate-600 uppercase py-1">{d}</span>
        ))}
      </div>

      {/* Cells */}
      <div className="grid grid-cols-7 gap-y-0.5">
        {cells.map((d, i) => {
          if (!d) return <span key={`e-${i}`} />;

          const isPast     = d < today;
          const isToday    = sameDay(d, today);
          const isStart    = checkIn  && sameDay(d, checkIn);
          const isEnd      = checkOut && sameDay(d, checkOut);
          const isBetween  = inRange(d, checkIn, checkOut);
          const isSelected = isStart || isEnd;

          return (
            <button
              key={d.toISOString()}
              disabled={isPast}
              onClick={() => onSelect(d)}
              className={[
                "relative h-8 text-xs font-medium transition-all duration-100 rounded-full",
                isPast    ? "text-slate-700 cursor-not-allowed"            : "cursor-pointer",
                isSelected
                  ? "bg-sky-500 text-white shadow-lg shadow-sky-900/40 z-10"
                  : isBetween
                  ? "bg-sky-500/15 text-sky-300 rounded-none"
                  : isPast
                  ? ""
                  : "text-slate-300 hover:bg-slate-700 hover:text-white",
                isToday && !isSelected ? "ring-1 ring-sky-500/50 text-sky-400" : "",
                isStart  && checkOut ? "rounded-l-full rounded-r-none" : "",
                isEnd    && checkIn  ? "rounded-r-full rounded-l-none" : "",
              ].join(" ")}
            >
              {d.getDate()}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-3 pt-3 border-t border-slate-800 flex items-center gap-3 text-[10px] text-slate-600">
        <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-sky-500 inline-block" /> Selected</span>
        <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-sky-500/20 inline-block" /> Range</span>
        <span className="flex items-center gap-1 ml-auto">
          {selectingEnd ? "Pick check-out ↓" : "Pick check-in ↑"}
        </span>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Dual-thumb price slider
// ─────────────────────────────────────────────────────────────────────────────

function PriceSlider({
  range,
  onChange,
}: {
  range: PriceRange;
  onChange: (r: PriceRange) => void;
}) {
  const trackRef  = useRef<HTMLDivElement>(null);
  const dragging  = useRef<"min"|"max"|null>(null);

  const pct = useCallback((v: number) => ((v - MIN_PRICE) / (MAX_PRICE - MIN_PRICE)) * 100, []);

  const getVal = useCallback((clientX: number): number => {
    if (!trackRef.current) return 0;
    const { left, width } = trackRef.current.getBoundingClientRect();
    const raw = clamp((clientX - left) / width, 0, 1);
    return Math.round(raw * (MAX_PRICE - MIN_PRICE) / 100) * 100 + MIN_PRICE;
  }, []);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (!dragging.current) return;
      const v = getVal(e.clientX);
      if (dragging.current === "min") onChange({ min: clamp(v, MIN_PRICE, range.max - 100), max: range.max });
      else                             onChange({ min: range.min, max: clamp(v, range.min + 100, MAX_PRICE) });
    };
    const up = () => { dragging.current = null; };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup",   up);
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
  }, [range, getVal, onChange]);

  const minPct = pct(range.min);
  const maxPct = pct(range.max);

  return (
    <div className="space-y-3">
      {/* Min/max inputs */}
      <div className="flex items-center gap-3">
        {(["min","max"] as const).map((k) => (
          <div key={k} className="flex-1">
            <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
              {k === "min" ? "Min" : "Max"}
            </label>
            <div className="relative">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 text-xs">$</span>
              <input
                type="number"
                value={range[k]}
                min={k === "min" ? MIN_PRICE : range.min + 100}
                max={k === "max" ? MAX_PRICE : range.max - 100}
                step={100}
                onChange={(e) => {
                  const v = clamp(Number(e.target.value), MIN_PRICE, MAX_PRICE);
                  if (k === "min") onChange({ min: Math.min(v, range.max - 100), max: range.max });
                  else             onChange({ min: range.min, max: Math.max(v, range.min + 100) });
                }}
                className="w-full bg-slate-800 border border-slate-700 focus:border-sky-500 rounded-xl pl-6 pr-2 py-2 text-sm text-white outline-none tabular-nums transition-colors"
              />
            </div>
          </div>
        ))}
      </div>

      {/* Track */}
      <div ref={trackRef} className="relative h-2 bg-slate-800 rounded-full mx-1 select-none cursor-pointer">
        {/* Filled range */}
        <div
          className="absolute top-0 h-full bg-gradient-to-r from-sky-500 to-blue-500 rounded-full"
          style={{ left: `${minPct}%`, right: `${100 - maxPct}%` }}
        />
        {/* Thumbs */}
        {(["min","max"] as const).map((k) => (
          <button
            key={k}
            onPointerDown={(e) => { e.preventDefault(); dragging.current = k; (e.target as HTMLElement).setPointerCapture(e.pointerId); }}
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-white border-2 border-sky-500 shadow-lg shadow-sky-900/40 cursor-grab active:cursor-grabbing transition-transform hover:scale-110 active:scale-95 z-10"
            style={{ left: `${k === "min" ? minPct : maxPct}%` }}
          />
        ))}
      </div>

      <p className="text-center text-xs text-slate-500 tabular-nums">
        Budget range: <span className="text-white font-bold">${range.min.toLocaleString()} — ${range.max.toLocaleString()}</span>
      </p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Counter
// ─────────────────────────────────────────────────────────────────────────────

function Counter({
  label,
  sublabel,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  sublabel: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center justify-between py-2.5">
      <div>
        <p className="text-white text-sm font-semibold">{label}</p>
        <p className="text-slate-500 text-xs">{sublabel}</p>
      </div>
      <div className="flex items-center gap-3">
        <button
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          className="w-8 h-8 rounded-full border border-slate-600 flex items-center justify-center text-slate-300 hover:border-sky-500 hover:text-sky-400 disabled:opacity-30 disabled:cursor-not-allowed transition-all active:scale-90"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <span className="text-white font-bold text-sm w-4 text-center tabular-nums">{value}</span>
        <button
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          className="w-8 h-8 rounded-full border border-slate-600 flex items-center justify-center text-slate-300 hover:border-sky-500 hover:text-sky-400 disabled:opacity-30 disabled:cursor-not-allowed transition-all active:scale-90"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────────────────────

export default function MainSearchEngine() {
  // ── State ──────────────────────────────────────────────────────────────────
  const [destination, setDestination] = useState("");
  const [dates, setDates]             = useState<DateRange>({ checkIn: null, checkOut: null });
  const [selectingEnd, setSelectingEnd] = useState(false);
  const [guests, setGuests]           = useState<GuestCounts>({ adults: 2, children: 0, rooms: 1 });
  const [priceRange, setPriceRange]   = useState<PriceRange>({ min: 0, max: 2500 });
  const [activeAIPrompt, setActiveAIPrompt] = useState<string | null>(null);

  // ── Dropdown visibility ────────────────────────────────────────────────────
  const [destOpen,    setDestOpen]    = useState(false);
  const [calOpen,     setCalOpen]     = useState(false);
  const [guestsOpen,  setGuestsOpen]  = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // ── Refs for outside-click ─────────────────────────────────────────────────
  const destRef    = useClickOutside<HTMLDivElement>(useCallback(() => setDestOpen(false),    []));
  const calRef     = useClickOutside<HTMLDivElement>(useCallback(() => { setCalOpen(false); setSelectingEnd(false); }, []));
  const guestsRef  = useClickOutside<HTMLDivElement>(useCallback(() => setGuestsOpen(false), []));
  const filtersRef = useClickOutside<HTMLDivElement>(useCallback(() => setFiltersOpen(false), []));

  // ── Derived ────────────────────────────────────────────────────────────────
  const filteredDestinations = useMemo(() => {
    if (!destination.trim()) return POPULAR_DESTINATIONS;
    const q = destination.toLowerCase();
    return POPULAR_DESTINATIONS.filter(
      (d) => d.city.toLowerCase().includes(q) || d.country.toLowerCase().includes(q)
    );
  }, [destination]);

  const guestLabel = useMemo(() => {
    const parts: string[] = [];
    if (guests.adults   > 0) parts.push(`${guests.adults} Adult${guests.adults > 1 ? "s" : ""}`);
    if (guests.children > 0) parts.push(`${guests.children} Child${guests.children > 1 ? "ren" : ""}`);
    if (guests.rooms    > 1) parts.push(`${guests.rooms} Rooms`);
    return parts.join(", ") || "Add guests";
  }, [guests]);

  const dateLabel = useMemo(() => {
    if (dates.checkIn && dates.checkOut) return `${fmtShort(dates.checkIn)} — ${fmtShort(dates.checkOut)}`;
    if (dates.checkIn) return `${fmtDate(dates.checkIn)} →`;
    return "Check-in — Check-out";
  }, [dates]);

  const hasFilters = priceRange.min > MIN_PRICE || priceRange.max < MAX_PRICE;

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleDateSelect = useCallback((d: Date) => {
    if (!selectingEnd || !dates.checkIn || d <= dates.checkIn) {
      setDates({ checkIn: d, checkOut: null });
      setSelectingEnd(true);
    } else {
      setDates((prev) => ({ ...prev, checkOut: d }));
      setSelectingEnd(false);
      setTimeout(() => setCalOpen(false), 300);
    }
  }, [selectingEnd, dates.checkIn]);

  const selectDestination = useCallback((dest: Destination) => {
    setDestination(`${dest.city}, ${dest.country}`);
    setDestOpen(false);
  }, []);

  const applyAIPrompt = useCallback((prompt: AIPrompt) => {
    setDestination(prompt.destination + ", ...");
    setPriceRange((p) => ({ ...p, max: prompt.priceMax }));
    setActiveAIPrompt(prompt.label);
    setFiltersOpen(true);
  }, []);

  const clearDestination = useCallback(() => {
    setDestination("");
    setActiveAIPrompt(null);
  }, []);

  const handleSearch = useCallback(() => {
    const payload: SearchPayload = {
      destination,
      checkIn:    dates.checkIn  ? dates.checkIn.toISOString().split("T")[0]  : null,
      checkOut:   dates.checkOut ? dates.checkOut.toISOString().split("T")[0] : null,
      guests,
      priceRange,
      aiPrompt:   activeAIPrompt,
    };
    console.log("[TravelAI] Search payload →", JSON.stringify(payload, null, 2));
    // TODO: POST to /api/search or router.push(`/search?${new URLSearchParams({...})}`)
  }, [destination, dates, guests, priceRange, activeAIPrompt]);

  // ─────────────────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="w-full max-w-5xl mx-auto">

      {/* ── Heading ──────────────────────────────────────────────────────── */}
      <div className="text-center mb-8 space-y-3">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-indigo-500/10 border border-indigo-500/20 rounded-full text-indigo-400 text-xs font-semibold tracking-wide">
          <Sparkles className="w-3.5 h-3.5" />
          AI-Powered Travel Search
        </div>
        <h1 className="text-white font-extrabold text-4xl sm:text-5xl leading-tight tracking-tight">
          Where to next?
        </h1>
        <p className="text-slate-400 text-base max-w-xl mx-auto">
          Search tours, hotels, and flights — or let our AI find the perfect trip for you.
        </p>
      </div>

      {/* ── Main search pill / card ────────────────────────────────────── */}
      <div className="relative">

        {/*
          Desktop: horizontal pill — flex-row, rounded-2xl, single-row
          Mobile:  vertical card  — flex-col, rounded-3xl, stacked
        */}
        <div className="bg-slate-900/90 backdrop-blur-xl border border-slate-700/60 rounded-3xl shadow-2xl shadow-black/40 overflow-visible">

          {/* ── Top row: search fields ───────────────────────────────────── */}
          <div className="flex flex-col lg:flex-row lg:items-stretch divide-y lg:divide-y-0 lg:divide-x divide-slate-800">

            {/* ── 1. Destination ─────────────────────────────────────────── */}
            <div ref={destRef} className="relative flex-[2] min-w-0">
              <button
                className="w-full h-full px-5 py-4 flex items-center gap-3 text-left hover:bg-white/3 transition-colors rounded-t-3xl lg:rounded-l-3xl lg:rounded-tr-none focus-within:bg-white/3 group"
                onClick={() => { setDestOpen(true); setCalOpen(false); setGuestsOpen(false); }}
                type="button"
              >
                <div className="w-9 h-9 rounded-xl bg-sky-500/10 flex items-center justify-center flex-shrink-0 group-hover:bg-sky-500/20 transition-colors">
                  <MapPin className="w-4.5 h-4.5 text-sky-400" strokeWidth={2.5} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-0.5">Destination</p>
                  <input
                    value={destination}
                    onChange={(e) => { setDestination(e.target.value); setDestOpen(true); setActiveAIPrompt(null); }}
                    onFocus={() => setDestOpen(true)}
                    placeholder="Where are you going?"
                    className="w-full bg-transparent text-white placeholder-slate-500 text-sm font-semibold outline-none truncate cursor-text"
                  />
                </div>
                {destination && (
                  <button onClick={(e) => { e.stopPropagation(); clearDestination(); }}
                    className="p-1 rounded-full hover:bg-slate-700 text-slate-500 hover:text-white transition-colors flex-shrink-0">
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </button>

              {/* Destination dropdown */}
              {destOpen && (
                <div className="absolute top-full left-0 right-0 lg:left-0 z-50 mt-2 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl shadow-black/50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150 min-w-[320px]">
                  <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                      {destination.trim() ? "Search results" : "Popular Destinations"}
                    </p>
                    {filteredDestinations.length > 0 && (
                      <span className="text-[10px] text-slate-700">{filteredDestinations.length} places</span>
                    )}
                  </div>

                  {filteredDestinations.length === 0 ? (
                    <div className="px-4 py-8 text-center text-slate-600 text-sm">No destinations found</div>
                  ) : (
                    <ul className="py-1.5 max-h-72 overflow-y-auto">
                      {filteredDestinations.map((dest) => (
                        <li key={dest.city}>
                          <button
                            onClick={() => selectDestination(dest)}
                            className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-800 transition-colors text-left group"
                          >
                            <span className="text-2xl flex-shrink-0 leading-none">{dest.emoji}</span>
                            <div className="flex-1 min-w-0">
                              <p className="text-white text-sm font-semibold group-hover:text-sky-300 transition-colors">{dest.city}</p>
                              <p className="text-slate-500 text-xs">{dest.country}</p>
                            </div>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold flex-shrink-0 ${dest.tagColor}`}>
                              {dest.tag}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* ── 2. Date picker ─────────────────────────────────────────── */}
            <div ref={calRef} className="relative flex-[2] min-w-0">
              <button
                onClick={() => { setCalOpen((o) => !o); setDestOpen(false); setGuestsOpen(false); }}
                className="w-full h-full px-5 py-4 flex items-center gap-3 text-left hover:bg-white/3 transition-colors group"
                type="button"
              >
                <div className="w-9 h-9 rounded-xl bg-violet-500/10 flex items-center justify-center flex-shrink-0 group-hover:bg-violet-500/20 transition-colors">
                  <Calendar className="w-4.5 h-4.5 text-violet-400" strokeWidth={2.5} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-0.5">
                    {selectingEnd && calOpen ? "Select Check-out" : "Travel Dates"}
                  </p>
                  <p className={`text-sm font-semibold truncate ${dates.checkIn ? "text-white" : "text-slate-500"}`}>
                    {dateLabel}
                  </p>
                </div>
                {(dates.checkIn || dates.checkOut) && (
                  <button onClick={(e) => { e.stopPropagation(); setDates({ checkIn: null, checkOut: null }); setSelectingEnd(false); }}
                    className="p-1 rounded-full hover:bg-slate-700 text-slate-500 hover:text-white transition-colors flex-shrink-0">
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </button>

              {/* Calendar dropdown */}
              {calOpen && (
                <div className="absolute top-full left-1/2 -translate-x-1/2 lg:left-0 lg:translate-x-0 z-50 mt-2 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl shadow-black/50 p-5 animate-in fade-in slide-in-from-top-2 duration-150 w-[310px]">
                  {/* Selected range display */}
                  <div className="flex items-center gap-2 mb-4 p-3 bg-slate-800/60 rounded-xl border border-slate-700">
                    <div className="flex-1 text-center">
                      <p className="text-[9px] font-bold text-slate-600 uppercase tracking-widest mb-0.5">Check-in</p>
                      <p className={`text-sm font-bold ${dates.checkIn ? "text-sky-400" : "text-slate-600"}`}>
                        {dates.checkIn ? fmtShort(dates.checkIn) : "—"}
                      </p>
                    </div>
                    <div className="text-slate-700">→</div>
                    <div className="flex-1 text-center">
                      <p className="text-[9px] font-bold text-slate-600 uppercase tracking-widest mb-0.5">Check-out</p>
                      <p className={`text-sm font-bold ${dates.checkOut ? "text-violet-400" : "text-slate-600"}`}>
                        {dates.checkOut ? fmtShort(dates.checkOut) : "—"}
                      </p>
                    </div>
                    {dates.checkIn && dates.checkOut && (
                      <div className="text-center pl-2 border-l border-slate-700">
                        <p className="text-[9px] font-bold text-slate-600 uppercase tracking-widest mb-0.5">Nights</p>
                        <p className="text-sm font-bold text-emerald-400">
                          {Math.round((dates.checkOut.getTime() - dates.checkIn.getTime()) / 86400000)}
                        </p>
                      </div>
                    )}
                  </div>
                  <MiniCalendar
                    value={dates}
                    selectingEnd={selectingEnd}
                    checkIn={dates.checkIn}
                    checkOut={dates.checkOut}
                    onSelect={handleDateSelect}
                  />
                </div>
              )}
            </div>

            {/* ── 3. Guest selector ──────────────────────────────────────── */}
            <div ref={guestsRef} className="relative flex-[1.5] min-w-0">
              <button
                onClick={() => { setGuestsOpen((o) => !o); setDestOpen(false); setCalOpen(false); }}
                className="w-full h-full px-5 py-4 flex items-center gap-3 text-left hover:bg-white/3 transition-colors group"
                type="button"
              >
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 flex items-center justify-center flex-shrink-0 group-hover:bg-emerald-500/20 transition-colors">
                  <Users className="w-4.5 h-4.5 text-emerald-400" strokeWidth={2.5} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-0.5">Guests</p>
                  <p className="text-sm font-semibold text-white truncate">{guestLabel}</p>
                </div>
                <ChevronDown className={`w-4 h-4 text-slate-500 flex-shrink-0 transition-transform duration-200 ${guestsOpen ? "rotate-180" : ""}`} />
              </button>

              {/* Guest dropdown */}
              {guestsOpen && (
                <div className="absolute top-full right-0 lg:left-0 lg:right-auto z-50 mt-2 w-72 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl shadow-black/50 p-4 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="divide-y divide-slate-800">
                    <Counter label="Adults"   sublabel="Age 13+"  value={guests.adults}   min={1} max={12} onChange={(v) => setGuests((g) => ({ ...g, adults: v }))} />
                    <Counter label="Children" sublabel="Age 2–12" value={guests.children} min={0} max={8}  onChange={(v) => setGuests((g) => ({ ...g, children: v }))} />
                    <Counter label="Rooms"    sublabel="Bedrooms"  value={guests.rooms}    min={1} max={6}  onChange={(v) => setGuests((g) => ({ ...g, rooms: v }))} />
                  </div>
                  <button
                    onClick={() => setGuestsOpen(false)}
                    className="mt-3 w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl text-sm transition-colors"
                  >
                    Done
                  </button>
                </div>
              )}
            </div>

            {/* ── Search button ───────────────────────────────────────────── */}
            <div className="flex items-stretch p-3 flex-shrink-0">
              <button
                onClick={handleSearch}
                className="w-full lg:w-auto flex items-center justify-center gap-2.5 px-7 py-3 bg-gradient-to-br from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-bold rounded-2xl text-sm shadow-lg shadow-blue-900/40 transition-all duration-200 active:scale-95 hover:shadow-blue-900/60 hover:shadow-xl"
              >
                <Search className="w-4.5 h-4.5" strokeWidth={2.5} />
                <span>Search</span>
              </button>
            </div>
          </div>

          {/* ── Bottom bar: filters + AI button ─────────────────────────── */}
          <div className="px-5 py-3 border-t border-slate-800 flex flex-wrap items-center gap-3">

            {/* Advanced filters toggle */}
            <div ref={filtersRef} className="relative">
              <button
                onClick={() => setFiltersOpen((o) => !o)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all duration-200
                  ${filtersOpen || hasFilters
                    ? "border-sky-500/50 bg-sky-500/10 text-sky-400"
                    : "border-slate-700 bg-slate-800/60 text-slate-400 hover:border-slate-600 hover:text-slate-200 hover:bg-slate-800"}`}
              >
                <Sliders className="w-3.5 h-3.5" />
                Advanced Filters
                {hasFilters && (
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
                )}
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${filtersOpen ? "rotate-180" : ""}`} />
              </button>

              {/* Filter panel */}
              {filtersOpen && (
                <div className="absolute top-full left-0 z-50 mt-2 w-80 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl shadow-black/50 p-5 animate-in fade-in slide-in-from-top-2 duration-150">
                  <h3 className="text-white font-bold text-sm mb-4">Budget Range</h3>
                  <PriceSlider range={priceRange} onChange={setPriceRange} />

                  <div className="mt-5 pt-4 border-t border-slate-800">
                    <h3 className="text-white font-bold text-sm mb-3">Trip Type</h3>
                    <div className="flex flex-wrap gap-2">
                      {["Tour Package","Hotel Only","Flight + Hotel","All Inclusive"].map((t) => (
                        <button key={t}
                          className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-400 text-xs font-medium hover:border-sky-500/50 hover:text-sky-400 hover:bg-sky-500/5 transition-all">
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={() => { setPriceRange({ min: MIN_PRICE, max: MAX_PRICE }); }}
                    className="mt-4 w-full py-2 text-slate-500 hover:text-slate-300 text-xs transition-colors"
                  >
                    Reset filters
                  </button>
                </div>
              )}
            </div>

            {/* Divider */}
            <span className="hidden sm:block w-px h-5 bg-slate-800" />

            {/* AI Suggestion button */}
            <button className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-500/15 to-purple-500/15 border border-indigo-500/30 text-indigo-300 hover:from-indigo-500/25 hover:to-purple-500/25 hover:border-indigo-400/50 hover:text-indigo-200 transition-all duration-200 text-xs font-semibold group">
              <Sparkles className="w-3.5 h-3.5 group-hover:animate-pulse" />
              Ask AI for Suggestions
            </button>

            {/* Active AI prompt badge */}
            {activeAIPrompt && (
              <span className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-500/10 border border-indigo-500/30 rounded-xl text-indigo-300 text-xs font-semibold">
                <Sparkles className="w-3 h-3" />
                {activeAIPrompt}
                <button onClick={() => setActiveAIPrompt(null)} className="hover:text-white transition-colors ml-0.5">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {/* Active filter summary */}
            {hasFilters && !activeAIPrompt && (
              <span className="text-slate-500 text-xs tabular-nums">
                Budget: ${priceRange.min.toLocaleString()}–${priceRange.max.toLocaleString()}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ── AI Prompt pills ───────────────────────────────────────────────── */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <span className="text-slate-600 text-xs font-medium flex-shrink-0">✨ Try:</span>
        {AI_PROMPTS.map((prompt) => {
          const isActive = activeAIPrompt === prompt.label;
          return (
            <button
              key={prompt.label}
              onClick={() => {
                if (isActive) {
                  setActiveAIPrompt(null);
                  setDestination("");
                  setPriceRange({ min: MIN_PRICE, max: MAX_PRICE });
                } else {
                  applyAIPrompt(prompt);
                }
              }}
              className={[
                "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium border transition-all duration-200 hover:scale-105 active:scale-95 shadow-sm",
                isActive
                  ? "bg-gradient-to-r from-indigo-500/30 to-purple-500/30 border-indigo-400/60 text-indigo-200 shadow-indigo-900/30"
                  : "bg-slate-900/80 border-slate-700 text-slate-400 hover:border-slate-500 hover:text-white hover:bg-slate-800 hover:shadow-md",
              ].join(" ")}
            >
              <span>{prompt.label}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${isActive ? "bg-indigo-500/20 text-indigo-300" : "bg-slate-800 text-slate-600"}`}>
                {prompt.tag}
              </span>
            </button>
          );
        })}
      </div>

      {/* ── Trending strip ────────────────────────────────────────────────── */}
      <div className="mt-8 flex items-center gap-3 overflow-x-auto pb-1 scrollbar-hide">
        <span className="text-slate-600 text-[10px] font-bold uppercase tracking-widest flex-shrink-0">Trending →</span>
        {POPULAR_DESTINATIONS.slice(0, 8).map((d) => (
          <button
            key={d.city}
            onClick={() => selectDestination(d)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 border border-slate-800 hover:border-slate-600 rounded-full text-slate-400 hover:text-white text-xs font-medium transition-all flex-shrink-0 hover:scale-105 active:scale-95"
          >
            <span className="text-base leading-none">{d.emoji}</span>
            <span>{d.city}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
