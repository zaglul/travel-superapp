"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface GuestForm {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  nationality: string;
  passportNumber: string;
  passportExpiry: string;
  dietaryRequirements: string;
  specialRequests: string;
}

interface AdditionalGuest {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  nationality: string;
  passportNumber: string;
}

interface CardForm {
  cardholderName: string;
  cardNumber: string;
  expiryMonth: string;
  expiryYear: string;
  cvv: string;
  billingAddress: string;
  billingCity: string;
  billingCountry: string;
  billingPostcode: string;
  saveCard: boolean;
}

type PaymentMethod = "card" | "paypal" | "applepay" | "googlepay";
type Step = 1 | 2 | 3;

interface ValidationErrors {
  [field: string]: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Mock booking catalogue  (resolved from URL params)
// ─────────────────────────────────────────────────────────────────────────────

interface BookingItem {
  type: "tour" | "hotel";
  id: string;
  name: string;
  subtitle: string;
  emoji: string;
  gradient: string;
  destination: string;
  country: string;
  date: string;
  endDate?: string;
  duration: number;       // nights or days
  adults: number;
  children: number;
  rooms?: number;
  pricePerUnit: number;   // per night (hotel) or per adult (tour)
  childPrice?: number;
  originalPrice?: number;
  includes: string[];
  cancellationPolicy: string;
  difficulty?: string;
  stars?: number;
  badge?: string;
}

const MOCK_TOURS: Record<string, Omit<BookingItem, "date" | "adults" | "children">> = {
  "1": {
    type: "tour", id: "1",
    name: "European Highlights",
    subtitle: "Paris · Rome · Barcelona",
    emoji: "🗼", gradient: "from-blue-600 via-indigo-700 to-purple-800",
    destination: "Paris", country: "France",
    duration: 10, pricePerUnit: 2499, childPrice: 1749, originalPrice: 2899,
    includes: ["9 nights accommodation", "Daily breakfast", "All skip-the-line tickets", "Private expert guide", "Overnight train Paris→Rome", "Barcelona flight"],
    cancellationPolicy: "Free cancellation up to 30 days before departure. 50% refund 15–29 days. No refund within 14 days.",
    difficulty: "Easy", badge: "Best Seller",
  },
  "2": {
    type: "tour", id: "2",
    name: "Japan Cherry Blossom",
    subtitle: "Tokyo · Kyoto · Osaka",
    emoji: "🌸", gradient: "from-pink-500 via-purple-600 to-indigo-800",
    destination: "Tokyo", country: "Japan",
    duration: 12, pricePerUnit: 3199, childPrice: 2239,
    includes: ["11 nights accommodation", "Daily breakfast", "Bullet train pass", "Private guide", "Tea ceremony", "Sake tasting"],
    cancellationPolicy: "Free cancellation up to 45 days before departure. No refund within 30 days.",
    difficulty: "Easy", badge: "Top Rated",
  },
};

const MOCK_HOTELS: Record<string, Omit<BookingItem, "date" | "adults" | "children" | "endDate">> = {
  "h1": {
    type: "hotel", id: "h1",
    name: "The Grand Parisian",
    subtitle: "Luxury Collection · 5-Star",
    emoji: "🗼", gradient: "from-blue-600 via-indigo-700 to-purple-800",
    destination: "1st Arrondissement", country: "France",
    duration: 1, pricePerUnit: 420, originalPrice: 510,
    includes: ["Daily breakfast for 2", "Free Wi-Fi", "Access to spa & pool", "Concierge service", "Evening turndown"],
    cancellationPolicy: "Free cancellation up to 48 hours before check-in. Full charge within 48 hours.",
    stars: 5,
  },
};

function resolveBooking(params: URLSearchParams): BookingItem {
  const tourId    = params.get("tourId");
  const hotelId   = params.get("hotelId");
  const date      = params.get("date")     ?? new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0];
  const adults    = Number(params.get("adults")    ?? 2);
  const children  = Number(params.get("children")  ?? 0);
  const rooms     = Number(params.get("rooms")     ?? 1);
  const nights    = Number(params.get("nights")    ?? 3);

  if (tourId && MOCK_TOURS[tourId]) {
    return { ...MOCK_TOURS[tourId], date, adults, children };
  }
  if (hotelId && MOCK_HOTELS[hotelId]) {
    const hotel = MOCK_HOTELS[hotelId];
    const endDate = addDays(date, nights);
    return { ...hotel, date, endDate, adults, children, rooms, duration: nights };
  }
  // Default fallback
  return { ...MOCK_TOURS["1"], date, adults, children };
}

function addDays(dateStr: string, n: number): string {
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().split("T")[0];
}

function fmtDate(dateStr: string): string {
  return new Date(dateStr + "T00:00:00").toLocaleDateString("en-GB", {
    weekday: "short", day: "numeric", month: "long", year: "numeric",
  });
}

