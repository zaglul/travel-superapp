"use client";

import { useState } from "react";

// ─────────────────────────────────────────────────────────────────────────────
// Data
// ─────────────────────────────────────────────────────────────────────────────

const TOURS = [
  {
    id: 1,
    title: "European Highlights",
    subtitle: "Paris · Rome · Barcelona",
    price: 2499,
    rating: 4.9,
    reviews: 312,
    duration: "10 Days",
    badge: "Best Seller",
    badgeColor: "bg-amber-400 text-amber-900",
    gradient: "from-blue-600 to-indigo-800",
    emoji: "🗼",
  },
  {
    id: 2,
    title: "South-East Asia Explorer",
    subtitle: "Bangkok · Bali · Singapore",
    price: 1899,
    rating: 4.8,
    reviews: 218,
    duration: "14 Days",
    badge: "Featured",
    badgeColor: "bg-emerald-400 text-emerald-900",
    gradient: "from-teal-500 to-cyan-700",
    emoji: "🌴",
  },
  {
    id: 3,
    title: "Moroccan Desert Journey",
    subtitle: "Marrakech · Sahara · Fez",
    price: 1399,
    rating: 4.7,
    reviews: 175,
    duration: "8 Days",
    badge: "New",
    badgeColor: "bg-rose-400 text-rose-900",
    gradient: "from-orange-500 to-rose-700",
    emoji: "🐪",
  },
  {
    id: 4,
    title: "Japan Cherry Blossom",
    subtitle: "Tokyo · Kyoto · Osaka",
    price: 3199,
    rating: 5.0,
    reviews: 489,
    duration: "12 Days",
    badge: "Top Rated",
    badgeColor: "bg-pink-400 text-pink-900",
    gradient: "from-pink-500 to-purple-700",
    emoji: "🌸",
  },
  {
    id: 5,
    title: "Patagonia Adventure",
    subtitle: "Torres del Paine · El Calafate",
    price: 2899,
    rating: 4.9,
    reviews: 143,
    duration: "11 Days",
    badge: "Adventure",
    badgeColor: "bg-sky-400 text-sky-900",
    gradient: "from-sky-600 to-blue-900",
    emoji: "🏔️",
  },
  {
    id: 6,
    title: "Egyptian Wonders",
    subtitle: "Cairo · Luxor · Aswan",
    price: 1699,
    rating: 4.8,
    reviews: 261,
    duration: "9 Days",
    badge: "Cultural",
    badgeColor: "bg-yellow-400 text-yellow-900",
    gradient: "from-yellow-500 to-amber-700",
    emoji: "🏛️",
  },
];

const CATEGORIES = [
  {
    label: "Beaches",
    count: "234 Tours",
    emoji: "🏖️",
    gradient: "from-cyan-400 to-blue-600",
    glow: "shadow-cyan-500/30",
  },
  {
    label: "Mountains",
    count: "189 Tours",
    emoji: "⛰️",
    gradient: "from-slate-500 to-slate-800",
    glow: "shadow-slate-500/30",
  },
  {
    label: "Historic Sites",
    count: "312 Tours",
    emoji: "🏛️",
    gradient: "from-amber-500 to-orange-700",
    glow: "shadow-amber-500/30",
  },
  {
    label: "Wildlife Safari",
    count: "96 Tours",
    emoji: "🦁",
    gradient: "from-green-500 to-emerald-800",
    glow: "shadow-green-500/30",
  },
  {
    label: "City Breaks",
    count: "421 Tours",
    emoji: "🌆",
    gradient: "from-violet-500 to-purple-800",
    glow: "shadow-violet-500/30",
  },
  {
    label: "Cruises",
    count: "78 Tours",
    emoji: "🚢",
    gradient: "from-sky-400 to-indigo-700",
    glow: "shadow-sky-500/30",
  },
  {
    label: "Desert Treks",
    count: "57 Tours",
    emoji: "🌵",
    gradient: "from-rose-400 to-red-700",
    glow: "shadow-rose-500/30",
  },
  {
    label: "Winter Sports",
    count: "143 Tours",
    emoji: "⛷️",
    gradient: "from-blue-300 to-blue-700",
    glow: "shadow-blue-400/30",
  },
];

