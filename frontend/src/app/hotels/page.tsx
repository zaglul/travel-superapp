"use client";

import Link from "next/link";
import { useCallback, useMemo, useRef, useState } from "react";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type StarCount = 1 | 2 | 3 | 4 | 5;
type ViewMode  = "grid" | "list";
type SortKey   = "recommended" | "price_asc" | "price_desc" | "rating" | "stars" | "newest";

interface Amenity {
  key: string;
  label: string;
  icon: string;
}

interface Hotel {
  id: number;
  name: string;
  tagline: string;
  brand?: string;
  location: string;
  city: string;
  country: string;
  continent: string;
  address: string;
  distanceFromCenter: number;   // km
  stars: StarCount;
  rating: number;               // 1.0 – 5.0 guest avg
  reviewCount: number;
  reviewLabel: string;          // e.g. "Exceptional"
  pricePerNight: number;        // USD
  originalPrice?: number;
  currency: string;
  checkInTime: string;
  checkOutTime: string;
  amenities: string[];          // keys from AMENITY_MAP
  highlights: string[];
  badge?: string;
  badgeColor: string;
  gradient: string;
  emoji: string;
  availableRooms: number;
  isNew: boolean;
  freeCancellation: boolean;
  breakfastIncluded: boolean;
  popularWith: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────

const AMENITY_MAP: Record<string, Amenity> = {
  wifi:        { key: "wifi",        label: "Free Wi-Fi",     icon: "📶" },
  pool:        { key: "pool",        label: "Pool",           icon: "🏊" },
  gym:         { key: "gym",         label: "Fitness Centre", icon: "🏋️" },
  ac:          { key: "ac",          label: "Air Con",        icon: "❄️" },
  spa:         { key: "spa",         label: "Spa",            icon: "💆" },
  restaurant:  { key: "restaurant",  label: "Restaurant",     icon: "🍽️" },
  bar:         { key: "bar",         label: "Bar/Lounge",     icon: "🍸" },
  parking:     { key: "parking",     label: "Free Parking",   icon: "🅿️" },
  petfriendly: { key: "petfriendly", label: "Pet Friendly",   icon: "🐾" },
  concierge:   { key: "concierge",   label: "Concierge",      icon: "🛎️" },
  rooftop:     { key: "rooftop",     label: "Rooftop",        icon: "🌆" },
  beach:       { key: "beach",       label: "Beach Access",   icon: "🏖️" },
  transfer:    { key: "transfer",    label: "Airport Transfer",icon: "🚌" },
  ev:          { key: "ev",          label: "EV Charging",    icon: "⚡" },
  laundry:     { key: "laundry",     label: "Laundry",        icon: "👕" },
};

const CONTINENTS = ["Africa", "Asia", "Europe", "Middle East", "North America", "Oceania", "South America"];
const STAR_OPTIONS: StarCount[] = [5, 4, 3, 2, 1];
const AMENITY_FILTER_KEYS = ["wifi", "pool", "gym", "ac", "spa", "restaurant", "bar", "parking", "petfriendly", "beach"];

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "recommended", label: "Recommended" },
  { value: "price_asc",   label: "Price: Low → High" },
  { value: "price_desc",  label: "Price: High → Low" },
  { value: "rating",      label: "Top Rated" },
  { value: "stars",       label: "Star Rating" },
  { value: "newest",      label: "Newest" },
];

// ─────────────────────────────────────────────────────────────────────────────
// Mock hotel data  (20 hotels across the globe)
// ─────────────────────────────────────────────────────────────────────────────