function fmt(n: number): string {
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

const NATIONALITIES = [
  "Afghan","Albanian","American","Argentine","Australian","Austrian","Belgian","Brazilian",
  "British","Canadian","Chilean","Chinese","Colombian","Croatian","Czech","Danish","Dutch",
  "Egyptian","Finnish","French","German","Greek","Hungarian","Indian","Indonesian","Iranian",
  "Iraqi","Irish","Israeli","Italian","Japanese","Jordanian","Kenyan","Korean","Kuwaiti",
  "Lebanese","Malaysian","Mexican","Moroccan","New Zealander","Nigerian","Norwegian","Pakistani",
  "Peruvian","Polish","Portuguese","Romanian","Russian","Saudi","Singaporean","South African",
  "Spanish","Swedish","Swiss","Thai","Turkish","Ukrainian","Uruguayan","Venezuelan","Vietnamese",
];

const MONTHS = ["01","02","03","04","05","06","07","08","09","10","11","12"];
const YEARS_EXPIRY = Array.from({ length: 15 }, (_, i) => String(new Date().getFullYear() + i));
const CURRENT_YEAR = new Date().getFullYear();
const YEARS_BIRTH  = Array.from({ length: 100 }, (_, i) => String(CURRENT_YEAR - 18 - i));

function genId() { return Math.random().toString(36).slice(2, 9); }

const blankGuest = (): GuestForm => ({
  firstName: "", lastName: "", email: "", phone: "", dateOfBirth: "",
  nationality: "", passportNumber: "", passportExpiry: "", dietaryRequirements: "", specialRequests: "",
});

const blankAdditional = (): AdditionalGuest => ({
  id: genId(), firstName: "", lastName: "", dateOfBirth: "", nationality: "", passportNumber: "",
});

const blankCard = (): CardForm => ({
  cardholderName: "", cardNumber: "", expiryMonth: "", expiryYear: "", cvv: "",
  billingAddress: "", billingCity: "", billingCountry: "", billingPostcode: "", saveCard: false,
});

// Card number formatter: groups of 4
function fmtCardNumber(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();
}

// Detect card brand from number
function detectBrand(n: string): "visa" | "mastercard" | "amex" | "discover" | null {
  const d = n.replace(/\s/g, "");
  if (/^4/.test(d)) return "visa";
  if (/^5[1-5]/.test(d) || /^2[2-7]/.test(d)) return "mastercard";
  if (/^3[47]/.test(d)) return "amex";
  if (/^6(?:011|5)/.test(d)) return "discover";
  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Micro-components
// ─────────────────────────────────────────────────────────────────────────────

function Field({
  label, required, error, hint, children,
}: { label: string; required?: boolean; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
        {label}{required && <span className="text-rose-400 ml-0.5">*</span>}
      </label>
      {children}
      {error  && <p className="text-rose-400 text-xs flex items-center gap-1"><span>⚠</span>{error}</p>}
      {hint && !error && <p className="text-slate-600 text-xs">{hint}</p>}
    </div>
  );
}

function Input({
  value, onChange, placeholder, type = "text", error, disabled, maxLength, inputMode, pattern,
}: {
  value: string; onChange: (v: string) => void;
  placeholder?: string; type?: string; error?: boolean;
  disabled?: boolean; maxLength?: number; inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"]; pattern?: string;
}) {
  return (
    <input
      type={type} value={value} onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder} disabled={disabled} maxLength={maxLength}
      inputMode={inputMode} pattern={pattern}
      className={`w-full bg-slate-800 border rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 outline-none transition-all duration-150
        focus:ring-2 focus:ring-sky-500/30 disabled:opacity-50 disabled:cursor-not-allowed
        ${error ? "border-rose-500 focus:border-rose-500" : "border-slate-700 focus:border-sky-500 hover:border-slate-600"}`}
    />
  );
}

function Select({
  value, onChange, options, placeholder, error,
}: { value: string; onChange: (v: string) => void; options: string[]; placeholder?: string; error?: boolean }) {
  return (
    <div className="relative">
      <select
        value={value} onChange={(e) => onChange(e.target.value)}
        className={`w-full appearance-none bg-slate-800 border rounded-xl px-4 py-3 pr-9 text-sm outline-none transition-all duration-150 cursor-pointer
          focus:ring-2 focus:ring-sky-500/30
          ${error ? "border-rose-500 text-white" : "border-slate-700 hover:border-slate-600 focus:border-sky-500"}
          ${value ? "text-white" : "text-slate-600"}`}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
      </svg>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Step 1 — Guest Details
// ─────────────────────────────────────────────────────────────────────────────

function StepGuestDetails({
  primary, setPrimary, additional, setAdditional, errors, maxGuests,
}: {
  primary: GuestForm;
  setPrimary: (g: GuestForm) => void;
  additional: AdditionalGuest[];
  setAdditional: (g: AdditionalGuest[]) => void;
  errors: ValidationErrors;
  maxGuests: number;
}) {
  const set = (field: keyof GuestForm) => (v: string) => setPrimary({ ...primary, [field]: v });

  const setAdditionalField = (id: string, field: keyof AdditionalGuest, value: string) => {
    setAdditional(additional.map((g) => g.id === id ? { ...g, [field]: value } : g));
  };

  const canAddGuest = additional.length < maxGuests - 1;

  return (
    <div className="space-y-8">
      {/* Primary booker */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-sky-500/20 border border-sky-500/30 flex items-center justify-center text-sky-400 font-bold text-sm flex-shrink-0">1</div>
          <div>
            <h2 className="text-white font-bold text-base">Primary Booker</h2>
            <p className="text-slate-500 text-xs">Booking confirmation will be sent to this email</p>
          </div>
          <span className="ml-auto px-2.5 py-1 bg-sky-500/15 border border-sky-500/30 text-sky-300 text-xs font-medium rounded-full">Lead traveller</span>
        </div>

        {/* Name row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="First Name" required error={errors.firstName}>
            <Input value={primary.firstName} onChange={set("firstName")} placeholder="Jane" error={!!errors.firstName} />
          </Field>
          <Field label="Last Name" required error={errors.lastName}>
            <Input value={primary.lastName} onChange={set("lastName")} placeholder="Doe" error={!!errors.lastName} />
          </Field>
        </div>

        {/* Contact */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Email Address" required error={errors.email}>
            <Input value={primary.email} onChange={set("email")} placeholder="jane.doe@example.com" type="email" error={!!errors.email} />
          </Field>
          <Field label="Phone Number" required error={errors.phone} hint="+1 555 000 0000">
            <Input value={primary.phone} onChange={set("phone")} placeholder="+1 555 000 0000" type="tel" error={!!errors.phone} />
          </Field>
        </div>

        {/* Personal details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Date of Birth" required error={errors.dateOfBirth}>
            <Input value={primary.dateOfBirth} onChange={set("dateOfBirth")} type="date" error={!!errors.dateOfBirth} />
          </Field>
          <Field label="Nationality" required error={errors.nationality}>
            <Select value={primary.nationality} onChange={set("nationality")} options={NATIONALITIES} placeholder="Select nationality" error={!!errors.nationality} />
          </Field>
        </div>

        {/* Passport */}
        <div className="pt-2 border-t border-slate-800">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">Passport / Travel Document</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Passport / ID Number" required error={errors.passportNumber}>
              <Input value={primary.passportNumber} onChange={set("passportNumber")} placeholder="A12345678" error={!!errors.passportNumber} />
            </Field>
            <Field label="Expiry Date" required error={errors.passportExpiry} hint="Must be valid for 6 months beyond return">
              <Input value={primary.passportExpiry} onChange={set("passportExpiry")} type="date" error={!!errors.passportExpiry} />
            </Field>
          </div>
        </div>

        {/* Optional */}
        <div className="pt-2 border-t border-slate-800">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">Optional Preferences</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Dietary Requirements">
              <Select value={primary.dietaryRequirements} onChange={set("dietaryRequirements")}
                options={["None","Vegetarian","Vegan","Halal","Kosher","Gluten-free","Nut allergy","Dairy-free"]}
                placeholder="No dietary requirements" />
            </Field>
            <Field label="Special Requests" hint="Accessibility needs, room preferences, etc.">
              <Input value={primary.specialRequests} onChange={set("specialRequests")} placeholder="e.g. Ground floor room, wheelchair accessible" />
            </Field>
          </div>
        </div>
      </section>

      {/* Additional guests */}
      {maxGuests > 1 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-white font-bold text-base">Additional Travellers</h2>
              <p className="text-slate-500 text-xs mt-0.5">{additional.length} of {maxGuests - 1} additional guest{maxGuests - 1 > 1 ? "s" : ""} added</p>
            </div>
            {canAddGuest && (
              <button
                onClick={() => setAdditional([...additional, blankAdditional()])}
                className="flex items-center gap-2 px-4 py-2 bg-slate-800 border border-slate-700 hover:border-sky-500 hover:bg-sky-500/10 hover:text-sky-300 text-slate-300 rounded-xl text-sm font-medium transition-all duration-150"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                Add Traveller
              </button>
            )}
          </div>

          {additional.length === 0 ? (
            <div className="border-2 border-dashed border-slate-800 rounded-2xl p-8 text-center">
              <div className="text-4xl mb-3">👥</div>
              <p className="text-slate-400 text-sm">No additional travellers added yet</p>
              {canAddGuest && (
                <button
                  onClick={() => setAdditional([...additional, blankAdditional()])}
                  className="mt-3 text-sky-400 hover:text-sky-300 text-sm underline underline-offset-2 transition-colors"
                >Add first traveller</button>
              )}
            </div>
          ) : (
            additional.map((g, idx) => (
              <div key={g.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-slate-300 font-bold text-sm">{idx + 2}</div>
                    <span className="text-white font-semibold text-sm">Traveller {idx + 2}</span>
                  </div>
                  <button
                    onClick={() => setAdditional(additional.filter((ag) => ag.id !== g.id))}
                    className="text-slate-600 hover:text-rose-400 transition-colors p-1.5 rounded-lg hover:bg-rose-500/10"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="First Name" required>
                    <Input value={g.firstName} onChange={(v) => setAdditionalField(g.id, "firstName", v)} placeholder="First name" />
                  </Field>
                  <Field label="Last Name" required>
                    <Input value={g.lastName} onChange={(v) => setAdditionalField(g.id, "lastName", v)} placeholder="Last name" />
                  </Field>
                  <Field label="Date of Birth" required>
                    <Input value={g.dateOfBirth} onChange={(v) => setAdditionalField(g.id, "dateOfBirth", v)} type="date" />
                  </Field>
                  <Field label="Nationality" required>
                    <Select value={g.nationality} onChange={(v) => setAdditionalField(g.id, "nationality", v)} options={NATIONALITIES} placeholder="Select nationality" />
                  </Field>
                  <Field label="Passport / ID Number" required>
                    <Input value={g.passportNumber} onChange={(v) => setAdditionalField(g.id, "passportNumber", v)} placeholder="A12345678" />
                  </Field>
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {/* GDPR note */}
      <p className="text-slate-600 text-xs leading-relaxed border border-slate-800 rounded-xl p-4">
        🔒 Your personal data is encrypted and processed in accordance with our{" "}
        <span className="text-sky-400 cursor-pointer hover:underline">Privacy Policy</span>. Passport information is used solely for
        booking confirmation and is never shared with third parties beyond the service providers needed to fulfil your booking.
      </p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Step 2 — Review Itinerary
// ─────────────────────────────────────────────────────────────────────────────

function PriceRow({ label, value, sub, emphasis, positive, negative }: {
  label: string; value: string; sub?: string; emphasis?: boolean; positive?: boolean; negative?: boolean;
}) {
  return (
    <div className={`flex items-center justify-between py-2 ${emphasis ? "border-t border-slate-700 mt-2 pt-4" : ""}`}>
      <div>
        <span className={`text-sm ${emphasis ? "text-white font-bold" : "text-slate-400"}`}>{label}</span>
        {sub && <p className="text-xs text-slate-600">{sub}</p>}
      </div>
      <span className={`font-semibold tabular-nums text-sm
        ${emphasis ? "text-white text-lg font-extrabold" : positive ? "text-emerald-400" : negative ? "text-rose-400" : "text-slate-200"}`}>
        {value}
      </span>
    </div>
  );
}

function StepReview({
  booking, primary, additional, termsAccepted, setTermsAccepted, errors,
}: {
  booking: BookingItem;
  primary: GuestForm;
  additional: AdditionalGuest[];
  termsAccepted: boolean;
  setTermsAccepted: (v: boolean) => void;
  errors: ValidationErrors;
}) {
  // Price calc
  const adultTotal   = booking.pricePerUnit * booking.adults;
  const childTotal   = (booking.childPrice ?? booking.pricePerUnit * 0.7) * booking.children;
  const discount     = booking.originalPrice
    ? (booking.originalPrice - booking.pricePerUnit) * booking.adults
    : 0;
  const subtotal     = adultTotal + childTotal - discount;
  const bookingFee   = Math.round(subtotal * 0.015 * 100) / 100;
  const taxes        = Math.round(subtotal * 0.08  * 100) / 100;
  const total        = subtotal + bookingFee + taxes;

  const nights = booking.type === "hotel" ? booking.duration : undefined;
  const rooms  = booking.rooms ?? 1;

  return (
    <div className="space-y-6">
      {/* Booking summary card */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
        {/* Header image */}
        <div className={`relative h-44 bg-gradient-to-br ${booking.gradient} overflow-hidden`}>
          <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute inset-0 flex items-center justify-center text-[90px] select-none">
            {booking.emoji}
          </div>
          {booking.badge && (
            <div className="absolute top-4 left-4">
              <span className="px-3 py-1 bg-amber-400 text-amber-900 text-xs font-bold rounded-full">{booking.badge}</span>
            </div>
          )}
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent px-5 py-4">
            <h2 className="text-white font-extrabold text-xl">{booking.name}</h2>
            <p className="text-white/70 text-sm">{booking.subtitle}</p>
          </div>
        </div>

        {/* Details grid */}
        <div className="p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 border-b border-slate-800">
          {[
            { icon: "📍", label: "Destination", val: `${booking.destination}, ${booking.country}` },
            { icon: booking.type === "tour" ? "📅" : "🛬", label: booking.type === "tour" ? "Departure" : "Check-in", val: fmtDate(booking.date) },
            { icon: booking.type === "tour" ? "⏱" : "🛫", label: booking.type === "tour" ? "Duration" : "Check-out",
              val: booking.type === "tour" ? `${booking.duration} Days` : fmtDate(booking.endDate ?? addDays(booking.date, booking.duration)) },
            { icon: "👥", label: "Guests", val: `${booking.adults} adult${booking.adults > 1 ? "s" : ""}${booking.children > 0 ? ` + ${booking.children} child${booking.children > 1 ? "ren" : ""}` : ""}` },
          ].map(({ icon, label, val }) => (
            <div key={label}>
              <p className="text-slate-500 text-xs mb-1">{icon} {label}</p>
              <p className="text-white text-sm font-semibold leading-tight">{val}</p>
            </div>
          ))}
        </div>

        {/* What's included */}
        <div className="p-5 border-b border-slate-800">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">What's Included</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {booking.includes.map((inc) => (
              <div key={inc} className="flex items-center gap-2 text-sm text-slate-300">
                <svg className="w-4 h-4 text-emerald-400 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                {inc}
              </div>
            ))}
          </div>
        </div>

        {/* Cancellation */}
        <div className="p-5 bg-amber-500/5 border-b border-slate-800">
          <p className="text-xs font-semibold text-amber-400 uppercase tracking-wider mb-1">Cancellation Policy</p>
          <p className="text-slate-300 text-sm">{booking.cancellationPolicy}</p>
        </div>

        {/* Lead traveller summary */}
        <div className="p-5 border-b border-slate-800">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Lead Traveller</p>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-500 to-blue-700 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
              {primary.firstName[0]?.toUpperCase() ?? "?"}{primary.lastName[0]?.toUpperCase() ?? ""}
            </div>
            <div>
              <p className="text-white font-semibold text-sm">{primary.firstName} {primary.lastName}</p>
              <p className="text-slate-500 text-xs">{primary.email} · {primary.phone}</p>
              {primary.passportNumber && <p className="text-slate-600 text-xs">Passport: {primary.passportNumber} (exp. {primary.passportExpiry})</p>}
            </div>
          </div>
          {additional.length > 0 && (
            <div className="mt-3 pt-3 border-t border-slate-800 flex flex-wrap gap-2">
              {additional.map((g, i) => (
                <span key={g.id} className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-800 rounded-full text-xs text-slate-400">
                  <span className="text-slate-600">#{i + 2}</span>
                  {g.firstName} {g.lastName}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Price breakdown */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <h3 className="text-white font-bold text-base mb-4 flex items-center gap-2">
          <svg className="w-5 h-5 text-sky-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 11h.01M12 11h.01M15 11h.01M4 19h16a2 2 0 002-2V7a2 2 0 00-2-2H4a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
          Price Breakdown
        </h3>
        <div className="space-y-0 divide-y divide-slate-800/50">
          <PriceRow
            label={`Base price (${booking.adults} adult${booking.adults > 1 ? "s" : ""})`}
            sub={`${fmt(booking.pricePerUnit)} × ${booking.adults}${nights ? ` × ${nights} night${nights > 1 ? "s" : ""}${rooms > 1 ? ` × ${rooms} room${rooms > 1 ? "s" : ""}` : ""}` : ""}`}
            value={fmt(adultTotal)}
          />
          {booking.children > 0 && (
            <PriceRow
              label={`Children (${booking.children})`}
              sub={`${fmt(booking.childPrice ?? Math.round(booking.pricePerUnit * 0.7))} × ${booking.children} (30% child discount)`}
              value={fmt(childTotal)}
            />
          )}
          {discount > 0 && (
            <PriceRow label="Early-bird discount" value={`−${fmt(discount)}`} positive />
          )}
          <PriceRow label="Subtotal" value={fmt(subtotal)} />
          <PriceRow label="Booking fee (1.5%)" sub="Non-refundable processing fee" value={fmt(bookingFee)} />
          <PriceRow label="Taxes & levies (8%)" sub="Includes local tourism taxes" value={fmt(taxes)} />
          <PriceRow label="Total Due" value={fmt(total)} emphasis />
        </div>
        <div className="mt-4 flex items-start gap-2 bg-emerald-500/5 border border-emerald-500/20 rounded-xl p-3">
          <svg className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
          <p className="text-emerald-400 text-xs">Best Price Guaranteed. If you find a lower price within 24 hours, we'll match it.</p>
        </div>
      </section>

      {/* Terms */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <h3 className="text-white font-bold text-base">Terms & Conditions</h3>
        <div className="text-slate-400 text-xs space-y-2 leading-relaxed max-h-36 overflow-y-auto pr-2 custom-scroll">
          <p>By completing this booking you confirm that:</p>
          <p>1. All traveller details provided are accurate and match the travel documents that will be presented at check-in or departure.</p>
          <p>2. You have read and agree to our <span className="text-sky-400 cursor-pointer hover:underline">Booking Terms & Conditions</span>, including the cancellation and refund policy stated above.</p>
          <p>3. You consent to your personal data being shared with service providers (accommodation, airlines, tour operators) as necessary to fulfil your booking, in accordance with our <span className="text-sky-400 cursor-pointer hover:underline">Privacy Policy</span>.</p>
          <p>4. You understand that all prices are displayed in USD and may be subject to foreign exchange conversion fees by your bank.</p>
          <p>5. Travel insurance is strongly recommended. TravelAI is not liable for expenses incurred due to trip interruption, illness, or force majeure events.</p>
          <p>6. Passport and visa requirements are the sole responsibility of the traveller. TravelAI will provide guidance but cannot guarantee visa approvals.</p>
        </div>

        <label className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all duration-150
          ${termsAccepted ? "bg-sky-500/10 border-sky-500/40" : errors.terms ? "border-rose-500 bg-rose-500/5" : "border-slate-700 hover:border-slate-600 hover:bg-slate-800/50"}`}>
          <div onClick={() => setTermsAccepted(!termsAccepted)}
            className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-all
              ${termsAccepted ? "bg-sky-500 border-sky-500" : "border-slate-600"}`}>
            {termsAccepted && (
              <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            )}
          </div>
          <span className="text-sm text-slate-300">
            I have read and agree to the <span className="text-sky-400">Terms & Conditions</span>, <span className="text-sky-400">Cancellation Policy</span>, and <span className="text-sky-400">Privacy Policy</span>. I confirm all traveller details are correct.
          </span>
        </label>
        {errors.terms && <p className="text-rose-400 text-xs flex items-center gap-1">⚠ You must accept the terms to proceed</p>}
      </section>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Step 3 — Payment
// ─────────────────────────────────────────────────────────────────────────────

function CardPreview({ card }: { card: CardForm }) {
  const brand = detectBrand(card.cardNumber);
  const num   = card.cardNumber || "•••• •••• •••• ••••";
  const name  = card.cardholderName || "YOUR NAME";
  const exp   = card.expiryMonth && card.expiryYear ? `${card.expiryMonth}/${card.expiryYear.slice(-2)}` : "MM/YY";

  const BrandLogo = () => {
    if (brand === "visa") return <span className="text-white font-extrabold italic text-lg tracking-tight">VISA</span>;
    if (brand === "mastercard") return (
      <div className="flex -space-x-2">
        <div className="w-7 h-7 rounded-full bg-red-500/90" />
        <div className="w-7 h-7 rounded-full bg-amber-400/90" />
      </div>
    );
    if (brand === "amex") return <span className="text-white font-extrabold text-sm tracking-widest">AMEX</span>;
    if (brand === "discover") return <span className="text-white font-extrabold text-sm tracking-wider">DISCOVER</span>;
    return <div className="w-10 h-7 rounded bg-white/20" />;
  };

  return (
    <div className={`relative rounded-2xl p-6 h-48 overflow-hidden select-none
      bg-gradient-to-br ${brand === "visa" ? "from-blue-700 to-blue-900" :
        brand === "mastercard" ? "from-slate-700 to-slate-900" :
        brand === "amex" ? "from-teal-700 to-teal-900" : "from-slate-700 via-slate-800 to-slate-900"}`}>
      {/* Decorative circles */}
      <div className="absolute -top-8 -right-8 w-36 h-36 rounded-full bg-white/5" />
      <div className="absolute -bottom-6 -left-6 w-28 h-28 rounded-full bg-white/5" />
      {/* Chip */}
      <div className="w-10 h-8 rounded bg-amber-300/80 mb-5 flex items-center justify-center">
        <div className="grid grid-cols-2 gap-px w-6 h-5">
          {[...Array(6)].map((_, i) => <div key={i} className="bg-amber-500/60 rounded-sm" />)}
        </div>
      </div>
      {/* Number */}
      <p className="text-white/90 font-mono text-lg tracking-widest mb-4">{num}</p>
      {/* Footer */}
      <div className="flex items-end justify-between">
        <div>
          <p className="text-white/40 text-[9px] uppercase tracking-widest mb-0.5">Card Holder</p>
          <p className="text-white font-semibold text-sm tracking-wide uppercase">{name}</p>
        </div>
        <div className="flex items-end gap-4">
          <div className="text-right">
            <p className="text-white/40 text-[9px] uppercase tracking-widest mb-0.5">Expires</p>
            <p className="text-white font-semibold text-sm">{exp}</p>
          </div>
          <BrandLogo />
        </div>
      </div>
    </div>
  );
}

function StepPayment({
  booking, card, setCard, paymentMethod, setPaymentMethod, errors,
}: {
  booking: BookingItem;
  card: CardForm;
  setCard: (c: CardForm) => void;
  paymentMethod: PaymentMethod;
  setPaymentMethod: (m: PaymentMethod) => void;
  errors: ValidationErrors;
}) {
  const set = (field: keyof CardForm) => (v: string | boolean) =>
    setCard({ ...card, [field]: v });

  const adultTotal = booking.pricePerUnit * booking.adults;
  const childTotal = (booking.childPrice ?? booking.pricePerUnit * 0.7) * booking.children;
  const discount   = booking.originalPrice ? (booking.originalPrice - booking.pricePerUnit) * booking.adults : 0;
  const subtotal   = adultTotal + childTotal - discount;
  const bookingFee = Math.round(subtotal * 0.015 * 100) / 100;
  const taxes      = Math.round(subtotal * 0.08  * 100) / 100;
  const total      = subtotal + bookingFee + taxes;

  const ALT_METHODS: { id: PaymentMethod; label: string; emoji: string; sub: string }[] = [
    { id: "paypal",    label: "PayPal",       emoji: "🅿", sub: "Pay with your PayPal balance or linked card" },
    { id: "applepay",  label: "Apple Pay",    emoji: "🍎", sub: "Touch ID / Face ID required" },
    { id: "googlepay", label: "Google Pay",   emoji: "🔵", sub: "Saved card or Google account balance" },
  ];

  return (
    <div className="space-y-6">
      {/* Payment method selector */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <h3 className="text-white font-bold text-base">Payment Method</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(["card", "paypal", "applepay", "googlepay"] as PaymentMethod[]).map((m) => {
            const meta = m === "card"
              ? { label: "Credit / Debit", emoji: "💳" }
              : ALT_METHODS.find((x) => x.id === m)!;
            return (
              <button key={m} onClick={() => setPaymentMethod(m)}
                className={`flex flex-col items-center gap-2 p-3 rounded-xl border text-center transition-all duration-150
                  ${paymentMethod === m
                    ? "border-sky-500 bg-sky-500/10 text-sky-300"
                    : "border-slate-700 text-slate-400 hover:border-slate-600 hover:bg-slate-800 hover:text-slate-200"}`}
              >
                <span className="text-2xl">{meta.emoji}</span>
                <span className="text-xs font-semibold leading-tight">{meta.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Card form */}
      {paymentMethod === "card" && (
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-6">
          {/* Live card preview */}
          <CardPreview card={card} />

          <h3 className="text-white font-bold text-base flex items-center gap-2">
            <svg className="w-5 h-5 text-sky-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
            </svg>
            Card Details
            {/* Security badges */}
            <div className="ml-auto flex items-center gap-2">
              {["🔒 SSL", "🛡 PCI DSS", "✅ 3-D Secure"].map((b) => (
                <span key={b} className="text-[10px] text-slate-600 px-2 py-0.5 bg-slate-800 rounded-full">{b}</span>
              ))}
            </div>
          </h3>

          {/* Cardholder */}
          <Field label="Name on Card" required error={errors.cardholderName}>
            <Input value={card.cardholderName} onChange={set("cardholderName") as (v: string) => void}
              placeholder="Jane Doe" error={!!errors.cardholderName} />
          </Field>

          {/* Card number */}
          <Field label="Card Number" required error={errors.cardNumber}
            hint={detectBrand(card.cardNumber) ? `Detected: ${detectBrand(card.cardNumber)?.toUpperCase()}` : undefined}>
            <div className="relative">
              <Input value={fmtCardNumber(card.cardNumber)}
                onChange={(v) => set("cardNumber")(v.replace(/\s/g, ""))}
                placeholder="1234 5678 9012 3456" inputMode="numeric" maxLength={19}
                error={!!errors.cardNumber} />
              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {(["visa","mastercard","amex"] as const).map((brand) => {
                  const detected = detectBrand(card.cardNumber);
                  return (
                    <span key={brand}
                      className={`text-xs transition-opacity ${!detected || detected === brand ? "opacity-100" : "opacity-20"}`}>
                      {brand === "visa" ? "🔵" : brand === "mastercard" ? "🔴" : "🟢"}
                    </span>
                  );
                })}
              </div>
            </div>
          </Field>

          {/* Expiry + CVV */}
          <div className="grid grid-cols-3 gap-4">
            <Field label="Expiry Month" required error={errors.expiryMonth}>
              <Select value={card.expiryMonth} onChange={set("expiryMonth") as (v: string) => void}
                options={MONTHS} placeholder="MM" error={!!errors.expiryMonth} />
            </Field>
            <Field label="Expiry Year" required error={errors.expiryYear}>
              <Select value={card.expiryYear} onChange={set("expiryYear") as (v: string) => void}
                options={YEARS_EXPIRY} placeholder="YYYY" error={!!errors.expiryYear} />
            </Field>
            <Field label="CVV / CVC" required error={errors.cvv} hint="3–4 digits on back">
              <Input value={card.cvv} onChange={set("cvv") as (v: string) => void}
                placeholder="•••" maxLength={4} inputMode="numeric" error={!!errors.cvv} />
            </Field>
          </div>

          {/* Billing address */}
          <div className="pt-2 border-t border-slate-800">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">Billing Address</p>
            <div className="space-y-4">
              <Field label="Street Address" required error={errors.billingAddress}>
                <Input value={card.billingAddress} onChange={set("billingAddress") as (v: string) => void}
                  placeholder="123 Main Street" error={!!errors.billingAddress} />
              </Field>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Field label="City" required error={errors.billingCity}>
                  <Input value={card.billingCity} onChange={set("billingCity") as (v: string) => void}
                    placeholder="New York" error={!!errors.billingCity} />
                </Field>
                <Field label="Country" required error={errors.billingCountry}>
                  <Select value={card.billingCountry} onChange={set("billingCountry") as (v: string) => void}
                    options={NATIONALITIES.map((n) => n)} placeholder="Country" error={!!errors.billingCountry} />
                </Field>
                <Field label="Postcode / ZIP" required error={errors.billingPostcode}>
                  <Input value={card.billingPostcode} onChange={set("billingPostcode") as (v: string) => void}
                    placeholder="10001" error={!!errors.billingPostcode} />
                </Field>
              </div>
            </div>
          </div>

          {/* Save card */}
          <label className="flex items-center gap-3 cursor-pointer group">
            <div onClick={() => set("saveCard")(!card.saveCard)}
              className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition-all
                ${card.saveCard ? "bg-sky-500 border-sky-500" : "border-slate-600 group-hover:border-slate-500"}`}>
              {card.saveCard && (
                <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              )}
            </div>
            <span className="text-sm text-slate-400 group-hover:text-slate-300 transition-colors">
              Save this card for future bookings (encrypted & PCI-compliant)
            </span>
          </label>
        </section>
      )}

      {/* Alt payment methods */}
      {paymentMethod !== "card" && (
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-4">
          {ALT_METHODS.find((m) => m.id === paymentMethod) && (() => {
            const m = ALT_METHODS.find((x) => x.id === paymentMethod)!;
            return (
              <>
                <div className="text-6xl">{m.emoji}</div>
                <h3 className="text-white font-bold text-xl">{m.label}</h3>
                <p className="text-slate-400 text-sm max-w-xs mx-auto">{m.sub}</p>
                <p className="text-slate-500 text-xs">You'll be redirected to {m.label} to complete your payment after clicking Confirm & Pay.</p>
              </>
            );
          })()}
        </section>
      )}

      {/* Order summary mini card */}
      <section className="bg-gradient-to-br from-slate-900 to-slate-800 border border-slate-700 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-white font-bold text-sm">Order Summary</h3>
          <span className="text-sky-400 text-xs">{booking.name}</span>
        </div>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between text-slate-400"><span>Subtotal</span><span>{fmt(subtotal)}</span></div>
          <div className="flex justify-between text-slate-400"><span>Booking fee</span><span>{fmt(bookingFee)}</span></div>
          <div className="flex justify-between text-slate-400"><span>Taxes</span><span>{fmt(taxes)}</span></div>
          {discount > 0 && <div className="flex justify-between text-emerald-400"><span>Discount</span><span>−{fmt(discount)}</span></div>}
          <div className="flex justify-between text-white font-extrabold text-base pt-2 border-t border-slate-700">
            <span>Total</span><span>{fmt(total)}</span>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {["🔒 SSL Encrypted","🛡 PCI DSS Level 1","✅ Fraud Protection"].map((t) => (
            <div key={t} className="text-center text-[10px] text-slate-600 bg-slate-900 rounded-lg py-2">{t}</div>
          ))}
        </div>
      </section>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Success Modal
// ─────────────────────────────────────────────────────────────────────────────

function SuccessModal({ booking, primary, total, onClose }: {
  booking: BookingItem; primary: GuestForm; total: number; onClose: () => void;
}) {
  const ref = useRef<number>(0);
  const router = useRouter();
  const [count, setCount] = useState(0);
  const [confetti, setConfetti] = useState<{ id: number; x: number; color: string; delay: number; size: number }[]>([]);

  // Confetti burst
  useEffect(() => {
    const pieces = Array.from({ length: 60 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      color: ["#38bdf8","#818cf8","#f472b6","#34d399","#fbbf24","#f87171"][Math.floor(Math.random() * 6)],
      delay: Math.random() * 0.8,
      size: 6 + Math.random() * 8,
    }));
    setConfetti(pieces);
  }, []);

  // Auto-close countdown
  useEffect(() => {
    const t = setInterval(() => setCount((c) => c + 1), 1000);
    const to = setTimeout(() => { clearInterval(t); router.push("/"); }, 12000);
    return () => { clearInterval(t); clearTimeout(to); };
  }, [router]);

  const bookingRef = "TRV-" + Math.random().toString(36).slice(2, 10).toUpperCase();

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="dialog" aria-modal>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" />

      {/* Confetti */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {confetti.map((c) => (
          <div key={c.id}
            className="absolute animate-bounce"
            style={{
              left: `${c.x}%`, top: "-10px",
              width: c.size, height: c.size,
              backgroundColor: c.color,
              borderRadius: Math.random() > 0.5 ? "50%" : "2px",
              animationDelay: `${c.delay}s`,
              animationDuration: `${1.5 + Math.random()}s`,
              transform: `rotate(${Math.random() * 360}deg)`,
            }}
          />
        ))}
      </div>

      {/* Modal */}
      <div className="relative z-10 bg-slate-900 border border-slate-700 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl shadow-black/50 animate-fade-up">
        {/* Header strip */}
        <div className={`bg-gradient-to-br ${booking.gradient} px-8 pt-10 pb-6 relative overflow-hidden text-center`}>
          <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute -bottom-4 -left-4 w-24 h-24 rounded-full bg-black/20 blur-2xl" />

          {/* Animated checkmark */}
          <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center mx-auto mb-4 relative">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeDasharray="24" strokeDashoffset="0"
                className="animate-[dash_0.6s_ease-out_forwards]" d="M5 13l4 4L19 7" />
            </svg>
            <div className="absolute inset-0 rounded-full border-4 border-white/30 animate-ping" />
          </div>

          <h2 className="text-white font-extrabold text-2xl">Booking Confirmed! 🎉</h2>
          <p className="text-white/70 text-sm mt-1">Get ready for an amazing adventure</p>
        </div>

        <div className="p-6 space-y-5">
          {/* Booking reference */}
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-4 text-center">
            <p className="text-slate-500 text-xs uppercase tracking-wider mb-1">Booking Reference</p>
            <p className="text-white font-mono font-extrabold text-2xl tracking-widest">{bookingRef}</p>
            <p className="text-slate-500 text-xs mt-1">Confirmation sent to {primary.email}</p>
          </div>

          {/* Trip summary */}
          <div className="flex items-center gap-4 bg-slate-800/50 border border-slate-800 rounded-2xl p-4">
            <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${booking.gradient} flex items-center justify-center text-3xl flex-shrink-0`}>
              {booking.emoji}
            </div>
            <div className="min-w-0">
              <p className="text-white font-bold text-sm">{booking.name}</p>
              <p className="text-slate-400 text-xs">{booking.subtitle}</p>
              <p className="text-sky-400 text-xs mt-1">{fmtDate(booking.date)} · {booking.adults + booking.children} guest{booking.adults + booking.children > 1 ? "s" : ""}</p>
            </div>
            <div className="ml-auto text-right flex-shrink-0">
              <p className="text-slate-500 text-[10px]">Total Paid</p>
              <p className="text-white font-extrabold text-base">{fmt(total)}</p>
            </div>
          </div>

          {/* Next steps */}
          <div className="space-y-2">
            <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">What happens next</p>
            {[
              { icon: "📧", text: "Confirmation email with e-tickets sent within 5 minutes" },
              { icon: "📋", text: "Detailed itinerary & packing list sent 7 days before departure" },
              { icon: "🤝", text: "Your guide will contact you 48 hours before to confirm meeting point" },
            ].map((s) => (
              <div key={s.text} className="flex items-start gap-3 text-sm text-slate-400">
                <span className="mt-0.5 text-base flex-shrink-0">{s.icon}</span>
                {s.text}
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <Link href="/"
              className="flex-1 py-3 text-center bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500
                text-white font-bold rounded-xl text-sm transition-all active:scale-95">
              Back to Home
            </Link>
            <button onClick={onClose}
              className="flex-1 py-3 bg-slate-800 border border-slate-700 hover:border-slate-600 hover:bg-slate-700
                text-slate-300 font-bold rounded-xl text-sm transition-all active:scale-95">
              View Booking
            </button>
          </div>

          {/* Auto-redirect note */}
          <p className="text-slate-700 text-xs text-center">
            Auto-redirecting to homepage in {Math.max(0, 12 - count)}s
          </p>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Progress stepper
// ─────────────────────────────────────────────────────────────────────────────

const STEPS: { id: Step; label: string; shortLabel: string; icon: string }[] = [
  { id: 1, label: "Guest Details",          shortLabel: "Details",  icon: "👤" },
  { id: 2, label: "Review Itinerary",       shortLabel: "Review",   icon: "📋" },
  { id: 3, label: "Payment & Confirmation", shortLabel: "Payment",  icon: "💳" },
];

function Stepper({ current }: { current: Step }) {
  return (
    <div className="flex items-center gap-0 w-full">
      {STEPS.map((step, idx) => {
        const done   = current > step.id;
        const active = current === step.id;
        return (
          <div key={step.id} className="flex items-center flex-1 last:flex-none">
            {/* Node */}
            <div className="flex flex-col items-center gap-1.5 flex-shrink-0">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 border-2
                ${done   ? "bg-emerald-500 border-emerald-400 text-white shadow-lg shadow-emerald-500/30" :
                  active ? "bg-sky-500 border-sky-400 text-white shadow-lg shadow-sky-500/30 ring-4 ring-sky-500/20" :
                           "bg-slate-800 border-slate-700 text-slate-500"}`}>
                {done
                  ? <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                  : <span className="hidden sm:block">{step.icon}</span>}
                <span className="sm:hidden text-xs font-bold">{step.id}</span>
              </div>
              <span className={`text-[10px] sm:text-xs font-medium text-center leading-tight whitespace-nowrap transition-colors
                ${active ? "text-sky-400" : done ? "text-emerald-400" : "text-slate-600"}`}>
                <span className="hidden sm:block">{step.label}</span>
                <span className="sm:hidden">{step.shortLabel}</span>
              </span>
            </div>

            {/* Connector line */}
            {idx < STEPS.length - 1 && (
              <div className="flex-1 mx-2 sm:mx-3 h-0.5 mt-[-22px] rounded-full overflow-hidden bg-slate-800">
                <div className={`h-full transition-all duration-500 rounded-full
                  ${current > step.id ? "w-full bg-emerald-500" : "w-0 bg-sky-500"}`} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Validation
// ─────────────────────────────────────────────────────────────────────────────

function validateStep1(primary: GuestForm): ValidationErrors {
  const e: ValidationErrors = {};
  if (!primary.firstName.trim())      e.firstName      = "First name is required";
  if (!primary.lastName.trim())       e.lastName       = "Last name is required";
  if (!primary.email.trim())          e.email          = "Email is required";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(primary.email)) e.email = "Please enter a valid email";
  if (!primary.phone.trim())          e.phone          = "Phone number is required";
  if (!primary.dateOfBirth)           e.dateOfBirth    = "Date of birth is required";
  if (!primary.nationality)           e.nationality    = "Nationality is required";
  if (!primary.passportNumber.trim()) e.passportNumber = "Passport / ID number is required";
  if (!primary.passportExpiry)        e.passportExpiry = "Passport expiry is required";
  return e;
}

function validateStep2(termsAccepted: boolean): ValidationErrors {
  const e: ValidationErrors = {};
  if (!termsAccepted) e.terms = "You must accept the terms to proceed";
  return e;
}

function validateStep3(card: CardForm, method: PaymentMethod): ValidationErrors {
  if (method !== "card") return {};
  const e: ValidationErrors = {};
  if (!card.cardholderName.trim())   e.cardholderName   = "Cardholder name is required";
  if (card.cardNumber.replace(/\s/g,"").length < 13) e.cardNumber = "Enter a valid card number";
  if (!card.expiryMonth)             e.expiryMonth      = "Required";
  if (!card.expiryYear)              e.expiryYear       = "Required";
  if (card.cvv.length < 3)           e.cvv              = "Enter CVV";
  if (!card.billingAddress.trim())   e.billingAddress   = "Billing address is required";
  if (!card.billingCity.trim())      e.billingCity      = "City is required";
  if (!card.billingCountry)          e.billingCountry   = "Country is required";
  if (!card.billingPostcode.trim())  e.billingPostcode  = "Postcode is required";
  return e;
}

// ─────────────────────────────────────────────────────────────────────────────
// Main booking page (inner — needs useSearchParams so wrapped in Suspense)
// ─────────────────────────────────────────────────────────────────────────────

function BookingPageInner() {
  const params  = useSearchParams();
  const booking = useMemo(() => resolveBooking(params), [params]);

  const [step,          setStep]          = useState<Step>(1);
  const [primary,       setPrimary]       = useState<GuestForm>(blankGuest);
  const [additional,    setAdditional]    = useState<AdditionalGuest[]>([]);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [card,          setCard]          = useState<CardForm>(blankCard);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("card");
  const [errors,        setErrors]        = useState<ValidationErrors>({});
  const [processing,    setProcessing]    = useState(false);
  const [success,       setSuccess]       = useState(false);

  const topRef = useRef<HTMLDivElement>(null);

  const scrollTop = () => setTimeout(() => topRef.current?.scrollIntoView({ behavior: "smooth" }), 50);

  const maxGuests = booking.adults + booking.children;

  // Price calc (for CTA label)
  const adultTotal = booking.pricePerUnit * booking.adults;
  const childTotal = (booking.childPrice ?? booking.pricePerUnit * 0.7) * booking.children;
  const discount   = booking.originalPrice ? (booking.originalPrice - booking.pricePerUnit) * booking.adults : 0;
  const subtotal   = adultTotal + childTotal - discount;
  const total      = subtotal + Math.round(subtotal * 0.015 * 100) / 100 + Math.round(subtotal * 0.08 * 100) / 100;

  const goNext = useCallback(() => {
    let errs: ValidationErrors = {};
    if (step === 1) errs = validateStep1(primary);
    if (step === 2) errs = validateStep2(termsAccepted);
    if (step === 3) errs = validateStep3(card, paymentMethod);

    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      // Scroll to first error
      const firstKey = Object.keys(errs)[0];
      document.querySelector(`[data-field="${firstKey}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    if (step === 3) {
      setProcessing(true);
      setTimeout(() => { setProcessing(false); setSuccess(true); }, 2200);
      return;
    }

    setStep((s) => (s + 1) as Step);
    setErrors({});
    scrollTop();
  }, [step, primary, termsAccepted, card, paymentMethod]);

  const goBack = () => {
    setStep((s) => (s - 1) as Step);
    setErrors({});
    scrollTop();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">

      {/* Nav */}
      <header className="sticky top-0 z-50 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center gap-3">
          <Link href={booking.type === "tour" ? `/tours/${booking.id}` : `/hotels/${booking.id}`}
            className="flex items-center gap-1.5 text-slate-400 hover:text-white text-sm transition-colors group">
            <svg className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </Link>
          <span className="text-slate-700">/</span>
          <span className="text-slate-300 text-sm font-medium truncate">{booking.name}</span>
          <div className="ml-auto flex items-center gap-2">
            <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            <span className="text-slate-500 text-xs hidden sm:block">Secure checkout · SSL encrypted</span>
          </div>
        </div>
      </header>

      <div ref={topRef} className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

        {/* Stepper */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl px-6 py-5">
          <Stepper current={step} />
        </div>

        {/* Step header */}
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0
            bg-gradient-to-br ${step === 1 ? "from-sky-500 to-blue-700" : step === 2 ? "from-indigo-500 to-violet-700" : "from-emerald-500 to-teal-700"}`}>
            {STEPS[step - 1].icon}
          </div>
          <div>
            <p className="text-slate-500 text-xs uppercase tracking-wider">Step {step} of 3</p>
            <h1 className="text-white font-extrabold text-xl sm:text-2xl">{STEPS[step - 1].label}</h1>
          </div>
          <div className="ml-auto hidden sm:block">
            <p className="text-slate-500 text-xs text-right">Total</p>
            <p className="text-white font-extrabold text-xl text-right">{fmt(total)}</p>
          </div>
        </div>

        {/* Main 2-column layout: form + aside */}
        <div className="flex flex-col lg:flex-row gap-8 items-start">

          {/* ── Form area ─────────────────────────────────────────────── */}
          <div className="flex-1 min-w-0">
            {step === 1 && (
              <StepGuestDetails
                primary={primary} setPrimary={setPrimary}
                additional={additional} setAdditional={setAdditional}
                errors={errors} maxGuests={maxGuests}
              />
            )}
            {step === 2 && (
              <StepReview
                booking={booking} primary={primary} additional={additional}
                termsAccepted={termsAccepted} setTermsAccepted={setTermsAccepted}
                errors={errors}
              />
            )}
            {step === 3 && (
              <StepPayment
                booking={booking} card={card} setCard={setCard}
                paymentMethod={paymentMethod} setPaymentMethod={setPaymentMethod}
                errors={errors}
              />
            )}

            {/* Navigation buttons */}
            <div className="flex items-center justify-between mt-8 pt-6 border-t border-slate-800">
              <button
                onClick={goBack}
                disabled={step === 1}
                className="flex items-center gap-2 px-6 py-3 bg-slate-800 border border-slate-700 hover:border-slate-600 hover:bg-slate-700
                  text-slate-300 font-semibold rounded-xl text-sm transition-all disabled:opacity-30 disabled:cursor-not-allowed active:scale-95"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
                Back
              </button>

              <button
                onClick={goNext}
                disabled={processing}
                className="flex items-center gap-2.5 px-8 py-3 bg-gradient-to-r from-sky-500 to-blue-600
                  hover:from-sky-400 hover:to-blue-500 text-white font-bold rounded-xl text-sm transition-all
                  active:scale-95 shadow-xl shadow-blue-900/40 disabled:opacity-70 disabled:cursor-not-allowed min-w-[160px] justify-center"
              >
                {processing ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Processing…
                  </>
                ) : step === 3 ? (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                    Confirm & Pay {fmt(total)}
                  </>
                ) : (
                  <>
                    Continue
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* ── Sticky order sidebar ─────────────────────────────────── */}
          <div className="w-full lg:w-80 xl:w-88 flex-shrink-0">
            <div className="sticky top-20 space-y-4">

              {/* Booking card */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                <div className={`h-32 bg-gradient-to-br ${booking.gradient} relative flex items-center justify-center overflow-hidden`}>
                  <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-white/10 blur-2xl" />
                  <span className="text-6xl select-none">{booking.emoji}</span>
                </div>
                <div className="p-4 space-y-3">
                  <div>
                    <p className="text-white font-bold text-sm leading-tight">{booking.name}</p>
                    <p className="text-slate-400 text-xs">{booking.subtitle}</p>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    {[
                      { label: "📅 Date", val: fmtDate(booking.date) },
                      { label: "⏱ Duration", val: booking.type === "tour" ? `${booking.duration} days` : `${booking.duration} night${booking.duration > 1 ? "s" : ""}` },
                      { label: "👥 Guests", val: `${booking.adults + booking.children} guest${booking.adults + booking.children > 1 ? "s" : ""}` },
                    ].map(({ label, val }) => (
                      <div key={label} className="flex items-center justify-between">
                        <span className="text-slate-500">{label}</span>
                        <span className="text-slate-300 font-medium">{val}</span>
                      </div>
                    ))}
                  </div>
                  <div className="pt-3 border-t border-slate-800">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 text-xs">Total (incl. fees & taxes)</span>
                      <span className="text-white font-extrabold">{fmt(total)}</span>
                    </div>
                    {booking.originalPrice && (
                      <p className="text-emerald-400 text-xs text-right mt-0.5">
                        Save {fmt((booking.originalPrice - booking.pricePerUnit) * booking.adults)}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Trust signals */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
                {[
                  { icon: "🔒", title: "Secure Payment", sub: "256-bit SSL encryption on all transactions" },
                  { icon: "✅", title: "Best Price Guarantee", sub: "Found cheaper? We'll match it within 24h" },
                  { icon: "🎧", title: "24/7 Support", sub: "Real human support, anytime you need us" },
                  { icon: "🔄", title: "Easy Cancellation", sub: booking.freeCancellation ? "Free cancellation available" : "Flexible policy — see terms" },
                ].map((t) => (
                  <div key={t.title} className="flex items-start gap-3">
                    <span className="text-xl flex-shrink-0">{t.icon}</span>
                    <div>
                      <p className="text-white text-xs font-semibold">{t.title}</p>
                      <p className="text-slate-600 text-[11px]">{t.sub}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Progress indicator */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                <p className="text-slate-500 text-[10px] uppercase tracking-wider mb-3">Your Progress</p>
                <div className="space-y-2.5">
                  {STEPS.map((s) => (
                    <div key={s.id} className={`flex items-center gap-2.5 text-xs transition-colors
                      ${step > s.id ? "text-emerald-400" : step === s.id ? "text-sky-400" : "text-slate-700"}`}>
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 text-[10px] font-bold border
                        ${step > s.id ? "bg-emerald-500 border-emerald-400 text-white" :
                          step === s.id ? "bg-sky-500 border-sky-400 text-white" :
                          "border-slate-700 text-slate-700"}`}>
                        {step > s.id
                          ? <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                          : s.id}
                      </div>
                      {s.label}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Processing overlay */}
      {processing && (
        <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm flex items-center justify-center">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-8 text-center space-y-5 max-w-xs mx-4 shadow-2xl">
            <div className="relative w-16 h-16 mx-auto">
              <div className="absolute inset-0 rounded-full border-4 border-slate-800" />
              <div className="absolute inset-0 rounded-full border-4 border-sky-500 border-t-transparent animate-spin" />
              <div className="absolute inset-3 rounded-full bg-sky-500/20 flex items-center justify-center">
                <svg className="w-5 h-5 text-sky-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
            </div>
            <div>
              <h3 className="text-white font-bold text-lg">Processing Payment</h3>
              <p className="text-slate-400 text-sm mt-1">Please don't close this window…</p>
            </div>
            <div className="space-y-2">
              {["Encrypting your details", "Verifying card", "Confirming booking"].map((s, i) => (
                <div key={s} className={`flex items-center gap-2.5 text-xs ${i === 0 ? "text-emerald-400" : i === 1 ? "text-sky-400 animate-pulse" : "text-slate-600"}`}>
                  <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${i === 0 ? "bg-emerald-400" : i === 1 ? "bg-sky-400 animate-ping" : "bg-slate-700"}`} />
                  {s}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Success modal */}
      {success && (
        <SuccessModal
          booking={booking} primary={primary} total={total}
          onClose={() => setSuccess(false)}
        />
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Export — wrapped in Suspense for useSearchParams
// ─────────────────────────────────────────────────────────────────────────────

export default function BookingPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 rounded-full border-4 border-slate-800 border-t-sky-500 animate-spin mx-auto" />
          <p className="text-slate-400 text-sm">Loading your booking…</p>
        </div>
      </div>
    }>
      <BookingPageInner />
    </Suspense>
  );
}