const STATS = [
  { value: "50K+", label: "Happy Travellers" },
  { value: "120+", label: "Countries Covered" },
  { value: "800+", label: "Tour Packages" },
  { value: "4.9★", label: "Average Rating" },
];

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────

function StarRating({ rating }: { rating: number }) {
  return (
    <span className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <svg
          key={s}
          className={`w-3.5 h-3.5 ${s <= Math.round(rating) ? "text-amber-400" : "text-slate-600"}`}
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </span>
  );
}

function TourCard({ tour, index }: { tour: (typeof TOURS)[0]; index: number }) {
  const [hovered, setHovered] = useState(false);
  const delays = ["delay-100", "delay-200", "delay-300", "delay-400", "delay-500", ""];

  return (
    <article
      className={`animate-fade-up ${delays[index % delays.length]} group relative flex flex-col rounded-2xl overflow-hidden
        bg-slate-900 border border-slate-800 hover:border-slate-600
        shadow-xl hover:shadow-2xl hover:-translate-y-2
        transition-all duration-500 cursor-pointer`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Image / Gradient placeholder */}
      <div className={`relative h-52 bg-gradient-to-br ${tour.gradient} overflow-hidden flex-shrink-0`}>
        {/* Decorative blobs */}
        <div className="absolute -top-8 -right-8 w-36 h-36 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-6 -left-6 w-28 h-28 rounded-full bg-black/20 blur-xl" />

        {/* Emoji centrepiece */}
        <div
          className={`absolute inset-0 flex items-center justify-center text-7xl
            transition-transform duration-700 ${hovered ? "scale-110" : "scale-100"}`}
        >
          {tour.emoji}
        </div>

        {/* Badge */}
        <span className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-bold ${tour.badgeColor}`}>
          {tour.badge}
        </span>

        {/* Duration pill */}
        <span className="absolute top-3 right-3 px-2.5 py-1 bg-black/50 backdrop-blur-sm text-white text-xs rounded-full font-medium">
          ⏱ {tour.duration}
        </span>

        {/* Shine overlay on hover */}
        <div
          className={`absolute inset-0 bg-card-shine transition-opacity duration-500
            ${hovered ? "opacity-100" : "opacity-0"}`}
        />
      </div>

      {/* Body */}
      <div className="flex flex-col flex-1 p-5 gap-3">
        <div>
          <h3 className="text-white font-bold text-lg leading-snug group-hover:text-sky-300 transition-colors duration-300">
            {tour.title}
          </h3>
          <p className="text-slate-400 text-sm mt-0.5">{tour.subtitle}</p>
        </div>

        {/* Rating row */}
        <div className="flex items-center gap-2">
          <StarRating rating={tour.rating} />
          <span className="text-amber-400 text-sm font-semibold">{tour.rating}</span>
          <span className="text-slate-500 text-xs">({tour.reviews} reviews)</span>
        </div>

        {/* Price + CTA */}
        <div className="flex items-center justify-between mt-auto pt-3 border-t border-slate-800">
          <div>
            <span className="text-slate-500 text-xs">From</span>
            <p className="text-white font-bold text-xl">
              ${tour.price.toLocaleString()}
              <span className="text-slate-400 text-sm font-normal"> /person</span>
            </p>
          </div>
          <button
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600
              text-white text-sm font-semibold
              hover:from-sky-400 hover:to-blue-500
              active:scale-95
              transition-all duration-200 shadow-lg shadow-blue-900/40"
          >
            View Details
          </button>
        </div>
      </div>
    </article>
  );
}

function CategoryCard({ cat, index }: { cat: (typeof CATEGORIES)[0]; index: number }) {
  const delays = ["delay-100", "delay-200", "delay-300", "delay-400", "delay-500", "", "delay-100", "delay-200"];
  return (
    <button
      className={`animate-fade-up ${delays[index]} group relative overflow-hidden rounded-2xl
        h-36 flex flex-col items-center justify-center gap-2
        bg-gradient-to-br ${cat.gradient}
        shadow-lg ${cat.glow} hover:shadow-2xl
        hover:-translate-y-1 hover:scale-105
        active:scale-100
        transition-all duration-300 border border-white/10`}
    >
      {/* Blob */}
      <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-white/10 blur-xl group-hover:scale-150 transition-transform duration-700" />
      <div className="absolute -bottom-4 -left-4 w-16 h-16 rounded-full bg-black/20 blur-lg" />

      <span className="text-4xl relative z-10 group-hover:scale-110 transition-transform duration-300">
        {cat.emoji}
      </span>
      <span className="text-white font-bold text-base relative z-10">{cat.label}</span>
      <span className="text-white/70 text-xs relative z-10">{cat.count}</span>
    </button>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────────────────────────

export default function HomePage() {
  const [destination, setDestination] = useState("");
  const [checkIn, setCheckIn]         = useState("");
  const [checkOut, setCheckOut]       = useState("");
  const [guests, setGuests]           = useState(2);
  const [email, setEmail]             = useState("");
  const [subscribed, setSubscribed]   = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    alert(`Searching: ${destination || "All Destinations"} · ${checkIn || "Any Date"} – ${checkOut || "Any Date"} · ${guests} guests`);
  };

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) setSubscribed(true);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 overflow-x-hidden">

      {/* ═══════════════════════════════════════════════════════════════
          NAVIGATION
      ═══════════════════════════════════════════════════════════════ */}
      <header className="fixed top-0 inset-x-0 z-50 bg-slate-950/80 backdrop-blur-xl border-b border-slate-800/60">
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">

          {/* Logo */}
          <a href="#" className="flex items-center gap-2 flex-shrink-0">
            <span className="text-2xl">✈️</span>
            <span className="font-bold text-lg text-white tracking-tight">
              Travel<span className="text-gradient">AI</span>
            </span>
          </a>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400">
            {["Flights", "Hotels", "Tours", "Deals"].map((item) => (
              <a key={item} href="#" className="hover:text-white transition-colors duration-200">
                {item}
              </a>
            ))}
          </div>

          {/* Auth CTA */}
          <div className="hidden md:flex items-center gap-3">
            <button className="text-sm text-slate-400 hover:text-white transition-colors px-3 py-1.5">
              Sign In
            </button>
            <button className="text-sm bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500
              text-white font-semibold px-4 py-1.5 rounded-full transition-all duration-200 shadow-lg shadow-blue-900/40">
              Get Started
            </button>
          </div>

          {/* Mobile menu toggle */}
          <button
            className="md:hidden text-slate-400 hover:text-white p-2"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle menu"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              {mobileMenuOpen
                ? <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                : <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />}
            </svg>
          </button>
        </nav>

        {/* Mobile menu drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-slate-900 border-t border-slate-800 px-4 py-4 flex flex-col gap-3 text-sm">
            {["Flights", "Hotels", "Tours", "Deals", "Sign In"].map((item) => (
              <a key={item} href="#" className="text-slate-300 hover:text-white py-1">
                {item}
              </a>
            ))}
            <button className="mt-2 bg-gradient-to-r from-sky-500 to-blue-600 text-white font-semibold py-2 rounded-xl">
              Get Started
            </button>
          </div>
        )}
      </header>


      {/* ═══════════════════════════════════════════════════════════════
          HERO SECTION
      ═══════════════════════════════════════════════════════════════ */}
      <section className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden pt-16">

        {/* Background layers */}
        <div className="absolute inset-0 bg-hero-gradient" />

        {/* Animated orbs */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-blue-600/20 blur-3xl animate-pulse-slow" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-purple-600/20 blur-3xl animate-pulse-slow" style={{ animationDelay: "2s" }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-sky-500/5 blur-3xl" />

        {/* Grid dot pattern overlay */}
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: "radial-gradient(rgba(148,163,184,0.3) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />

        {/* Floating badges */}
        <div className="absolute top-32 left-8 md:left-20 animate-float hidden sm:flex items-center gap-2 glass rounded-full px-4 py-2 text-sm text-white/80">
          <span>🏆</span> <span>#1 Travel App 2024</span>
        </div>
        <div className="absolute top-48 right-8 md:right-24 animate-float hidden sm:flex items-center gap-2 glass rounded-full px-4 py-2 text-sm text-white/80" style={{ animationDelay: "1.5s" }}>
          <span>⭐</span> <span>4.9 / 5 Rating</span>
        </div>
        <div className="absolute bottom-48 left-8 md:left-16 animate-float hidden sm:flex items-center gap-2 glass rounded-full px-4 py-2 text-sm text-white/80" style={{ animationDelay: "3s" }}>
          <span>🗺️</span> <span>120+ Countries</span>
        </div>

        {/* Hero content */}
        <div className="relative z-10 max-w-5xl mx-auto px-4 text-center flex flex-col items-center gap-6">

          {/* Eyebrow pill */}
          <div className="animate-fade-up inline-flex items-center gap-2 glass rounded-full px-5 py-2 text-sm text-sky-300 font-medium border border-sky-500/30">
            <span className="w-2 h-2 rounded-full bg-sky-400 animate-ping inline-flex" />
            AI-Powered Travel Planning
          </div>

          {/* Headline */}
          <h1 className="animate-fade-up delay-100 text-5xl sm:text-6xl md:text-7xl font-extrabold text-white leading-[1.05] tracking-tight">
            Discover the World
            <br />
            <span className="text-gradient">Your Way</span>
          </h1>

          {/* Subheading */}
          <p className="animate-fade-up delay-200 max-w-2xl text-slate-300 text-lg md:text-xl leading-relaxed">
            AI-curated tours, real-time flight search, and handpicked hotels —
            all in one place. Your perfect trip is just a search away.
          </p>

          {/* ── Search Bar ──────────────────────────────────────────── */}
          <form
            onSubmit={handleSearch}
            className="animate-fade-up delay-300 w-full max-w-4xl mt-4"
          >
            <div className="glass rounded-2xl p-2 shadow-2xl shadow-black/40">

              {/* Mobile: stacked; Desktop: horizontal row */}
              <div className="flex flex-col md:flex-row gap-2">

                {/* Destination */}
                <div className="flex-1 min-w-0 flex items-center gap-3 bg-slate-800/70 hover:bg-slate-800 rounded-xl px-4 py-3 transition-colors duration-200 focus-within:ring-2 focus-within:ring-sky-500/50">
                  <svg className="w-5 h-5 text-sky-400 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <div className="flex flex-col min-w-0">
                    <label className="text-slate-400 text-[11px] font-semibold uppercase tracking-wide">Destination</label>
                    <input
                      type="text"
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      placeholder="Where are you going?"
                      className="bg-transparent text-white placeholder-slate-500 text-sm outline-none w-full"
                    />
                  </div>
                </div>

                {/* Vertical divider — desktop only */}
                <div className="hidden md:block w-px bg-slate-700 self-stretch my-1" />

                {/* Check-in */}
                <div className="flex items-center gap-3 bg-slate-800/70 hover:bg-slate-800 rounded-xl px-4 py-3 transition-colors duration-200 focus-within:ring-2 focus-within:ring-sky-500/50">
                  <svg className="w-5 h-5 text-sky-400 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <div className="flex flex-col">
                    <label className="text-slate-400 text-[11px] font-semibold uppercase tracking-wide">Check In</label>
                    <input
                      type="date"
                      value={checkIn}
                      onChange={(e) => setCheckIn(e.target.value)}
                      className="bg-transparent text-white text-sm outline-none [color-scheme:dark]"
                    />
                  </div>
                </div>

                <div className="hidden md:block w-px bg-slate-700 self-stretch my-1" />

                {/* Check-out */}
                <div className="flex items-center gap-3 bg-slate-800/70 hover:bg-slate-800 rounded-xl px-4 py-3 transition-colors duration-200 focus-within:ring-2 focus-within:ring-sky-500/50">
                  <svg className="w-5 h-5 text-sky-400 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <div className="flex flex-col">
                    <label className="text-slate-400 text-[11px] font-semibold uppercase tracking-wide">Check Out</label>
                    <input
                      type="date"
                      value={checkOut}
                      onChange={(e) => setCheckOut(e.target.value)}
                      className="bg-transparent text-white text-sm outline-none [color-scheme:dark]"
                    />
                  </div>
                </div>

                <div className="hidden md:block w-px bg-slate-700 self-stretch my-1" />

                {/* Guests */}
                <div className="flex items-center gap-3 bg-slate-800/70 hover:bg-slate-800 rounded-xl px-4 py-3 transition-colors duration-200">
                  <svg className="w-5 h-5 text-sky-400 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <div className="flex flex-col">
                    <label className="text-slate-400 text-[11px] font-semibold uppercase tracking-wide">Guests</label>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setGuests((g) => Math.max(1, g - 1))}
                        className="w-5 h-5 rounded-full bg-slate-700 text-white text-sm flex items-center justify-center hover:bg-slate-600 transition-colors"
                      >−</button>
                      <span className="text-white text-sm font-medium w-4 text-center">{guests}</span>
                      <button
                        type="button"
                        onClick={() => setGuests((g) => Math.min(20, g + 1))}
                        className="w-5 h-5 rounded-full bg-slate-700 text-white text-sm flex items-center justify-center hover:bg-slate-600 transition-colors"
                      >+</button>
                    </div>
                  </div>
                </div>

                {/* Search button */}
                <button
                  type="submit"
                  className="flex-shrink-0 flex items-center justify-center gap-2
                    bg-gradient-to-r from-sky-500 to-blue-600
                    hover:from-sky-400 hover:to-blue-500
                    active:scale-95
                    text-white font-bold px-6 py-3 rounded-xl
                    transition-all duration-200 shadow-xl shadow-blue-900/50"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <span>Search</span>
                </button>
              </div>

              {/* Popular searches */}
              <div className="flex flex-wrap gap-2 mt-3 px-2 pb-1">
                <span className="text-slate-500 text-xs">Popular:</span>
                {["Bali", "Paris", "Tokyo", "New York", "Maldives"].map((place) => (
                  <button
                    key={place}
                    type="button"
                    onClick={() => setDestination(place)}
                    className="text-xs text-sky-400 hover:text-sky-300 hover:underline transition-colors"
                  >
                    {place}
                  </button>
                ))}
              </div>
            </div>
          </form>

          {/* Trust bar */}
          <div className="animate-fade-up delay-400 flex flex-wrap items-center justify-center gap-6 mt-2 text-slate-400 text-sm">
            {["✅ Free cancellation", "🔒 Secure payments", "🤖 AI trip planning", "📞 24/7 support"].map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 text-slate-500 text-xs animate-bounce">
          <span>Scroll</span>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </section>


      {/* ═══════════════════════════════════════════════════════════════
          STATS BAR
      ═══════════════════════════════════════════════════════════════ */}
      <section className="relative z-10 bg-gradient-to-r from-sky-600 to-blue-700 py-10">
        <div className="max-w-5xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center text-white">
            {STATS.map((stat) => (
              <div key={stat.label} className="flex flex-col gap-1">
                <span className="text-4xl font-extrabold tracking-tight">{stat.value}</span>
                <span className="text-sky-100 text-sm">{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* ═══════════════════════════════════════════════════════════════
          FEATURED TOURS SECTION
      ═══════════════════════════════════════════════════════════════ */}
      <section id="tours" className="py-24 bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          {/* Section header */}
          <div className="text-center mb-14">
            <p className="text-sky-400 text-sm font-semibold uppercase tracking-widest mb-3">
              Curated For You
            </p>
            <h2 className="text-4xl md:text-5xl font-extrabold text-white">
              Featured Tour{" "}
              <span className="text-gradient">Packages</span>
            </h2>
            <p className="mt-4 text-slate-400 max-w-xl mx-auto">
              Handpicked experiences across the globe — from budget-friendly
              escapes to premium luxury expeditions.
            </p>
          </div>

          {/* Filter pills */}
          <div className="flex flex-wrap justify-center gap-3 mb-10">
            {["All", "Asia", "Europe", "Americas", "Africa", "Middle East"].map((f, i) => (
              <button
                key={f}
                className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-all duration-200
                  ${i === 0
                    ? "bg-sky-500 border-sky-500 text-white"
                    : "bg-transparent border-slate-700 text-slate-400 hover:border-slate-500 hover:text-white"}`}
              >
                {f}
              </button>
            ))}
          </div>

          {/* Cards grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {TOURS.map((tour, i) => (
              <TourCard key={tour.id} tour={tour} index={i} />
            ))}
          </div>

          {/* CTA */}
          <div className="text-center mt-14">
            <button className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full border border-slate-700
              text-slate-300 hover:text-white hover:border-slate-500
              font-semibold transition-all duration-200 hover:bg-slate-800">
              View All Tours
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </button>
          </div>
        </div>
      </section>


      {/* ═══════════════════════════════════════════════════════════════
          AI PLANNING BANNER
      ═══════════════════════════════════════════════════════════════ */}
      <section className="relative overflow-hidden py-20 bg-gradient-to-br from-slate-900 to-slate-950 border-y border-slate-800">
        <div className="absolute inset-0 opacity-30"
          style={{
            backgroundImage: "radial-gradient(rgba(56,189,248,0.3) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-blue-700/10 blur-3xl" />

        <div className="relative z-10 max-w-4xl mx-auto px-4 flex flex-col md:flex-row items-center gap-10">
          <div className="flex-1 text-center md:text-left">
            <span className="text-sky-400 text-sm font-semibold uppercase tracking-widest">Powered by AI</span>
            <h2 className="mt-3 text-3xl md:text-4xl font-extrabold text-white leading-snug">
              Let AI Build Your{" "}
              <span className="text-gradient">Dream Itinerary</span>
            </h2>
            <p className="mt-4 text-slate-400 leading-relaxed">
              Describe your ideal trip in plain English. Our AI chatbot
              analyses thousands of options and builds a personalised
              day-by-day plan — in seconds.
            </p>
            <div className="mt-6 flex flex-wrap gap-3 justify-center md:justify-start">
              <button className="px-6 py-3 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500
                text-white font-bold rounded-xl shadow-lg shadow-blue-900/40 transition-all duration-200 active:scale-95">
                Try AI Planner →
              </button>
              <button className="px-6 py-3 border border-slate-700 text-slate-300 hover:text-white hover:border-slate-500
                rounded-xl font-semibold transition-all duration-200 hover:bg-slate-800">
                See a Demo
              </button>
            </div>
          </div>

          {/* Chat mockup */}
          <div className="flex-shrink-0 w-full md:w-80 glass rounded-2xl p-5 shadow-2xl text-sm space-y-3">
            {[
              { role: "user",      text: "Plan a 7-day trip to Japan in April under $3,000." },
              { role: "assistant", text: "Great choice! Here's your optimised itinerary: Tokyo (3 days) → Kyoto (2 days) → Osaka (2 days)…" },
              { role: "user",      text: "Add a day trip to Nara for the deer park." },
              { role: "assistant", text: "Added! I've inserted Nara between Kyoto Day 2 and Osaka. Total revised budget: $2,840. 🦌" },
            ].map((msg, i) => (
              <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed
                    ${msg.role === "user"
                      ? "bg-sky-600 text-white rounded-br-sm"
                      : "bg-slate-700/80 text-slate-200 rounded-bl-sm"}`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            <div className="flex items-center gap-2 bg-slate-800 rounded-xl px-3 py-2 mt-1">
              <input
                readOnly
                placeholder="Ask about your next trip…"
                className="flex-1 bg-transparent text-slate-500 text-xs outline-none placeholder-slate-600"
              />
              <span className="text-sky-500">↑</span>
            </div>
          </div>
        </div>
      </section>


      {/* ═══════════════════════════════════════════════════════════════
          CATEGORIES / DESTINATIONS SECTION
      ═══════════════════════════════════════════════════════════════ */}
      <section id="categories" className="py-24 bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          {/* Header */}
          <div className="text-center mb-14">
            <p className="text-sky-400 text-sm font-semibold uppercase tracking-widest mb-3">
              Browse by Type
            </p>
            <h2 className="text-4xl md:text-5xl font-extrabold text-white">
              Explore{" "}
              <span className="text-gradient">Destinations</span>
            </h2>
            <p className="mt-4 text-slate-400 max-w-xl mx-auto">
              Whatever adventure calls to you — pick a category and discover
              hundreds of perfectly matched tours.
            </p>
          </div>

          {/* Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {CATEGORIES.map((cat, i) => (
              <CategoryCard key={cat.label} cat={cat} index={i} />
            ))}
          </div>
        </div>
      </section>


      {/* ═══════════════════════════════════════════════════════════════
          TESTIMONIALS
      ═══════════════════════════════════════════════════════════════ */}
      <section className="py-24 bg-slate-900/50 border-y border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          <div className="text-center mb-14">
            <p className="text-sky-400 text-sm font-semibold uppercase tracking-widest mb-3">Testimonials</p>
            <h2 className="text-4xl md:text-5xl font-extrabold text-white">
              What Travellers{" "}
              <span className="text-gradient">Are Saying</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                name: "Sarah M.", location: "New York, USA", avatar: "👩‍💼",
                text: "The AI itinerary builder saved me hours of research. My Japan trip was absolutely flawless — every detail was thought of!",
                tour: "Japan Cherry Blossom Tour",
                rating: 5,
              },
              {
                name: "James K.", location: "London, UK", avatar: "👨‍🎨",
                text: "Booked the European Highlights tour last minute. The whole process from payment to boarding was seamless. 10/10 would recommend.",
                tour: "European Highlights Tour",
                rating: 5,
              },
              {
                name: "Priya N.", location: "Mumbai, India", avatar: "👩‍💻",
                text: "Incredible platform. The chatbot helped me find a hidden-gem Moroccan riad not in any guidebook. Magical experience.",
                tour: "Moroccan Desert Journey",
                rating: 5,
              },
            ].map((t) => (
              <div key={t.name} className="glass rounded-2xl p-6 flex flex-col gap-4 hover:-translate-y-1 transition-transform duration-300">
                {/* Stars */}
                <StarRating rating={t.rating} />

                {/* Quote */}
                <p className="text-slate-300 text-sm leading-relaxed flex-1">"{t.text}"</p>

                {/* Badge */}
                <span className="text-xs text-sky-400 font-medium">✈ {t.tour}</span>

                {/* Author */}
                <div className="flex items-center gap-3 pt-2 border-t border-slate-700">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-500 to-blue-700 flex items-center justify-center text-xl">
                    {t.avatar}
                  </div>
                  <div>
                    <p className="text-white font-semibold text-sm">{t.name}</p>
                    <p className="text-slate-500 text-xs">{t.location}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* ═══════════════════════════════════════════════════════════════
          NEWSLETTER / CTA
      ═══════════════════════════════════════════════════════════════ */}
      <section className="relative py-24 overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-800 via-indigo-800 to-purple-900" />
        <div className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: "radial-gradient(rgba(255,255,255,0.4) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] rounded-full bg-sky-500/10 blur-3xl" />

        <div className="relative z-10 max-w-3xl mx-auto px-4 text-center flex flex-col items-center gap-6">
          <span className="text-6xl animate-float">🌍</span>

          <h2 className="text-4xl md:text-5xl font-extrabold text-white leading-tight">
            Get Exclusive Deals &
            <br />
            <span className="text-yellow-300">Travel Inspiration</span>
          </h2>

          <p className="text-blue-100 text-lg max-w-xl">
            Join 50,000+ travellers who receive weekly curated deals,
            insider tips, and early access to new tour packages.
          </p>

          {!subscribed ? (
            <form onSubmit={handleSubscribe} className="w-full max-w-md flex gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                className="flex-1 bg-white/15 backdrop-blur-sm border border-white/30
                  text-white placeholder-blue-200 rounded-xl px-4 py-3 text-sm outline-none
                  focus:ring-2 focus:ring-white/40 transition-all duration-200"
              />
              <button
                type="submit"
                className="flex-shrink-0 bg-white text-blue-700 font-bold px-5 py-3 rounded-xl
                  hover:bg-blue-50 active:scale-95 transition-all duration-200 shadow-xl"
              >
                Subscribe
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-3 bg-white/20 backdrop-blur-sm border border-white/30 rounded-xl px-6 py-4 text-white">
              <span className="text-2xl">🎉</span>
              <p className="font-semibold">You're in! Check your inbox for a welcome gift.</p>
            </div>
          )}

          <p className="text-blue-300 text-xs">
            No spam, ever. Unsubscribe anytime. ·{" "}
            <a href="#" className="underline hover:text-white">Privacy Policy</a>
          </p>

          {/* Trust logos placeholder */}
          <div className="flex flex-wrap items-center justify-center gap-6 mt-2 opacity-50">
            {["TripAdvisor", "Booking.com", "Lonely Planet", "Forbes"].map((b) => (
              <span key={b} className="text-white text-sm font-bold tracking-wide">{b}</span>
            ))}
          </div>
        </div>
      </section>


      {/* ═══════════════════════════════════════════════════════════════
          FOOTER
      ═══════════════════════════════════════════════════════════════ */}
      <footer className="bg-slate-950 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-10">

          {/* Top grid */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-10 mb-12">

            {/* Brand column */}
            <div className="col-span-2">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-2xl">✈️</span>
                <span className="font-bold text-xl text-white">
                  Travel<span className="text-gradient">AI</span>
                </span>
              </div>
              <p className="text-slate-400 text-sm leading-relaxed max-w-xs">
                The world's smartest travel planning platform. Powered by AI,
                built for explorers.
              </p>
              {/* Social icons */}
              <div className="flex gap-4 mt-5">
                {[
                  { label: "Twitter",   path: "M23 3a10.9 10.9 0 01-3.14 1.53 4.48 4.48 0 00-7.86 3v1A10.66 10.66 0 013 4s-4 9 5 13a11.64 11.64 0 01-7 2c9 5 20 0 20-11.5a4.5 4.5 0 00-.08-.83A7.72 7.72 0 0023 3z" },
                  { label: "Instagram", path: "M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37zm1.5-4.87h.01M6.5 6.5h11A2.5 2.5 0 0120 9v6a2.5 2.5 0 01-2.5 2.5h-11A2.5 2.5 0 014 15V9a2.5 2.5 0 012.5-2.5z" },
                  { label: "Facebook",  path: "M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z" },
                ].map((s) => (
                  <a
                    key={s.label}
                    href="#"
                    aria-label={s.label}
                    className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-400 hover:text-white transition-all duration-200"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d={s.path} />
                    </svg>
                  </a>
                ))}
              </div>
            </div>

            {/* Link columns */}
            {[
              {
                heading: "Company",
                links: ["About Us", "Careers", "Press", "Blog", "Contact"],
              },
              {
                heading: "Services",
                links: ["Flight Search", "Hotel Booking", "Tour Packages", "AI Planner", "Travel Insurance"],
              },
              {
                heading: "Support",
                links: ["Help Centre", "FAQs", "Cancellation Policy", "Terms of Service", "Privacy Policy"],
              },
            ].map((col) => (
              <div key={col.heading}>
                <h4 className="text-white font-semibold text-sm mb-4 uppercase tracking-widest">
                  {col.heading}
                </h4>
                <ul className="space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link}>
                      <a href="#" className="text-slate-400 hover:text-white text-sm transition-colors duration-200">
                        {link}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* App badges */}
          <div className="flex flex-wrap items-center gap-4 pb-10 border-b border-slate-800">
            <span className="text-slate-500 text-sm">Also available on:</span>
            {["App Store", "Google Play"].map((store) => (
              <button
                key={store}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700
                  text-white text-sm font-medium border border-slate-700 transition-all duration-200"
              >
                <span>{store === "App Store" ? "🍎" : "▶"}</span>
                {store}
              </button>
            ))}
          </div>

          {/* Bottom bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-8 text-slate-500 text-xs">
            <p>© {new Date().getFullYear()} TravelAI SuperApp. All rights reserved.</p>
            <div className="flex items-center gap-4">
              <span>🔒 SSL Secured</span>
              <span>💳 PCI Compliant</span>
              <span>🛡️ GDPR Ready</span>
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}
