"use client";

import Link from "next/link";
import { useCallback, useMemo, useRef, useState } from "react";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type BookingStatus = "confirmed" | "pending" | "completed" | "cancelled" | "refunded";
type BookingType   = "tour" | "hotel" | "flight";
type NavSection    = "overview" | "bookings" | "saved" | "profile" | "notifications" | "support";

interface Booking {
  id: string;
  reference: string;
  type: BookingType;
  name: string;
  subtitle: string;
  destination: string;
  country: string;
  emoji: string;
  gradient: string;
  status: BookingStatus;
  departureDate: string;
  returnDate: string;
  guests: number;
  rooms?: number;
  totalPaid: number;
  currency: string;
  bookingDate: string;
  paymentMethod: string;
  canCancel: boolean;
  hasTicket: boolean;
  hasInvoice: boolean;
  rating?: number;       // if completed, user may have rated it
  nights?: number;
  guide?: string;
  flightNumber?: string;
}

interface SavedTrip {
  id: number;
  type: BookingType;
  name: string;
  destination: string;
  country: string;
  emoji: string;
  gradient: string;
  price: number;
  originalPrice?: number;
  duration: string;
  rating: number;
  savedAt: string;
  badge?: string;
}

interface Notification {
  id: number;
  type: "info" | "success" | "warning" | "promo";
  title: string;
  body: string;
  time: string;
  read: boolean;
  icon: string;
}