const HOTELS: Hotel[] = [
  {
    id: 1,
    name: "The Grand Parisian",
    tagline: "Elegance at the heart of the City of Light",
    brand: "Luxury Collection",
    location: "1st Arrondissement", city: "Paris", country: "France", continent: "Europe",
    address: "15 Rue de Rivoli, 75001 Paris",
    distanceFromCenter: 0.3,
    stars: 5, rating: 4.9, reviewCount: 2847, reviewLabel: "Exceptional",
    pricePerNight: 420, originalPrice: 510, currency: "USD",
    checkInTime: "15:00", checkOutTime: "11:00",
    amenities: ["wifi", "pool", "gym", "spa", "restaurant", "bar", "concierge", "laundry"],
    highlights: ["Eiffel Tower views from rooftop bar", "Michelin-starred restaurant on-site", "Signature Parisian Spa"],
    badge: "Best Seller", badgeColor: "bg-amber-400 text-amber-900",
    gradient: "from-blue-600 via-indigo-700 to-purple-800",
    emoji: "🗼", availableRooms: 3, isNew: false, freeCancellation: true, breakfastIncluded: true,
    popularWith: "Couples",
  },
  {
    id: 2,
    name: "Sakura Ryokan & Spa",
    tagline: "Traditional Japanese hospitality reimagined for the modern traveller",
    location: "Gion District", city: "Kyoto", country: "Japan", continent: "Asia",
    address: "Higashiyama-ku, Kyoto 605-0073",
    distanceFromCenter: 1.2,
    stars: 5, rating: 5.0, reviewCount: 1203, reviewLabel: "Exceptional",
    pricePerNight: 580, currency: "USD",
    checkInTime: "15:00", checkOutTime: "11:00",
    amenities: ["wifi", "spa", "restaurant", "gym", "concierge", "laundry"],
    highlights: ["Private onsen (hot spring) in every suite", "Traditional kaiseki multi-course dinner", "Geisha district walking tour included"],
    badge: "Top Rated", badgeColor: "bg-pink-400 text-pink-900",
    gradient: "from-pink-500 via-rose-600 to-red-700",
    emoji: "🌸", availableRooms: 2, isNew: false, freeCancellation: false, breakfastIncluded: true,
    popularWith: "Couples & Honeymooners",
  },
  {
    id: 3,
    name: "Maldives Pearl Overwater",
    tagline: "Your private bungalow above the Indian Ocean",
    location: "North Malé Atoll", city: "Malé", country: "Maldives", continent: "Asia",
    address: "Baa Atoll, Republic of Maldives",
    distanceFromCenter: 45,
    stars: 5, rating: 4.9, reviewCount: 876, reviewLabel: "Exceptional",
    pricePerNight: 1250, originalPrice: 1499, currency: "USD",
    checkInTime: "14:00", checkOutTime: "12:00",
    amenities: ["wifi", "pool", "gym", "spa", "restaurant", "bar", "beach", "transfer", "concierge"],
    highlights: ["Overwater villas with glass floor panels", "House reef snorkelling & scuba", "Seaplane transfer from Malé included"],
    badge: "Luxury Pick", badgeColor: "bg-cyan-400 text-cyan-900",
    gradient: "from-cyan-400 via-blue-500 to-indigo-700",
    emoji: "🏝️", availableRooms: 1, isNew: false, freeCancellation: true, breakfastIncluded: true,
    popularWith: "Honeymooners",
  },
  {
    id: 4,
    name: "Dubai Heights Tower",
    tagline: "Sky-high luxury in the city that never stops",
    brand: "Marriott Bonvoy",
    location: "Downtown Dubai", city: "Dubai", country: "UAE", continent: "Middle East",
    address: "Sheikh Mohammed Bin Rashid Blvd, Dubai",
    distanceFromCenter: 0.8,
    stars: 5, rating: 4.8, reviewCount: 3412, reviewLabel: "Exceptional",
    pricePerNight: 390, currency: "USD",
    checkInTime: "15:00", checkOutTime: "12:00",
    amenities: ["wifi", "pool", "gym", "spa", "restaurant", "bar", "rooftop", "parking", "concierge", "ev"],
    highlights: ["Infinity pool on the 52nd floor", "Direct Burj Khalifa views", "Private shopping concierge"],
    badge: "Featured", badgeColor: "bg-yellow-400 text-yellow-900",
    gradient: "from-orange-400 via-red-500 to-rose-700",
    emoji: "🏙️", availableRooms: 8, isNew: false, freeCancellation: true, breakfastIncluded: false,
    popularWith: "Business Travellers",
  },
  {
    id: 5,
    name: "Amalfi Cliffside Retreat",
    tagline: "Perched above the Tyrrhenian Sea with panoramic terrace dining",
    location: "Positano", city: "Positano", country: "Italy", continent: "Europe",
    address: "Via Cristoforo Colombo 30, 84017 Positano",
    distanceFromCenter: 0.5,
    stars: 4, rating: 4.8, reviewCount: 1589, reviewLabel: "Exceptional",
    pricePerNight: 295, originalPrice: 349, currency: "USD",
    checkInTime: "14:00", checkOutTime: "11:00",
    amenities: ["wifi", "pool", "restaurant", "bar", "spa", "concierge", "laundry"],
    highlights: ["Cliff-edge infinity pool", "Boat hire & private beach transfers", "Limoncello tasting on arrival"],
    badge: "Discount", badgeColor: "bg-emerald-400 text-emerald-900",
    gradient: "from-blue-400 via-cyan-500 to-teal-700",
    emoji: "⛵", availableRooms: 5, isNew: false, freeCancellation: true, breakfastIncluded: true,
    popularWith: "Couples",
  },
  {
    id: 6,
    name: "Cape Town Harbour View",
    tagline: "Where the Atlantic meets the Waterfront",
    location: "V&A Waterfront", city: "Cape Town", country: "South Africa", continent: "Africa",
    address: "Granger Bay Boulevard, Cape Town 8002",
    distanceFromCenter: 2.1,
    stars: 5, rating: 4.7, reviewCount: 1124, reviewLabel: "Exceptional",
    pricePerNight: 310, currency: "USD",
    checkInTime: "15:00", checkOutTime: "11:00",
    amenities: ["wifi", "pool", "gym", "restaurant", "bar", "parking", "spa", "concierge"],
    highlights: ["Table Mountain views from every room", "Seal Island boat tours bookable at desk", "Vineyard day-trip packages"],
    badge: "New", badgeColor: "bg-rose-400 text-rose-900",
    gradient: "from-green-500 via-teal-600 to-cyan-800",
    emoji: "🌍", availableRooms: 11, isNew: true, freeCancellation: true, breakfastIncluded: false,
    popularWith: "Families & Explorers",
  },
  {
    id: 7,
    name: "New York Midtown Grand",
    tagline: "The Big Apple's most connected luxury address",
    brand: "Hilton Hotels",
    location: "Midtown Manhattan", city: "New York", country: "USA", continent: "North America",
    address: "420 Park Avenue, New York, NY 10022",
    distanceFromCenter: 0.4,
    stars: 5, rating: 4.7, reviewCount: 5210, reviewLabel: "Exceptional",
    pricePerNight: 445, originalPrice: 529, currency: "USD",
    checkInTime: "15:00", checkOutTime: "12:00",
    amenities: ["wifi", "gym", "restaurant", "bar", "spa", "concierge", "laundry", "ev"],
    highlights: ["1 block from Central Park", "Rooftop bar with Empire State views", "Complimentary limo airport pickup (3-night+)"],
    badge: "Best Seller", badgeColor: "bg-amber-400 text-amber-900",
    gradient: "from-slate-600 via-blue-700 to-indigo-900",
    emoji: "🗽", availableRooms: 14, isNew: false, freeCancellation: true, breakfastIncluded: false,
    popularWith: "Business & Leisure",
  },
  {
    id: 8,
    name: "Bali Jungle Eco Lodge",
    tagline: "Infinity rice-terrace views, zero carbon footprint",
    location: "Ubud", city: "Ubud", country: "Indonesia", continent: "Asia",
    address: "Jl. Raya Ubud, Ubud, Gianyar 80571",
    distanceFromCenter: 2.8,
    stars: 4, rating: 4.9, reviewCount: 934, reviewLabel: "Exceptional",
    pricePerNight: 165, currency: "USD",
    checkInTime: "14:00", checkOutTime: "11:00",
    amenities: ["wifi", "pool", "spa", "restaurant", "gym", "petfriendly"],
    highlights: ["Private plunge pool in every villa", "Daily sunrise yoga overlooking rice terraces", "Farm-to-table Balinese cuisine"],
    badge: "Eco Pick", badgeColor: "bg-green-400 text-green-900",
    gradient: "from-green-500 via-emerald-600 to-teal-800",
    emoji: "🌿", availableRooms: 6, isNew: false, freeCancellation: true, breakfastIncluded: true,
    popularWith: "Wellness Seekers",
  },
  {
    id: 9,
    name: "Santorini Caldera Suites",
    tagline: "Iconic blue-domed views straight from the caldera's edge",
    location: "Oia", city: "Oia", country: "Greece", continent: "Europe",
    address: "Oia 847 02, Santorini",
    distanceFromCenter: 11,
    stars: 5, rating: 4.9, reviewCount: 2103, reviewLabel: "Exceptional",
    pricePerNight: 620, originalPrice: 720, currency: "USD",
    checkInTime: "15:00", checkOutTime: "11:00",
    amenities: ["wifi", "pool", "spa", "restaurant", "bar", "concierge", "laundry"],
    highlights: ["World-famous Oia sunset from your private terrace", "Cave-hewn architecture carved into the cliff", "Private catamaran sunset cruise"],
    badge: "Luxury Pick", badgeColor: "bg-cyan-400 text-cyan-900",
    gradient: "from-sky-500 via-blue-600 to-indigo-800",
    emoji: "🏛️", availableRooms: 2, isNew: false, freeCancellation: true, breakfastIncluded: true,
    popularWith: "Honeymooners & Couples",
  },
  {
    id: 10,
    name: "Machu Picchu Sacred Valley Lodge",
    tagline: "Sleep at 2,800 m above the Inca citadel",
    location: "Aguas Calientes", city: "Cusco Region", country: "Peru", continent: "South America",
    address: "Av. Hermanos Ayar s/n, Aguas Calientes",
    distanceFromCenter: 0.1,
    stars: 4, rating: 4.7, reviewCount: 621, reviewLabel: "Excellent",
    pricePerNight: 220, currency: "USD",
    checkInTime: "14:00", checkOutTime: "10:00",
    amenities: ["wifi", "restaurant", "spa", "gym", "concierge", "laundry", "transfer"],
    highlights: ["First shuttle to Machu Picchu guaranteed", "Altitude acclimatisation programme", "Guided dawn hike to Sun Gate"],
    badge: "Adventure Stay", badgeColor: "bg-lime-400 text-lime-900",
    gradient: "from-lime-600 via-green-700 to-emerald-900",
    emoji: "🗿", availableRooms: 7, isNew: false, freeCancellation: false, breakfastIncluded: true,
    popularWith: "Adventurers",
  },
  {
    id: 11,
    name: "Sydney Harbour Pier Hotel",
    tagline: "Iconic Opera House views, steps from the water",
    brand: "Park Hyatt",
    location: "The Rocks", city: "Sydney", country: "Australia", continent: "Oceania",
    address: "7 Hickson Road, The Rocks, Sydney NSW 2000",
    distanceFromCenter: 0.6,
    stars: 5, rating: 4.8, reviewCount: 1876, reviewLabel: "Exceptional",
    pricePerNight: 480, originalPrice: 560, currency: "USD",
    checkInTime: "15:00", checkOutTime: "12:00",
    amenities: ["wifi", "pool", "gym", "restaurant", "bar", "spa", "concierge", "rooftop"],
    highlights: ["Unobstructed Opera House & Harbour Bridge views", "Rooftop pool with city panorama", "BridgeClimb packages available at concierge"],
    badge: "Top Rated", badgeColor: "bg-pink-400 text-pink-900",
    gradient: "from-sky-400 via-blue-500 to-cyan-700",
    emoji: "🦘", availableRooms: 5, isNew: false, freeCancellation: true, breakfastIncluded: false,
    popularWith: "Business & Leisure",
  },
  {
    id: 12,
    name: "Marrakech Medina Riad",
    tagline: "A 17th-century palace hidden behind ancient medina walls",
    location: "Medina Quarter", city: "Marrakech", country: "Morocco", continent: "Africa",
    address: "Derb Chorfa Lakbir 2, Medina, Marrakech",
    distanceFromCenter: 0.2,
    stars: 4, rating: 4.8, reviewCount: 789, reviewLabel: "Exceptional",
    pricePerNight: 185, currency: "USD",
    checkInTime: "14:00", checkOutTime: "11:00",
    amenities: ["wifi", "pool", "spa", "restaurant", "bar", "concierge", "laundry"],
    highlights: ["Courtyard plunge pool under orange trees", "Hammam & Argan oil treatments", "Guided souk spice tour every morning"],
    badge: "Hidden Gem", badgeColor: "bg-orange-400 text-orange-900",
    gradient: "from-orange-500 via-amber-600 to-yellow-700",
    emoji: "🐪", availableRooms: 4, isNew: false, freeCancellation: true, breakfastIncluded: true,
    popularWith: "Culture Lovers",
  },
  {
    id: 13,
    name: "Reykjavík Northern Lights Inn",
    tagline: "Chase the aurora from your heated glass pod room",
    location: "City Centre", city: "Reykjavík", country: "Iceland", continent: "Europe",
    address: "Aðalstræti 16, 101 Reykjavík",
    distanceFromCenter: 0.4,
    stars: 4, rating: 4.8, reviewCount: 943, reviewLabel: "Exceptional",
    pricePerNight: 340, currency: "USD",
    checkInTime: "15:00", checkOutTime: "11:00",
    amenities: ["wifi", "gym", "restaurant", "bar", "spa", "parking", "concierge"],
    highlights: ["Aurora-alert wake-up service", "Geothermal heated outdoor hot tubs", "Glacier snowmobile tours at reception"],
    badge: "Unique Stay", badgeColor: "bg-violet-400 text-violet-900",
    gradient: "from-violet-600 via-purple-700 to-indigo-900",
    emoji: "🌌", availableRooms: 3, isNew: false, freeCancellation: true, breakfastIncluded: true,
    popularWith: "Adventure Couples",
  },
  {
    id: 14,
    name: "Singapore Marina Bay Towers",
    tagline: "The city-state's most iconic skyline address",
    brand: "Raffles Hotels",
    location: "Marina Bay", city: "Singapore", country: "Singapore", continent: "Asia",
    address: "10 Bayfront Avenue, Singapore 018956",
    distanceFromCenter: 1.0,
    stars: 5, rating: 4.9, reviewCount: 4105, reviewLabel: "Exceptional",
    pricePerNight: 520, originalPrice: 599, currency: "USD",
    checkInTime: "15:00", checkOutTime: "12:00",
    amenities: ["wifi", "pool", "gym", "restaurant", "bar", "spa", "rooftop", "concierge", "ev", "laundry"],
    highlights: ["Rooftop infinity pool overlooking Marina Bay Sands", "Michelin-starred restaurant on floors 55–57", "Sands Expo direct skybridge access"],
    badge: "Best Seller", badgeColor: "bg-amber-400 text-amber-900",
    gradient: "from-sky-500 via-indigo-600 to-violet-800",
    emoji: "🦁", availableRooms: 9, isNew: false, freeCancellation: true, breakfastIncluded: false,
    popularWith: "Business & Luxury",
  },
  {
    id: 15,
    name: "Barcelona Gothic Quarter Boutique",
    tagline: "Intimately luxurious, impossibly well-located",
    location: "Gothic Quarter", city: "Barcelona", country: "Spain", continent: "Europe",
    address: "Carrer del Bisbe 4, 08002 Barcelona",
    distanceFromCenter: 0.3,
    stars: 4, rating: 4.7, reviewCount: 1348, reviewLabel: "Excellent",
    pricePerNight: 198, originalPrice: 239, currency: "USD",
    checkInTime: "14:00", checkOutTime: "11:00",
    amenities: ["wifi", "restaurant", "bar", "spa", "gym", "concierge", "rooftop"],
    highlights: ["14th-century building with original stone arches", "Rooftop terrace with Sagrada Família view", "Flamenco & tapas night every Thursday"],
    badge: "Discount", badgeColor: "bg-emerald-400 text-emerald-900",
    gradient: "from-rose-500 via-pink-600 to-purple-800",
    emoji: "🎨", availableRooms: 6, isNew: false, freeCancellation: true, breakfastIncluded: false,
    popularWith: "Culture & Food Lovers",
  },
  {
    id: 16,
    name: "Patagonia Eco Wilderness Camp",
    tagline: "Glamping at the foot of Torres del Paine",
    location: "Torres del Paine NP", city: "Puerto Natales", country: "Chile", continent: "South America",
    address: "Sector Torres, Parque Nacional Torres del Paine",
    distanceFromCenter: 80,
    stars: 4, rating: 4.8, reviewCount: 412, reviewLabel: "Exceptional",
    pricePerNight: 395, currency: "USD",
    checkInTime: "14:00", checkOutTime: "10:00",
    amenities: ["wifi", "restaurant", "spa", "petfriendly", "laundry", "transfer"],
    highlights: ["Luxury domed tents with panoramic mountain views", "All treks guided by certified Patagonia naturalists", "All meals included — farm-fresh Patagonian cuisine"],
    badge: "Eco Pick", badgeColor: "bg-green-400 text-green-900",
    gradient: "from-sky-600 via-blue-700 to-indigo-900",
    emoji: "🏔️", availableRooms: 4, isNew: true, freeCancellation: false, breakfastIncluded: true,
    popularWith: "Nature & Adventure",
  },
  {
    id: 17,
    name: "Cairo Nile Palace",
    tagline: "Watch the Nile glide past from your private balcony",
    location: "Zamalek Island", city: "Cairo", country: "Egypt", continent: "Africa",
    address: "21 El Gezira St, Zamalek, Cairo 11211",
    distanceFromCenter: 3.2,
    stars: 5, rating: 4.6, reviewCount: 2017, reviewLabel: "Excellent",
    pricePerNight: 175, currency: "USD",
    checkInTime: "15:00", checkOutTime: "12:00",
    amenities: ["wifi", "pool", "gym", "restaurant", "bar", "spa", "concierge", "parking"],
    highlights: ["Nile-facing rooms with felucca-lit evenings", "Rooftop restaurant with Giza pyramid silhouette", "On-site Egyptologist guide booking"],
    badge: "Value Pick", badgeColor: "bg-yellow-400 text-yellow-900",
    gradient: "from-yellow-500 via-amber-600 to-orange-800",
    emoji: "🏛️", availableRooms: 18, isNew: false, freeCancellation: true, breakfastIncluded: true,
    popularWith: "History Lovers",
  },
  {
    id: 18,
    name: "Vancouver Mountainside Resort",
    tagline: "Ski-in/ski-out luxury with Pacific Rim dining",
    location: "Whistler Village", city: "Whistler", country: "Canada", continent: "North America",
    address: "4591 Blackcomb Way, Whistler BC V8E 0X5",
    distanceFromCenter: 0.1,
    stars: 4, rating: 4.7, reviewCount: 1102, reviewLabel: "Excellent",
    pricePerNight: 285, originalPrice: 345, currency: "USD",
    checkInTime: "16:00", checkOutTime: "11:00",
    amenities: ["wifi", "pool", "gym", "spa", "restaurant", "bar", "parking", "petfriendly", "ev", "laundry"],
    highlights: ["Ski-in/ski-out access to Whistler Blackcomb", "Year-round outdoor heated pool & hot tubs", "Bike park and trail access in summer"],
    badge: "Discount", badgeColor: "bg-emerald-400 text-emerald-900",
    gradient: "from-slate-500 via-blue-600 to-cyan-800",
    emoji: "⛷️", availableRooms: 10, isNew: false, freeCancellation: true, breakfastIncluded: false,
    popularWith: "Ski & Adventure",
  },
  {
    id: 19,
    name: "Serengeti Safari Lodge",
    tagline: "Fall asleep to lions and wake to sunrise game drives",
    location: "Central Serengeti", city: "Serengeti", country: "Tanzania", continent: "Africa",
    address: "Seronera, Serengeti National Park, Tanzania",
    distanceFromCenter: 0,
    stars: 5, rating: 5.0, reviewCount: 387, reviewLabel: "Exceptional",
    pricePerNight: 875, originalPrice: 980, currency: "USD",
    checkInTime: "14:00", checkOutTime: "10:00",
    amenities: ["wifi", "pool", "restaurant", "bar", "spa", "concierge", "transfer"],
    highlights: ["Twice-daily Big Five game drives in open-top Land Cruisers", "Tented suites with private decks overlooking the plains", "Balloon safari at sunrise (optional)"],
    badge: "Ultra Luxury", badgeColor: "bg-amber-400 text-amber-900",
    gradient: "from-green-600 via-amber-700 to-orange-800",
    emoji: "🦁", availableRooms: 2, isNew: false, freeCancellation: false, breakfastIncluded: true,
    popularWith: "Wildlife Lovers",
  },
  {
    id: 20,
    name: "Amsterdam Canal House Hotel",
    tagline: "A converted 17th-century merchant's townhouse on the Prinsengracht",
    location: "Jordaan District", city: "Amsterdam", country: "Netherlands", continent: "Europe",
    address: "Prinsengracht 270, 1016 HH Amsterdam",
    distanceFromCenter: 0.9,
    stars: 4, rating: 4.7, reviewCount: 1542, reviewLabel: "Excellent",
    pricePerNight: 210, currency: "USD",
    checkInTime: "15:00", checkOutTime: "11:00",
    amenities: ["wifi", "restaurant", "bar", "gym", "concierge", "laundry", "parking"],
    highlights: ["Original Dutch Golden Age architecture", "Complimentary canal boat tour every afternoon", "Bikes available for rent at reception"],
    badge: "Hidden Gem", badgeColor: "bg-orange-400 text-orange-900",
    gradient: "from-indigo-500 via-violet-600 to-purple-800",
    emoji: "🚲", availableRooms: 7, isNew: false, freeCancellation: true, breakfastIncluded: false,
    popularWith: "City Explorers",
  },
];

