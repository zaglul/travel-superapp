"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type BookingStatus  = "confirmed" | "pending" | "completed" | "cancelled" | "refunded";
type ListingType    = "tour" | "hotel";
type ListingStatus  = "active" | "draft" | "archived";
type AdminTab       = "bookings" | "inventory" | "chatbot" | "users";

interface AdminBooking {
  id: string;
  reference: string;
  customer: string;
  customerEmail: string;
  customerAvatar: string;
  type: "tour" | "hotel" | "flight";
  itemName: string;
  destination: string;
  departureDate: string;
  guests: number;
  totalAmount: number;
  status: BookingStatus;
  paymentMethod: string;
  bookedAt: string;
  flagged: boolean;
}

interface Listing {
  id: string;
  type: ListingType;
  name: string;
  destination: string;
  country: string;
  emoji: string;
  gradient: string;
  price: number;
  status: ListingStatus;
  rating: number;
  reviewCount: number;
  bookingCount: number;
  revenue: number;
  stock: number;         // available slots / rooms
  createdAt: string;
  updatedAt: string;
  featured: boolean;
  badge?: string;
}

interface ChatLog {
  id: string;
  sessionId: string;
  userId: string | null;
  userName: string;
  userMessage: string;
  aiResponse: string;
  model: string;
  latencyMs: number;
  tokensUsed: number;
  ragUsed: boolean;
  ragDocs: number;
  intent: string;
  sentiment: "positive" | "neutral" | "negative";
  flagged: boolean;
  timestamp: string;
}

