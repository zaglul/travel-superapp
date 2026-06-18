"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type Difficulty = "Easy" | "Moderate" | "Challenging";

interface ItineraryDay {
  day: number;
  title: string;
  location: string;
  description: string;
  meals: string[];            // e.g. ["Breakfast", "Dinner"]
  accommodation: string;
  activities: string[];
  distance?: string;
  elevation?: string;
  highlights: string[];
}

interface IncludeItem {
  label: string;
  included: boolean;
  note?: string;
}

interface Review {
  id: number;
  author: string;
  avatar: string;
  country: string;
  date: string;
  rating: number;
  title: string;
  body: string;
  helpful: number;
  tourMonth: string;
  verified: boolean;
  categories: Record<string, number>; // sub-ratings
}

interface GalleryImage {
  id: number;
  emoji: string;
  label: string;
  gradient: string;
}

interface FAQ {
  question: string;
  answer: string;
}

interface TourDetail {
  id: number;
  title: string;
  subtitle: string;
  tagline: string;
  description: string;
  longDescription: string;
  destination: string;
  country: string;
  continent: string;
  coordinates: string;
  price: number;
  originalPrice?: number;
  currency: string;
  duration: number;
  groupSize: { min: number; max: number };
  languages: string[];
  difficulty: Difficulty;
  physicalRating: number;    // 1-5
  minAge: number;
  rating: number;
  reviewCount: number;
  ratingBreakdown: Record<string, number>; // star → count
  categoryRatings: Record<string, number>; // category → avg
  badge?: string;
  badgeColor: string;
  gradient: string;
  accentColor: string;
  emoji: string;
  departureCity: string;
  returnCity: string;
  departureDates: string[];
  gallery: GalleryImage[];
  itinerary: ItineraryDay[];
  includes: IncludeItem[];
  reviews: Review[];
  faqs: FAQ[];
  highlights: string[];
  importantInfo: string[];
  cancellationPolicy: string;
  availableSlots: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Mock data catalogue  (keyed by string id)
// ─────────────────────────────────────────────────────────────────────────────

const TOUR_DATA: Record<string, TourDetail> = {
  "1": {
    id: 1,
    title: "European Highlights",
    subtitle: "Paris · Rome · Barcelona",
    tagline: "Three iconic capitals. Ten unforgettable days.",
    description: "An iconic 10-day sweep across Europe's most storied capitals. Marvel at the Eiffel Tower, toss a coin in the Trevi Fountain, and sip sangria on Las Ramblas.",
    longDescription: "Begin your journey in the City of Light, where croissants and café crème set the tone for three days of Haussmannian boulevards, world-class museums, and the glittering Seine at dusk. A high-speed rail whisks you south to Rome, where millennia of history layer the cobblestones — from the Colosseum's thundering arches to the hushed majesty of the Sistine Chapel. The final leg carries you to Barcelona, Gaudí's living canvas, where modernisme meets Mediterranean sunshine, and the night never ends.",
    destination: "Paris", country: "Multi-country", continent: "Europe",
    coordinates: "48.8566°N, 2.3522°E",
    price: 2499, originalPrice: 2899, currency: "USD",
    duration: 10, groupSize: { min: 2, max: 14 },
    languages: ["English", "Spanish", "French"],
    difficulty: "Easy", physicalRating: 2, minAge: 12,
    rating: 4.9, reviewCount: 312,
    ratingBreakdown: { "5": 248, "4": 51, "3": 9, "2": 3, "1": 1 },
    categoryRatings: { "Guide Quality": 4.9, "Value for Money": 4.7, "Accommodation": 4.8, "Activities": 5.0, "Transport": 4.6 },
    badge: "Best Seller", badgeColor: "bg-amber-400 text-amber-900",
    gradient: "from-blue-600 via-indigo-700 to-purple-800",
    accentColor: "sky",
    emoji: "🗼",
    departureCity: "Paris (CDG)", returnCity: "Barcelona (BCN)",
    departureDates: ["2025-04-05", "2025-05-10", "2025-06-07", "2025-09-13", "2025-10-04"],
    gallery: [
      { id: 1, emoji: "🗼", label: "Eiffel Tower, Paris", gradient: "from-blue-600 to-indigo-800" },
      { id: 2, emoji: "🏛️", label: "Colosseum, Rome", gradient: "from-amber-500 to-orange-700" },
      { id: 3, emoji: "⛪", label: "Sagrada Família, Barcelona", gradient: "from-rose-500 to-pink-700" },
      { id: 4, emoji: "🌉", label: "Pont des Arts, Paris", gradient: "from-slate-600 to-blue-800" },
      { id: 5, emoji: "🌊", label: "Barceloneta Beach", gradient: "from-cyan-500 to-blue-700" },
    ],
    highlights: [
      "Skip-the-line access to the Eiffel Tower summit",
      "Private guided Vatican Museums & Sistine Chapel tour",
      "Gaudí architectural tour: Sagrada Família + Park Güell",
      "Scenic high-speed rail between all three cities",
      "Farewell flamenco dinner show in Barcelona",
      "Evening Seine river cruise with Champagne",
    ],
    itinerary: [
      {
        day: 1, title: "Arrival in Paris — City of Light", location: "Paris, France",
        description: "Touch down at Charles de Gaulle and transfer to your boutique hotel near the Marais. After settling in, join your group for a welcome dinner at a traditional brasserie, where your expert guide will brief you on the adventures ahead.",
        meals: ["Welcome Dinner"], accommodation: "Hôtel du Petit Moulin (4★)",
        activities: ["Airport transfer", "Welcome dinner & briefing", "Evening stroll along the Seine"],
        highlights: ["Meet your guide & fellow travellers", "First glimpse of Notre-Dame"],
      },
      {
        day: 2, title: "Paris — Icons & Hidden Gems", location: "Paris, France",
        description: "An early start takes you to the Eiffel Tower before the crowds arrive. Ascend to the summit for sweeping views of the city. Spend the afternoon exploring the Louvre's masterpieces, including the Mona Lisa, then join a local chef for a hands-on croissant workshop.",
        meals: ["Breakfast", "Lunch"],
        accommodation: "Hôtel du Petit Moulin (4★)",
        activities: ["Eiffel Tower summit (skip-the-line)", "Louvre Museum highlights tour", "Croissant baking workshop", "Montmartre neighbourhood walk"],
        highlights: ["360° views from the Eiffel Tower summit", "Face-to-face with the Mona Lisa"],
        elevation: "324 m (Eiffel Tower summit)",
      },
      {
        day: 3, title: "Versailles & Departure for Rome", location: "Versailles / Paris → Rome",
        description: "Morning excursion to the Palace of Versailles and its immaculate gardens. After a picnic lunch in the grounds, return to Paris and board the overnight train to Rome, arriving refreshed the next morning.",
        meals: ["Breakfast", "Picnic Lunch"],
        accommodation: "Overnight train (private sleeper cabin)",
        activities: ["Palace of Versailles & Hall of Mirrors", "Le Nôtre gardens", "Overnight Thello train to Rome"],
        highlights: ["Hall of Mirrors at golden hour", "Gardens designed by Le Nôtre"],
      },
      {
        day: 4, title: "Rome — Eternal City Arrival", location: "Rome, Italy",
        description: "Wake up in Rome. Check in and spend the morning at leisure before an afternoon walking tour through the ancient heart of the city: the Roman Forum, Palatine Hill, and a gelato break near the Circus Maximus.",
        meals: ["Breakfast", "Dinner"],
        accommodation: "Hotel Indigo Rome – St. George (4★)",
        activities: ["Roman Forum & Palatine Hill", "Gelato tasting tour", "Trastevere neighbourhood evening"],
        highlights: ["Walk in Julius Caesar's footsteps", "Best gelato in Rome — your guide knows where"],
      },
      {
        day: 5, title: "Vatican & Colosseum", location: "Rome, Italy",
        description: "A full and historic day. Begin with a private early-access Vatican Museums tour and the unmissable Sistine Chapel. Lunch near the Piazza Navona, then on to the Colosseum for an in-depth exploration with an archaeologist guide.",
        meals: ["Breakfast", "Lunch"],
        accommodation: "Hotel Indigo Rome – St. George (4★)",
        activities: ["Vatican Museums (private early access)", "Sistine Chapel", "St. Peter's Basilica & Square", "Colosseum & underground access"],
        highlights: ["Sistine Chapel before the public crowds", "Colosseum underground — off-limits to most visitors"],
      },
      {
        day: 6, title: "Rome Free Day & Trevi Fountain", location: "Rome, Italy",
        description: "A morning at your leisure — browse the Campo de' Fiori market, revisit a favourite spot, or simply nurse a cappuccino in a neighbourhood bar. This afternoon join an optional pasta-making class before gathering at the Trevi Fountain at dusk.",
        meals: ["Breakfast"],
        accommodation: "Hotel Indigo Rome – St. George (4★)",
        activities: ["Campo de' Fiori market", "Optional pasta-making class (+$45)", "Trevi Fountain at sunset", "Piazza Navona evening"],
        highlights: ["Toss your coin in the Trevi Fountain", "Hand-roll your own pasta with a Roman nonna"],
      },
      {
        day: 7, title: "Flight to Barcelona", location: "Rome → Barcelona",
        description: "Morning flight to Barcelona. Transfer to your design hotel in the Eixample district — the heart of Gaudí country. An afternoon orientation walk through the Ramblas and Gothic Quarter sets the scene.",
        meals: ["Breakfast"],
        accommodation: "Hotel Arts Barcelona (5★)",
        activities: ["Flight Rome → Barcelona", "Las Ramblas walk", "Gothic Quarter orientation tour"],
        highlights: ["First glimpse of Barceloneta Beach from the flight approach"],
      },
      {
        day: 8, title: "Gaudí Day — Sagrada Família & Park Güell", location: "Barcelona, Spain",
        description: "A full day immersed in the genius of Antoni Gaudí. Morning inside the Sagrada Família with a certified guide explaining the symbolism of every stone. Afternoon at Park Güell, with its mosaic-covered terraces and panoramic city views.",
        meals: ["Breakfast", "Lunch"],
        accommodation: "Hotel Arts Barcelona (5★)",
        activities: ["Sagrada Família (skip-the-line, guided)", "Casa Batlló façade", "Park Güell", "Gracia neighbourhood tapas tour"],
        highlights: ["Sagrada Família's stained-glass nave — breathtaking at noon", "Mosaic Esplanade at Park Güell"],
      },
      {
        day: 9, title: "Montjuïc, Beach & Farewell Dinner", location: "Barcelona, Spain",
        description: "Cable car ascent to Montjuïc for panoramic views over port and city. Afternoon free for beach, shopping, or the Picasso Museum. Evening farewell dinner at a seafront restaurant with a flamenco performance.",
        meals: ["Breakfast", "Farewell Dinner"],
        accommodation: "Hotel Arts Barcelona (5★)",
        activities: ["Montjuïc cable car & castle", "Free afternoon", "Farewell flamenco dinner"],
        highlights: ["Sunset from Montjuïc castle", "Live flamenco with your group"],
      },
      {
        day: 10, title: "Departure from Barcelona", location: "Barcelona, Spain",
        description: "A leisurely final breakfast, last souvenir shopping on Passeig de Gràcia, and transfer to Barcelona El Prat Airport. Until we meet again — fins aviat!",
        meals: ["Breakfast"],
        accommodation: "N/A — departure day",
        activities: ["Passeig de Gràcia farewell walk", "Airport transfer"],
        highlights: ["Take home memories (and probably too much jamón)"],
      },
    ],
    includes: [
      { label: "9 nights accommodation (4★ & 5★ hotels)", included: true },
      { label: "Daily breakfast + 5 group dinners", included: true },
      { label: "Paris–Rome overnight train (private sleeper)", included: true },
      { label: "Rome–Barcelona flight (economy)", included: true },
      { label: "All skip-the-line attraction tickets", included: true },
      { label: "Private expert guide throughout", included: true },
      { label: "All city transfers & airport pickups", included: true },
      { label: "Croissant workshop + pasta class (Day 2 & 6)", included: true },
      { label: "Seine river cruise with Champagne", included: true },
      { label: "Farewell flamenco dinner (Day 9)", included: true },
      { label: "International flights to Paris / from Barcelona", included: false, note: "Can be arranged for +$650 avg." },
      { label: "Travel insurance", included: false, note: "Strongly recommended — quotes from $45" },
      { label: "Optional activities marked (+$xx)", included: false },
      { label: "Personal spending & gratuities", included: false },
      { label: "Visa fees (if applicable)", included: false },
    ],
    reviews: [
      {
        id: 1, author: "Sarah M.", avatar: "👩‍💼", country: "🇺🇸 New York, USA",
        date: "October 2024", rating: 5,
        title: "The perfect introduction to Europe!",
        body: "I was nervous about travelling solo but the group immediately felt like family. Our guide Marco was extraordinary — funny, knowledgeable, and obsessed with finding the best local food spots. The Sistine Chapel at 7am with no crowds was genuinely a spiritual experience. I've already booked the Japan tour.",
        helpful: 47, tourMonth: "September 2024", verified: true,
        categories: { "Guide Quality": 5, "Value": 5, "Accommodation": 5, "Activities": 5 },
      },
      {
        id: 2, author: "James K.", avatar: "👨‍🎨", country: "🇬🇧 London, UK",
        date: "May 2024", rating: 5,
        title: "Exceeded every expectation",
        body: "Third trip with TravelAI and they keep raising the bar. The Hotel Arts in Barcelona alone is worth the price of admission. Skip-the-line access everywhere meant zero queuing — we spent our time actually seeing things rather than standing around. The farewell flamenco dinner had most of us in tears.",
        helpful: 31, tourMonth: "April 2024", verified: true,
        categories: { "Guide Quality": 5, "Value": 4, "Accommodation": 5, "Activities": 5 },
      },
      {
        id: 3, author: "Priya N.", avatar: "👩‍💻", country: "🇮🇳 Mumbai, India",
        date: "June 2024", rating: 4,
        title: "Fantastic but the pace in Rome felt rushed",
        body: "Overall an incredible experience. Paris was perfectly paced, Rome was magnificent but I wished we had an extra day (there's so much to see!), and Barcelona was absolute magic. The private Vatican tour at dawn is worth the trip alone. Docking one star only because Day 6 in Rome felt slightly crammed. Would still recommend wholeheartedly.",
        helpful: 28, tourMonth: "May 2024", verified: true,
        categories: { "Guide Quality": 5, "Value": 4, "Accommodation": 4, "Activities": 4 },
      },
      {
        id: 4, author: "Tom & Lea B.", avatar: "👫", country: "🇩🇪 Berlin, Germany",
        date: "September 2024", rating: 5,
        title: "Our honeymoon trip — perfect in every detail",
        body: "TravelAI arranged a private table for two at the farewell dinner when we mentioned it was our honeymoon — without us even asking. Small thoughtful gestures like that made the whole trip extraordinary. The overnight train from Paris to Rome is genuinely romantic. 10/10 would honeymoon again.",
        helpful: 62, tourMonth: "August 2024", verified: true,
        categories: { "Guide Quality": 5, "Value": 5, "Accommodation": 5, "Activities": 5 },
      },
    ],
    faqs: [
      { question: "What is the typical group size?", answer: "Groups range from 2 to 14 travellers, averaging around 10. This keeps the experience intimate and allows for flexible pacing." },
      { question: "Is this tour suitable for solo travellers?", answer: "Absolutely — about 40% of our European Highlights guests travel solo. Many form lasting friendships on the trip." },
      { question: "What fitness level is required?", answer: "This is rated Easy (physical rating 2/5). Expect 4–6 km of walking per day on cobblestoned streets. Good flat shoes are essential." },
      { question: "Can dietary requirements be accommodated?", answer: "Yes. Vegetarian, vegan, gluten-free, and most allergen requirements can be catered for. Please notify us at booking." },
      { question: "What happens if I need to cancel?", answer: "Free cancellation up to 30 days before departure. 50% refund 15–29 days before. No refund within 14 days. Travel insurance is strongly recommended." },
    ],
    importantInfo: [
      "Valid passport required (6+ months validity beyond return date)",
      "EU residents may use national ID cards for intra-EU travel",
      "Comfortable walking shoes are essential — cobblestones throughout",
      "Travel insurance strongly recommended (not included)",
      "Single supplement available: +$480",
      "Maximum luggage: one checked bag (23 kg) + one carry-on",
    ],
    cancellationPolicy: "Free cancellation up to 30 days before departure. 50% refund 15–29 days. No refund within 14 days.",
    availableSlots: 4,
    highlights: [],
  },
};

// Fallback for IDs 2–12 — reuse tour 1's structure with tweaked surface data
const FALLBACK_TOURS: Record<string, Partial<TourDetail>> = {
  "2":  { title: "Japan Cherry Blossom", subtitle: "Tokyo · Kyoto · Osaka", emoji: "🌸", gradient: "from-pink-500 via-purple-600 to-indigo-800", price: 3199, duration: 12, badge: "Top Rated", badgeColor: "bg-pink-400 text-pink-900", rating: 5.0, reviewCount: 489, availableSlots: 6 },
  "3":  { title: "South-East Asia Explorer", subtitle: "Bangkok · Bali · Singapore", emoji: "🌴", gradient: "from-teal-500 via-cyan-600 to-blue-800", price: 1899, originalPrice: 2299, duration: 14, badge: "Discount", badgeColor: "bg-emerald-400 text-emerald-900", rating: 4.8, reviewCount: 218, availableSlots: 9 },
  "4":  { title: "Moroccan Desert Journey", subtitle: "Marrakech · Sahara · Fez", emoji: "🐪", gradient: "from-orange-500 via-rose-600 to-red-800", price: 1399, duration: 8, badge: "New", badgeColor: "bg-rose-400 text-rose-900", rating: 4.7, reviewCount: 175, availableSlots: 11 },
  "5":  { title: "Patagonia Adventure Trek", subtitle: "Torres del Paine · El Calafate", emoji: "🏔️", gradient: "from-sky-600 via-blue-700 to-indigo-900", price: 2899, duration: 11, badge: "Adventure", badgeColor: "bg-sky-400 text-sky-900", rating: 4.9, reviewCount: 143, availableSlots: 3 },
  "6":  { title: "Egyptian Wonders", subtitle: "Cairo · Luxor · Aswan", emoji: "🏛️", gradient: "from-yellow-500 via-amber-600 to-orange-800", price: 1699, duration: 9, badge: "Featured", badgeColor: "bg-yellow-400 text-yellow-900", rating: 4.8, reviewCount: 261, availableSlots: 7 },
  "7":  { title: "Iceland Ring Road", subtitle: "Reykjavík · Golden Circle · Glaciers", emoji: "🌌", gradient: "from-violet-600 via-purple-700 to-indigo-900", price: 3499, duration: 10, badge: "Limited", badgeColor: "bg-violet-400 text-violet-900", rating: 4.9, reviewCount: 198, availableSlots: 2 },
  "8":  { title: "African Safari Classic", subtitle: "Masai Mara · Serengeti · Ngorongoro", emoji: "🦁", gradient: "from-green-600 via-emerald-700 to-teal-900", price: 4299, duration: 9, badge: "Best Seller", badgeColor: "bg-amber-400 text-amber-900", rating: 5.0, reviewCount: 334, availableSlots: 5 },
  "9":  { title: "Maldives Luxury Escape", subtitle: "Overwater Bungalows · Reef Diving", emoji: "🏝️", gradient: "from-cyan-400 via-blue-500 to-indigo-700", price: 5499, originalPrice: 5999, duration: 7, badge: "Discount", badgeColor: "bg-emerald-400 text-emerald-900", rating: 5.0, reviewCount: 127, availableSlots: 2 },
  "10": { title: "Machu Picchu & Sacred Valley", subtitle: "Lima · Cusco · Machu Picchu", emoji: "🗿", gradient: "from-lime-600 via-green-700 to-emerald-900", price: 2199, duration: 8, badge: "Featured", badgeColor: "bg-yellow-400 text-yellow-900", rating: 4.8, reviewCount: 203, availableSlots: 8 },
  "11": { title: "Amalfi Coast & Cinque Terre", subtitle: "Naples · Positano · Cinque Terre", emoji: "⛵", gradient: "from-blue-400 via-indigo-500 to-violet-800", price: 2799, originalPrice: 3199, duration: 7, badge: "Discount", badgeColor: "bg-emerald-400 text-emerald-900", rating: 4.9, reviewCount: 276, availableSlots: 6 },
  "12": { title: "Dubai & Abu Dhabi Discovery", subtitle: "Dubai · Abu Dhabi · Desert Safari", emoji: "🏙️", gradient: "from-orange-400 via-red-500 to-rose-800", price: 1599, duration: 6, badge: "New", badgeColor: "bg-rose-400 text-rose-900", rating: 4.7, reviewCount: 189, availableSlots: 12 },
};

function getTour(id: string): TourDetail | null {
  if (TOUR_DATA[id]) return TOUR_DATA[id];
  const fb = FALLBACK_TOURS[id];
  if (!fb) return null;
  // Merge fallback onto tour 1's full structure
  return { ...TOUR_DATA["1"], ...fb, id: Number(id) } as TourDetail;
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function fmt(n: number): string {
  return "$" + n.toLocaleString("en-US");
}

function difficultyStyle(d: Difficulty): string {
  return d === "Easy" ? "text-emerald-400 bg-emerald-400/10"
       : d === "Moderate" ? "text-amber-400 bg-amber-400/10"
       : "text-rose-400 bg-rose-400/10";
}

function physicalLabel(n: number): string {
  return ["", "Very Light", "Light", "Moderate", "Strenuous", "Very Strenuous"][n] ?? "";
}

const today = new Date().toISOString().split("T")[0];

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────

function StarRating({ rating, size = "md" }: { rating: number; size?: "sm" | "md" | "lg" }) {
  const cls = size === "lg" ? "w-5 h-5" : size === "md" ? "w-4 h-4" : "w-3 h-3";
  return (
    <span className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <svg key={s} className={`${cls} ${s <= Math.round(rating) ? "text-amber-400" : "text-slate-700"}`} fill="currentColor" viewBox="0 0 20 20">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </span>
  );
}

// ── Gallery ──────────────────────────────────────────────────────────────────
function Gallery({ images, gradient, emoji, title }: {
  images: GalleryImage[]; gradient: string; emoji: string; title: string;
}) {
  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState<number | null>(null);

  return (
    <>
      <div className="grid grid-cols-4 grid-rows-2 gap-2 h-[420px] md:h-[500px] rounded-2xl overflow-hidden">
        {/* Main large image */}
        <div
          className={`col-span-4 md:col-span-3 row-span-2 relative bg-gradient-to-br ${images[active]?.gradient ?? gradient} cursor-pointer group overflow-hidden`}
          onClick={() => setLightbox(active)}
        >
          <div className="absolute -top-12 -right-12 w-56 h-56 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-8 -left-8 w-40 h-40 rounded-full bg-black/20 blur-2xl" />
          <div className="absolute inset-0 flex items-center justify-center text-[110px] group-hover:scale-105 transition-transform duration-700 select-none">
            {images[active]?.emoji ?? emoji}
          </div>
          {/* Caption */}
          <div className="absolute bottom-0 inset-x-0 px-5 py-3 bg-gradient-to-t from-black/70 to-transparent">
            <p className="text-white text-sm font-medium">{images[active]?.label ?? title}</p>
          </div>
          {/* Expand hint */}
          <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 backdrop-blur-sm rounded-lg px-2.5 py-1 text-white text-xs flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-5h-4m4 0v4m0-4l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
            </svg>
            Expand
          </div>
          {/* Badge */}
          <span className="absolute top-3 left-3 px-2.5 py-1 bg-sky-500 text-white text-xs font-bold rounded-full">
            {images.length} Photos
          </span>
        </div>

        {/* Thumbnail column */}
        <div className="hidden md:flex md:col-span-1 md:row-span-2 flex-col gap-2">
          {images.slice(1, 4).map((img, i) => (
            <button
              key={img.id}
              onClick={() => setActive(i + 1)}
              className={`relative flex-1 rounded-xl overflow-hidden bg-gradient-to-br ${img.gradient}
                border-2 transition-all duration-200
                ${active === i + 1 ? "border-sky-400 scale-[0.97]" : "border-transparent hover:border-slate-500"}`}
            >
              <div className="absolute inset-0 flex items-center justify-center text-4xl">{img.emoji}</div>
              {i === 1 && images.length > 3 && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                  <span className="text-white font-bold text-sm">+{images.length - 3} more</span>
                </div>
              )}
            </button>
          ))}
        </div>

        {/* Mobile thumbnail strip */}
        <div className="md:hidden col-span-4 flex gap-2 overflow-x-auto pb-1">
          {images.map((img, i) => (
            <button
              key={img.id}
              onClick={() => setActive(i)}
              className={`flex-shrink-0 w-16 h-14 rounded-lg overflow-hidden bg-gradient-to-br ${img.gradient}
                border-2 transition-all ${active === i ? "border-sky-400" : "border-transparent"}`}
            >
              <div className="w-full h-full flex items-center justify-center text-2xl">{img.emoji}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Lightbox */}
      {lightbox !== null && (
        <div
          className="fixed inset-0 z-[90] bg-black/95 flex items-center justify-center"
          onClick={() => setLightbox(null)}
        >
          <button className="absolute top-4 right-4 text-white/70 hover:text-white p-2" onClick={() => setLightbox(null)}>
            <svg className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          <div className={`w-[min(700px,90vw)] h-[min(500px,70vh)] rounded-3xl bg-gradient-to-br ${images[lightbox]?.gradient} flex items-center justify-center text-[160px]`}
            onClick={(e) => e.stopPropagation()}
          >
            {images[lightbox]?.emoji}
          </div>
          <div className="absolute bottom-6 flex gap-3">
            {images.map((img, i) => (
              <button key={img.id} onClick={(e) => { e.stopPropagation(); setLightbox(i); }}
                className={`w-3 h-3 rounded-full transition-all ${lightbox === i ? "bg-sky-400 scale-125" : "bg-white/40 hover:bg-white/70"}`}
              />
            ))}
          </div>
        </div>
      )}
    </>
  );
}

// ── Accordion item ────────────────────────────────────────────────────────────
function ItineraryItem({ day, isLast }: { day: ItineraryDay; isLast: boolean }) {
  const [open, setOpen] = useState(day.day <= 2);

  return (
    <div className="relative flex gap-4">
      {/* Timeline spine */}
      <div className="flex flex-col items-center flex-shrink-0">
        <button
          onClick={() => setOpen((o) => !o)}
          className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm z-10 transition-all duration-200 border-2 flex-shrink-0
            ${open ? "bg-sky-500 border-sky-400 text-white shadow-lg shadow-sky-500/30" : "bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-500 hover:text-white"}`}
        >
          {day.day}
        </button>
        {!isLast && <div className="w-0.5 flex-1 mt-2 bg-gradient-to-b from-slate-700 to-transparent min-h-[2rem]" />}
      </div>

      {/* Content card */}
      <div className="flex-1 pb-6">
        <button
          onClick={() => setOpen((o) => !o)}
          className="w-full text-left flex items-start justify-between gap-4 group"
        >
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className={`font-bold text-base transition-colors duration-200 ${open ? "text-sky-300" : "text-slate-200 group-hover:text-white"}`}>
                Day {day.day} — {day.title}
              </h3>
            </div>
            <p className="text-slate-500 text-xs mt-0.5 flex items-center gap-1">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              </svg>
              {day.location}
            </p>
          </div>
          <svg className={`w-5 h-5 flex-shrink-0 text-slate-500 mt-0.5 transition-transform duration-200 ${open ? "rotate-180 text-sky-400" : "group-hover:text-slate-300"}`}
            fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {open && (
          <div className="mt-4 space-y-5 animate-fade-in">
            {/* Description */}
            <p className="text-slate-300 text-sm leading-relaxed">{day.description}</p>

            {/* Activities */}
            <div>
              <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Activities</h4>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {day.activities.map((act) => (
                  <li key={act} className="flex items-start gap-2 text-sm text-slate-300">
                    <span className="mt-0.5 w-4 h-4 rounded-full bg-sky-500/20 flex items-center justify-center flex-shrink-0">
                      <svg className="w-2.5 h-2.5 text-sky-400" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </span>
                    {act}
                  </li>
                ))}
              </ul>
            </div>

            {/* Day highlights */}
            {day.highlights.length > 0 && (
              <div className="bg-sky-500/5 border border-sky-500/20 rounded-xl p-4">
                <h4 className="text-xs font-semibold text-sky-400 uppercase tracking-wider mb-2">✨ Highlights</h4>
                <ul className="space-y-1">
                  {day.highlights.map((h) => (
                    <li key={h} className="text-sm text-slate-300 flex items-start gap-2">
                      <span className="text-sky-400 mt-0.5">→</span>{h}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Meta row */}
            <div className="flex flex-wrap gap-3 text-xs">
              {day.meals.length > 0 && (
                <span className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 text-amber-400 rounded-full border border-amber-500/20">
                  🍽️ {day.meals.join(" · ")}
                </span>
              )}
              <span className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 text-slate-400 rounded-full border border-slate-700">
                🏨 {day.accommodation}
              </span>
              {day.elevation && (
                <span className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 text-slate-400 rounded-full border border-slate-700">
                  ⛰️ {day.elevation}
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Rating bar ────────────────────────────────────────────────────────────────
function RatingBar({ label, pct }: { label: string; pct: number }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-slate-400 w-28 flex-shrink-0 text-right">{label}</span>
      <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
        <div className="h-full bg-gradient-to-r from-amber-400 to-amber-500 rounded-full transition-all duration-700" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-semibold text-amber-400 w-6 tabular-nums">{(pct / 20).toFixed(1)}</span>
    </div>
  );
}

// ── FAQ item ──────────────────────────────────────────────────────────────────
function FAQItem({ faq }: { faq: FAQ }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-slate-800 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full text-left flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-800/50 transition-colors"
      >
        <span className={`text-sm font-medium transition-colors ${open ? "text-sky-300" : "text-slate-200"}`}>{faq.question}</span>
        <svg className={`w-4 h-4 text-slate-500 flex-shrink-0 transition-transform duration-200 ${open ? "rotate-180 text-sky-400" : ""}`}
          fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <div className="px-5 pb-4 animate-fade-in">
          <p className="text-slate-400 text-sm leading-relaxed">{faq.answer}</p>
        </div>
      )}
    </div>
  );
}

// ── Booking Widget ─────────────────────────────────────────────────────────────
function BookingWidget({ tour }: { tour: TourDetail }) {
  const router = useRouter();
  const [date, setDate] = useState(tour.departureDates[0] ?? today);
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [showDates, setShowDates] = useState(false);
  const [saved, setSaved] = useState(false);
  const guests = adults + children;
  const subtotal = tour.price * adults + (tour.price * 0.7) * children;
  const taxFee   = Math.round(subtotal * 0.08);
  const total    = subtotal + taxFee;
  const discount = tour.originalPrice ? tour.originalPrice - tour.price : 0;
  const slotUrgent = tour.availableSlots <= 4;

  const handleBook = () => {
    router.push(`/booking?tourId=${tour.id}&date=${date}&adults=${adults}&children=${children}`);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
      {/* Widget header */}
      <div className={`bg-gradient-to-br ${tour.gradient} px-6 py-5 relative overflow-hidden`}>
        <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-white/10 blur-2xl" />
        {tour.originalPrice && (
          <p className="text-white/70 text-sm line-through mb-0.5">{fmt(tour.originalPrice)} /person</p>
        )}
        <div className="flex items-end gap-2">
          <span className="text-3xl font-extrabold text-white">{fmt(tour.price)}</span>
          <span className="text-white/70 text-sm mb-1">per adult</span>
        </div>
        {discount > 0 && (
          <span className="inline-flex mt-1.5 items-center gap-1.5 bg-white/20 backdrop-blur-sm text-white text-xs font-bold px-2.5 py-1 rounded-full">
            🎉 Save {fmt(discount)} per person
          </span>
        )}
      </div>

      <div className="p-5 space-y-4">
        {/* Urgency */}
        {slotUrgent && (
          <div className="flex items-center gap-2 bg-rose-500/10 border border-rose-500/30 rounded-xl px-4 py-2.5 text-rose-400 text-sm font-medium">
            <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping flex-shrink-0" />
            Only {tour.availableSlots} spot{tour.availableSlots !== 1 ? "s" : ""} remaining!
          </div>
        )}

        {/* Departure date */}
        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
            Departure Date
          </label>
          <div className="relative">
            <button
              onClick={() => setShowDates((s) => !s)}
              className="w-full flex items-center justify-between gap-3 bg-slate-800 border border-slate-700 hover:border-slate-600 rounded-xl px-4 py-3 text-sm text-white transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <svg className="w-4 h-4 text-sky-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span>{new Date(date + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</span>
              </div>
              <svg className={`w-4 h-4 text-slate-500 transition-transform ${showDates ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {showDates && (
              <div className="absolute left-0 right-0 top-full mt-1 z-20 bg-slate-800 border border-slate-700 rounded-xl overflow-hidden shadow-xl animate-fade-in">
                {tour.departureDates.map((d) => (
                  <button
                    key={d}
                    onClick={() => { setDate(d); setShowDates(false); }}
                    className={`w-full flex items-center justify-between px-4 py-2.5 text-sm hover:bg-slate-700 transition-colors
                      ${d === date ? "text-sky-400 font-semibold" : "text-slate-300"}`}
                  >
                    <span>{new Date(d + "T00:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric" })}</span>
                    {d === date && (
                      <svg className="w-4 h-4 text-sky-400" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Guest counter */}
        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Guests</label>
          <div className="space-y-2">
            {([
              { label: "Adults", sub: "Age 12+", val: adults, set: setAdults, min: 1, max: tour.groupSize.max },
              { label: "Children", sub: "Age 2–11", val: children, set: setChildren, min: 0, max: 8 },
            ] as const).map(({ label, sub, val, set, min, max }) => (
              <div key={label} className="flex items-center justify-between bg-slate-800 border border-slate-700 rounded-xl px-4 py-3">
                <div>
                  <p className="text-sm text-white font-medium">{label}</p>
                  <p className="text-xs text-slate-500">{sub}</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => set((v: number) => Math.max(min, v - 1))}
                    disabled={val === min}
                    className="w-8 h-8 rounded-full bg-slate-700 text-white flex items-center justify-center hover:bg-slate-600 disabled:opacity-30 disabled:cursor-not-allowed transition-all text-lg font-light"
                  >−</button>
                  <span className="text-white font-bold w-5 text-center tabular-nums">{val}</span>
                  <button
                    onClick={() => set((v: number) => Math.min(max, v + 1))}
                    disabled={val === max || guests >= tour.groupSize.max}
                    className="w-8 h-8 rounded-full bg-slate-700 text-white flex items-center justify-center hover:bg-slate-600 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                  >+</button>
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-600 mt-1.5 text-right">Max {tour.groupSize.max} guests per group</p>
        </div>

        {/* Price breakdown */}
        <div className="border border-slate-800 rounded-xl p-4 space-y-2 text-sm">
          <div className="flex justify-between text-slate-400">
            <span>{fmt(tour.price)} × {adults} adult{adults !== 1 ? "s" : ""}</span>
            <span>{fmt(tour.price * adults)}</span>
          </div>
          {children > 0 && (
            <div className="flex justify-between text-slate-400">
              <span>{fmt(Math.round(tour.price * 0.7))} × {children} child{children !== 1 ? "ren" : ""}</span>
              <span>{fmt(Math.round(tour.price * 0.7 * children))}</span>
            </div>
          )}
          {discount > 0 && (
            <div className="flex justify-between text-emerald-400">
              <span>Early-bird discount</span>
              <span>−{fmt(discount * adults)}</span>
            </div>
          )}
          <div className="flex justify-between text-slate-500 text-xs pt-1 border-t border-slate-800">
            <span>Taxes & booking fee (8%)</span>
            <span>{fmt(taxFee)}</span>
          </div>
          <div className="flex justify-between text-white font-bold text-base pt-1 border-t border-slate-700">
            <span>Total</span>
            <span>{fmt(total)}</span>
          </div>
        </div>

        {/* Book CTA */}
        <button
          onClick={handleBook}
          className="w-full py-4 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500
            text-white font-extrabold text-base rounded-xl transition-all duration-200 active:scale-[0.98]
            shadow-xl shadow-blue-900/50 flex items-center justify-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Book Tour Now
        </button>

        {/* Secondary actions */}
        <div className="flex gap-2">
          <button
            onClick={() => setSaved((s) => !s)}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border text-sm font-medium transition-all duration-200
              ${saved ? "border-rose-500/50 bg-rose-500/10 text-rose-400" : "border-slate-700 text-slate-400 hover:border-slate-500 hover:text-white hover:bg-slate-800"}`}
          >
            <svg className={`w-4 h-4 ${saved ? "fill-current" : ""}`} fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
            {saved ? "Saved" : "Wishlist"}
          </button>
          <button className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-slate-700 text-slate-400 hover:border-slate-500 hover:text-white hover:bg-slate-800 text-sm font-medium transition-all duration-200">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
            </svg>
            Share
          </button>
        </div>

        {/* Trust signals */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          {[
            { icon: "🔒", label: "Secure Payment" },
            { icon: "✅", label: "Free Cancellation" },
            { icon: "🎧", label: "24/7 Support" },
          ].map((t) => (
            <div key={t.label} className="flex flex-col items-center gap-1 bg-slate-800/50 rounded-xl py-2.5 text-center">
              <span className="text-base">{t.icon}</span>
              <span className="text-[10px] text-slate-500 leading-tight">{t.label}</span>
            </div>
          ))}
        </div>

        <p className="text-xs text-slate-600 text-center leading-relaxed">
          Free cancellation up to 30 days before departure.
          <br />No card charged until confirmed.
        </p>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────────────────────────

export default function TourDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router  = useRouter();
  const tour    = useMemo(() => getTour(id), [id]);

  const [activeTab, setActiveTab] = useState<"itinerary" | "includes" | "reviews" | "faqs">("itinerary");
  const [reviewFilter, setReviewFilter] = useState<number | null>(null);
  const [helpfulVotes, setHelpfulVotes] = useState<Set<number>>(new Set());
  const widgetRef = useRef<HTMLDivElement>(null);

  // 404
  useEffect(() => {
    if (!tour) router.replace("/tours");
  }, [tour, router]);

  if (!tour) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="text-6xl">🔍</div>
          <h2 className="text-2xl font-bold text-white">Tour not found</h2>
          <Link href="/tours" className="text-sky-400 hover:underline">← Back to tours</Link>
        </div>
      </div>
    );
  }

  const discount = tour.originalPrice ? Math.round(((tour.originalPrice - tour.price) / tour.originalPrice) * 100) : 0;

  const filteredReviews = reviewFilter
    ? tour.reviews.filter((r) => r.rating === reviewFilter)
    : tour.reviews;

  const totalReviewsForStars = Object.values(tour.ratingBreakdown).reduce((a, b) => a + b, 0);

  const TABS = [
    { id: "itinerary" as const, label: "Itinerary",   count: tour.itinerary.length },
    { id: "includes"  as const, label: "Includes",    count: null },
    { id: "reviews"   as const, label: "Reviews",     count: tour.reviewCount },
    { id: "faqs"      as const, label: "FAQs",        count: tour.faqs.length },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">

      {/* ── Sticky nav ─────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center gap-3">
          <Link href="/tours" className="flex items-center gap-1.5 text-slate-400 hover:text-white text-sm transition-colors group">
            <svg className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Tours
          </Link>
          <span className="text-slate-700">/</span>
          <span className="text-slate-300 text-sm truncate font-medium">{tour.title}</span>
          <div className="ml-auto flex items-center gap-2">
            <StarRating rating={tour.rating} size="sm" />
            <span className="text-amber-400 text-sm font-bold">{tour.rating}</span>
            <span className="text-slate-600 text-xs">({tour.reviewCount})</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">

        {/* ── Gallery ──────────────────────────────────────────────── */}
        <Gallery images={tour.gallery} gradient={tour.gradient} emoji={tour.emoji} title={tour.title} />

        {/* ── Title + badge strip ──────────────────────────────────── */}
        <div className="flex flex-col lg:flex-row lg:items-start gap-6">
          <div className="flex-1 min-w-0">
            {/* Badges */}
            <div className="flex flex-wrap gap-2 mb-3">
              {tour.badge && (
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${tour.badgeColor}`}>
                  {tour.badge}
                </span>
              )}
              {discount > 0 && (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-500 text-white">
                  {discount}% OFF
                </span>
              )}
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${difficultyStyle(tour.difficulty)}`}>
                {tour.difficulty}
              </span>
            </div>

            {/* Title */}
            <h1 className="text-3xl md:text-4xl font-extrabold text-white leading-tight">
              {tour.title}
            </h1>
            <p className="text-sky-300 font-medium mt-1 text-lg">{tour.subtitle}</p>
            <p className="text-slate-400 mt-2 text-sm italic">"{tour.tagline}"</p>

            {/* Rating row */}
            <div className="flex flex-wrap items-center gap-4 mt-4">
              <div className="flex items-center gap-2">
                <StarRating rating={tour.rating} size="md" />
                <span className="text-amber-400 font-bold">{tour.rating}</span>
                <span className="text-slate-500 text-sm">({tour.reviewCount.toLocaleString()} reviews)</span>
              </div>
              <span className="text-slate-700">·</span>
              <span className="text-slate-400 text-sm flex items-center gap-1.5">
                <svg className="w-4 h-4 text-sky-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                </svg>
                {tour.destination}, {tour.country}
              </span>
            </div>

            {/* Quick-fact chips */}
            <div className="flex flex-wrap gap-3 mt-5">
              {[
                { icon: "⏱", label: `${tour.duration} Days / ${tour.duration - 1} Nights` },
                { icon: "👥", label: `Max ${tour.groupSize.max} guests` },
                { icon: "🗣", label: tour.languages.join(", ") },
                { icon: "🔥", label: `Physical: ${physicalLabel(tour.physicalRating)} (${tour.physicalRating}/5)` },
                { icon: "🎂", label: `Min age ${tour.minAge}+` },
                { icon: "✈️", label: `${tour.departureCity} → ${tour.returnCity}` },
              ].map(({ icon, label }) => (
                <span key={label} className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm text-slate-300">
                  <span>{icon}</span>
                  <span>{label}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Mobile price hint */}
          <div className="lg:hidden flex items-center justify-between bg-slate-900 border border-slate-800 rounded-2xl px-5 py-4">
            <div>
              {tour.originalPrice && <p className="text-slate-600 text-sm line-through">{fmt(tour.originalPrice)}</p>}
              <p className="text-2xl font-extrabold text-white">{fmt(tour.price)} <span className="text-slate-400 text-sm font-normal">/person</span></p>
            </div>
            <button
              onClick={() => widgetRef.current?.scrollIntoView({ behavior: "smooth" })}
              className="px-5 py-2.5 bg-gradient-to-r from-sky-500 to-blue-600 text-white font-bold rounded-xl text-sm"
            >
              Book Now
            </button>
          </div>
        </div>

        {/* ── Two-column layout ─────────────────────────────────────── */}
        <div className="flex flex-col lg:flex-row gap-10">

          {/* ── LEFT COLUMN ─────────────────────────────────────────── */}
          <div className="flex-1 min-w-0 space-y-10">

            {/* Highlights strip */}
            <section>
              <h2 className="text-xl font-bold text-white mb-4">Tour Highlights</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {tour.highlights.map((h) => (
                  <div key={h} className="flex items-start gap-3 bg-slate-900 border border-slate-800 rounded-xl px-4 py-3">
                    <span className="w-5 h-5 rounded-full bg-sky-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <svg className="w-3 h-3 text-sky-400" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </span>
                    <span className="text-slate-300 text-sm">{h}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Description */}
            <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-3">About This Tour</h2>
              <p className="text-slate-300 text-sm leading-relaxed">{tour.longDescription}</p>
            </section>

            {/* Tab nav */}
            <div>
              <div className="flex gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl mb-6 overflow-x-auto">
                {TABS.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all duration-200 flex-1 justify-center
                      ${activeTab === tab.id
                        ? "bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-lg shadow-blue-900/30"
                        : "text-slate-400 hover:text-white hover:bg-slate-800"}`}
                  >
                    {tab.label}
                    {tab.count !== null && (
                      <span className={`text-xs rounded-full px-1.5 py-0.5 ${activeTab === tab.id ? "bg-white/20" : "bg-slate-700 text-slate-500"}`}>
                        {tab.count}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* ── ITINERARY TAB ──────────────────────────────────── */}
              {activeTab === "itinerary" && (
                <div className="space-y-0">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold text-white">{tour.duration}-Day Itinerary</h2>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span>🛫 Departs {tour.departureCity}</span>
                      <span>·</span>
                      <span>🛬 Returns {tour.returnCity}</span>
                    </div>
                  </div>
                  {tour.itinerary.map((day, i) => (
                    <ItineraryItem key={day.day} day={day} isLast={i === tour.itinerary.length - 1} />
                  ))}
                </div>
              )}

              {/* ── INCLUDES TAB ─────────────────────────────────── */}
              {activeTab === "includes" && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center">
                        <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      </span>
                      What's Included
                    </h3>
                    <ul className="space-y-2.5">
                      {tour.includes.filter((i) => i.included).map((item) => (
                        <li key={item.label} className="flex items-start gap-3 bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 hover:border-slate-700 transition-colors">
                          <div className="w-5 h-5 rounded-full bg-emerald-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                            <svg className="w-3 h-3 text-emerald-400" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          </div>
                          <span className="text-slate-300 text-sm">{item.label}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-rose-500/20 flex items-center justify-center">
                        <svg className="w-3.5 h-3.5 text-rose-400" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </span>
                      Not Included
                    </h3>
                    <ul className="space-y-2.5">
                      {tour.includes.filter((i) => !i.included).map((item) => (
                        <li key={item.label} className="flex items-start gap-3 bg-slate-900 border border-slate-800 rounded-xl px-4 py-3">
                          <div className="w-5 h-5 rounded-full bg-rose-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                            <svg className="w-3 h-3 text-rose-400" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </div>
                          <div>
                            <span className="text-slate-300 text-sm">{item.label}</span>
                            {item.note && <p className="text-slate-600 text-xs mt-0.5">{item.note}</p>}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Important info */}
                  <div className="bg-amber-500/5 border border-amber-500/20 rounded-2xl p-5">
                    <h3 className="text-amber-400 font-bold text-sm mb-3 flex items-center gap-2">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Important Information
                    </h3>
                    <ul className="space-y-2">
                      {tour.importantInfo.map((info) => (
                        <li key={info} className="flex items-start gap-2 text-sm text-slate-300">
                          <span className="text-amber-400 mt-0.5 flex-shrink-0">•</span>{info}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Cancellation */}
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                    <h3 className="text-white font-bold text-sm mb-2">Cancellation Policy</h3>
                    <p className="text-slate-400 text-sm">{tour.cancellationPolicy}</p>
                  </div>
                </div>
              )}

              {/* ── REVIEWS TAB ─────────────────────────────────────── */}
              {activeTab === "reviews" && (
                <div className="space-y-6">
                  {/* Rating overview */}
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                    <div className="flex flex-col sm:flex-row gap-8">
                      {/* Overall score */}
                      <div className="flex flex-col items-center justify-center text-center sm:w-36 flex-shrink-0">
                        <span className="text-6xl font-extrabold text-white">{tour.rating}</span>
                        <StarRating rating={tour.rating} size="lg" />
                        <p className="text-slate-500 text-xs mt-1">{tour.reviewCount.toLocaleString()} reviews</p>
                      </div>

                      {/* Star breakdown */}
                      <div className="flex-1 space-y-2.5 justify-center flex flex-col">
                        {[5, 4, 3, 2, 1].map((s) => {
                          const count = tour.ratingBreakdown[String(s)] ?? 0;
                          const pct = totalReviewsForStars > 0 ? (count / totalReviewsForStars) * 100 : 0;
                          return (
                            <button
                              key={s}
                              onClick={() => setReviewFilter(reviewFilter === s ? null : s)}
                              className={`flex items-center gap-3 group transition-opacity ${reviewFilter !== null && reviewFilter !== s ? "opacity-40" : ""}`}
                            >
                              <span className="text-xs text-slate-400 w-4 text-right flex-shrink-0">{s}★</span>
                              <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                                <div className="h-full bg-gradient-to-r from-amber-400 to-amber-500 rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
                              </div>
                              <span className="text-xs text-slate-500 w-8 tabular-nums text-right">{count}</span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Category ratings */}
                      <div className="flex-1 space-y-2 sm:border-l sm:border-slate-800 sm:pl-8">
                        {Object.entries(tour.categoryRatings).map(([cat, avg]) => (
                          <RatingBar key={cat} label={cat} pct={(avg / 5) * 100} />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Filter chips */}
                  {reviewFilter !== null && (
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400 text-sm">Filtered by:</span>
                      <button
                        onClick={() => setReviewFilter(null)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 bg-sky-500/15 border border-sky-500/30 text-sky-300 rounded-full text-xs font-medium"
                      >
                        {reviewFilter}★ ratings
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  )}

                  {/* Review cards */}
                  <div className="space-y-4">
                    {filteredReviews.length === 0 ? (
                      <p className="text-slate-500 text-center py-8">No reviews match this filter.</p>
                    ) : (
                      filteredReviews.map((review) => (
                        <div key={review.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition-colors space-y-3">
                          {/* Header */}
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex items-center gap-3">
                              <div className="w-11 h-11 rounded-full bg-gradient-to-br from-sky-500 to-blue-700 flex items-center justify-center text-xl flex-shrink-0">
                                {review.avatar}
                              </div>
                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-white font-semibold text-sm">{review.author}</span>
                                  {review.verified && (
                                    <span className="flex items-center gap-1 text-emerald-400 text-[10px] font-medium">
                                      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                      </svg>
                                      Verified
                                    </span>
                                  )}
                                </div>
                                <p className="text-slate-500 text-xs">{review.country} · Travelled {review.tourMonth}</p>
                              </div>
                            </div>
                            <div className="flex-shrink-0 text-right">
                              <StarRating rating={review.rating} size="sm" />
                              <p className="text-slate-600 text-xs mt-1">{review.date}</p>
                            </div>
                          </div>

                          {/* Body */}
                          <div>
                            <h4 className="text-white font-semibold text-sm mb-1">"{review.title}"</h4>
                            <p className="text-slate-400 text-sm leading-relaxed">{review.body}</p>
                          </div>

                          {/* Category sub-ratings */}
                          <div className="flex flex-wrap gap-2">
                            {Object.entries(review.categories).map(([cat, val]) => (
                              <span key={cat} className="flex items-center gap-1 px-2.5 py-1 bg-slate-800 rounded-full text-xs text-slate-400">
                                {cat}: <span className="text-amber-400 font-semibold ml-0.5">{val}★</span>
                              </span>
                            ))}
                          </div>

                          {/* Helpful */}
                          <div className="flex items-center gap-3 pt-1 border-t border-slate-800">
                            <span className="text-slate-600 text-xs">Was this helpful?</span>
                            <button
                              onClick={() => setHelpfulVotes((v) => {
                                const n = new Set(v);
                                n.has(review.id) ? n.delete(review.id) : n.add(review.id);
                                return n;
                              })}
                              className={`flex items-center gap-1.5 text-xs font-medium transition-colors
                                ${helpfulVotes.has(review.id) ? "text-sky-400" : "text-slate-500 hover:text-white"}`}
                            >
                              <svg className="w-3.5 h-3.5" fill={helpfulVotes.has(review.id) ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
                              </svg>
                              Yes ({review.helpful + (helpfulVotes.has(review.id) ? 1 : 0)})
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* ── FAQS TAB ────────────────────────────────────────── */}
              {activeTab === "faqs" && (
                <div className="space-y-3">
                  <h2 className="text-xl font-bold text-white mb-6">Frequently Asked Questions</h2>
                  {tour.faqs.map((faq) => <FAQItem key={faq.question} faq={faq} />)}
                  <div className="bg-sky-500/5 border border-sky-500/20 rounded-2xl p-5 text-center space-y-3 mt-6">
                    <p className="text-slate-300 text-sm">Still have a question?</p>
                    <button className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-800 border border-slate-700 hover:border-slate-600 hover:bg-slate-700 text-white text-sm font-semibold rounded-xl transition-all duration-200">
                      <svg className="w-4 h-4 text-sky-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                      Chat with our travel experts
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ── RIGHT COLUMN — Sticky booking widget ─────────────────── */}
          <div className="lg:w-[360px] xl:w-[380px] flex-shrink-0" ref={widgetRef}>
            <div className="sticky top-20">
              <BookingWidget tour={tour} />

              {/* Guide info card */}
              <div className="mt-4 bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-sky-500 to-blue-700 flex items-center justify-center text-2xl flex-shrink-0">
                  👨‍🏫
                </div>
                <div className="min-w-0">
                  <p className="text-white font-semibold text-sm">Marco Rossi</p>
                  <p className="text-slate-500 text-xs">Expert Guide · 14 years experience</p>
                  <div className="flex items-center gap-1 mt-1">
                    <StarRating rating={5} size="xs" />
                    <span className="text-xs text-amber-400 font-medium">5.0</span>
                    <span className="text-slate-600 text-xs">(186 tours)</span>
                  </div>
                </div>
              </div>

              {/* Departure dates mini-list */}
              <div className="mt-4 bg-slate-900 border border-slate-800 rounded-2xl p-4">
                <h3 className="text-white font-semibold text-sm mb-3 flex items-center gap-2">
                  <svg className="w-4 h-4 text-sky-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  Next Departures
                </h3>
                <ul className="space-y-2">
                  {tour.departureDates.slice(0, 4).map((d, i) => (
                    <li key={d} className="flex items-center justify-between text-xs">
                      <span className="text-slate-300">
                        {new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full font-medium
                        ${i === 0 ? "bg-rose-500/20 text-rose-400" : i === 1 ? "bg-amber-500/20 text-amber-400" : "bg-emerald-500/20 text-emerald-400"}`}>
                        {i === 0 ? "Almost full" : i === 1 ? "Filling fast" : "Available"}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* ── Mobile sticky bottom bar ──────────────────────────────────── */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-slate-900/95 backdrop-blur-xl border-t border-slate-800 px-4 py-3 flex items-center justify-between gap-4">
        <div>
          {tour.originalPrice && <p className="text-slate-600 text-xs line-through">{fmt(tour.originalPrice)}</p>}
          <p className="text-white font-extrabold text-xl leading-none">{fmt(tour.price)}<span className="text-slate-400 text-xs font-normal"> /person</span></p>
        </div>
        <button
          onClick={() => widgetRef.current?.scrollIntoView({ behavior: "smooth" })}
          className="flex-shrink-0 px-6 py-3 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500
            text-white font-bold rounded-xl text-sm active:scale-95 transition-all shadow-xl shadow-blue-900/50"
        >
          Book Now — {fmt(tour.price)}
        </button>
      </div>
      {/* Spacer for mobile bottom bar */}
      <div className="lg:hidden h-20" />
    </div>
  );
}