// Helpers
const fmt = (n: number) => "$" + n.toLocaleString("en-US");
const reviewColor = (r: number) =>
  r >= 4.8 ? "bg-emerald-500" : r >= 4.5 ? "bg-sky-500" : r >= 4.0 ? "bg-blue-500" : "bg-slate-500";

// ─────────────────────────────────────────────────────────────────────────────
// Date helpers
// ─────────────────────────────────────────────────────────────────────────────

function addDays(dateStr: string, n: number): string {
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().split("T")[0];
}

function fmtDate(dateStr: string): string {
  return new Date(dateStr + "T00:00:00").toLocaleDateString("en-GB", {
    day: "numeric", month: "short", year: "numeric",
  });
}

function nightsBetween(a: string, b: string): number {
  const d1 = new Date(a + "T00:00:00"), d2 = new Date(b + "T00:00:00");
  return Math.max(1, Math.round((d2.getTime() - d1.getTime()) / 86400000));
}

const todayStr = new Date().toISOString().split("T")[0];
const tomorrowStr = addDays(todayStr, 1);
const dayAfterStr = addDays(todayStr, 2);

// ─────────────────────────────────────────────────────────────────────────────
// Mini inline calendar
// ─────────────────────────────────────────────────────────────────────────────

function MiniCalendar({
  value, onChange, minDate, label,
}: { value: string; onChange: (d: string) => void; minDate: string; label: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const [viewMonth, setViewMonth] = useState(() => {
    const d = new Date(value + "T00:00:00");
    return { year: d.getFullYear(), month: d.getMonth() };
  });

  const daysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
  const firstDay    = (y: number, m: number) => new Date(y, m, 1).getDay(); // 0=Sun

  const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const DAY_LABELS  = ["Su","Mo","Tu","We","Th","Fr","Sa"];

  const cells: (string | null)[] = [];
  const fd = firstDay(viewMonth.year, viewMonth.month);
  for (let i = 0; i < fd; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth(viewMonth.year, viewMonth.month); d++) {
    const m = String(viewMonth.month + 1).padStart(2, "0");
    const dd = String(d).padStart(2, "0");
    cells.push(`${viewMonth.year}-${m}-${dd}`);
  }

  const prevMonth = () =>
    setViewMonth((v) => v.month === 0 ? { year: v.year - 1, month: 11 } : { year: v.year, month: v.month - 1 });
  const nextMonth = () =>
    setViewMonth((v) => v.month === 11 ? { year: v.year + 1, month: 0 } : { year: v.year, month: v.month + 1 });

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center gap-2.5 bg-slate-800 border border-slate-700 hover:border-slate-500 rounded-xl px-3.5 py-3 text-sm text-white transition-colors text-left"
      >
        <svg className="w-4 h-4 text-sky-400 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <div className="min-w-0">
          <p className="text-[10px] text-slate-500 leading-none mb-0.5">{label}</p>
          <p className="font-medium text-sm truncate">{fmtDate(value)}</p>
        </div>
      </button>

      {open && (
        <div className="absolute top-full mt-2 left-0 z-50 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl shadow-black/50 p-4 w-72 animate-fade-in">
          {/* Month nav */}
          <div className="flex items-center justify-between mb-4">
            <button onClick={prevMonth} className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <span className="text-white font-semibold text-sm">
              {MONTH_NAMES[viewMonth.month]} {viewMonth.year}
            </span>
            <button onClick={nextMonth} className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          {/* Day labels */}
          <div className="grid grid-cols-7 mb-2">
            {DAY_LABELS.map((d) => (
              <div key={d} className="text-center text-[10px] font-semibold text-slate-600 py-1">{d}</div>
            ))}
          </div>

          {/* Cells */}
          <div className="grid grid-cols-7 gap-y-1">
            {cells.map((cell, i) => {
              if (!cell) return <div key={`e${i}`} />;
              const disabled = cell < minDate;
              const selected = cell === value;
              return (
                <button
                  key={cell}
                  disabled={disabled}
                  onClick={() => { onChange(cell); setOpen(false); }}
                  className={`aspect-square flex items-center justify-center rounded-lg text-xs font-medium transition-all
                    ${selected ? "bg-sky-500 text-white font-bold shadow-lg shadow-sky-500/30" :
                      disabled ? "text-slate-700 cursor-not-allowed" :
                      "text-slate-300 hover:bg-slate-800 hover:text-white"}`}
                >
                  {Number(cell.split("-")[2])}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Guest / Room counter dropdown
// ─────────────────────────────────────────────────────────────────────────────

function GuestRoomPicker({
  rooms, adults, children,
  onRooms, onAdults, onChildren,
}: {
  rooms: number; adults: number; children: number;
  onRooms: (n: number) => void; onAdults: (n: number) => void; onChildren: (n: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const label = `${rooms} room${rooms > 1 ? "s" : ""} · ${adults + children} guest${adults + children > 1 ? "s" : ""}`;

  const rows = [
    { label: "Rooms",    sub: "",           val: rooms,    set: onRooms,    min: 1, max: 8 },
    { label: "Adults",   sub: "Age 18+",    val: adults,   set: onAdults,   min: 1, max: 16 },
    { label: "Children", sub: "Age 0–17",   val: children, set: onChildren, min: 0, max: 8  },
  ] as const;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center gap-2.5 bg-slate-800 border border-slate-700 hover:border-slate-500 rounded-xl px-3.5 py-3 text-sm text-white transition-colors text-left"
      >
        <svg className="w-4 h-4 text-sky-400 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        <div className="min-w-0">
          <p className="text-[10px] text-slate-500 leading-none mb-0.5">Guests & Rooms</p>
          <p className="font-medium text-sm truncate">{label}</p>
        </div>
        <svg className={`w-4 h-4 text-slate-500 ml-auto flex-shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="absolute top-full mt-2 left-0 z-50 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl shadow-black/50 p-4 w-72 space-y-4 animate-fade-in">
          {rows.map(({ label: l, sub, val, set, min, max }) => (
            <div key={l} className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white font-medium">{l}</p>
                {sub && <p className="text-xs text-slate-500">{sub}</p>}
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => set(Math.max(min, val - 1) as never)}
                  disabled={val === min}
                  className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 text-white flex items-center justify-center hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed transition-all text-lg font-light"
                >−</button>
                <span className="text-white font-bold w-5 text-center tabular-nums">{val}</span>
                <button
                  onClick={() => set(Math.min(max, val + 1) as never)}
                  disabled={val === max}
                  className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 text-white flex items-center justify-center hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                >+</button>
              </div>
            </div>
          ))}
          <button
            onClick={() => setOpen(false)}
            className="w-full py-2 bg-sky-500 hover:bg-sky-400 text-white text-sm font-bold rounded-xl transition-colors mt-2"
          >
            Done
          </button>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Filter sidebar section
// ─────────────────────────────────────────────────────────────────────────────

function FilterSection({ title, children, defaultOpen = true }: {
  title: string; children: React.ReactNode; defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-slate-800 pb-5 last:border-0">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between mb-3 group"
      >
        <span className="text-sm font-semibold text-slate-200 group-hover:text-white transition-colors">{title}</span>
        <svg className={`w-4 h-4 text-slate-500 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && <div className="space-y-2 animate-fade-in">{children}</div>}
    </div>
  );
}

function CheckPill({
  checked, onChange, children,
}: { checked: boolean; onChange: () => void; children: React.ReactNode }) {
  return (
    <label className={`flex items-center gap-2.5 px-3 py-2 rounded-xl cursor-pointer transition-all duration-150 text-sm select-none
      ${checked ? "bg-sky-500/15 border border-sky-500/40 text-sky-300" : "border border-transparent text-slate-400 hover:bg-slate-800 hover:text-slate-200"}`}>
      <input type="checkbox" checked={checked} onChange={onChange} className="sr-only" />
      <span className={`w-4 h-4 rounded flex items-center justify-center border flex-shrink-0 transition-all
        ${checked ? "bg-sky-500 border-sky-500" : "border-slate-600"}`}>
        {checked && (
          <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        )}
      </span>
      {children}
    </label>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Hotel Card — Grid variant
// ─────────────────────────────────────────────────────────────────────────────

function HotelCardGrid({ hotel, nights, rooms }: { hotel: Hotel; nights: number; rooms: number }) {
  const [saved, setSaved] = useState(false);
  const total    = hotel.pricePerNight * nights * rooms;
  const discount = hotel.originalPrice ? Math.round(((hotel.originalPrice - hotel.pricePerNight) / hotel.originalPrice) * 100) : 0;

  return (
    <div className="group bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl overflow-hidden flex flex-col transition-all duration-300 hover:shadow-xl hover:shadow-black/40 hover:-translate-y-0.5">
      {/* Image area */}
      <div className={`relative h-52 bg-gradient-to-br ${hotel.gradient} overflow-hidden flex-shrink-0`}>
        <div className="absolute -top-10 -right-10 w-44 h-44 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-6 -left-6 w-32 h-32 rounded-full bg-black/20 blur-2xl" />
        <div className="absolute inset-0 flex items-center justify-center text-[80px] group-hover:scale-110 transition-transform duration-700 select-none">
          {hotel.emoji}
        </div>

        {/* Top badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {hotel.badge && (
            <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${hotel.badgeColor}`}>{hotel.badge}</span>
          )}
          {discount > 0 && (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-red-500 text-white">{discount}% OFF</span>
          )}
          {hotel.isNew && (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-violet-500 text-white">New</span>
          )}
        </div>

        {/* Wishlist */}
        <button
          onClick={(e) => { e.preventDefault(); setSaved((s) => !s); }}
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center hover:bg-black/60 transition-all"
        >
          <svg className={`w-4 h-4 transition-colors ${saved ? "text-rose-400 fill-current" : "text-white"}`}
            fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
        </button>

        {/* Stars */}
        <div className="absolute bottom-3 left-3 flex items-center gap-0.5">
          {Array.from({ length: hotel.stars }).map((_, i) => (
            <svg key={i} className="w-3.5 h-3.5 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
          ))}
          <span className="text-white/80 text-xs ml-1">{hotel.stars}-star</span>
        </div>

        {/* Low rooms pulse */}
        {hotel.availableRooms <= 3 && (
          <div className="absolute bottom-3 right-3 flex items-center gap-1.5 bg-black/50 backdrop-blur-sm rounded-full px-2.5 py-1">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping" />
            <span className="text-rose-300 text-[10px] font-semibold">Only {hotel.availableRooms} left</span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-col flex-1 p-5 gap-4">
        {/* Name & location */}
        <div>
          {hotel.brand && <p className="text-xs text-sky-400 font-medium mb-0.5">{hotel.brand}</p>}
          <h3 className="font-bold text-white text-base leading-tight">{hotel.name}</h3>
          <div className="flex items-center gap-1.5 mt-1">
            <svg className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            </svg>
            <span className="text-slate-400 text-xs">{hotel.location}, {hotel.city}, {hotel.country}</span>
          </div>
          <p className="text-slate-600 text-xs mt-0.5">{hotel.distanceFromCenter} km from centre</p>
        </div>

        {/* Amenities */}
        <div className="flex flex-wrap gap-1.5">
          {hotel.amenities.slice(0, 5).map((key) => {
            const a = AMENITY_MAP[key];
            return a ? (
              <span key={key} className="flex items-center gap-1 px-2 py-1 bg-slate-800 border border-slate-700 rounded-lg text-[11px] text-slate-300">
                <span>{a.icon}</span>{a.label}
              </span>
            ) : null;
          })}
          {hotel.amenities.length > 5 && (
            <span className="px-2 py-1 bg-slate-800 border border-slate-700 rounded-lg text-[11px] text-slate-500">
              +{hotel.amenities.length - 5} more
            </span>
          )}
        </div>

        {/* Perks row */}
        <div className="flex flex-wrap gap-2">
          {hotel.freeCancellation && (
            <span className="text-emerald-400 text-[11px] flex items-center gap-1">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>Free cancellation
            </span>
          )}
          {hotel.breakfastIncluded && (
            <span className="text-emerald-400 text-[11px] flex items-center gap-1">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>Breakfast included
            </span>
          )}
        </div>

        {/* Rating + price + CTA */}
        <div className="mt-auto pt-4 border-t border-slate-800 flex items-end justify-between gap-3">
          {/* Rating */}
          <div className="flex items-center gap-2">
            <span className={`text-white text-xs font-bold px-2 py-1 rounded-lg ${reviewColor(hotel.rating)}`}>
              {hotel.rating.toFixed(1)}
            </span>
            <div>
              <p className="text-white text-xs font-semibold">{hotel.reviewLabel}</p>
              <p className="text-slate-600 text-[10px]">{hotel.reviewCount.toLocaleString()} reviews</p>
            </div>
          </div>

          {/* Price + CTA */}
          <div className="text-right">
            {hotel.originalPrice && (
              <p className="text-slate-600 text-xs line-through">{fmt(hotel.originalPrice)}/night</p>
            )}
            <p className="text-white font-extrabold text-lg leading-none">{fmt(hotel.pricePerNight)}</p>
            <p className="text-slate-500 text-[10px]">per night · {fmt(total)} total</p>
            <Link
              href={`/hotels/${hotel.id}`}
              className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500
                text-white text-xs font-bold rounded-xl transition-all duration-150 active:scale-95 shadow-lg shadow-blue-900/30"
            >
              Book Room
              <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Hotel Card — List variant
// ─────────────────────────────────────────────────────────────────────────────

function HotelCardList({ hotel, nights, rooms }: { hotel: Hotel; nights: number; rooms: number }) {
  const [saved, setSaved] = useState(false);
  const total    = hotel.pricePerNight * nights * rooms;
  const discount = hotel.originalPrice ? Math.round(((hotel.originalPrice - hotel.pricePerNight) / hotel.originalPrice) * 100) : 0;

  return (
    <div className="group bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl overflow-hidden flex flex-col sm:flex-row transition-all duration-300 hover:shadow-xl hover:shadow-black/40">
      {/* Image */}
      <div className={`relative sm:w-64 lg:w-72 h-44 sm:h-auto flex-shrink-0 bg-gradient-to-br ${hotel.gradient} overflow-hidden`}>
        <div className="absolute inset-0 flex items-center justify-center text-[72px] group-hover:scale-105 transition-transform duration-700 select-none">
          {hotel.emoji}
        </div>
        <div className="absolute top-3 left-3 flex gap-1.5 flex-col">
          {hotel.badge && <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${hotel.badgeColor}`}>{hotel.badge}</span>}
          {discount > 0 && <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-red-500 text-white">{discount}% OFF</span>}
        </div>
        <button
          onClick={(e) => { e.preventDefault(); setSaved((s) => !s); }}
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center hover:bg-black/60 transition-all"
        >
          <svg className={`w-4 h-4 ${saved ? "text-rose-400 fill-current" : "text-white"}`}
            fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
        </button>
        {hotel.availableRooms <= 3 && (
          <div className="absolute bottom-3 left-3 flex items-center gap-1.5 bg-black/50 backdrop-blur-sm rounded-full px-2.5 py-1">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping" />
            <span className="text-rose-300 text-[10px] font-semibold">Only {hotel.availableRooms} left</span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-col flex-1 p-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          {/* Left info */}
          <div className="flex-1 min-w-0">
            {hotel.brand && <p className="text-xs text-sky-400 font-medium mb-0.5">{hotel.brand}</p>}
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-white text-lg leading-tight">{hotel.name}</h3>
              <div className="flex items-center gap-0.5">
                {Array.from({ length: hotel.stars }).map((_, i) => (
                  <svg key={i} className="w-3.5 h-3.5 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-1.5 mt-1">
              <svg className="w-3.5 h-3.5 text-slate-500" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              </svg>
              <span className="text-slate-400 text-sm">{hotel.location}, {hotel.city}, {hotel.country}</span>
              <span className="text-slate-700 text-xs">· {hotel.distanceFromCenter} km from centre</span>
            </div>
            <p className="text-slate-400 text-sm mt-2 leading-relaxed line-clamp-2">{hotel.tagline}</p>
          </div>

          {/* Right: rating + price */}
          <div className="flex flex-col items-end gap-1 flex-shrink-0 text-right">
            <div className="flex items-center gap-2">
              <span className="text-slate-400 text-sm">{hotel.reviewLabel}</span>
              <span className={`text-white text-sm font-bold px-2.5 py-1 rounded-lg ${reviewColor(hotel.rating)}`}>
                {hotel.rating.toFixed(1)}
              </span>
            </div>
            <p className="text-slate-600 text-xs">{hotel.reviewCount.toLocaleString()} reviews</p>
            <div className="mt-2">
              {hotel.originalPrice && (
                <p className="text-slate-600 text-xs line-through text-right">{fmt(hotel.originalPrice)}/night</p>
              )}
              <p className="text-white font-extrabold text-2xl leading-none">{fmt(hotel.pricePerNight)}</p>
              <p className="text-slate-500 text-xs">/night · {fmt(total)} total ({nights}n)</p>
            </div>
          </div>
        </div>

        {/* Amenities + perks row */}
        <div className="flex flex-wrap gap-1.5 mt-4">
          {hotel.amenities.slice(0, 7).map((key) => {
            const a = AMENITY_MAP[key];
            return a ? (
              <span key={key} className="flex items-center gap-1 px-2.5 py-1 bg-slate-800 border border-slate-700 rounded-lg text-xs text-slate-300">
                {a.icon} {a.label}
              </span>
            ) : null;
          })}
          {hotel.amenities.length > 7 && (
            <span className="px-2.5 py-1 bg-slate-800 border border-slate-700 rounded-lg text-xs text-slate-500">
              +{hotel.amenities.length - 7} more
            </span>
          )}
        </div>

        {/* Perks + CTA */}
        <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-800 flex-wrap gap-3">
          <div className="flex flex-wrap gap-3">
            {hotel.freeCancellation && (
              <span className="text-emerald-400 text-xs flex items-center gap-1">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>Free cancellation
              </span>
            )}
            {hotel.breakfastIncluded && (
              <span className="text-emerald-400 text-xs flex items-center gap-1">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>Breakfast included
              </span>
            )}
            <span className="text-slate-500 text-xs">Popular with {hotel.popularWith}</span>
          </div>

          <Link
            href={`/hotels/${hotel.id}`}
            className="px-6 py-2.5 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500
              text-white text-sm font-bold rounded-xl transition-all duration-150 active:scale-95 shadow-lg shadow-blue-900/30 flex items-center gap-2"
          >
            Book Room
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Skeleton loaders
// ─────────────────────────────────────────────────────────────────────────────

function SkeletonGrid() {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
      <div className="h-52 skeleton" />
      <div className="p-5 space-y-3">
        <div className="h-4 w-3/4 skeleton rounded-lg" />
        <div className="h-3 w-1/2 skeleton rounded-lg" />
        <div className="flex gap-2">
          {[1,2,3].map((i) => <div key={i} className="h-6 w-20 skeleton rounded-lg" />)}
        </div>
        <div className="h-8 w-full skeleton rounded-xl mt-2" />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Active filter chip
// ─────────────────────────────────────────────────────────────────────────────

function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-500/15 border border-sky-500/30 text-sky-300 text-xs font-medium rounded-full">
      {label}
      <button onClick={onRemove} className="hover:text-white transition-colors">
        <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main page
// ─────────────────────────────────────────────────────────────────────────────

export default function HotelsPage() {
  // ── Search state ──────────────────────────────────────────────────────────
  const [locationQuery, setLocationQuery] = useState("");
  const [checkIn,  setCheckIn]  = useState(tomorrowStr);
  const [checkOut, setCheckOut] = useState(dayAfterStr);
  const [rooms,    setRooms]    = useState(1);
  const [adults,   setAdults]   = useState(2);
  const [children, setChildren] = useState(0);

  // ── UI state ─────────────────────────────────────────────────────────────
  const [viewMode,      setViewMode]      = useState<ViewMode>("grid");
  const [sortKey,       setSortKey]       = useState<SortKey>("recommended");
  const [showFilters,   setShowFilters]   = useState(false); // mobile drawer
  const [loading,       setLoading]       = useState(false);
  const [currentPage,   setCurrentPage]   = useState(1);
  const PER_PAGE = 9;

  // ── Filter state ─────────────────────────────────────────────────────────
  const [filterSearch,     setFilterSearch]     = useState("");
  const [filterContinents, setFilterContinents] = useState<Set<string>>(new Set());
  const [filterStars,      setFilterStars]      = useState<Set<number>>(new Set());
  const [filterPriceMin,   setFilterPriceMin]   = useState(0);
  const [filterPriceMax,   setFilterPriceMax]   = useState(1500);
  const [filterAmenities,  setFilterAmenities]  = useState<Set<string>>(new Set());
  const [filterMinRating,  setFilterMinRating]  = useState(0);
  const [filterFreeCancel, setFilterFreeCancel] = useState(false);
  const [filterBreakfast,  setFilterBreakfast]  = useState(false);

  const nights = nightsBetween(checkIn, checkOut);

  // Sync checkout when checkin changes
  const handleCheckIn = useCallback((d: string) => {
    setCheckIn(d);
    if (d >= checkOut) setCheckOut(addDays(d, 1));
  }, [checkOut]);

  // Simulate search load
  const handleSearch = () => {
    setLoading(true);
    setCurrentPage(1);
    setTimeout(() => setLoading(false), 800);
  };

  // Toggle helpers
  const toggleSet = <T,>(set: Set<T>, val: T): Set<T> => {
    const n = new Set(set);
    n.has(val) ? n.delete(val) : n.add(val);
    return n;
  };

  // ── Filter + sort pipeline ─────────────────────────────────────────────
  const filtered = useMemo(() => {
    let list = [...HOTELS];

    // Location search (name, city, country, continent)
    const q = (locationQuery || filterSearch).toLowerCase().trim();
    if (q) list = list.filter((h) =>
      h.name.toLowerCase().includes(q) ||
      h.city.toLowerCase().includes(q) ||
      h.country.toLowerCase().includes(q) ||
      h.continent.toLowerCase().includes(q) ||
      h.location.toLowerCase().includes(q)
    );

    if (filterContinents.size > 0) list = list.filter((h) => filterContinents.has(h.continent));
    if (filterStars.size > 0) list = list.filter((h) => filterStars.has(h.stars));
    list = list.filter((h) => h.pricePerNight >= filterPriceMin && h.pricePerNight <= filterPriceMax);
    if (filterAmenities.size > 0) list = list.filter((h) => [...filterAmenities].every((a) => h.amenities.includes(a)));
    if (filterMinRating > 0) list = list.filter((h) => h.rating >= filterMinRating);
    if (filterFreeCancel) list = list.filter((h) => h.freeCancellation);
    if (filterBreakfast) list = list.filter((h) => h.breakfastIncluded);

    // Sort
    switch (sortKey) {
      case "price_asc":  list.sort((a, b) => a.pricePerNight - b.pricePerNight); break;
      case "price_desc": list.sort((a, b) => b.pricePerNight - a.pricePerNight); break;
      case "rating":     list.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount); break;
      case "stars":      list.sort((a, b) => b.stars - a.stars); break;
      case "newest":     list.sort((a, b) => Number(b.isNew) - Number(a.isNew)); break;
      default: /* recommended — original order */ break;
    }

    return list;
  }, [locationQuery, filterSearch, filterContinents, filterStars, filterPriceMin, filterPriceMax, filterAmenities, filterMinRating, filterFreeCancel, filterBreakfast, sortKey]);

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const paginated  = filtered.slice((currentPage - 1) * PER_PAGE, currentPage * PER_PAGE);

  // Active filter chips
  const activeChips: { label: string; remove: () => void }[] = [];
  if (locationQuery) activeChips.push({ label: locationQuery, remove: () => setLocationQuery("") });
  filterContinents.forEach((c) => activeChips.push({ label: c, remove: () => setFilterContinents((s) => toggleSet(s, c)) }));
  filterStars.forEach((s) => activeChips.push({ label: `${s}★`, remove: () => setFilterStars((st) => toggleSet(st, s)) }));
  filterAmenities.forEach((a) => activeChips.push({ label: AMENITY_MAP[a]?.label ?? a, remove: () => setFilterAmenities((s) => toggleSet(s, a)) }));
  if (filterMinRating > 0) activeChips.push({ label: `Rating ${filterMinRating}+`, remove: () => setFilterMinRating(0) });
  if (filterFreeCancel) activeChips.push({ label: "Free Cancellation", remove: () => setFilterFreeCancel(false) });
  if (filterBreakfast)  activeChips.push({ label: "Breakfast Included", remove: () => setFilterBreakfast(false)  });

  const clearAllFilters = () => {
    setLocationQuery(""); setFilterSearch(""); setFilterContinents(new Set());
    setFilterStars(new Set()); setFilterPriceMin(0); setFilterPriceMax(1500);
    setFilterAmenities(new Set()); setFilterMinRating(0);
    setFilterFreeCancel(false); setFilterBreakfast(false); setCurrentPage(1);
  };

  // ── Price slider thumb ───────────────────────────────────────────────────
  const sliderRef = useRef<HTMLDivElement>(null);

  function getSliderPct(e: React.PointerEvent): number {
    const rect = sliderRef.current!.getBoundingClientRect();
    return Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  }

  const MAX_PRICE = 1500;

  // ── Filter sidebar (shared between desktop and mobile) ────────────────────
  const FilterSidebar = (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-white">Filters</h2>
        {activeChips.length > 0 && (
          <button onClick={clearAllFilters} className="text-xs text-sky-400 hover:text-sky-300 transition-colors">
            Clear all
          </button>
        )}
      </div>

      {/* Quick search within sidebar */}
      <div className="relative">
        <input
          type="text" value={filterSearch} onChange={(e) => { setFilterSearch(e.target.value); setCurrentPage(1); }}
          placeholder="Search hotels…"
          className="w-full bg-slate-800 border border-slate-700 focus:border-sky-500 rounded-xl px-4 py-2.5 pl-9 text-sm text-white placeholder-slate-500 outline-none transition-colors"
        />
        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </div>

      {/* Price range */}
      <FilterSection title="Price per Night">
        <div className="px-1 pt-2">
          <div className="flex justify-between text-xs text-slate-400 mb-4">
            <span className="font-semibold text-white">{fmt(filterPriceMin)}</span>
            <span className="font-semibold text-white">{fmt(filterPriceMax)}{filterPriceMax >= MAX_PRICE ? "+" : ""}</span>
          </div>
          {/* Dual thumb slider */}
          <div ref={sliderRef} className="relative h-2 bg-slate-700 rounded-full cursor-pointer">
            <div
              className="absolute h-full bg-gradient-to-r from-sky-500 to-blue-500 rounded-full"
              style={{ left: `${(filterPriceMin / MAX_PRICE) * 100}%`, right: `${100 - (filterPriceMax / MAX_PRICE) * 100}%` }}
            />
            {/* Min thumb */}
            <div
              className="absolute w-5 h-5 bg-white rounded-full shadow-lg border-2 border-sky-500 -translate-y-1.5 -translate-x-2.5 cursor-grab active:cursor-grabbing touch-none"
              style={{ left: `${(filterPriceMin / MAX_PRICE) * 100}%` }}
              onPointerDown={(e) => {
                (e.target as HTMLElement).setPointerCapture(e.pointerId);
                const move = (ev: PointerEvent) => {
                  const pct = getSliderPct(ev as unknown as React.PointerEvent);
                  const val = Math.round(pct * MAX_PRICE / 50) * 50;
                  setFilterPriceMin(Math.min(val, filterPriceMax - 50));
                  setCurrentPage(1);
                };
                const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
                window.addEventListener("pointermove", move);
                window.addEventListener("pointerup", up);
              }}
            />
            {/* Max thumb */}
            <div
              className="absolute w-5 h-5 bg-white rounded-full shadow-lg border-2 border-sky-500 -translate-y-1.5 -translate-x-2.5 cursor-grab active:cursor-grabbing touch-none"
              style={{ left: `${(filterPriceMax / MAX_PRICE) * 100}%` }}
              onPointerDown={(e) => {
                (e.target as HTMLElement).setPointerCapture(e.pointerId);
                const move = (ev: PointerEvent) => {
                  const pct = getSliderPct(ev as unknown as React.PointerEvent);
                  const val = Math.round(pct * MAX_PRICE / 50) * 50;
                  setFilterPriceMax(Math.max(val, filterPriceMin + 50));
                  setCurrentPage(1);
                };
                const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
                window.addEventListener("pointermove", move);
                window.addEventListener("pointerup", up);
              }}
            />
          </div>
          <div className="flex gap-2 mt-5">
            {[100, 200, 400, 800].map((p) => (
              <button key={p} onClick={() => { setFilterPriceMax(p); setCurrentPage(1); }}
                className={`flex-1 text-center py-1.5 text-[11px] rounded-lg border transition-colors
                  ${filterPriceMax === p ? "border-sky-500 text-sky-400 bg-sky-500/10" : "border-slate-700 text-slate-500 hover:border-slate-600 hover:text-slate-300"}`}>
                ≤{fmt(p)}
              </button>
            ))}
          </div>
        </div>
      </FilterSection>

      {/* Star rating */}
      <FilterSection title="Star Rating">
        {STAR_OPTIONS.map((s) => (
          <CheckPill key={s} checked={filterStars.has(s)} onChange={() => { setFilterStars((st) => toggleSet(st, s)); setCurrentPage(1); }}>
            <span className="flex items-center gap-1">
              {Array.from({ length: s }).map((_, i) => (
                <svg key={i} className="w-3 h-3 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              ))}
              <span className="text-slate-400 text-xs ml-1">{s === 5 ? "Only 5-star" : `${s}+ stars`}</span>
            </span>
          </CheckPill>
        ))}
      </FilterSection>

      {/* Guest rating */}
      <FilterSection title="Guest Rating">
        {[4.8, 4.5, 4.0, 3.5].map((r) => (
          <CheckPill key={r} checked={filterMinRating === r} onChange={() => { setFilterMinRating(filterMinRating === r ? 0 : r); setCurrentPage(1); }}>
            <span className="text-xs">
              {r >= 4.8 ? "Exceptional" : r >= 4.5 ? "Excellent" : r >= 4.0 ? "Very Good" : "Good"}
              <span className="text-slate-500 ml-1">{r}+</span>
            </span>
          </CheckPill>
        ))}
      </FilterSection>

      {/* Amenities */}
      <FilterSection title="Amenities">
        {AMENITY_FILTER_KEYS.map((key) => {
          const a = AMENITY_MAP[key];
          return a ? (
            <CheckPill key={key} checked={filterAmenities.has(key)} onChange={() => { setFilterAmenities((s) => toggleSet(s, key)); setCurrentPage(1); }}>
              <span className="text-xs">{a.icon} {a.label}</span>
            </CheckPill>
          ) : null;
        })}
      </FilterSection>

      {/* Continent */}
      <FilterSection title="Continent" defaultOpen={false}>
        {CONTINENTS.map((c) => (
          <CheckPill key={c} checked={filterContinents.has(c)} onChange={() => { setFilterContinents((s) => toggleSet(s, c)); setCurrentPage(1); }}>
            <span className="text-xs">{c}</span>
          </CheckPill>
        ))}
      </FilterSection>

      {/* Special filters */}
      <FilterSection title="Special Offers" defaultOpen={false}>
        <CheckPill checked={filterFreeCancel} onChange={() => { setFilterFreeCancel((v) => !v); setCurrentPage(1); }}>
          <span className="text-xs">Free Cancellation</span>
        </CheckPill>
        <CheckPill checked={filterBreakfast} onChange={() => { setFilterBreakfast((v) => !v); setCurrentPage(1); }}>
          <span className="text-xs">Breakfast Included</span>
        </CheckPill>
      </FilterSection>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">

      {/* ── Hero / Search bar ───────────────────────────────────────── */}
      <div className="bg-hero-gradient border-b border-slate-800 relative overflow-hidden">
        {/* Decorative blobs */}
        <div className="absolute top-0 left-1/4 w-96 h-96 rounded-full bg-sky-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-64 h-64 rounded-full bg-blue-600/10 blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 relative">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm text-slate-400 mb-6">
            <Link href="/" className="hover:text-white transition-colors">Home</Link>
            <span className="text-slate-700">/</span>
            <span className="text-sky-400 font-medium">Hotels</span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end gap-8">
            <div>
              <h1 className="text-4xl md:text-5xl font-extrabold text-white leading-tight">
                Find Your<br />
                <span className="text-gradient">Perfect Hotel</span>
              </h1>
              <p className="mt-3 text-slate-300 text-lg max-w-md">
                {HOTELS.length}+ handpicked hotels across {new Set(HOTELS.map((h) => h.continent)).size} continents. Best price guaranteed.
              </p>
            </div>

            {/* Stats strip */}
            <div className="flex flex-wrap gap-6 lg:ml-auto">
              {[
                { value: "20+", label: "Luxury Hotels" },
                { value: "15", label: "Countries" },
                { value: "4.8★", label: "Avg Rating" },
                { value: "Free", label: "Cancellation" },
              ].map((s) => (
                <div key={s.label} className="text-center">
                  <p className="text-2xl font-extrabold text-white">{s.value}</p>
                  <p className="text-slate-400 text-xs">{s.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* ── Search panel ─────────────────────────────────────────── */}
          <div className="mt-8 bg-slate-900/80 backdrop-blur-xl border border-slate-700 rounded-2xl p-4 shadow-2xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Location */}
              <div className="relative sm:col-span-2 lg:col-span-1">
                <input
                  type="text"
                  value={locationQuery}
                  onChange={(e) => setLocationQuery(e.target.value)}
                  placeholder="City, country or hotel name"
                  className="w-full bg-slate-800 border border-slate-700 focus:border-sky-500 rounded-xl px-4 py-3 pl-10 text-sm text-white placeholder-slate-500 outline-none transition-colors"
                />
                <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-sky-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                </svg>
              </div>

              {/* Check-in */}
              <MiniCalendar value={checkIn} onChange={handleCheckIn} minDate={todayStr} label="Check-in" />

              {/* Check-out */}
              <MiniCalendar value={checkOut} onChange={(d) => { setCheckOut(d); }} minDate={addDays(checkIn, 1)} label="Check-out" />

              {/* Guests & rooms + search button */}
              <div className="flex gap-2 sm:col-span-2 lg:col-span-1">
                <div className="flex-1">
                  <GuestRoomPicker rooms={rooms} adults={adults} children={children}
                    onRooms={setRooms} onAdults={setAdults} onChildren={setChildren} />
                </div>
                <button
                  onClick={handleSearch}
                  className="px-5 py-3 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500
                    text-white font-bold rounded-xl transition-all duration-150 active:scale-95 shadow-xl shadow-blue-900/40 flex-shrink-0"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Stay summary */}
            {checkIn && checkOut && (
              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-400 border-t border-slate-800 pt-3">
                <span>📅 {fmtDate(checkIn)} → {fmtDate(checkOut)}</span>
                <span className="text-slate-700">·</span>
                <span>🌙 {nights} night{nights > 1 ? "s" : ""}</span>
                <span className="text-slate-700">·</span>
                <span>🛏 {rooms} room{rooms > 1 ? "s" : ""}</span>
                <span className="text-slate-700">·</span>
                <span>👥 {adults + children} guest{adults + children > 1 ? "s" : ""}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Main content ────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex gap-8">

          {/* ── Desktop filter sidebar ─────────────────────────────── */}
          <aside className="hidden lg:block w-64 xl:w-72 flex-shrink-0">
            <div className="sticky top-4 bg-slate-900 border border-slate-800 rounded-2xl p-5">
              {FilterSidebar}
            </div>
          </aside>

          {/* ── Results column ─────────────────────────────────────── */}
          <div className="flex-1 min-w-0 space-y-6">

            {/* Toolbar row */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-white font-bold text-lg">
                  {loading ? "Searching…" : (
                    <>{filtered.length} hotel{filtered.length !== 1 ? "s" : ""} found</>
                  )}
                </p>
                {!loading && (
                  <p className="text-slate-500 text-xs mt-0.5">
                    {nights} night{nights > 1 ? "s" : ""} · {rooms} room{rooms > 1 ? "s" : ""} · {fmt(0)}–{fmt(MAX_PRICE)}/night
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {/* Mobile filter button */}
                <button
                  onClick={() => setShowFilters(true)}
                  className="lg:hidden flex items-center gap-2 px-4 py-2 bg-slate-800 border border-slate-700 hover:border-slate-600 rounded-xl text-sm text-slate-300 font-medium transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                  </svg>
                  Filters
                  {activeChips.length > 0 && (
                    <span className="bg-sky-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                      {activeChips.length}
                    </span>
                  )}
                </button>

                {/* Sort dropdown */}
                <div className="relative">
                  <select
                    value={sortKey}
                    onChange={(e) => { setSortKey(e.target.value as SortKey); setCurrentPage(1); }}
                    className="appearance-none bg-slate-800 border border-slate-700 hover:border-slate-600 rounded-xl px-4 py-2 pr-8 text-sm text-slate-300 focus:outline-none focus:border-sky-500 transition-colors cursor-pointer"
                  >
                    {SORT_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                  <svg className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </div>

                {/* View mode toggle */}
                <div className="flex items-center bg-slate-800 border border-slate-700 rounded-xl p-1 gap-1">
                  {(["grid", "list"] as ViewMode[]).map((m) => (
                    <button
                      key={m}
                      onClick={() => setViewMode(m)}
                      className={`p-2 rounded-lg transition-all duration-150 ${viewMode === m ? "bg-sky-500 text-white" : "text-slate-500 hover:text-white"}`}
                    >
                      {m === "grid" ? (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                        </svg>
                      ) : (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                        </svg>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Active filter chips */}
            {activeChips.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {activeChips.map((c) => <FilterChip key={c.label} label={c.label} onRemove={c.remove} />)}
                <button onClick={clearAllFilters} className="text-xs text-slate-500 hover:text-white underline transition-colors">
                  Clear all
                </button>
              </div>
            )}

            {/* Results */}
            {loading ? (
              <div className={viewMode === "grid"
                ? "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5"
                : "flex flex-col gap-4"}>
                {Array.from({ length: 6 }).map((_, i) => <SkeletonGrid key={i} />)}
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 gap-5 text-center">
                <div className="text-7xl">🏨</div>
                <h3 className="text-2xl font-bold text-white">No hotels match your filters</h3>
                <p className="text-slate-400 max-w-sm">Try adjusting your dates, budget, or location. Our team adds new properties every week.</p>
                <button onClick={clearAllFilters}
                  className="px-6 py-3 bg-sky-500 hover:bg-sky-400 text-white font-bold rounded-xl transition-colors">
                  Clear all filters
                </button>
              </div>
            ) : (
              <>
                <div className={viewMode === "grid"
                  ? "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5"
                  : "flex flex-col gap-4"}>
                  {paginated.map((hotel) =>
                    viewMode === "grid"
                      ? <HotelCardGrid key={hotel.id} hotel={hotel} nights={nights} rooms={rooms} />
                      : <HotelCardList key={hotel.id} hotel={hotel} nights={nights} rooms={rooms} />
                  )}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 pt-4">
                    <button
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="p-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-400 hover:text-white hover:border-slate-600 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>

                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
                      const show = p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1;
                      const ellipsis = !show && (p === 2 || p === totalPages - 1);
                      if (ellipsis) return <span key={p} className="text-slate-600 px-1">…</span>;
                      if (!show) return null;
                      return (
                        <button
                          key={p}
                          onClick={() => setCurrentPage(p)}
                          aria-current={p === currentPage ? "page" : undefined}
                          className={`w-10 h-10 rounded-xl text-sm font-semibold transition-all duration-150
                            ${p === currentPage
                              ? "bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-lg shadow-blue-900/30"
                              : "bg-slate-800 border border-slate-700 text-slate-400 hover:text-white hover:border-slate-600"}`}
                        >
                          {p}
                        </button>
                      );
                    })}

                    <button
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="p-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-400 hover:text-white hover:border-slate-600 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── Mobile filter drawer ─────────────────────────────────────── */}
      {showFilters && (
        <div className="fixed inset-0 z-[80] lg:hidden">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowFilters(false)} />
          {/* Drawer */}
          <div className="absolute bottom-0 left-0 right-0 max-h-[88vh] bg-slate-900 border-t border-slate-800 rounded-t-3xl flex flex-col animate-fade-up overflow-hidden">
            {/* Handle */}
            <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-slate-800 flex-shrink-0">
              <h2 className="text-white font-bold">Filters</h2>
              <button onClick={() => setShowFilters(false)} className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="overflow-y-auto flex-1 p-5">
              {FilterSidebar}
            </div>
            <div className="px-5 pb-6 pt-3 border-t border-slate-800 flex-shrink-0">
              <button
                onClick={() => setShowFilters(false)}
                className="w-full py-3.5 bg-gradient-to-r from-sky-500 to-blue-600 text-white font-bold rounded-xl"
              >
                Show {filtered.length} hotel{filtered.length !== 1 ? "s" : ""}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