interface AdminUser {
  id: string;
  name: string;
  email: string;
  avatar: string;
  role: "user" | "admin" | "superadmin";
  status: "active" | "suspended" | "pending";
  bookings: number;
  totalSpent: number;
  joinedAt: string;
  lastLogin: string;
  verified: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// Mock data
// ─────────────────────────────────────────────────────────────────────────────

const BOOKINGS: AdminBooking[] = [
  { id:"b1",  reference:"TRV-A3F9D2K1", customer:"Alexandra Chen",  customerEmail:"alex.chen@example.com",   customerAvatar:"👩‍💻", type:"tour",   itemName:"Japan Cherry Blossom Tour", destination:"Tokyo, Japan",         departureDate:"2025-04-05", guests:2, totalAmount:6398,  status:"confirmed",  paymentMethod:"Visa ···4242",       bookedAt:"2025-01-12", flagged:false },
  { id:"b2",  reference:"TRV-B7C2E5M9", customer:"James Whitfield", customerEmail:"j.whitfield@gmail.com",  customerAvatar:"👨‍💼", type:"hotel",  itemName:"The Grand Parisian",        destination:"Paris, France",        departureDate:"2025-03-20", guests:2, totalAmount:2100,  status:"pending",    paymentMethod:"Mastercard ···8819", bookedAt:"2025-02-01", flagged:true  },
  { id:"b3",  reference:"TRV-C4H8P3N7", customer:"Priya Nair",      customerEmail:"priya.n@outlook.com",    customerAvatar:"👩‍🎨", type:"tour",   itemName:"European Highlights",       destination:"Paris → Rome → BCN",   departureDate:"2024-09-10", guests:2, totalAmount:4998,  status:"completed",  paymentMethod:"Visa ···4242",       bookedAt:"2024-06-15", flagged:false },
  { id:"b4",  reference:"TRV-D9K1R6Q2", customer:"Tom Brennan",     customerEmail:"tombrennan@icloud.com",  customerAvatar:"👨‍🚀", type:"flight", itemName:"NY → London BA178",         destination:"London, UK",           departureDate:"2024-07-04", guests:1, totalAmount:642,   status:"completed",  paymentMethod:"PayPal",             bookedAt:"2024-05-10", flagged:false },
  { id:"b5",  reference:"TRV-E2M5T8W4", customer:"Sofia Reyes",     customerEmail:"sofia.reyes@mail.com",   customerAvatar:"👩‍🌾", type:"tour",   itemName:"Moroccan Desert Journey",   destination:"Marrakech, Morocco",   departureDate:"2024-11-15", guests:3, totalAmount:0,     status:"cancelled",  paymentMethod:"Visa ···4242",       bookedAt:"2024-08-20", flagged:false },
  { id:"b6",  reference:"TRV-F6N3S0X8", customer:"Liam O'Connor",   customerEmail:"liam.oc@gmail.com",      customerAvatar:"👨‍🎸", type:"hotel",  itemName:"Bali Jungle Eco Lodge",     destination:"Ubud, Indonesia",      departureDate:"2024-02-14", guests:2, totalAmount:1155,  status:"completed",  paymentMethod:"Apple Pay",          bookedAt:"2023-12-01", flagged:false },
  { id:"b7",  reference:"TRV-G1P7Y4Z3", customer:"Mei Lin",         customerEmail:"mei.lin@company.co",     customerAvatar:"👩‍🔬", type:"tour",   itemName:"Iceland Ring Road",         destination:"Reykjavík, Iceland",   departureDate:"2025-07-12", guests:2, totalAmount:6998,  status:"confirmed",  paymentMethod:"Mastercard ···8819", bookedAt:"2025-02-28", flagged:false },
  { id:"b8",  reference:"TRV-H4Q2L9B5", customer:"Ahmed Al-Rashidi",customerEmail:"a.rashidi@hotmail.com",  customerAvatar:"👨‍💼", type:"hotel",  itemName:"Dubai Heights Tower",       destination:"Dubai, UAE",           departureDate:"2025-05-01", guests:4, totalAmount:3120,  status:"pending",    paymentMethod:"Visa ···7731",       bookedAt:"2025-02-14", flagged:true  },
  { id:"b9",  reference:"TRV-I8W5K3P1", customer:"Emma Svensson",   customerEmail:"e.svensson@nordic.se",   customerAvatar:"👩‍🏫", type:"tour",   itemName:"African Safari Classic",    destination:"Serengeti, Tanzania",  departureDate:"2025-06-10", guests:2, totalAmount:8598,  status:"confirmed",  paymentMethod:"Bank Transfer",      bookedAt:"2025-01-30", flagged:false },
  { id:"b10", reference:"TRV-J2T7N6C4", customer:"Carlos Mendez",   customerEmail:"c.mendez@proton.me",     customerAvatar:"👨‍🍳", type:"tour",   itemName:"Machu Picchu Trek",         destination:"Cusco, Peru",          departureDate:"2025-08-20", guests:3, totalAmount:6597,  status:"pending",    paymentMethod:"Mastercard ···3300", bookedAt:"2025-03-01", flagged:false },
  { id:"b11", reference:"TRV-K5R8M1D7", customer:"Yuki Tanaka",     customerEmail:"yuki.t@jmail.jp",        customerAvatar:"🧑‍💻", type:"hotel",  itemName:"Sakura Ryokan & Spa",       destination:"Kyoto, Japan",         departureDate:"2025-04-01", guests:2, totalAmount:2320,  status:"confirmed",  paymentMethod:"PayPal",             bookedAt:"2025-01-20", flagged:false },
  { id:"b12", reference:"TRV-L9F4E2X6", customer:"Isabelle Moreau", customerEmail:"i.moreau@france.fr",     customerAvatar:"👩‍🎤", type:"tour",   itemName:"Amalfi Coast Tour",         destination:"Positano, Italy",      departureDate:"2025-09-05", guests:2, totalAmount:5598,  status:"confirmed",  paymentMethod:"Visa ···6619",       bookedAt:"2025-02-22", flagged:false },
];

const LISTINGS: Listing[] = [
  { id:"l1",  type:"tour",  name:"European Highlights",         destination:"Paris",       country:"Multi-Europe",  emoji:"🗼", gradient:"from-blue-600 to-purple-800",   price:2499, status:"active",   rating:4.9, reviewCount:312, bookingCount:89,  revenue:222411, stock:6,  createdAt:"2023-03-10", updatedAt:"2025-01-15", featured:true,  badge:"Best Seller" },
  { id:"l2",  type:"tour",  name:"Japan Cherry Blossom",        destination:"Tokyo",       country:"Japan",         emoji:"🌸", gradient:"from-pink-500 to-purple-700",   price:3199, status:"active",   rating:5.0, reviewCount:489, bookingCount:124, revenue:396876, stock:4,  createdAt:"2023-05-22", updatedAt:"2025-02-08", featured:true,  badge:"Top Rated"   },
  { id:"l3",  type:"tour",  name:"African Safari Classic",      destination:"Serengeti",   country:"Tanzania",      emoji:"🦁", gradient:"from-green-600 to-orange-800",  price:4299, status:"active",   rating:5.0, reviewCount:334, bookingCount:67,  revenue:288033, stock:2,  createdAt:"2023-07-14", updatedAt:"2025-01-30", featured:true,  badge:"Luxury"      },
  { id:"l4",  type:"tour",  name:"Iceland Ring Road",           destination:"Reykjavík",   country:"Iceland",       emoji:"🌌", gradient:"from-violet-600 to-indigo-900", price:3499, status:"active",   rating:4.9, reviewCount:198, bookingCount:53,  revenue:185447, stock:2,  createdAt:"2023-09-01", updatedAt:"2025-02-12", featured:false, badge:"Limited"     },
  { id:"l5",  type:"tour",  name:"Moroccan Desert Journey",     destination:"Marrakech",   country:"Morocco",       emoji:"🐪", gradient:"from-orange-500 to-red-700",    price:1399, status:"active",   rating:4.7, reviewCount:175, bookingCount:91,  revenue:127309, stock:11, createdAt:"2023-06-19", updatedAt:"2025-02-01", featured:false               },
  { id:"l6",  type:"tour",  name:"Patagonia Adventure Trek",    destination:"Torres del Paine",country:"Chile",     emoji:"🏔️", gradient:"from-sky-600 to-indigo-900",   price:2899, status:"draft",    rating:4.9, reviewCount:0,   bookingCount:0,   revenue:0,      stock:16, createdAt:"2025-02-20", updatedAt:"2025-03-01", featured:false               },
  { id:"l7",  type:"hotel", name:"The Grand Parisian",          destination:"Paris",       country:"France",        emoji:"🗼", gradient:"from-blue-600 to-purple-800",   price:420,  status:"active",   rating:4.9, reviewCount:2847,bookingCount:412, revenue:172840, stock:3,  createdAt:"2023-01-15", updatedAt:"2025-01-28", featured:true,  badge:"5★"          },
  { id:"l8",  type:"hotel", name:"Sakura Ryokan & Spa",         destination:"Kyoto",       country:"Japan",         emoji:"🌸", gradient:"from-pink-500 to-rose-700",     price:580,  status:"active",   rating:5.0, reviewCount:1203,bookingCount:209, revenue:121220, stock:2,  createdAt:"2023-04-10", updatedAt:"2025-02-05", featured:true,  badge:"5★"          },
  { id:"l9",  type:"hotel", name:"Maldives Pearl Overwater",    destination:"North Malé",  country:"Maldives",      emoji:"🏝️", gradient:"from-cyan-400 to-indigo-700",  price:1250, status:"active",   rating:4.9, reviewCount:876, bookingCount:168, revenue:210000, stock:1,  createdAt:"2023-02-28", updatedAt:"2025-02-20", featured:true,  badge:"Luxury"      },
  { id:"l10", type:"hotel", name:"Bali Jungle Eco Lodge",       destination:"Ubud",        country:"Indonesia",     emoji:"🌿", gradient:"from-green-500 to-teal-800",    price:165,  status:"active",   rating:4.9, reviewCount:934, bookingCount:587, revenue:96855,  stock:6,  createdAt:"2022-11-10", updatedAt:"2025-01-10", featured:false               },
  { id:"l11", type:"hotel", name:"Dubai Heights Tower",         destination:"Dubai",       country:"UAE",           emoji:"🏙️", gradient:"from-orange-400 to-rose-700",  price:390,  status:"active",   rating:4.8, reviewCount:3412,bookingCount:634, revenue:247260, stock:8,  createdAt:"2023-03-22", updatedAt:"2025-02-18", featured:false, badge:"Featured"    },
  { id:"l12", type:"hotel", name:"Santorini Caldera Suites",    destination:"Oia",         country:"Greece",        emoji:"🏛️", gradient:"from-sky-500 to-indigo-800",   price:620,  status:"archived", rating:4.9, reviewCount:2103,bookingCount:0,   revenue:0,      stock:0,  createdAt:"2022-08-01", updatedAt:"2024-12-01", featured:false               },
];

const CHAT_LOGS: ChatLog[] = [
  { id:"c1",  sessionId:"sess_9xK2",  userId:"u_alex",  userName:"Alexandra Chen",  userMessage:"What's the best time to visit Japan for cherry blossoms?",           aiResponse:"The best time is late March to mid-April. Tokyo typically peaks around late March while Kyoto peaks a few days later. I recommend booking 3-4 months in advance as this is peak season.",          model:"claude-sonnet-4-6", latencyMs:342,  tokensUsed:187, ragUsed:true,  ragDocs:3, intent:"destination_info",  sentiment:"positive", flagged:false, timestamp:"2025-03-01T09:14:22Z" },
  { id:"c2",  sessionId:"sess_9xK2",  userId:"u_alex",  userName:"Alexandra Chen",  userMessage:"Can you compare the Japan Cherry Blossom tour with going independently?", aiResponse:"Great question! Our Japan Cherry Blossom tour includes a bullet train pass, private guide, and pre-booked sakura spots that sell out fast. Independent travel saves roughly 30% but requires significant planning and misses insider access.",  model:"claude-sonnet-4-6", latencyMs:521,  tokensUsed:289, ragUsed:true,  ragDocs:5, intent:"product_comparison", sentiment:"positive", flagged:false, timestamp:"2025-03-01T09:15:48Z" },
  { id:"c3",  sessionId:"sess_3mP7",  userId:null,       userName:"Guest User",      userMessage:"I want to cancel my booking TRV-B7C2E5M9 and get a full refund",      aiResponse:"I can see booking TRV-B7C2E5M9 (The Grand Parisian, Paris). Your check-in is March 20 which is 17 days away. Per our policy, full refunds apply 48+ hours before check-in. I'll escalate this to our team for immediate processing.",  model:"claude-sonnet-4-6", latencyMs:408,  tokensUsed:231, ragUsed:true,  ragDocs:2, intent:"cancellation",      sentiment:"negative", flagged:true,  timestamp:"2025-03-01T10:02:15Z" },
  { id:"c4",  sessionId:"sess_7nQ1",  userId:"u_james", userName:"James Whitfield", userMessage:"Book me 2 adults for the African Safari in June",                      aiResponse:"I found availability for the African Safari Classic (June 10, 2025) for 2 adults at $4,299/person. Total: $8,598. Would you like me to start the booking process? I'll need to confirm payment details.",  model:"claude-sonnet-4-6", latencyMs:289,  tokensUsed:156, ragUsed:true,  ragDocs:4, intent:"booking_intent",    sentiment:"positive", flagged:false, timestamp:"2025-03-01T11:30:07Z" },
  { id:"c5",  sessionId:"sess_4wR8",  userId:null,       userName:"Guest User",      userMessage:"Your website is broken, I can't complete my payment!",                 aiResponse:"I'm sorry you're experiencing this issue. Could you tell me which step the payment failed at? In the meantime, you can try a different browser or card. I'm also notifying our technical team right now.",  model:"claude-sonnet-4-6", latencyMs:198,  tokensUsed:112, ragUsed:false, ragDocs:0, intent:"technical_issue",   sentiment:"negative", flagged:true,  timestamp:"2025-03-01T12:44:33Z" },
  { id:"c6",  sessionId:"sess_6kY5",  userId:"u_priya", userName:"Priya Nair",       userMessage:"What vaccinations do I need for Tanzania?",                           aiResponse:"For Tanzania you'll typically need Yellow Fever (required if arriving from endemic countries), Hepatitis A & B, Typhoid, and Malaria prophylaxis. Always consult a travel health clinic 6-8 weeks before departure for personalised advice.",  model:"claude-sonnet-4-6", latencyMs:612,  tokensUsed:298, ragUsed:true,  ragDocs:6, intent:"travel_advice",     sentiment:"neutral",  flagged:false, timestamp:"2025-03-01T13:20:01Z" },
  { id:"c7",  sessionId:"sess_2bL9",  userId:"u_mei",   userName:"Mei Lin",          userMessage:"How many loyalty points will I earn from the Iceland trip?",          aiResponse:"Your Iceland Ring Road booking ($6,998) will earn 6,998 base points plus a 5x tour multiplier, totalling 34,990 points! Combined with your existing 12,480 points that brings you to 47,470 — just 2,530 points from Platinum status.",  model:"claude-sonnet-4-6", latencyMs:267,  tokensUsed:178, ragUsed:true,  ragDocs:2, intent:"rewards_query",     sentiment:"positive", flagged:false, timestamp:"2025-03-01T14:05:55Z" },
  { id:"c8",  sessionId:"sess_5cX3",  userId:null,       userName:"Guest User",      userMessage:"What is the cheapest tour you have?",                                  aiResponse:"Our most affordable tour currently is the Moroccan Desert Journey starting at $1,399/person for 8 days. It includes desert camping in the Sahara, Marrakech medina tours, and Fez exploration. Would you like more details?",  model:"claude-haiku-4-5-20251001", latencyMs:89,  tokensUsed:98,  ragUsed:true,  ragDocs:3, intent:"price_query",       sentiment:"neutral",  flagged:false, timestamp:"2025-03-01T15:11:42Z" },
  { id:"c9",  sessionId:"sess_8hN4",  userId:"u_emma",  userName:"Emma Svensson",    userMessage:"Can you send me my itinerary for the Safari again?",                  aiResponse:"Of course! I've resent the detailed 9-day itinerary for your African Safari Classic (June 10–18, 2025) to e.svensson@nordic.se. It includes your daily game drive schedule, accommodation details, and guide contacts.",  model:"claude-sonnet-4-6", latencyMs:445,  tokensUsed:201, ragUsed:true,  ragDocs:4, intent:"document_request",  sentiment:"positive", flagged:false, timestamp:"2025-03-01T16:33:28Z" },
  { id:"c10", sessionId:"sess_1vA6",  userId:null,       userName:"Guest User",      userMessage:"Do you offer group discounts for 10+ people?",                        aiResponse:"Yes! For groups of 10 or more we offer 10% off the base tour price, a dedicated group coordinator, and priority itinerary customisation. For 20+ travellers the discount rises to 15%. Contact our groups team at groups@travelai.com for a bespoke quote.",  model:"claude-haiku-4-5-20251001", latencyMs:134, tokensUsed:145, ragUsed:false, ragDocs:0, intent:"pricing_query",     sentiment:"positive", flagged:false, timestamp:"2025-03-01T17:00:10Z" },
];

const USERS: AdminUser[] = [
  { id:"u1",  name:"Alexandra Chen",   email:"alex.chen@example.com",  avatar:"👩‍💻", role:"user",       status:"active",    bookings:7,  totalSpent:21534, joinedAt:"2022-01-15", lastLogin:"2025-03-01", verified:true  },
  { id:"u2",  name:"James Whitfield",  email:"j.whitfield@gmail.com",  avatar:"👨‍💼", role:"user",       status:"active",    bookings:4,  totalSpent:9870,  joinedAt:"2022-06-10", lastLogin:"2025-02-28", verified:true  },
  { id:"u3",  name:"Priya Nair",       email:"priya.n@outlook.com",    avatar:"👩‍🎨", role:"user",       status:"active",    bookings:6,  totalSpent:15430, joinedAt:"2021-11-03", lastLogin:"2025-03-01", verified:true  },
  { id:"u4",  name:"Admin User",       email:"admin@travelai.com",     avatar:"🛡️",  role:"admin",      status:"active",    bookings:0,  totalSpent:0,     joinedAt:"2021-01-01", lastLogin:"2025-03-01", verified:true  },
  { id:"u5",  name:"Sofia Reyes",      email:"sofia.reyes@mail.com",   avatar:"👩‍🌾", role:"user",       status:"suspended", bookings:2,  totalSpent:1200,  joinedAt:"2023-04-20", lastLogin:"2024-09-15", verified:false },
  { id:"u6",  name:"Liam O'Connor",    email:"liam.oc@gmail.com",      avatar:"👨‍🎸", role:"user",       status:"active",    bookings:9,  totalSpent:24600, joinedAt:"2021-07-22", lastLogin:"2025-02-25", verified:true  },
  { id:"u7",  name:"Mei Lin",          email:"mei.lin@company.co",     avatar:"👩‍🔬", role:"user",       status:"active",    bookings:3,  totalSpent:18200, joinedAt:"2023-01-05", lastLogin:"2025-03-01", verified:true  },
  { id:"u8",  name:"Super Admin",      email:"super@travelai.com",     avatar:"👑",   role:"superadmin", status:"active",    bookings:0,  totalSpent:0,     joinedAt:"2020-01-01", lastLogin:"2025-03-01", verified:true  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

const fmt   = (n: number) => "$" + n.toLocaleString("en-US");
const fmtK  = (n: number) => n >= 1000 ? "$" + (n / 1000).toFixed(1) + "k" : fmt(n);
const fmtDt = (s: string) => new Date(s).toLocaleDateString("en-GB", { day:"numeric", month:"short", year:"numeric" });
const fmtTs = (s: string) => new Date(s).toLocaleString("en-GB", { day:"numeric", month:"short", hour:"2-digit", minute:"2-digit" });

const STATUS_MAP: Record<BookingStatus, { bg:string; text:string; dot:string }> = {
  confirmed: { bg:"bg-emerald-500/15", text:"text-emerald-400", dot:"bg-emerald-400" },
  pending:   { bg:"bg-amber-500/15",   text:"text-amber-400",   dot:"bg-amber-400"   },
  completed: { bg:"bg-sky-500/15",     text:"text-sky-400",     dot:"bg-sky-400"     },
  cancelled: { bg:"bg-slate-700/50",   text:"text-slate-400",   dot:"bg-slate-500"   },
  refunded:  { bg:"bg-purple-500/15",  text:"text-purple-400",  dot:"bg-purple-400"  },
};

const LISTING_STATUS: Record<ListingStatus, { bg:string; text:string }> = {
  active:   { bg:"bg-emerald-500/15", text:"text-emerald-400" },
  draft:    { bg:"bg-amber-500/15",   text:"text-amber-400"   },
  archived: { bg:"bg-slate-700/50",   text:"text-slate-500"   },
};

// ─────────────────────────────────────────────────────────────────────────────
// Micro components
// ─────────────────────────────────────────────────────────────────────────────

function Badge({ label, bg, text }: { label:string; bg:string; text:string }) {
  return <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${bg} ${text}`}>{label}</span>;
}

function StatusDot({ status }: { status: BookingStatus }) {
  const s = STATUS_MAP[status];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${s.bg} ${s.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

function Th({ children, className="" }: { children:React.ReactNode; className?:string }) {
  return (
    <th className={`px-4 py-3 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap ${className}`}>
      {children}
    </th>
  );
}

function Td({ children, className="" }: { children:React.ReactNode; className?:string }) {
  return <td className={`px-4 py-3 text-sm text-slate-300 ${className}`}>{children}</td>;
}

function IconBtn({ icon, label, onClick, variant="default" }: {
  icon: React.ReactNode; label: string; onClick?: () => void;
  variant?: "default" | "danger" | "success" | "warning" | "primary";
}) {
  const cls = {
    default: "border-slate-700 text-slate-400 hover:border-slate-500 hover:text-white hover:bg-slate-800",
    danger:  "border-rose-500/30 text-rose-400 hover:bg-rose-500/10 hover:border-rose-500/50",
    success: "border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10",
    warning: "border-amber-500/30 text-amber-400 hover:bg-amber-500/10",
    primary: "border-sky-500/30 text-sky-400 hover:bg-sky-500/10",
  }[variant];
  return (
    <button onClick={onClick} title={label}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-all duration-150 active:scale-95 ${cls}`}>
      {icon}{label}
    </button>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Analytics cards + sparkline
// ─────────────────────────────────────────────────────────────────────────────

const SPARK_REVENUE  = [38,42,51,47,63,58,72,69,81,76,88,94];
const SPARK_USERS    = [12,18,15,22,19,27,24,31,28,35,33,40];
const SPARK_BOOKINGS = [5,8,6,11,9,14,12,16,15,19,17,22];

function Sparkline({ data, color }: { data:number[]; color:string }) {
  const max = Math.max(...data), min = Math.min(...data);
  const H = 36, W = 120;
  const pts = data.map((v,i) => {
    const x = (i / (data.length - 1)) * W;
    const y = H - ((v - min) / (max - min + 0.001)) * H;
    return `${x},${y}`;
  }).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-24 h-9" preserveAspectRatio="none">
      <polyline fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={pts} />
    </svg>
  );
}

function StatCard({ label, value, sub, change, positive, icon, gradient, spark, sparkColor }: {
  label:string; value:string; sub:string; change:string; positive:boolean;
  icon:string; gradient:string; spark:number[]; sparkColor:string;
}) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 hover:border-slate-700 transition-colors">
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center text-xl shadow-lg`}>{icon}</div>
        <span className={`flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full ${positive ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400"}`}>
          {positive ? "↑" : "↓"}{change}
        </span>
      </div>
      <div>
        <p className="text-white font-extrabold text-2xl tabular-nums">{value}</p>
        <p className="text-slate-400 text-xs mt-0.5">{label}</p>
        <p className="text-slate-600 text-[10px] mt-0.5">{sub}</p>
      </div>
      <Sparkline data={spark} color={sparkColor} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// System Health
// ─────────────────────────────────────────────────────────────────────────────

function SystemHealth() {
  const services = [
    { name:"API Gateway",     status:"operational", latency:"24ms",  uptime:"99.98%" },
    { name:"Database",        status:"operational", latency:"8ms",   uptime:"99.99%" },
    { name:"Payment Service", status:"operational", latency:"142ms", uptime:"99.95%" },
    { name:"AI Chatbot",      status:"degraded",    latency:"620ms", uptime:"99.12%" },
    { name:"Email Service",   status:"operational", latency:"55ms",  uptime:"99.97%" },
    { name:"CDN / Storage",   status:"operational", latency:"12ms",  uptime:"100%"   },
  ] as const;

  const color = (s:string) => s === "operational" ? "bg-emerald-400" : s === "degraded" ? "bg-amber-400 animate-pulse" : "bg-rose-400 animate-pulse";
  const text  = (s:string) => s === "operational" ? "text-emerald-400" : s === "degraded" ? "text-amber-400" : "text-rose-400";

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-white font-bold text-sm">System Health</h3>
        <span className="flex items-center gap-1.5 text-amber-400 text-xs font-medium">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          1 Degraded
        </span>
      </div>
      <div className="space-y-2.5">
        {services.map((s) => (
          <div key={s.name} className="flex items-center gap-3">
            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${color(s.status)}`} />
            <span className="text-slate-300 text-xs flex-1">{s.name}</span>
            <span className="text-slate-600 text-[10px] tabular-nums">{s.latency}</span>
            <span className={`text-[10px] font-semibold tabular-nums ${text(s.status)}`}>{s.uptime}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Tab 1: Bookings Management
// ─────────────────────────────────────────────────────────────────────────────

const BOOKING_STATUSES: (BookingStatus | "all")[] = ["all","confirmed","pending","completed","cancelled","refunded"];

function TabBookings() {
  const [bookings, setBookings] = useState<AdminBooking[]>(BOOKINGS);
  const [filter, setFilter]     = useState<BookingStatus | "all">("all");
  const [search, setSearch]     = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [actionModal, setModal] = useState<{ bookingId:string; action:"approve"|"cancel"|"refund" } | null>(null);

  const filtered = useMemo(() => {
    let list = [...bookings];
    if (filter !== "all") list = list.filter((b) => b.status === filter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((b) =>
        b.reference.toLowerCase().includes(q) ||
        b.customer.toLowerCase().includes(q) ||
        b.itemName.toLowerCase().includes(q) ||
        b.destination.toLowerCase().includes(q)
      );
    }
    return list;
  }, [bookings, filter, search]);

  const toggleSelect = (id:string) => setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleAll    = () => setSelected(selected.size === filtered.length ? new Set() : new Set(filtered.map((b) => b.id)));

  const applyAction = () => {
    if (!actionModal) return;
    const { bookingId, action } = actionModal;
    setBookings((prev) => prev.map((b) => b.id === bookingId ? {
      ...b,
      status: action === "approve" ? "confirmed" : action === "refund" ? "refunded" : "cancelled",
    } : b));
    setModal(null);
  };

  const toggleFlag = (id:string) => setBookings((prev) => prev.map((b) => b.id === id ? { ...b, flagged: !b.flagged } : b));

  const bulkCancel = () => {
    setBookings((prev) => prev.map((b) => selected.has(b.id) && b.status !== "completed" ? { ...b, status:"cancelled" } : b));
    setSelected(new Set());
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search bookings, customers…"
            className="w-full bg-slate-800 border border-slate-700 focus:border-sky-500 rounded-xl px-4 py-2.5 pl-9 text-sm text-white placeholder-slate-600 outline-none transition-colors" />
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {BOOKING_STATUSES.map((s) => (
            <button key={s} onClick={() => setFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all capitalize
                ${filter === s ? "bg-sky-500 text-white" : "bg-slate-800 border border-slate-700 text-slate-400 hover:border-slate-600 hover:text-slate-200"}`}>
              {s === "all" ? `All (${bookings.length})` : `${s} (${bookings.filter((b) => b.status === s).length})`}
            </button>
          ))}
        </div>
        {selected.size > 0 && (
          <div className="ml-auto flex items-center gap-2">
            <span className="text-slate-400 text-xs">{selected.size} selected</span>
            <button onClick={bulkCancel} className="px-3 py-1.5 bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-semibold rounded-lg hover:bg-rose-500/20 transition-all">
              Bulk Cancel
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-800">
        <table className="w-full min-w-[900px]">
          <thead className="bg-slate-800/60">
            <tr>
              <th className="px-4 py-3 w-10">
                <input type="checkbox" checked={selected.size === filtered.length && filtered.length > 0}
                  onChange={toggleAll}
                  className="w-4 h-4 rounded bg-slate-700 border-slate-600 accent-sky-500 cursor-pointer" />
              </th>
              <Th>Reference</Th>
              <Th>Customer</Th>
              <Th>Booking</Th>
              <Th>Departure</Th>
              <Th>Amount</Th>
              <Th>Status</Th>
              <Th>Booked</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {filtered.map((b) => (
              <tr key={b.id} className={`transition-colors ${b.flagged ? "bg-amber-500/5" : "hover:bg-slate-800/30"}`}>
                <td className="px-4 py-3 w-10">
                  <input type="checkbox" checked={selected.has(b.id)} onChange={() => toggleSelect(b.id)}
                    className="w-4 h-4 rounded bg-slate-700 border-slate-600 accent-sky-500 cursor-pointer" />
                </td>
                <Td>
                  <div className="flex items-center gap-1.5">
                    {b.flagged && <span title="Flagged" className="text-amber-400 text-xs">⚑</span>}
                    <span className="font-mono text-xs text-slate-400">{b.reference}</span>
                  </div>
                </Td>
                <Td>
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl">{b.customerAvatar}</span>
                    <div>
                      <p className="text-white text-xs font-semibold">{b.customer}</p>
                      <p className="text-slate-600 text-[10px]">{b.customerEmail}</p>
                    </div>
                  </div>
                </Td>
                <Td>
                  <p className="text-white text-xs font-medium">{b.itemName}</p>
                  <p className="text-slate-500 text-[10px]">{b.destination} · {b.guests}p</p>
                </Td>
                <Td><span className="text-xs">{fmtDt(b.departureDate)}</span></Td>
                <Td>
                  <span className="font-bold text-white text-xs">{b.totalAmount > 0 ? fmt(b.totalAmount) : "—"}</span>
                  <p className="text-slate-600 text-[10px]">{b.paymentMethod}</p>
                </Td>
                <Td><StatusDot status={b.status} /></Td>
                <Td><span className="text-xs text-slate-500">{fmtDt(b.bookedAt)}</span></Td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5 justify-end">
                    {b.status === "pending" && (
                      <IconBtn variant="success" label="Approve" onClick={() => setModal({ bookingId:b.id, action:"approve" })}
                        icon={<svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>} />
                    )}
                    {(b.status === "pending" || b.status === "confirmed") && (
                      <IconBtn variant="danger" label="Cancel" onClick={() => setModal({ bookingId:b.id, action:"cancel" })}
                        icon={<svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>} />
                    )}
                    {b.status === "completed" && (
                      <IconBtn variant="warning" label="Refund" onClick={() => setModal({ bookingId:b.id, action:"refund" })}
                        icon={<svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" /></svg>} />
                    )}
                    <IconBtn variant="warning" label={b.flagged ? "Unflag" : "Flag"} onClick={() => toggleFlag(b.id)}
                      icon={<svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9" /></svg>} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="py-16 text-center text-slate-600">No bookings match your search</div>
        )}
      </div>

      {/* Action confirmation modal */}
      {actionModal && (() => {
        const booking = bookings.find((b) => b.id === actionModal.bookingId);
        const colors  = { approve:"emerald", cancel:"rose", refund:"amber" }[actionModal.action];
        const labels  = { approve:"Approve Booking", cancel:"Cancel Booking", refund:"Process Refund" };
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setModal(null)} />
            <div className="relative z-10 bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-5 animate-fade-up">
              <div className="text-center space-y-3">
                <div className={`text-4xl`}>{actionModal.action === "approve" ? "✅" : actionModal.action === "cancel" ? "❌" : "↩️"}</div>
                <h3 className="text-white font-bold text-lg">{labels[actionModal.action]}</h3>
                <p className="text-slate-400 text-sm">
                  {booking?.reference} · {booking?.customer}
                  <br /><span className="text-slate-500 text-xs">{booking?.itemName}</span>
                </p>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setModal(null)} className="flex-1 py-2.5 bg-slate-800 border border-slate-700 text-slate-300 font-bold rounded-xl text-sm hover:bg-slate-700">Cancel</button>
                <button onClick={applyAction}
                  className={`flex-1 py-2.5 text-white font-bold rounded-xl text-sm transition-colors active:scale-95
                    ${actionModal.action === "approve" ? "bg-emerald-500 hover:bg-emerald-400" :
                      actionModal.action === "cancel"  ? "bg-rose-500 hover:bg-rose-400"      :
                                                         "bg-amber-500 hover:bg-amber-400"}`}>
                  Confirm
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Tab 2: Tour / Hotel Inventory
// ─────────────────────────────────────────────────────────────────────────────

const BLANK_LISTING: Partial<Listing> = {
  type:"tour", name:"", destination:"", country:"", emoji:"🌍",
  gradient:"from-sky-500 to-blue-700", price:0, status:"draft",
  rating:0, reviewCount:0, bookingCount:0, revenue:0, stock:10,
  createdAt:"", updatedAt:"", featured:false,
};

function TabInventory() {
  const [listings, setListings]   = useState<Listing[]>(LISTINGS);
  const [typeFilter, setType]     = useState<ListingType | "all">("all");
  const [statusFilter, setStatus] = useState<ListingStatus | "active" | "all">("all");
  const [search, setSearch]       = useState("");
  const [editTarget, setEdit]     = useState<Listing | null>(null);
  const [isNew, setIsNew]         = useState(false);
  const [deleteTarget, setDel]    = useState<string | null>(null);
  const [form, setForm]           = useState<Partial<Listing>>(BLANK_LISTING);
  const [saved, setSaved]         = useState(false);

  const filtered = useMemo(() => {
    let list = [...listings];
    if (typeFilter   !== "all") list = list.filter((l) => l.type   === typeFilter);
    if (statusFilter !== "all") list = list.filter((l) => l.status === statusFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((l) => l.name.toLowerCase().includes(q) || l.destination.toLowerCase().includes(q) || l.country.toLowerCase().includes(q));
    }
    return list;
  }, [listings, typeFilter, statusFilter, search]);

  const openEdit = (l:Listing) => { setForm({ ...l }); setEdit(l); setIsNew(false); };
  const openNew  = () => { setForm({ ...BLANK_LISTING, id:"l"+Date.now(), createdAt:new Date().toISOString().split("T")[0], updatedAt:new Date().toISOString().split("T")[0] }); setEdit(null); setIsNew(true); };

  const handleSave = () => {
    if (isNew) {
      setListings((prev) => [form as Listing, ...prev]);
    } else {
      setListings((prev) => prev.map((l) => l.id === form.id ? { ...l, ...form } : l));
    }
    setSaved(true);
    setTimeout(() => { setSaved(false); setEdit(null); setIsNew(false); }, 1200);
  };

  const handleDelete = (id:string) => {
    setListings((prev) => prev.filter((l) => l.id !== id));
    setDel(null);
  };

  const toggleFeatured = (id:string) => setListings((prev) => prev.map((l) => l.id === id ? { ...l, featured:!l.featured } : l));
  const setf = (k:keyof Listing) => (v:string|number|boolean) => setForm((f) => ({ ...f, [k]:v }));

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search listings…"
            className="w-full bg-slate-800 border border-slate-700 focus:border-sky-500 rounded-xl px-4 py-2.5 pl-9 text-sm text-white placeholder-slate-600 outline-none transition-colors" />
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {(["all","tour","hotel"] as const).map((t) => (
            <button key={t} onClick={() => setType(t)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold capitalize transition-all
                ${typeFilter === t ? "bg-sky-500 text-white" : "bg-slate-800 border border-slate-700 text-slate-400 hover:border-slate-600"}`}>
              {t === "all" ? "All" : t === "tour" ? "🗺️ Tours" : "🏨 Hotels"} {t !== "all" && `(${listings.filter((l) => l.type === t).length})`}
            </button>
          ))}
          {(["all","active","draft","archived"] as const).map((s) => (
            <button key={s} onClick={() => setStatus(s as typeof statusFilter)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold capitalize transition-all
                ${statusFilter === s ? "bg-slate-600 text-white" : "bg-slate-800 border border-slate-700 text-slate-400 hover:border-slate-600"}`}>
              {s}
            </button>
          ))}
        </div>
        <button onClick={openNew}
          className="ml-auto flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-bold rounded-xl text-sm transition-all active:scale-95 shadow-lg shadow-blue-900/30 flex-shrink-0">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
          Add New Package
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-800">
        <table className="w-full min-w-[900px]">
          <thead className="bg-slate-800/60">
            <tr>
              <Th>Listing</Th>
              <Th>Type</Th>
              <Th>Price</Th>
              <Th>Status</Th>
              <Th>Rating</Th>
              <Th>Bookings</Th>
              <Th>Revenue</Th>
              <Th>Stock</Th>
              <Th>Featured</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {filtered.map((l) => (
              <tr key={l.id} className="hover:bg-slate-800/30 transition-colors">
                <Td>
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${l.gradient} flex items-center justify-center text-xl flex-shrink-0`}>{l.emoji}</div>
                    <div>
                      <p className="text-white text-xs font-semibold">{l.name}</p>
                      <p className="text-slate-500 text-[10px]">{l.destination}, {l.country}</p>
                    </div>
                  </div>
                </Td>
                <Td>
                  <span className="text-xs px-2 py-1 bg-slate-800 rounded-lg">{l.type === "tour" ? "🗺️ Tour" : "🏨 Hotel"}</span>
                </Td>
                <Td><span className="text-white font-semibold text-xs">{fmt(l.price)}</span><p className="text-slate-600 text-[10px]">{l.type === "hotel" ? "/night" : "/person"}</p></Td>
                <Td>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${LISTING_STATUS[l.status].bg} ${LISTING_STATUS[l.status].text}`}>
                    {l.status}
                  </span>
                </Td>
                <Td>
                  <div className="flex items-center gap-1">
                    <span className="text-amber-400 text-xs">★</span>
                    <span className="text-white text-xs font-semibold">{l.rating || "—"}</span>
                    {l.reviewCount > 0 && <span className="text-slate-600 text-[10px]">({l.reviewCount})</span>}
                  </div>
                </Td>
                <Td><span className="text-white text-xs tabular-nums">{l.bookingCount}</span></Td>
                <Td><span className="text-emerald-400 text-xs font-semibold tabular-nums">{l.revenue > 0 ? fmtK(l.revenue) : "—"}</span></Td>
                <Td>
                  <span className={`text-xs font-semibold tabular-nums ${l.stock <= 2 ? "text-rose-400" : l.stock <= 5 ? "text-amber-400" : "text-slate-300"}`}>
                    {l.stock}
                  </span>
                </Td>
                <Td>
                  <button onClick={() => toggleFeatured(l.id)}
                    className={`w-9 h-5 rounded-full transition-all duration-200 relative ${l.featured ? "bg-sky-500" : "bg-slate-700"}`}>
                    <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all duration-200 ${l.featured ? "left-4" : "left-0.5"}`} />
                  </button>
                </Td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5 justify-end">
                    <IconBtn variant="primary" label="Edit" onClick={() => openEdit(l)}
                      icon={<svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>} />
                    <IconBtn variant="danger" label="Delete" onClick={() => setDel(l.id)}
                      icon={<svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <div className="py-16 text-center text-slate-600">No listings found</div>}
      </div>

      {/* Edit / New modal */}
      {(editTarget || isNew) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => { setEdit(null); setIsNew(false); }} />
          <div className="relative z-10 bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-xl shadow-2xl my-8 animate-fade-up">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
              <h3 className="text-white font-bold">{isNew ? "Add New Package" : `Edit — ${editTarget?.name}`}</h3>
              <button onClick={() => { setEdit(null); setIsNew(false); }} className="text-slate-500 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              {saved ? (
                <div className="py-12 text-center space-y-3">
                  <div className="text-5xl">✅</div>
                  <p className="text-emerald-400 font-bold">Saved successfully!</p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    {([
                      { label:"Name",        key:"name",        type:"text" },
                      { label:"Destination", key:"destination", type:"text" },
                      { label:"Country",     key:"country",     type:"text" },
                      { label:"Emoji",       key:"emoji",       type:"text" },
                    ] as const).map(({ label, key, type }) => (
                      <div key={key}>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">{label}</label>
                        <input type={type} value={(form[key] as string) ?? ""} onChange={(e) => setf(key)(e.target.value)}
                          className="w-full bg-slate-800 border border-slate-700 focus:border-sky-500 rounded-xl px-3 py-2.5 text-sm text-white outline-none transition-colors" />
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Type</label>
                      <select value={form.type} onChange={(e) => setf("type")(e.target.value)}
                        className="w-full appearance-none bg-slate-800 border border-slate-700 focus:border-sky-500 rounded-xl px-3 py-2.5 text-sm text-white outline-none cursor-pointer">
                        <option value="tour">Tour</option>
                        <option value="hotel">Hotel</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Status</label>
                      <select value={form.status} onChange={(e) => setf("status")(e.target.value)}
                        className="w-full appearance-none bg-slate-800 border border-slate-700 focus:border-sky-500 rounded-xl px-3 py-2.5 text-sm text-white outline-none cursor-pointer">
                        <option value="active">Active</option>
                        <option value="draft">Draft</option>
                        <option value="archived">Archived</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Price (USD)</label>
                      <input type="number" value={form.price ?? 0} onChange={(e) => setf("price")(Number(e.target.value))}
                        className="w-full bg-slate-800 border border-slate-700 focus:border-sky-500 rounded-xl px-3 py-2.5 text-sm text-white outline-none" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Available Stock</label>
                      <input type="number" value={form.stock ?? 0} onChange={(e) => setf("stock")(Number(e.target.value))}
                        className="w-full bg-slate-800 border border-slate-700 focus:border-sky-500 rounded-xl px-3 py-2.5 text-sm text-white outline-none" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Badge (optional)</label>
                      <input type="text" value={form.badge ?? ""} onChange={(e) => setf("badge")(e.target.value)} placeholder="e.g. Best Seller"
                        className="w-full bg-slate-800 border border-slate-700 focus:border-sky-500 rounded-xl px-3 py-2.5 text-sm text-white placeholder-slate-600 outline-none" />
                    </div>
                  </div>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <div onClick={() => setf("featured")(!form.featured)}
                      className={`w-10 h-6 rounded-full transition-all relative ${form.featured ? "bg-sky-500" : "bg-slate-700"}`}>
                      <span className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-all ${form.featured ? "left-5" : "left-1"}`} />
                    </div>
                    <span className="text-slate-300 text-sm">Featured on homepage</span>
                  </label>
                  <div className="flex gap-3 pt-2">
                    <button onClick={() => { setEdit(null); setIsNew(false); }}
                      className="flex-1 py-2.5 bg-slate-800 border border-slate-700 text-slate-300 font-bold rounded-xl text-sm hover:bg-slate-700">Discard</button>
                    <button onClick={handleSave}
                      className="flex-1 py-2.5 bg-sky-500 hover:bg-sky-400 text-white font-bold rounded-xl text-sm transition-colors active:scale-95">
                      {isNew ? "Create Package" : "Save Changes"}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setDel(null)} />
          <div className="relative z-10 bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-5 text-center animate-fade-up">
            <div className="text-5xl">🗑️</div>
            <div>
              <h3 className="text-white font-bold text-lg">Delete Listing?</h3>
              <p className="text-slate-400 text-sm mt-1">
                <span className="text-white font-semibold">{listings.find((l) => l.id === deleteTarget)?.name}</span> will be permanently removed and cannot be recovered.
              </p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setDel(null)} className="flex-1 py-2.5 bg-slate-800 border border-slate-700 text-slate-300 font-bold rounded-xl text-sm">Cancel</button>
              <button onClick={() => handleDelete(deleteTarget)} className="flex-1 py-2.5 bg-rose-500 hover:bg-rose-400 text-white font-bold rounded-xl text-sm transition-colors active:scale-95">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Tab 3: Chatbot Logs
// ─────────────────────────────────────────────────────────────────────────────

function TabChatbot() {
  const [logs, setLogs]           = useState<ChatLog[]>(CHAT_LOGS);
  const [search, setSearch]       = useState("");
  const [intentFilter, setIntent] = useState("all");
  const [sentimentFilter, setSent] = useState<"all"|"positive"|"neutral"|"negative">("all");
  const [expanded, setExpanded]   = useState<string | null>(null);
  const [flaggedOnly, setFlagged] = useState(false);

  const intents = ["all", ...Array.from(new Set(CHAT_LOGS.map((l) => l.intent)))];

  const filtered = useMemo(() => {
    let list = [...logs];
    if (flaggedOnly) list = list.filter((l) => l.flagged);
    if (intentFilter !== "all") list = list.filter((l) => l.intent === intentFilter);
    if (sentimentFilter !== "all") list = list.filter((l) => l.sentiment === sentimentFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((l) =>
        l.userName.toLowerCase().includes(q) ||
        l.userMessage.toLowerCase().includes(q) ||
        l.aiResponse.toLowerCase().includes(q) ||
        l.intent.toLowerCase().includes(q)
      );
    }
    return list;
  }, [logs, flaggedOnly, intentFilter, sentimentFilter, search]);

  const avgLatency = Math.round(logs.reduce((s,l) => s+l.latencyMs, 0) / logs.length);
  const avgTokens  = Math.round(logs.reduce((s,l) => s+l.tokensUsed, 0) / logs.length);
  const ragPct     = Math.round((logs.filter((l) => l.ragUsed).length / logs.length) * 100);

  const SENTIMENT_STYLE = {
    positive: "bg-emerald-500/15 text-emerald-400",
    neutral:  "bg-slate-700/50 text-slate-400",
    negative: "bg-rose-500/15 text-rose-400",
  };

  const LATENCY_COLOR = (ms:number) =>
    ms < 200 ? "text-emerald-400" : ms < 500 ? "text-amber-400" : "text-rose-400";

  const toggleFlagLog = (id:string) => setLogs((prev) => prev.map((l) => l.id === id ? { ...l, flagged:!l.flagged } : l));

  return (
    <div className="space-y-5">
      {/* AI quality metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label:"Total Sessions", value:logs.length, icon:"💬", sub:"This period", color:"from-sky-500 to-blue-700" },
          { label:"Avg Latency",    value:`${avgLatency}ms`, icon:"⚡", sub:avgLatency < 400 ? "Good" : "Needs attention", color:`${avgLatency < 400 ? "from-emerald-500 to-teal-700" : "from-amber-500 to-orange-700"}` },
          { label:"Avg Tokens",     value:avgTokens,  icon:"🔤", sub:"Per response", color:"from-violet-500 to-purple-700" },
          { label:"RAG Hit Rate",   value:`${ragPct}%`, icon:"📚", sub:"Knowledge used", color:"from-indigo-500 to-blue-700" },
        ].map((m) => (
          <div key={m.label} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
            <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${m.color} flex items-center justify-center text-base`}>{m.icon}</div>
            <p className="text-white font-extrabold text-xl tabular-nums">{m.value}</p>
            <p className="text-slate-500 text-xs">{m.label}<br /><span className="text-slate-700 text-[10px]">{m.sub}</span></p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center flex-wrap">
        <div className="relative flex-1 max-w-sm">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search messages, users, intents…"
            className="w-full bg-slate-800 border border-slate-700 focus:border-sky-500 rounded-xl px-4 py-2.5 pl-9 text-sm text-white placeholder-slate-600 outline-none transition-colors" />
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
        </div>
        <div className="flex gap-2 flex-wrap">
          <div className="relative">
            <select value={intentFilter} onChange={(e) => setIntent(e.target.value)}
              className="appearance-none bg-slate-800 border border-slate-700 hover:border-slate-600 rounded-xl px-3 py-2 pr-7 text-xs text-slate-300 outline-none cursor-pointer">
              {intents.map((i) => <option key={i} value={i}>{i === "all" ? "All intents" : i.replace(/_/g," ")}</option>)}
            </select>
            <svg className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-500 pointer-events-none" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
          </div>
          {(["all","positive","neutral","negative"] as const).map((s) => (
            <button key={s} onClick={() => setSent(s)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold capitalize transition-all
                ${sentimentFilter === s ? "bg-slate-600 text-white" : "bg-slate-800 border border-slate-700 text-slate-400 hover:border-slate-600"}`}>
              {s === "all" ? "All" : s === "positive" ? "😊 +ve" : s === "neutral" ? "😐 neutral" : "😠 −ve"}
            </button>
          ))}
          <label className="flex items-center gap-2 cursor-pointer px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg">
            <input type="checkbox" checked={flaggedOnly} onChange={() => setFlagged((v) => !v)} className="accent-amber-400 cursor-pointer" />
            <span className="text-[11px] text-slate-400">⚑ Flagged only</span>
          </label>
        </div>
      </div>

      {/* Log table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-800">
        <table className="w-full min-w-[980px]">
          <thead className="bg-slate-800/60">
            <tr>
              <Th>Timestamp</Th>
              <Th>User</Th>
              <Th>User Message</Th>
              <Th>Intent</Th>
              <Th>Model</Th>
              <Th>Latency</Th>
              <Th>Tokens</Th>
              <Th>RAG</Th>
              <Th>Sentiment</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {filtered.map((log) => {
              const isOpen = expanded === log.id;
              return (
                <>
                  <tr key={log.id}
                    className={`cursor-pointer transition-colors ${log.flagged ? "bg-amber-500/5" : isOpen ? "bg-sky-500/5" : "hover:bg-slate-800/30"}`}
                    onClick={() => setExpanded(isOpen ? null : log.id)}>
                    <Td><span className="text-[10px] text-slate-500 whitespace-nowrap">{fmtTs(log.timestamp)}</span></Td>
                    <Td>
                      <div>
                        <p className="text-white text-xs font-semibold">{log.userName}</p>
                        <p className="text-slate-600 text-[10px]">{log.userId ?? "Guest"}</p>
                      </div>
                    </Td>
                    <Td>
                      <div className="flex items-start gap-1.5">
                        {log.flagged && <span className="text-amber-400 text-xs flex-shrink-0 mt-0.5">⚑</span>}
                        <p className="text-slate-300 text-xs line-clamp-1 max-w-[220px]">{log.userMessage}</p>
                      </div>
                    </Td>
                    <Td>
                      <span className="text-[10px] px-2 py-0.5 bg-slate-800 rounded-full text-slate-400 whitespace-nowrap">
                        {log.intent.replace(/_/g," ")}
                      </span>
                    </Td>
                    <Td>
                      <span className="text-[10px] font-mono text-slate-500">{log.model.split("-").slice(-2).join("-")}</span>
                    </Td>
                    <Td>
                      <span className={`text-xs font-bold tabular-nums ${LATENCY_COLOR(log.latencyMs)}`}>{log.latencyMs}ms</span>
                    </Td>
                    <Td><span className="text-xs tabular-nums text-slate-400">{log.tokensUsed}</span></Td>
                    <Td>
                      {log.ragUsed ? (
                        <span className="flex items-center gap-1 text-sky-400 text-[11px] font-semibold">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                          {log.ragDocs}d
                        </span>
                      ) : (
                        <span className="text-slate-700 text-[11px]">—</span>
                      )}
                    </Td>
                    <Td>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize ${SENTIMENT_STYLE[log.sentiment]}`}>
                        {log.sentiment}
                      </span>
                    </Td>
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-1.5 justify-end">
                        <IconBtn variant="warning" label={log.flagged ? "Unflag" : "Flag"} onClick={() => toggleFlagLog(log.id)}
                          icon={<svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9" /></svg>} />
                        <svg className={`w-4 h-4 text-slate-600 transition-transform duration-150 ${isOpen ? "rotate-180 text-sky-400" : ""}`} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                      </div>
                    </td>
                  </tr>

                  {/* Expanded conversation */}
                  {isOpen && (
                    <tr key={`${log.id}-exp`} className="bg-slate-800/20">
                      <td colSpan={10} className="px-4 py-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-4xl">
                          {/* User message bubble */}
                          <div className="space-y-1.5">
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                              <span className="text-base">👤</span> User Message
                            </p>
                            <div className="bg-slate-800 rounded-2xl rounded-tl-sm px-4 py-3">
                              <p className="text-slate-200 text-sm leading-relaxed">{log.userMessage}</p>
                            </div>
                          </div>
                          {/* AI response bubble */}
                          <div className="space-y-1.5">
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                              <span className="text-base">🤖</span> AI Response
                              <span className={`ml-auto text-[9px] px-1.5 py-0.5 rounded ${log.latencyMs < 300 ? "bg-emerald-500/10 text-emerald-400" : log.latencyMs < 600 ? "bg-amber-500/10 text-amber-400" : "bg-rose-500/10 text-rose-400"}`}>
                                {log.latencyMs}ms
                              </span>
                            </p>
                            <div className="bg-gradient-to-br from-sky-500/10 to-blue-500/5 border border-sky-500/20 rounded-2xl rounded-tr-sm px-4 py-3">
                              <p className="text-slate-200 text-sm leading-relaxed">{log.aiResponse}</p>
                            </div>
                          </div>
                          {/* Meta row */}
                          <div className="sm:col-span-2 flex flex-wrap gap-2 text-[10px] text-slate-600">
                            <span className="px-2 py-1 bg-slate-800 rounded-lg">Session: {log.sessionId}</span>
                            <span className="px-2 py-1 bg-slate-800 rounded-lg">Model: {log.model}</span>
                            <span className="px-2 py-1 bg-slate-800 rounded-lg">Tokens: {log.tokensUsed}</span>
                            {log.ragUsed && <span className="px-2 py-1 bg-sky-500/10 text-sky-400 rounded-lg">RAG: {log.ragDocs} docs retrieved</span>}
                            <span className={`px-2 py-1 rounded-lg capitalize ${SENTIMENT_STYLE[log.sentiment]}`}>Sentiment: {log.sentiment}</span>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              );
            })}
          </tbody>
        </table>
        {filtered.length === 0 && <div className="py-16 text-center text-slate-600">No logs match your filters</div>}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Tab 4: Users
// ─────────────────────────────────────────────────────────────────────────────

function TabUsers() {
  const [users, setUsers] = useState<AdminUser[]>(USERS);
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    if (!search.trim()) return users;
    const q = search.toLowerCase();
    return users.filter((u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
  }, [users, search]);

  const toggleSuspend = (id:string) => setUsers((prev) => prev.map((u) =>
    u.id === id ? { ...u, status: u.status === "suspended" ? "active" : "suspended" as const } : u
  ));

  const USER_STATUS = {
    active:    "bg-emerald-500/15 text-emerald-400",
    suspended: "bg-rose-500/15 text-rose-400",
    pending:   "bg-amber-500/15 text-amber-400",
  };

  const ROLE_STYLE = {
    user:       "bg-slate-700/50 text-slate-400",
    admin:      "bg-sky-500/15 text-sky-400",
    superadmin: "bg-violet-500/15 text-violet-400",
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="relative flex-1 max-w-sm">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search users…"
            className="w-full bg-slate-800 border border-slate-700 focus:border-sky-500 rounded-xl px-4 py-2.5 pl-9 text-sm text-white placeholder-slate-600 outline-none transition-colors" />
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
        </div>
        <div className="flex gap-3 text-xs text-slate-500">
          <span>{users.filter((u) => u.status === "active").length} active</span>
          <span>·</span>
          <span>{users.filter((u) => u.role !== "user").length} admins</span>
          <span>·</span>
          <span>{users.filter((u) => u.status === "suspended").length} suspended</span>
        </div>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-slate-800">
        <table className="w-full min-w-[800px]">
          <thead className="bg-slate-800/60">
            <tr>
              <Th>User</Th>
              <Th>Role</Th>
              <Th>Status</Th>
              <Th>Bookings</Th>
              <Th>Total Spent</Th>
              <Th>Joined</Th>
              <Th>Last Login</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {filtered.map((u) => (
              <tr key={u.id} className="hover:bg-slate-800/30 transition-colors">
                <Td>
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{u.avatar}</span>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <p className="text-white text-xs font-semibold">{u.name}</p>
                        {u.verified && <svg className="w-3.5 h-3.5 text-sky-400" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>}
                      </div>
                      <p className="text-slate-600 text-[10px]">{u.email}</p>
                    </div>
                  </div>
                </Td>
                <Td>
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${ROLE_STYLE[u.role]}`}>{u.role}</span>
                </Td>
                <Td>
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${USER_STATUS[u.status]}`}>{u.status}</span>
                </Td>
                <Td><span className="text-xs tabular-nums">{u.bookings}</span></Td>
                <Td><span className="text-emerald-400 text-xs font-semibold tabular-nums">{u.totalSpent > 0 ? fmtK(u.totalSpent) : "—"}</span></Td>
                <Td><span className="text-xs text-slate-500">{fmtDt(u.joinedAt)}</span></Td>
                <Td><span className="text-xs text-slate-500">{fmtDt(u.lastLogin)}</span></Td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5 justify-end">
                    <IconBtn variant="primary" label="View"
                      icon={<svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>} />
                    {u.role === "user" && (
                      <IconBtn variant={u.status === "suspended" ? "success" : "danger"}
                        label={u.status === "suspended" ? "Unsuspend" : "Suspend"}
                        onClick={() => toggleSuspend(u.id)}
                        icon={<svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" /></svg>} />
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Admin sidebar nav items
// ─────────────────────────────────────────────────────────────────────────────

const SIDEBAR_NAV = [
  { id:"overview",   label:"Dashboard",  path:"M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" },
  { id:"bookings",   label:"Bookings",   path:"M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2", badge: BOOKINGS.filter((b) => b.status==="pending").length },
  { id:"inventory",  label:"Inventory",  path:"M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" },
  { id:"chatbot",    label:"AI Logs",    path:"M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z", badge: CHAT_LOGS.filter((l) => l.flagged).length },
  { id:"users",      label:"Users",      path:"M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" },
] as const;

type SidebarId = typeof SIDEBAR_NAV[number]["id"];

// ─────────────────────────────────────────────────────────────────────────────
// Main admin page
// ─────────────────────────────────────────────────────────────────────────────

export default function AdminPage() {
  const [active, setActive] = useState<SidebarId>("overview");
  const [mobileOpen, setMobile] = useState(false);

  const totalRevenue    = BOOKINGS.filter((b) => b.status !== "cancelled").reduce((s,b) => s+b.totalAmount, 0);
  const activeBookings  = BOOKINGS.filter((b) => b.status === "confirmed" || b.status === "pending").length;
  const pendingBookings = BOOKINGS.filter((b) => b.status === "pending").length;
  const flaggedChats    = CHAT_LOGS.filter((l) => l.flagged).length;

  const SidebarContent = (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-5 py-4 border-b border-slate-800 flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-500 to-orange-600 flex items-center justify-center text-base shadow-lg">⚙️</div>
        <div>
          <span className="text-white font-extrabold text-sm">TravelAI</span>
          <span className="ml-1.5 px-1.5 py-0.5 bg-rose-500/20 text-rose-400 text-[9px] font-bold rounded">ADMIN</span>
        </div>
      </div>

      {/* Alert strip */}
      {(pendingBookings > 0 || flaggedChats > 0) && (
        <div className="mx-3 mt-3 px-3 py-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl space-y-1">
          {pendingBookings > 0 && (
            <p className="text-amber-400 text-xs flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              {pendingBookings} bookings need approval
            </p>
          )}
          {flaggedChats > 0 && (
            <p className="text-rose-400 text-xs flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
              {flaggedChats} flagged AI conversations
            </p>
          )}
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1 mt-2">
        {SIDEBAR_NAV.map((item) => {
          const isActive = active === item.id;
          return (
            <button key={item.id} onClick={() => { setActive(item.id); setMobile(false); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all duration-150 group
                ${isActive ? "bg-gradient-to-r from-rose-500/20 to-orange-500/10 border border-rose-500/30 text-rose-300" : "text-slate-400 hover:text-white hover:bg-slate-800 border border-transparent"}`}>
              <svg className={`w-5 h-5 flex-shrink-0 ${isActive ? "text-rose-400" : "text-slate-500 group-hover:text-slate-300"}`}
                fill="none" stroke="currentColor" strokeWidth={isActive ? 2.5 : 2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d={item.path} />
              </svg>
              <span className="text-sm font-medium flex-1">{item.label}</span>
              {"badge" in item && item.badge > 0 && (
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center ${isActive ? "bg-rose-500 text-white" : "bg-slate-700 text-slate-400"}`}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="p-3 border-t border-slate-800 space-y-1">
        <Link href="/dashboard" className="flex items-center gap-3 px-4 py-3 text-slate-500 hover:text-white hover:bg-slate-800 rounded-xl text-sm transition-all">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          User Dashboard
        </Link>
        <Link href="/" className="flex items-center gap-3 px-4 py-3 text-slate-500 hover:text-white hover:bg-slate-800 rounded-xl text-sm transition-all">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
          Exit Admin
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-64 xl:w-72 flex-col bg-slate-900 border-r border-slate-800 flex-shrink-0 fixed inset-y-0 left-0 z-40">
        {SidebarContent}
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setMobile(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-slate-900 border-r border-slate-800 flex flex-col animate-fade-in">
            <div className="absolute top-3 right-3">
              <button onClick={() => setMobile(false)} className="p-1.5 text-slate-500 hover:text-white hover:bg-slate-800 rounded-lg transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main */}
      <div className="flex-1 lg:ml-64 xl:ml-72 flex flex-col min-h-screen">

        {/* Top analytics navbar */}
        <header className="sticky top-0 z-30 bg-slate-900/90 backdrop-blur-xl border-b border-slate-800">
          <div className="px-4 sm:px-6 xl:px-8 h-14 flex items-center gap-4">
            <button onClick={() => setMobile(true)} className="lg:hidden p-2 hover:bg-slate-800 rounded-lg transition-colors">
              <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" /></svg>
            </button>

            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-sm">
              <span className="text-slate-500">Admin</span>
              <span className="text-slate-700">/</span>
              <span className="text-white font-semibold capitalize">{active === "chatbot" ? "AI Logs" : active}</span>
            </div>

            {/* Metric pills */}
            <div className="hidden xl:flex items-center gap-3 ml-auto">
              {[
                { label:"Revenue",  value:fmtK(totalRevenue),  color:"text-emerald-400" },
                { label:"Users",    value:USERS.length,         color:"text-sky-400"     },
                { label:"Bookings", value:activeBookings,       color:"text-amber-400"   },
                { label:"Pending",  value:pendingBookings,      color:"text-rose-400"    },
              ].map((m) => (
                <div key={m.label} className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-xl">
                  <span className={`font-bold text-sm tabular-nums ${m.color}`}>{m.value}</span>
                  <span className="text-slate-600 text-[10px]">{m.label}</span>
                </div>
              ))}
            </div>

            {/* Admin avatar */}
            <div className="ml-auto xl:ml-4 flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-500 to-orange-600 flex items-center justify-center text-base">👑</div>
              <div className="hidden sm:block">
                <p className="text-white text-xs font-semibold leading-none">Super Admin</p>
                <p className="text-slate-600 text-[10px]">super@travelai.com</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 xl:p-8 space-y-8">

          {/* ── Overview ──────────────────────────────────────────────── */}
          {active === "overview" && (
            <div className="space-y-8">
              <div>
                <h1 className="text-white font-extrabold text-2xl">Admin Dashboard</h1>
                <p className="text-slate-500 text-sm mt-0.5">Platform overview · {new Date().toLocaleDateString("en-GB", { weekday:"long", day:"numeric", month:"long", year:"numeric" })}</p>
              </div>

              {/* Stat cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard label="Total Revenue"   value={fmtK(totalRevenue)}    sub="All time (non-cancelled)" change="18.4%" positive icon="💰" gradient="from-emerald-500 to-teal-700"   spark={SPARK_REVENUE}  sparkColor="#34d399" />
                <StatCard label="Total Users"     value={USERS.length.toString()} sub="Registered accounts"   change="12.1%" positive icon="👥" gradient="from-sky-500 to-blue-700"     spark={SPARK_USERS}    sparkColor="#38bdf8" />
                <StatCard label="Active Bookings" value={activeBookings.toString()} sub="Confirmed + Pending" change="8.7%"  positive icon="📅" gradient="from-violet-500 to-purple-700" spark={SPARK_BOOKINGS} sparkColor="#a78bfa" />
                <StatCard label="Pending Approval"value={pendingBookings.toString()} sub="Require admin action" change="2" positive={false} icon="⏳" gradient="from-amber-500 to-orange-700" spark={[1,2,1,3,2,4,3,5,3,4,3,pendingBookings]} sparkColor="#fbbf24" />
              </div>

              {/* Second row */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Revenue by type */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 lg:col-span-2">
                  <h3 className="text-white font-bold text-sm mb-5">Revenue Breakdown</h3>
                  <div className="space-y-4">
                    {[
                      { label:"Tours",         amount: BOOKINGS.filter((b) => b.type==="tour"   && b.status!=="cancelled").reduce((s,b) => s+b.totalAmount,0), color:"bg-sky-500",     icon:"🗺️" },
                      { label:"Hotels",        amount: BOOKINGS.filter((b) => b.type==="hotel"  && b.status!=="cancelled").reduce((s,b) => s+b.totalAmount,0), color:"bg-violet-500", icon:"🏨" },
                      { label:"Flights",       amount: BOOKINGS.filter((b) => b.type==="flight" && b.status!=="cancelled").reduce((s,b) => s+b.totalAmount,0), color:"bg-emerald-500",icon:"✈️" },
                    ].map((row) => {
                      const pct = Math.round((row.amount / totalRevenue) * 100) || 0;
                      return (
                        <div key={row.label}>
                          <div className="flex items-center justify-between mb-1.5 text-xs">
                            <span className="text-slate-300 flex items-center gap-1.5">{row.icon} {row.label}</span>
                            <span className="text-white font-semibold">{fmtK(row.amount)} <span className="text-slate-600">({pct}%)</span></span>
                          </div>
                          <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                            <div className={`h-full ${row.color} rounded-full transition-all duration-700`} style={{ width:`${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Top listings by revenue */}
                  <h3 className="text-white font-bold text-sm mt-6 mb-4">Top Listings by Revenue</h3>
                  <div className="space-y-2.5">
                    {LISTINGS.filter((l) => l.revenue > 0).sort((a,b) => b.revenue-a.revenue).slice(0,5).map((l,i) => (
                      <div key={l.id} className="flex items-center gap-3">
                        <span className="text-slate-600 text-xs w-4">{i+1}</span>
                        <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${l.gradient} flex items-center justify-center text-sm flex-shrink-0`}>{l.emoji}</div>
                        <span className="text-slate-300 text-xs flex-1 truncate">{l.name}</span>
                        <span className="text-emerald-400 text-xs font-bold tabular-nums">{fmtK(l.revenue)}</span>
                        <span className="text-slate-600 text-[10px]">{l.bookingCount} bk</span>
                      </div>
                    ))}
                  </div>
                </div>

                <SystemHealth />
              </div>

              {/* Recent bookings mini */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-white font-bold text-sm">Recent Bookings</h3>
                  <button onClick={() => setActive("bookings")} className="text-sky-400 hover:text-sky-300 text-xs transition-colors">View all →</button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px]">
                    <thead><tr>
                      <Th>Reference</Th><Th>Customer</Th><Th>Item</Th><Th>Amount</Th><Th>Status</Th>
                    </tr></thead>
                    <tbody className="divide-y divide-slate-800">
                      {BOOKINGS.slice(0,5).map((b) => (
                        <tr key={b.id} className="hover:bg-slate-800/30 transition-colors">
                          <Td><span className="font-mono text-[10px] text-slate-500">{b.reference}</span></Td>
                          <Td>
                            <div className="flex items-center gap-2">
                              <span>{b.customerAvatar}</span>
                              <span className="text-white text-xs">{b.customer}</span>
                            </div>
                          </Td>
                          <Td><span className="text-xs">{b.itemName}</span></Td>
                          <Td><span className="text-white font-semibold text-xs">{b.totalAmount > 0 ? fmt(b.totalAmount) : "—"}</span></Td>
                          <Td><StatusDot status={b.status} /></Td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ── Tabs ──────────────────────────────────────────────────── */}
          {active !== "overview" && (
            <div className="space-y-6">
              <div>
                <h1 className="text-white font-extrabold text-2xl capitalize">
                  {active === "bookings" ? "Bookings Management" :
                   active === "inventory" ? "Tour & Hotel Inventory" :
                   active === "chatbot"  ? "AI Chatbot Logs" :
                   "User Management"}
                </h1>
                <p className="text-slate-500 text-sm mt-0.5">
                  {active === "bookings"  ? `${BOOKINGS.length} total bookings · ${pendingBookings} pending approval` :
                   active === "inventory" ? `${LISTINGS.length} listings · ${LISTINGS.filter((l) => l.status==="active").length} active` :
                   active === "chatbot"   ? `${CHAT_LOGS.length} conversations · ${flaggedChats} flagged for review` :
                   `${USERS.length} registered users`}
                </p>
              </div>
              {active === "bookings"  && <TabBookings  />}
              {active === "inventory" && <TabInventory />}
              {active === "chatbot"   && <TabChatbot   />}
              {active === "users"     && <TabUsers     />}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