interface UserProfile {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  nationality: string;
  passportNumber: string;
  passportExpiry: string;
  avatar: string;
  memberSince: string;
  tier: "Silver" | "Gold" | "Platinum" | "Diamond";
  rewardPoints: number;
  currency: string;
  language: string;
  emailNotifications: boolean;
  smsNotifications: boolean;
  twoFactorEnabled: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// Mock data
// ─────────────────────────────────────────────────────────────────────────────

const USER: UserProfile = {
  firstName: "Alexandra",
  lastName: "Chen",
  email: "alex.chen@example.com",
  phone: "+1 (415) 555-0192",
  dateOfBirth: "1990-03-15",
  nationality: "American",
  passportNumber: "A98765432",
  passportExpiry: "2028-03-14",
  avatar: "👩‍💻",
  memberSince: "January 2022",
  tier: "Gold",
  rewardPoints: 12_480,
  currency: "USD",
  language: "English",
  emailNotifications: true,
  smsNotifications: false,
  twoFactorEnabled: true,
};

const BOOKINGS: Booking[] = [
  {
    id: "b1", reference: "TRV-A3F9D2K1", type: "tour",
    name: "Japan Cherry Blossom Tour", subtitle: "Tokyo · Kyoto · Osaka",
    destination: "Tokyo", country: "Japan",
    emoji: "🌸", gradient: "from-pink-500 via-rose-600 to-purple-700",
    status: "confirmed",
    departureDate: "2025-04-05", returnDate: "2025-04-17",
    guests: 2, totalPaid: 6398, currency: "USD",
    bookingDate: "2025-01-12", paymentMethod: "Visa ···4242",
    canCancel: true, hasTicket: true, hasInvoice: true,
    guide: "Yuki Tanaka",
  },
  {
    id: "b2", reference: "TRV-B7C2E5M9", type: "hotel",
    name: "The Grand Parisian", subtitle: "Luxury Collection · 5-Star",
    destination: "Paris", country: "France",
    emoji: "🗼", gradient: "from-blue-600 via-indigo-700 to-purple-800",
    status: "pending",
    departureDate: "2025-03-20", returnDate: "2025-03-25",
    guests: 2, rooms: 1, nights: 5, totalPaid: 2100, currency: "USD",
    bookingDate: "2025-02-01", paymentMethod: "Mastercard ···8819",
    canCancel: true, hasTicket: false, hasInvoice: true,
  },
  {
    id: "b3", reference: "TRV-C4H8P3N7", type: "tour",
    name: "European Highlights", subtitle: "Paris · Rome · Barcelona",
    destination: "Paris", country: "Multi-country",
    emoji: "🗼", gradient: "from-blue-600 via-indigo-700 to-purple-800",
    status: "completed",
    departureDate: "2024-09-10", returnDate: "2024-09-20",
    guests: 2, totalPaid: 4998, currency: "USD",
    bookingDate: "2024-06-15", paymentMethod: "Visa ···4242",
    canCancel: false, hasTicket: true, hasInvoice: true,
    rating: 5, guide: "Marco Rossi",
  },
  {
    id: "b4", reference: "TRV-D9K1R6Q2", type: "flight",
    name: "New York → London",
    subtitle: "British Airways BA178 · Economy",
    destination: "London", country: "UK",
    emoji: "✈️", gradient: "from-slate-600 via-blue-700 to-indigo-800",
    status: "completed",
    departureDate: "2024-07-04", returnDate: "2024-07-04",
    guests: 1, totalPaid: 642, currency: "USD",
    bookingDate: "2024-05-10", paymentMethod: "PayPal",
    canCancel: false, hasTicket: true, hasInvoice: true,
    rating: 4, flightNumber: "BA178",
  },
  {
    id: "b5", reference: "TRV-E2M5T8W4", type: "tour",
    name: "Moroccan Desert Journey", subtitle: "Marrakech · Sahara · Fez",
    destination: "Marrakech", country: "Morocco",
    emoji: "🐪", gradient: "from-orange-500 via-rose-600 to-red-700",
    status: "cancelled",
    departureDate: "2024-11-15", returnDate: "2024-11-23",
    guests: 3, totalPaid: 0, currency: "USD",
    bookingDate: "2024-08-20", paymentMethod: "Visa ···4242",
    canCancel: false, hasTicket: false, hasInvoice: true,
  },
  {
    id: "b6", reference: "TRV-F6N3S0X8", type: "hotel",
    name: "Bali Jungle Eco Lodge", subtitle: "Ubud · Indonesia",
    destination: "Ubud", country: "Indonesia",
    emoji: "🌿", gradient: "from-green-500 via-emerald-600 to-teal-800",
    status: "completed",
    departureDate: "2024-02-14", returnDate: "2024-02-21",
    guests: 2, rooms: 1, nights: 7, totalPaid: 1155, currency: "USD",
    bookingDate: "2023-12-01", paymentMethod: "Apple Pay",
    canCancel: false, hasTicket: true, hasInvoice: true,
    rating: 5,
  },
  {
    id: "b7", reference: "TRV-G1P7Y4Z3", type: "tour",
    name: "Iceland Ring Road", subtitle: "Reykjavík · Golden Circle · Glaciers",
    destination: "Reykjavík", country: "Iceland",
    emoji: "🌌", gradient: "from-violet-600 via-purple-700 to-indigo-900",
    status: "confirmed",
    departureDate: "2025-07-12", returnDate: "2025-07-22",
    guests: 2, totalPaid: 6998, currency: "USD",
    bookingDate: "2025-02-28", paymentMethod: "Mastercard ···8819",
    canCancel: true, hasTicket: true, hasInvoice: true,
    guide: "Sigrid Magnusson",
  },
];

const SAVED_TRIPS: SavedTrip[] = [
  {
    id: 1, type: "tour", name: "Patagonia Adventure Trek",
    destination: "Torres del Paine", country: "Chile",
    emoji: "🏔️", gradient: "from-sky-600 via-blue-700 to-indigo-900",
    price: 2899, duration: "11 Days", rating: 4.9, savedAt: "2025-01-28", badge: "Adventure",
  },
  {
    id: 2, type: "hotel", name: "Santorini Caldera Suites",
    destination: "Oia", country: "Greece",
    emoji: "🏛️", gradient: "from-sky-500 via-blue-600 to-indigo-800",
    price: 620, originalPrice: 720, duration: "Per Night", rating: 4.9, savedAt: "2025-02-10", badge: "Luxury",
  },
  {
    id: 3, type: "tour", name: "African Safari Classic",
    destination: "Serengeti", country: "Tanzania",
    emoji: "🦁", gradient: "from-green-600 via-amber-700 to-orange-800",
    price: 4299, duration: "9 Days", rating: 5.0, savedAt: "2025-01-05", badge: "Best Seller",
  },
  {
    id: 4, type: "hotel", name: "Maldives Pearl Overwater",
    destination: "North Malé Atoll", country: "Maldives",
    emoji: "🏝️", gradient: "from-cyan-400 via-blue-500 to-indigo-700",
    price: 1250, originalPrice: 1499, duration: "Per Night", rating: 4.9, savedAt: "2024-12-20", badge: "Luxury",
  },
];

const NOTIFICATIONS: Notification[] = [
  { id: 1, type: "info", title: "Departure in 23 days",  icon: "✈️",
    body: "Your Japan Cherry Blossom Tour departs on April 5. Check your e-ticket and pack accordingly!", time: "2 hours ago", read: false },
  { id: 2, type: "success", title: "Booking Confirmed", icon: "✅",
    body: "Iceland Ring Road tour (TRV-G1P7Y4Z3) has been confirmed. Your guide Sigrid will contact you 48h before departure.", time: "3 days ago", read: false },
  { id: 3, type: "promo", title: "Exclusive: 20% off Maldives", icon: "🎁",
    body: "You saved Maldives Pearl Overwater. Book before March 31 and save $250 with code ALEX20.", time: "5 days ago", read: false },
  { id: 4, type: "warning", title: "Paris hotel payment pending", icon: "⚠️",
    body: "Your Grand Parisian booking (TRV-B7C2E5M9) requires payment confirmation within 48 hours.", time: "1 week ago", read: true },
  { id: 5, type: "info", title: "Review your European trip", icon: "⭐",
    body: "How was your European Highlights tour? Share your experience and earn 500 bonus points.", time: "4 months ago", read: true },
];

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function fmt(n: number): string {
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtDate(dateStr: string, short = false): string {
  return new Date(dateStr + "T00:00:00").toLocaleDateString("en-GB", short
    ? { day: "numeric", month: "short", year: "numeric" }
    : { weekday: "short", day: "numeric", month: "long", year: "numeric" }
  );
}

function daysUntil(dateStr: string): number {
  const now = new Date(); now.setHours(0,0,0,0);
  const d   = new Date(dateStr + "T00:00:00");
  return Math.round((d.getTime() - now.getTime()) / 86400000);
}

const STATUS_STYLES: Record<BookingStatus, { bg: string; text: string; dot: string; label: string }> = {
  confirmed:  { bg: "bg-emerald-500/15", text: "text-emerald-400", dot: "bg-emerald-400", label: "Confirmed"  },
  pending:    { bg: "bg-amber-500/15",   text: "text-amber-400",   dot: "bg-amber-400",   label: "Pending"    },
  completed:  { bg: "bg-sky-500/15",     text: "text-sky-400",     dot: "bg-sky-400",     label: "Completed"  },
  cancelled:  { bg: "bg-slate-700/50",   text: "text-slate-400",   dot: "bg-slate-500",   label: "Cancelled"  },
  refunded:   { bg: "bg-purple-500/15",  text: "text-purple-400",  dot: "bg-purple-400",  label: "Refunded"   },
};

const TIER_STYLES: Record<UserProfile["tier"], { bg: string; text: string; border: string; next: string; nextAt: number }> = {
  Silver:   { bg: "bg-slate-400/15",  text: "text-slate-300",  border: "border-slate-400/30", next: "Gold",     nextAt: 15000  },
  Gold:     { bg: "bg-amber-400/15",  text: "text-amber-300",  border: "border-amber-400/30", next: "Platinum", nextAt: 25000  },
  Platinum: { bg: "bg-sky-400/15",    text: "text-sky-300",    border: "border-sky-400/30",   next: "Diamond",  nextAt: 50000  },
  Diamond:  { bg: "bg-violet-400/15", text: "text-violet-300", border: "border-violet-400/30",next: "—",        nextAt: 999999 },
};

const TYPE_ICON: Record<BookingType, string> = { tour: "🗺️", hotel: "🏨", flight: "✈️" };

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: BookingStatus }) {
  const s = STATUS_STYLES[status];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${s.bg} ${s.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

function StarRating({ rating }: { rating: number }) {
  return (
    <span className="flex items-center gap-0.5">
      {[1,2,3,4,5].map((s) => (
        <svg key={s} className={`w-3.5 h-3.5 ${s <= rating ? "text-amber-400" : "text-slate-700"}`} fill="currentColor" viewBox="0 0 20 20">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </span>
  );
}

// Micro toggle
function Toggle({ on, onChange }: { on: boolean; onChange: () => void }) {
  return (
    <button onClick={onChange} role="switch" aria-checked={on}
      className={`relative w-11 h-6 rounded-full transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-sky-500/50
        ${on ? "bg-sky-500" : "bg-slate-700"}`}>
      <span className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-all duration-200 ${on ? "left-6" : "left-1"}`} />
    </button>
  );
}

// Field row for profile
function ProfileField({ label, value, editing, inputType = "text", onChange, options }: {
  label: string; value: string; editing: boolean; inputType?: string;
  onChange: (v: string) => void; options?: string[];
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{label}</label>
      {editing ? (
        options ? (
          <div className="relative">
            <select value={value} onChange={(e) => onChange(e.target.value)}
              className="w-full appearance-none bg-slate-800 border border-slate-700 focus:border-sky-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none transition-colors pr-8">
              {options.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
            <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        ) : (
          <input type={inputType} value={value} onChange={(e) => onChange(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 focus:border-sky-500 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-600 outline-none transition-all focus:ring-2 focus:ring-sky-500/20" />
        )
      ) : (
        <p className="text-white text-sm py-2.5 px-1 border border-transparent">{value || "—"}</p>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Section: Overview
// ─────────────────────────────────────────────────────────────────────────────

function SectionOverview({ onNavigate }: { onNavigate: (s: NavSection) => void }) {
  const totalTrips    = BOOKINGS.filter((b) => b.status === "completed").length;
  const activeCount   = BOOKINGS.filter((b) => b.status === "confirmed" || b.status === "pending").length;
  const totalSpend    = BOOKINGS.filter((b) => b.status !== "cancelled").reduce((s, b) => s + b.totalPaid, 0);
  const tier          = TIER_STYLES[USER.tier];
  const pointsToNext  = tier.nextAt - USER.rewardPoints;
  const pointsPct     = Math.min(100, (USER.rewardPoints / tier.nextAt) * 100);

  const upcoming = BOOKINGS
    .filter((b) => b.status === "confirmed" || b.status === "pending")
    .sort((a, b) => a.departureDate.localeCompare(b.departureDate))
    .slice(0, 3);

  const recentActivity = [
    { icon: "✅", text: "Iceland Ring Road booking confirmed",    time: "3 days ago", color: "text-emerald-400" },
    { icon: "💳", text: "Payment of $6,998 processed",           time: "3 days ago", color: "text-sky-400"     },
    { icon: "⭐", text: "You earned 6,998 reward points",        time: "3 days ago", color: "text-amber-400"   },
    { icon: "📧", text: "E-ticket sent to alex.chen@example.com",time: "3 days ago", color: "text-slate-400"   },
    { icon: "🔔", text: "Japan tour reminder: 23 days to go",    time: "2 hours ago",color: "text-rose-400"    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome banner */}
      <div className="relative bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 border border-slate-800 rounded-2xl overflow-hidden p-6 sm:p-8">
        <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-sky-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-8 -left-8 w-36 h-36 rounded-full bg-indigo-500/10 blur-2xl pointer-events-none" />
        <div className="relative flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-sky-500 to-blue-700 flex items-center justify-center text-3xl shadow-xl shadow-blue-900/40 flex-shrink-0">
            {USER.avatar}
          </div>
          <div>
            <p className="text-slate-400 text-sm">Welcome back,</p>
            <h1 className="text-white font-extrabold text-2xl sm:text-3xl">{USER.firstName} {USER.lastName}</h1>
            <div className="flex items-center gap-3 mt-1.5 flex-wrap">
              <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${tier.bg} ${tier.text} ${tier.border}`}>
                {USER.tier} Member
              </span>
              <span className="text-slate-500 text-xs">Member since {USER.memberSince}</span>
            </div>
          </div>
          <div className="sm:ml-auto text-right">
            <p className="text-slate-400 text-xs">Next trip in</p>
            <p className="text-white font-extrabold text-3xl leading-none">
              {upcoming[0] ? daysUntil(upcoming[0].departureDate) : "—"}
            </p>
            <p className="text-slate-400 text-xs mt-0.5">days</p>
          </div>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Trips Completed", value: totalTrips, icon: "✈️", sub: "Since 2022", color: "from-sky-500 to-blue-700", glow: "shadow-blue-900/30" },
          { label: "Active Bookings", value: activeCount, icon: "📅", sub: "Upcoming", color: "from-emerald-500 to-teal-700", glow: "shadow-emerald-900/30" },
          { label: "Reward Points",   value: USER.rewardPoints.toLocaleString(), icon: "⭐", sub: `${tier.next !== "—" ? `${pointsToNext.toLocaleString()} to ${tier.next}` : "Max tier reached"}`, color: "from-amber-400 to-orange-600", glow: "shadow-amber-900/30" },
          { label: "Total Spent",     value: fmt(totalSpend), icon: "💰", sub: "Across all bookings", color: "from-violet-500 to-purple-700", glow: "shadow-purple-900/30" },
        ].map((stat) => (
          <div key={stat.label} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 hover:border-slate-700 transition-colors">
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center text-xl shadow-lg ${stat.glow}`}>
              {stat.icon}
            </div>
            <div>
              <p className="text-white font-extrabold text-2xl tabular-nums leading-none">{stat.value}</p>
              <p className="text-slate-400 text-xs mt-1">{stat.label}</p>
              <p className="text-slate-600 text-[10px] mt-0.5">{stat.sub}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Rewards progress */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-white font-bold text-sm">Loyalty Rewards</h2>
            <p className="text-slate-500 text-xs mt-0.5">{USER.tier} tier · {USER.rewardPoints.toLocaleString()} pts</p>
          </div>
          <span className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${tier.bg} ${tier.text} ${tier.border}`}>
            ⭐ {USER.tier}
          </span>
        </div>
        <div className="h-3 bg-slate-800 rounded-full overflow-hidden mb-2">
          <div className="h-full bg-gradient-to-r from-amber-400 to-orange-500 rounded-full transition-all duration-1000"
            style={{ width: `${pointsPct}%` }} />
        </div>
        <div className="flex justify-between text-xs text-slate-600">
          <span>{USER.rewardPoints.toLocaleString()} pts</span>
          {tier.next !== "—" && <span>{tier.nextAt.toLocaleString()} pts for {tier.next}</span>}
        </div>
        {tier.next !== "—" && (
          <p className="text-amber-400 text-xs mt-2">
            🎯 Earn {pointsToNext.toLocaleString()} more points to unlock {tier.next} status
          </p>
        )}
        <div className="mt-4 grid grid-cols-3 gap-3">
          {[
            { label: "Earn 1 pt / $1",  icon: "💳" },
            { label: "5x on tours",     icon: "🗺️" },
            { label: "Redeem for cash", icon: "💰" },
          ].map((b) => (
            <div key={b.label} className="bg-slate-800 rounded-xl p-3 text-center">
              <span className="text-2xl block mb-1">{b.icon}</span>
              <span className="text-slate-400 text-[10px]">{b.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Upcoming trips */}
      {upcoming.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-white font-bold">Upcoming Trips</h2>
            <button onClick={() => onNavigate("bookings")} className="text-sky-400 hover:text-sky-300 text-xs transition-colors">View all →</button>
          </div>
          {upcoming.map((b) => {
            const days = daysUntil(b.departureDate);
            return (
              <div key={b.id} className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-4 flex items-center gap-4 transition-colors">
                <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${b.gradient} flex items-center justify-center text-2xl flex-shrink-0`}>
                  {b.emoji}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-white font-semibold text-sm truncate">{b.name}</p>
                  <p className="text-slate-400 text-xs">{b.destination}, {b.country}</p>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className="text-slate-500 text-xs">{fmtDate(b.departureDate, true)}</span>
                    <StatusBadge status={b.status} />
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className={`font-extrabold text-lg ${days <= 7 ? "text-rose-400" : days <= 30 ? "text-amber-400" : "text-white"}`}>{days}d</p>
                  <p className="text-slate-600 text-[10px]">to go</p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Recent activity */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <h2 className="text-white font-bold mb-4">Recent Activity</h2>
        <div className="space-y-3">
          {recentActivity.map((item, i) => (
            <div key={i} className="flex items-start gap-3 group">
              <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-sm flex-shrink-0">{item.icon}</div>
              <div className="flex-1 min-w-0">
                <p className={`text-sm ${item.color}`}>{item.text}</p>
                <p className="text-slate-600 text-xs mt-0.5">{item.time}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Section: My Bookings
// ─────────────────────────────────────────────────────────────────────────────

function SectionBookings() {
  const [filter, setFilter]   = useState<BookingStatus | "all">("all");
  const [typeFilter, setType] = useState<BookingType | "all">("all");
  const [search, setSearch]   = useState("");
  const [sortKey, setSort]    = useState<"date" | "price" | "name">("date");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<string | null>(null);
  const [bookings, setBookings] = useState<Booking[]>(BOOKINGS);

  const statuses: (BookingStatus | "all")[] = ["all", "confirmed", "pending", "completed", "cancelled"];

  const filtered = useMemo(() => {
    let list = [...bookings];
    if (filter !== "all")     list = list.filter((b) => b.status === filter);
    if (typeFilter !== "all") list = list.filter((b) => b.type === typeFilter);
    if (search.trim())        list = list.filter((b) =>
      b.name.toLowerCase().includes(search.toLowerCase()) ||
      b.reference.toLowerCase().includes(search.toLowerCase()) ||
      b.destination.toLowerCase().includes(search.toLowerCase())
    );
    list.sort((a, b) => {
      if (sortKey === "date")  return b.departureDate.localeCompare(a.departureDate);
      if (sortKey === "price") return b.totalPaid - a.totalPaid;
      return a.name.localeCompare(b.name);
    });
    return list;
  }, [bookings, filter, typeFilter, search, sortKey]);

  const handleCancel = (id: string) => {
    setBookings((prev) => prev.map((b) => b.id === id ? { ...b, status: "cancelled" as BookingStatus, canCancel: false } : b));
    setCancelTarget(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-white font-extrabold text-2xl">My Bookings</h1>
          <p className="text-slate-500 text-sm mt-0.5">{bookings.length} bookings total</p>
        </div>
        <Link href="/booking"
          className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-bold rounded-xl text-sm transition-all active:scale-95 shadow-lg shadow-blue-900/30">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          New Booking
        </Link>
      </div>

      {/* Filter + search toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, reference, or destination…"
            className="w-full bg-slate-900 border border-slate-800 focus:border-sky-500 rounded-xl px-4 py-2.5 pl-9 text-sm text-white placeholder-slate-600 outline-none transition-colors" />
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <div className="relative">
          <select value={sortKey} onChange={(e) => setSort(e.target.value as typeof sortKey)}
            className="appearance-none bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl px-4 py-2.5 pr-8 text-sm text-slate-300 outline-none cursor-pointer transition-colors">
            <option value="date">Sort: Date</option>
            <option value="price">Sort: Price</option>
            <option value="name">Sort: Name</option>
          </select>
          <svg className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {/* Status tabs */}
      <div className="flex gap-1.5 flex-wrap">
        {statuses.map((s) => {
          const count = s === "all" ? bookings.length : bookings.filter((b) => b.status === s).length;
          return (
            <button key={s} onClick={() => setFilter(s)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all duration-150 capitalize
                ${filter === s
                  ? "bg-sky-500 text-white shadow-lg shadow-sky-900/30"
                  : "bg-slate-900 border border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200"}`}>
              {s === "all" ? "All" : STATUS_STYLES[s].label} ({count})
            </button>
          );
        })}
        <div className="ml-auto flex gap-1.5">
          {(["all","tour","hotel","flight"] as const).map((t) => (
            <button key={t} onClick={() => setType(t)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all capitalize
                ${typeFilter === t
                  ? "bg-slate-700 text-white"
                  : "bg-slate-900 border border-slate-800 text-slate-500 hover:text-slate-300"}`}>
              {t === "all" ? "All types" : TYPE_ICON[t]}
            </button>
          ))}
        </div>
      </div>

      {/* Booking list */}
      {filtered.length === 0 ? (
        <div className="text-center py-20 space-y-4">
          <div className="text-6xl">📭</div>
          <h3 className="text-white font-bold text-lg">No bookings found</h3>
          <p className="text-slate-500 text-sm">Try adjusting your filters</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((b) => {
            const days    = daysUntil(b.departureDate);
            const isOpen  = expanded === b.id;
            const isUpcoming = b.status === "confirmed" || b.status === "pending";

            return (
              <div key={b.id} className={`bg-slate-900 border rounded-2xl overflow-hidden transition-all duration-200
                ${isOpen ? "border-sky-500/40 shadow-lg shadow-sky-900/10" : "border-slate-800 hover:border-slate-700"}`}>

                {/* Card header */}
                <button onClick={() => setExpanded(isOpen ? null : b.id)} className="w-full text-left">
                  <div className="flex items-center gap-4 p-4 sm:p-5">
                    {/* Emoji icon */}
                    <div className={`relative w-14 h-14 rounded-xl bg-gradient-to-br ${b.gradient} flex items-center justify-center text-2xl flex-shrink-0 shadow-md`}>
                      {b.emoji}
                      <span className="absolute -top-1.5 -right-1.5 text-base">{TYPE_ICON[b.type]}</span>
                    </div>

                    {/* Main info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start gap-2 flex-wrap">
                        <p className="text-white font-bold text-sm truncate">{b.name}</p>
                        <StatusBadge status={b.status} />
                      </div>
                      <p className="text-slate-400 text-xs mt-0.5">{b.destination}, {b.country}</p>
                      <div className="flex items-center gap-3 mt-1.5 flex-wrap text-xs text-slate-500">
                        <span>{fmtDate(b.departureDate, true)}</span>
                        {b.guests > 1 && <span>· {b.guests} guests</span>}
                        <span className="font-mono text-slate-600">{b.reference}</span>
                      </div>
                    </div>

                    {/* Price + expand chevron */}
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <div className="text-right hidden sm:block">
                        <p className="text-white font-extrabold">{b.totalPaid > 0 ? fmt(b.totalPaid) : "Cancelled"}</p>
                        {isUpcoming && (
                          <p className={`text-xs font-semibold ${days <= 7 ? "text-rose-400" : days <= 30 ? "text-amber-400" : "text-emerald-400"}`}>
                            in {days} days
                          </p>
                        )}
                      </div>
                      <svg className={`w-5 h-5 text-slate-500 transition-transform duration-200 ${isOpen ? "rotate-180 text-sky-400" : ""}`}
                        fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </div>
                </button>

                {/* Expanded detail panel */}
                {isOpen && (
                  <div className="border-t border-slate-800 p-4 sm:p-5 space-y-5 animate-fade-in">
                    {/* Detail grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                      {[
                        { label: "Booking Ref",    val: b.reference },
                        { label: "Booked On",      val: fmtDate(b.bookingDate, true) },
                        { label: "Departure",      val: fmtDate(b.departureDate, true) },
                        { label: "Return",         val: b.returnDate !== b.departureDate ? fmtDate(b.returnDate, true) : "Same day" },
                        { label: "Guests",         val: `${b.guests} person${b.guests > 1 ? "s" : ""}` },
                        { label: "Payment",        val: b.paymentMethod },
                        { label: "Total Paid",     val: b.totalPaid > 0 ? fmt(b.totalPaid) : "—" },
                        ...(b.guide       ? [{ label: "Guide",   val: b.guide }]        : []),
                        ...(b.flightNumber? [{ label: "Flight",  val: b.flightNumber }] : []),
                        ...(b.nights      ? [{ label: "Nights",  val: `${b.nights}` }]  : []),
                        ...(b.rooms       ? [{ label: "Rooms",   val: `${b.rooms}` }]   : []),
                      ].map(({ label, val }) => (
                        <div key={label} className="bg-slate-800/50 rounded-xl p-3">
                          <p className="text-slate-600 mb-0.5">{label}</p>
                          <p className="text-white font-semibold">{val}</p>
                        </div>
                      ))}
                    </div>

                    {/* Countdown bar for upcoming */}
                    {isUpcoming && (
                      <div>
                        <div className="flex justify-between text-xs text-slate-500 mb-1.5">
                          <span>Booking date</span>
                          <span className={`font-semibold ${days <= 7 ? "text-rose-400" : "text-sky-400"}`}>{days} days remaining</span>
                        </div>
                        <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full transition-all duration-700
                            ${days <= 7 ? "bg-rose-500" : days <= 30 ? "bg-amber-500" : "bg-sky-500"}`}
                            style={{ width: `${Math.max(2, 100 - (days / 365) * 100)}%` }} />
                        </div>
                      </div>
                    )}

                    {/* Rating (completed) */}
                    {b.status === "completed" && (
                      <div className="flex items-center gap-3 bg-slate-800/50 rounded-xl p-3">
                        <span className="text-slate-500 text-xs">Your rating:</span>
                        {b.rating ? (
                          <StarRating rating={b.rating} />
                        ) : (
                          <button className="text-amber-400 text-xs hover:underline transition-colors">Rate this trip →</button>
                        )}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex flex-wrap gap-2 pt-1">
                      {b.hasTicket && (
                        <button className="flex items-center gap-2 px-4 py-2.5 bg-sky-500/10 border border-sky-500/30 hover:bg-sky-500/20 text-sky-300 text-xs font-semibold rounded-xl transition-all active:scale-95">
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                          Download Ticket
                        </button>
                      )}
                      {b.hasInvoice && (
                        <button className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 border border-slate-700 hover:border-slate-600 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition-all active:scale-95">
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                          View Invoice
                        </button>
                      )}
                      <button className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 border border-slate-700 hover:border-slate-600 text-slate-300 text-xs font-semibold rounded-xl transition-all">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                        </svg>
                        Share Trip
                      </button>
                      {b.canCancel && (
                        <button onClick={() => setCancelTarget(b.id)}
                          className="flex items-center gap-2 px-4 py-2.5 bg-rose-500/10 border border-rose-500/30 hover:bg-rose-500/20 text-rose-400 text-xs font-semibold rounded-xl transition-all ml-auto">
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                          Cancel Booking
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Cancel confirmation modal */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setCancelTarget(null)} />
          <div className="relative z-10 bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-sm w-full shadow-2xl animate-fade-up space-y-5">
            <div className="w-14 h-14 rounded-full bg-rose-500/20 flex items-center justify-center text-3xl mx-auto">⚠️</div>
            <div className="text-center">
              <h3 className="text-white font-bold text-lg">Cancel Booking?</h3>
              <p className="text-slate-400 text-sm mt-2 leading-relaxed">
                Are you sure you want to cancel <span className="text-white font-semibold">
                  {bookings.find((b) => b.id === cancelTarget)?.name}
                </span>? Please check the cancellation policy — refunds may not be available.
              </p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setCancelTarget(null)}
                className="flex-1 py-3 bg-slate-800 border border-slate-700 text-slate-300 font-bold rounded-xl text-sm hover:bg-slate-700 transition-colors">
                Keep Booking
              </button>
              <button onClick={() => handleCancel(cancelTarget)}
                className="flex-1 py-3 bg-rose-500 hover:bg-rose-400 text-white font-bold rounded-xl text-sm transition-colors active:scale-95">
                Yes, Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Section: Saved Trips
// ─────────────────────────────────────────────────────────────────────────────

function SectionSaved() {
  const [saved, setSaved] = useState<SavedTrip[]>(SAVED_TRIPS);
  const [removing, setRemoving] = useState<number | null>(null);

  const remove = (id: number) => {
    setRemoving(id);
    setTimeout(() => { setSaved((s) => s.filter((t) => t.id !== id)); setRemoving(null); }, 400);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-white font-extrabold text-2xl">Saved Trips</h1>
          <p className="text-slate-500 text-sm mt-0.5">{saved.length} wishlist item{saved.length !== 1 ? "s" : ""}</p>
        </div>
        <Link href="/tours" className="text-sky-400 hover:text-sky-300 text-sm transition-colors">Browse more →</Link>
      </div>

      {saved.length === 0 ? (
        <div className="text-center py-24 space-y-5">
          <div className="text-7xl">💝</div>
          <h3 className="text-white font-bold text-xl">No saved trips yet</h3>
          <p className="text-slate-400 max-w-sm mx-auto text-sm">Tap the heart icon on any tour or hotel to save it here for later.</p>
          <Link href="/tours"
            className="inline-flex items-center gap-2 px-6 py-3 bg-sky-500 hover:bg-sky-400 text-white font-bold rounded-xl transition-colors">
            Explore Tours
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {saved.map((trip) => {
            const discount = trip.originalPrice ? Math.round(((trip.originalPrice - trip.price) / trip.originalPrice) * 100) : 0;
            return (
              <div key={trip.id} className={`bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl overflow-hidden flex flex-col
                transition-all duration-300 ${removing === trip.id ? "opacity-0 scale-95" : ""}`}>
                {/* Image */}
                <div className={`relative h-40 bg-gradient-to-br ${trip.gradient} flex items-center justify-center overflow-hidden`}>
                  <div className="absolute inset-0 flex items-center justify-center text-[70px] select-none">{trip.emoji}</div>
                  <div className="absolute top-3 left-3 flex gap-1.5">
                    {trip.badge && <span className="px-2.5 py-1 bg-amber-400 text-amber-900 text-[11px] font-bold rounded-full">{trip.badge}</span>}
                    {discount > 0 && <span className="px-2.5 py-1 bg-red-500 text-white text-[11px] font-bold rounded-full">{discount}% OFF</span>}
                  </div>
                  <button onClick={() => remove(trip.id)}
                    className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center hover:bg-rose-500/50 text-white transition-all group">
                    <svg className="w-4 h-4 fill-current group-hover:text-rose-300" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                    </svg>
                  </button>
                  <div className="absolute bottom-2 left-3">
                    <div className="flex items-center gap-1">
                      {[1,2,3,4,5].map((s) => (
                        <svg key={s} className={`w-3 h-3 ${s <= Math.round(trip.rating) ? "text-amber-400" : "text-white/30"}`} fill="currentColor" viewBox="0 0 20 20">
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                      ))}
                      <span className="text-white/70 text-[10px] ml-0.5">{trip.rating}</span>
                    </div>
                  </div>
                </div>

                {/* Content */}
                <div className="p-4 flex-1 flex flex-col gap-3">
                  <div>
                    <p className="text-[10px] text-sky-400 font-semibold uppercase tracking-wider">{TYPE_ICON[trip.type]} {trip.type}</p>
                    <h3 className="text-white font-bold text-sm mt-0.5">{trip.name}</h3>
                    <p className="text-slate-500 text-xs">{trip.destination}, {trip.country}</p>
                  </div>
                  <div className="flex items-end justify-between mt-auto">
                    <div>
                      {trip.originalPrice && <p className="text-slate-600 text-xs line-through">${trip.originalPrice.toLocaleString()}</p>}
                      <p className="text-white font-extrabold text-lg leading-none">${trip.price.toLocaleString()}</p>
                      <p className="text-slate-600 text-[10px]">{trip.duration}</p>
                    </div>
                    <div className="flex gap-2">
                      <p className="text-slate-600 text-[10px] text-right self-end mb-1">Saved {trip.savedAt}</p>
                    </div>
                  </div>
                  <Link href={trip.type === "hotel" ? `/hotels/${trip.id}` : `/tours/${trip.id}`}
                    className="w-full py-2.5 text-center bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500
                      text-white text-xs font-bold rounded-xl transition-all active:scale-95">
                    View & Book
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Section: Profile Settings
// ─────────────────────────────────────────────────────────────────────────────

function SectionProfile() {
  const [profile, setProfile] = useState<UserProfile>(USER);
  const [editing, setEditing]     = useState(false);
  const [saved, setSavedFlag]     = useState(false);
  const [activeTab, setTab]       = useState<"personal" | "security" | "preferences">("personal");
  const [showDeleteModal, setDel] = useState(false);
  const [pwForm, setPwForm]       = useState({ current: "", next: "", confirm: "" });
  const [pwSaved, setPwSaved]     = useState(false);

  const set = (field: keyof UserProfile) => (v: string | boolean) => setProfile((p) => ({ ...p, [field]: v }));

  const handleSave = () => { setSavedFlag(true); setEditing(false); setTimeout(() => setSavedFlag(false), 3000); };

  const tierInfo = TIER_STYLES[profile.tier];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-white font-extrabold text-2xl">Profile Settings</h1>
          <p className="text-slate-500 text-sm mt-0.5">Manage your personal information and preferences</p>
        </div>
        {saved && (
          <div className="flex items-center gap-2 px-4 py-2 bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 rounded-xl text-sm font-medium animate-fade-in">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
            Changes saved
          </div>
        )}
      </div>

      {/* Profile header card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <div className="flex items-center gap-5 flex-wrap">
          <div className="relative">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-sky-500 to-blue-700 flex items-center justify-center text-4xl shadow-xl shadow-blue-900/40">
              {profile.avatar}
            </div>
            <button className="absolute -bottom-1 -right-1 w-7 h-7 bg-sky-500 rounded-full flex items-center justify-center hover:bg-sky-400 transition-colors shadow-lg">
              <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
            </button>
          </div>
          <div>
            <h2 className="text-white font-extrabold text-xl">{profile.firstName} {profile.lastName}</h2>
            <p className="text-slate-400 text-sm">{profile.email}</p>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${tierInfo.bg} ${tierInfo.text} ${tierInfo.border}`}>
                ⭐ {profile.tier} Member
              </span>
              <span className="text-slate-600 text-xs">Since {profile.memberSince}</span>
              {profile.twoFactorEnabled && (
                <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                  🛡 2FA On
                </span>
              )}
            </div>
          </div>
          <div className="ml-auto flex gap-2">
            {editing ? (
              <>
                <button onClick={() => { setEditing(false); setProfile(USER); }}
                  className="px-4 py-2 bg-slate-800 border border-slate-700 text-slate-300 text-sm font-semibold rounded-xl hover:bg-slate-700 transition-colors">
                  Discard
                </button>
                <button onClick={handleSave}
                  className="px-4 py-2 bg-sky-500 hover:bg-sky-400 text-white text-sm font-bold rounded-xl transition-colors active:scale-95">
                  Save Changes
                </button>
              </>
            ) : (
              <button onClick={() => setEditing(true)}
                className="flex items-center gap-2 px-4 py-2 bg-slate-800 border border-slate-700 hover:border-slate-600 text-slate-300 text-sm font-semibold rounded-xl transition-all">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
                Edit Profile
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl">
        {(["personal", "security", "preferences"] as const).map((tab) => (
          <button key={tab} onClick={() => setTab(tab)}
            className={`flex-1 py-2.5 text-sm font-semibold rounded-lg capitalize transition-all duration-150
              ${activeTab === tab
                ? "bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-lg"
                : "text-slate-400 hover:text-white"}`}>
            {tab}
          </button>
        ))}
      </div>

      {/* Personal tab */}
      {activeTab === "personal" && (
        <div className="space-y-5">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
            <h3 className="text-white font-bold text-sm border-b border-slate-800 pb-3">Personal Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <ProfileField label="First Name" value={profile.firstName} editing={editing} onChange={set("firstName") as (v: string) => void} />
              <ProfileField label="Last Name"  value={profile.lastName}  editing={editing} onChange={set("lastName")  as (v: string) => void} />
              <ProfileField label="Email Address" value={profile.email} editing={editing} inputType="email" onChange={set("email") as (v: string) => void} />
              <ProfileField label="Phone Number"  value={profile.phone} editing={editing} inputType="tel"   onChange={set("phone") as (v: string) => void} />
              <ProfileField label="Date of Birth"  value={profile.dateOfBirth} editing={editing} inputType="date"   onChange={set("dateOfBirth")  as (v: string) => void} />
              <ProfileField label="Nationality"    value={profile.nationality} editing={editing} onChange={set("nationality") as (v: string) => void}
                options={["American","British","Australian","Canadian","French","German","Indian","Japanese","Other"]} />
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
            <h3 className="text-white font-bold text-sm border-b border-slate-800 pb-3">Travel Documents</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <ProfileField label="Passport / ID Number" value={profile.passportNumber} editing={editing} onChange={set("passportNumber") as (v: string) => void} />
              <ProfileField label="Passport Expiry"       value={profile.passportExpiry} editing={editing} inputType="date" onChange={set("passportExpiry") as (v: string) => void} />
            </div>
            {!editing && (
              <div className="flex items-start gap-2 bg-amber-500/5 border border-amber-500/20 rounded-xl p-3">
                <span className="text-amber-400 text-sm flex-shrink-0">⚠️</span>
                <p className="text-amber-400 text-xs">Ensure your passport is valid for at least 6 months beyond your return date.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Security tab */}
      {activeTab === "security" && (
        <div className="space-y-5">
          {/* Change password */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
            <h3 className="text-white font-bold text-sm border-b border-slate-800 pb-3">Change Password</h3>
            {[
              { label: "Current Password", key: "current" as const, placeholder: "Enter current password" },
              { label: "New Password",     key: "next"    as const, placeholder: "Min 8 characters, uppercase, number" },
              { label: "Confirm New",      key: "confirm" as const, placeholder: "Repeat new password" },
            ].map(({ label, key, placeholder }) => (
              <div key={key}>
                <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1.5">{label}</label>
                <input type="password" value={pwForm[key]} placeholder={placeholder}
                  onChange={(e) => setPwForm((f) => ({ ...f, [key]: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700 focus:border-sky-500 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-600 outline-none transition-colors" />
              </div>
            ))}
            {pwSaved && (
              <p className="text-emerald-400 text-sm flex items-center gap-1.5">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                Password updated successfully
              </p>
            )}
            <button onClick={() => { setPwSaved(true); setPwForm({ current: "", next: "", confirm: "" }); setTimeout(() => setPwSaved(false), 3000); }}
              className="px-5 py-2.5 bg-sky-500 hover:bg-sky-400 text-white text-sm font-bold rounded-xl transition-colors active:scale-95">
              Update Password
            </button>
          </div>

          {/* 2FA */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-white font-bold text-sm border-b border-slate-800 pb-3">Two-Factor Authentication</h3>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-white text-sm font-medium">Authenticator App (TOTP)</p>
                <p className="text-slate-500 text-xs mt-0.5">Use Google Authenticator or Authy to generate one-time codes</p>
              </div>
              <Toggle on={profile.twoFactorEnabled} onChange={() => set("twoFactorEnabled")(!profile.twoFactorEnabled)} />
            </div>
            {profile.twoFactorEnabled && (
              <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3 text-emerald-400 text-xs">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                Your account is protected with two-factor authentication
              </div>
            )}
          </div>

          {/* Sessions */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-white font-bold text-sm border-b border-slate-800 pb-3">Active Sessions</h3>
            {[
              { device: "MacBook Pro 14″", location: "San Francisco, CA", browser: "Chrome 122", current: true,  last: "Now" },
              { device: "iPhone 15 Pro",   location: "San Francisco, CA", browser: "Safari Mobile", current: false, last: "2 hours ago" },
              { device: "Windows PC",      location: "New York, NY",      browser: "Firefox 123",  current: false, last: "3 days ago" },
            ].map((s) => (
              <div key={s.device} className="flex items-start justify-between gap-4 py-3 border-b border-slate-800 last:border-0">
                <div className="flex items-start gap-3">
                  <span className="text-2xl mt-0.5">{s.device.includes("iPhone") ? "📱" : s.device.includes("Windows") ? "🖥" : "💻"}</span>
                  <div>
                    <p className="text-white text-sm font-medium">{s.device}</p>
                    <p className="text-slate-500 text-xs">{s.browser} · {s.location}</p>
                    <p className="text-slate-600 text-xs mt-0.5">Last active: {s.last}</p>
                  </div>
                </div>
                {s.current ? (
                  <span className="px-2 py-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-semibold rounded-full flex-shrink-0">Current</span>
                ) : (
                  <button className="text-rose-400 hover:text-rose-300 text-xs transition-colors flex-shrink-0">Revoke</button>
                )}
              </div>
            ))}
          </div>

          {/* Danger zone */}
          <div className="bg-rose-500/5 border border-rose-500/20 rounded-2xl p-6 space-y-4">
            <h3 className="text-rose-400 font-bold text-sm">Danger Zone</h3>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-white text-sm font-medium">Delete Account</p>
                <p className="text-slate-500 text-xs mt-0.5">Permanently delete your account and all associated data. This cannot be undone.</p>
              </div>
              <button onClick={() => setDel(true)}
                className="px-4 py-2 bg-rose-500/10 border border-rose-500/30 hover:bg-rose-500/20 text-rose-400 text-xs font-bold rounded-xl transition-all flex-shrink-0">
                Delete Account
              </button>
            </div>
          </div>

          {showDeleteModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setDel(false)} />
              <div className="relative z-10 bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-sm w-full shadow-2xl text-center space-y-4 animate-fade-up">
                <div className="text-5xl">🗑️</div>
                <h3 className="text-white font-bold text-lg">Delete Your Account?</h3>
                <p className="text-slate-400 text-sm">This will permanently remove all your data, bookings history, and reward points. This action cannot be reversed.</p>
                <div className="flex gap-3">
                  <button onClick={() => setDel(false)} className="flex-1 py-3 bg-slate-800 border border-slate-700 text-slate-300 font-bold rounded-xl text-sm hover:bg-slate-700">Cancel</button>
                  <button className="flex-1 py-3 bg-rose-500 hover:bg-rose-400 text-white font-bold rounded-xl text-sm transition-colors">Delete Forever</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Preferences tab */}
      {activeTab === "preferences" && (
        <div className="space-y-5">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
            <h3 className="text-white font-bold text-sm border-b border-slate-800 pb-3">Regional Preferences</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <ProfileField label="Currency" value={profile.currency} editing={true} onChange={set("currency") as (v: string) => void}
                options={["USD", "EUR", "GBP", "JPY", "AUD", "CAD", "SGD", "AED"]} />
              <ProfileField label="Language" value={profile.language} editing={true} onChange={set("language") as (v: string) => void}
                options={["English", "French", "Spanish", "German", "Japanese", "Arabic", "Mandarin"]} />
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
            <h3 className="text-white font-bold text-sm border-b border-slate-800 pb-3">Notifications</h3>
            {[
              { label: "Email Notifications", sub: "Booking confirmations, itinerary updates, promotions", key: "emailNotifications" as const },
              { label: "SMS / Text Alerts",   sub: "Departure reminders and urgent booking updates",      key: "smsNotifications"   as const },
            ].map(({ label, sub, key }) => (
              <div key={key} className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-white text-sm font-medium">{label}</p>
                  <p className="text-slate-500 text-xs mt-0.5">{sub}</p>
                </div>
                <Toggle on={profile[key] as boolean} onChange={() => set(key)(!profile[key])} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Section: Notifications
// ─────────────────────────────────────────────────────────────────────────────

function SectionNotifications() {
  const [notes, setNotes] = useState<Notification[]>(NOTIFICATIONS);

  const markAll  = () => setNotes((n) => n.map((x) => ({ ...x, read: true })));
  const dismiss  = (id: number) => setNotes((n) => n.filter((x) => x.id !== id));
  const markOne  = (id: number) => setNotes((n) => n.map((x) => x.id === id ? { ...x, read: true } : x));
  const unread   = notes.filter((n) => !n.read).length;

  const ICON_STYLES: Record<Notification["type"], string> = {
    info:    "bg-sky-500/20 text-sky-400",
    success: "bg-emerald-500/20 text-emerald-400",
    warning: "bg-amber-500/20 text-amber-400",
    promo:   "bg-purple-500/20 text-purple-400",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-white font-extrabold text-2xl">Notifications</h1>
          <p className="text-slate-500 text-sm mt-0.5">{unread} unread</p>
        </div>
        {unread > 0 && (
          <button onClick={markAll} className="text-sky-400 hover:text-sky-300 text-sm transition-colors">Mark all as read</button>
        )}
      </div>
      {notes.length === 0 ? (
        <div className="text-center py-24 space-y-4">
          <div className="text-7xl">🔕</div>
          <h3 className="text-white font-bold text-lg">All clear!</h3>
          <p className="text-slate-500 text-sm">No notifications at the moment.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notes.map((note) => (
            <div key={note.id} onClick={() => markOne(note.id)}
              className={`bg-slate-900 border rounded-2xl p-4 flex items-start gap-4 cursor-pointer transition-all duration-200 hover:border-slate-700
                ${note.read ? "border-slate-800 opacity-60 hover:opacity-80" : "border-sky-500/30 shadow-sm shadow-sky-900/20"}`}>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0 ${ICON_STYLES[note.type]}`}>{note.icon}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className={`text-sm font-semibold ${note.read ? "text-slate-400" : "text-white"}`}>{note.title}</p>
                  {!note.read && <span className="w-2 h-2 rounded-full bg-sky-400 flex-shrink-0 mt-1.5" />}
                </div>
                <p className="text-slate-500 text-xs mt-1 leading-relaxed">{note.body}</p>
                <p className="text-slate-700 text-[10px] mt-1.5">{note.time}</p>
              </div>
              <button onClick={(e) => { e.stopPropagation(); dismiss(note.id); }}
                className="text-slate-700 hover:text-slate-400 transition-colors p-1 flex-shrink-0">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Sidebar nav
// ─────────────────────────────────────────────────────────────────────────────

const NAV_ITEMS: { id: NavSection; label: string; icon: string; badge?: number }[] = [
  { id: "overview",       label: "Overview",          icon: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" },
  { id: "bookings",       label: "My Bookings",       icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2", badge: BOOKINGS.filter((b) => b.status === "confirmed" || b.status === "pending").length },
  { id: "saved",          label: "Saved Trips",       icon: "M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z", badge: SAVED_TRIPS.length },
  { id: "notifications",  label: "Notifications",     icon: "M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9", badge: NOTIFICATIONS.filter((n) => !n.read).length },
  { id: "profile",        label: "Profile Settings",  icon: "M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" },
  { id: "support",        label: "Help & Support",    icon: "M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" },
];

// ─────────────────────────────────────────────────────────────────────────────
// Main page
// ─────────────────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const [activeSection, setActiveSection] = useState<NavSection>("overview");
  const [mobileSidebarOpen, setMobileSidebar] = useState(false);
  const [showLogoutModal, setLogout] = useState(false);

  const unreadNotif = NOTIFICATIONS.filter((n) => !n.read).length;

  const handleNavigate = useCallback((section: NavSection) => {
    setActiveSection(section);
    setMobileSidebar(false);
  }, []);

  const SidebarContent = (
    <div className="flex flex-col h-full">
      {/* User mini profile */}
      <div className="p-5 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-sky-500 to-blue-700 flex items-center justify-center text-xl flex-shrink-0 shadow-lg">
            {USER.avatar}
          </div>
          <div className="min-w-0">
            <p className="text-white font-bold text-sm truncate">{USER.firstName} {USER.lastName}</p>
            <p className="text-slate-500 text-xs truncate">{USER.email}</p>
          </div>
        </div>
        {/* Tier badge */}
        <div className={`mt-3 px-3 py-2 rounded-xl border ${TIER_STYLES[USER.tier].bg} ${TIER_STYLES[USER.tier].border} flex items-center gap-2`}>
          <span className={`text-xs font-bold ${TIER_STYLES[USER.tier].text}`}>⭐ {USER.tier} Member</span>
          <span className="ml-auto text-xs text-slate-500 tabular-nums">{USER.rewardPoints.toLocaleString()} pts</span>
        </div>
      </div>

      {/* Nav links */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const active = activeSection === item.id;
          return (
            <button key={item.id} onClick={() => handleNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all duration-150 group
                ${active
                  ? "bg-gradient-to-r from-sky-500/20 to-blue-500/10 border border-sky-500/30 text-sky-300"
                  : "text-slate-400 hover:text-white hover:bg-slate-800 border border-transparent"}`}>
              <svg className={`w-5 h-5 flex-shrink-0 transition-colors ${active ? "text-sky-400" : "text-slate-500 group-hover:text-slate-300"}`}
                fill="none" stroke="currentColor" strokeWidth={active ? 2.5 : 2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d={item.icon} />
              </svg>
              <span className="text-sm font-medium flex-1">{item.label}</span>
              {item.badge && item.badge > 0 && (
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center
                  ${active ? "bg-sky-500 text-white" : "bg-slate-700 text-slate-400"}`}>
                  {item.badge}
                </span>
              )}
              {active && <div className="w-1.5 h-1.5 rounded-full bg-sky-400" />}
            </button>
          );
        })}
      </nav>

      {/* Bottom: links + logout */}
      <div className="p-3 border-t border-slate-800 space-y-1">
        <Link href="/" className="flex items-center gap-3 px-4 py-3 text-slate-500 hover:text-white hover:bg-slate-800 rounded-xl text-sm transition-all">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
          </svg>
          <span>Back to Home</span>
        </Link>
        <button onClick={() => setLogout(true)}
          className="w-full flex items-center gap-3 px-4 py-3 text-rose-400 hover:bg-rose-500/10 rounded-xl text-sm transition-all text-left">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          <span>Log Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">

      {/* ── Desktop sidebar ──────────────────────────────────────────── */}
      <aside className="hidden lg:flex w-72 xl:w-80 flex-col bg-slate-900 border-r border-slate-800 flex-shrink-0 fixed top-0 left-0 bottom-0 z-40">
        {/* Logo */}
        <div className="px-5 py-4 border-b border-slate-800">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-blue-700 flex items-center justify-center text-base shadow-lg">✈️</div>
            <span className="text-white font-extrabold text-base tracking-tight">TravelAI</span>
          </Link>
        </div>
        {SidebarContent}
      </aside>

      {/* ── Mobile sidebar overlay ────────────────────────────────────── */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setMobileSidebar(false)} />
          <aside className="absolute top-0 left-0 bottom-0 w-72 bg-slate-900 border-r border-slate-800 flex flex-col animate-fade-in">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <Link href="/" className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-blue-700 flex items-center justify-center text-base">✈️</div>
                <span className="text-white font-extrabold text-base">TravelAI</span>
              </Link>
              <button onClick={() => setMobileSidebar(false)} className="text-slate-500 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* ── Main content area ────────────────────────────────────────── */}
      <div className="flex-1 lg:ml-72 xl:ml-80 flex flex-col min-h-screen">

        {/* Mobile top bar */}
        <header className="lg:hidden sticky top-0 z-30 bg-slate-900/90 backdrop-blur-xl border-b border-slate-800 px-4 h-14 flex items-center gap-3">
          <button onClick={() => setMobileSidebar(true)} className="p-2 hover:bg-slate-800 rounded-lg transition-colors">
            <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <span className="text-white font-bold text-sm capitalize flex-1">
            {NAV_ITEMS.find((n) => n.id === activeSection)?.label}
          </span>
          {/* Notification bell */}
          <button onClick={() => handleNavigate("notifications")} className="relative p-2 hover:bg-slate-800 rounded-lg transition-colors">
            <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            {unreadNotif > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-rose-500 rounded-full text-[9px] text-white font-bold flex items-center justify-center">
                {unreadNotif}
              </span>
            )}
          </button>
          {/* Avatar */}
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-blue-700 flex items-center justify-center text-sm">
            {USER.avatar}
          </div>
        </header>

        {/* Desktop top bar */}
        <header className="hidden lg:flex sticky top-0 z-30 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800 px-6 xl:px-8 h-16 items-center gap-4">
          <div>
            <p className="text-slate-500 text-xs">Dashboard</p>
            <h1 className="text-white font-bold text-base capitalize leading-none">
              {NAV_ITEMS.find((n) => n.id === activeSection)?.label}
            </h1>
          </div>
          <div className="ml-auto flex items-center gap-3">
            {/* Notification bell */}
            <button onClick={() => handleNavigate("notifications")} className="relative p-2.5 hover:bg-slate-800 rounded-xl transition-colors">
              <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              {unreadNotif > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-rose-500 rounded-full text-[9px] text-white font-bold flex items-center justify-center">
                  {unreadNotif}
                </span>
              )}
            </button>
            <Link href="/booking"
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-bold rounded-xl text-sm transition-all shadow-lg shadow-blue-900/30 active:scale-95">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              New Booking
            </Link>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 sm:p-6 xl:p-8 max-w-5xl">
          {activeSection === "overview"      && <SectionOverview    onNavigate={handleNavigate} />}
          {activeSection === "bookings"      && <SectionBookings    />}
          {activeSection === "saved"         && <SectionSaved       />}
          {activeSection === "notifications" && <SectionNotifications />}
          {activeSection === "profile"       && <SectionProfile     />}
          {activeSection === "support"       && (
            <div className="text-center py-24 space-y-5">
              <div className="text-7xl">🎧</div>
              <h2 className="text-white font-extrabold text-2xl">Help & Support</h2>
              <p className="text-slate-400 max-w-sm mx-auto text-sm">Our support team is available 24/7. Choose how you'd like to reach us.</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-lg mx-auto mt-6">
                {[
                  { icon: "💬", label: "Live Chat",    sub: "Avg response: 2 min"  },
                  { icon: "📧", label: "Email",        sub: "Reply within 4 hours" },
                  { icon: "📞", label: "Call Us",      sub: "+1 (800) TRAVELAI"    },
                ].map((c) => (
                  <button key={c.label} className="bg-slate-900 border border-slate-800 hover:border-sky-500/40 hover:bg-sky-500/5 rounded-2xl p-5 text-center transition-all group">
                    <span className="text-3xl block mb-2">{c.icon}</span>
                    <p className="text-white font-bold text-sm">{c.label}</p>
                    <p className="text-slate-500 text-xs mt-1">{c.sub}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </main>

        {/* Mobile bottom nav */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-slate-900/95 backdrop-blur-xl border-t border-slate-800 px-2 py-2 flex items-center justify-around">
          {[
            { id: "overview"      as NavSection, icon: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6", label: "Home"          },
            { id: "bookings"      as NavSection, icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2", label: "Bookings",     badge: 2 },
            { id: "saved"         as NavSection, icon: "M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z", label: "Saved"          },
            { id: "notifications" as NavSection, icon: "M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9", label: "Alerts", badge: unreadNotif },
            { id: "profile"       as NavSection, icon: "M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z", label: "Profile"        },
          ].map((item) => {
            const active = activeSection === item.id;
            return (
              <button key={item.id} onClick={() => handleNavigate(item.id)}
                className={`flex flex-col items-center gap-1 px-3 py-2 rounded-xl relative transition-all min-w-[54px]
                  ${active ? "text-sky-400" : "text-slate-600 hover:text-slate-400"}`}>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={active ? 2.5 : 2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d={item.icon} />
                </svg>
                <span className="text-[9px] font-semibold">{item.label}</span>
                {item.badge && item.badge > 0 && (
                  <span className="absolute -top-0.5 right-1 w-4 h-4 bg-rose-500 rounded-full text-[9px] text-white font-bold flex items-center justify-center">
                    {item.badge}
                  </span>
                )}
                {active && <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-sky-400" />}
              </button>
            );
          })}
        </nav>

        {/* Mobile bottom padding */}
        <div className="lg:hidden h-20" />
      </div>

      {/* Logout modal */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setLogout(false)} />
          <div className="relative z-10 bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-sm w-full shadow-2xl text-center space-y-5 animate-fade-up">
            <div className="text-5xl">👋</div>
            <div>
              <h3 className="text-white font-bold text-lg">Log Out?</h3>
              <p className="text-slate-400 text-sm mt-1">You'll need to sign in again to access your bookings and profile.</p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setLogout(false)} className="flex-1 py-3 bg-slate-800 border border-slate-700 text-slate-300 font-bold rounded-xl text-sm hover:bg-slate-700 transition-colors">
                Stay
              </button>
              <Link href="/" className="flex-1 py-3 bg-rose-500 hover:bg-rose-400 text-white font-bold rounded-xl text-sm transition-colors text-center active:scale-95">
                Log Out
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
