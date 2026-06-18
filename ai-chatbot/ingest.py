"""
ingest.py — Step 1: Knowledge Base Ingestion
=============================================

Loads structured travel data from mock dictionaries and converts them into
LangChain Document objects with rich metadata for pgvector storage.

Knowledge sources
-----------------
  1. Tours        — international tour packages with itineraries and prices
  2. Hotels       — global hotel listings with amenities and policies
  3. FAQs         — English Q&A on booking, cancellation, payment, loyalty
  4. Bangla FAQs  — same knowledge in Bengali script (বাংলা) for local users
  5. Visa guide   — requirements by destination, especially for Bangladeshi passport
  6. Weather      — seasonal climate data and best-time-to-visit for each destination

Run directly:
    python ingest.py

Or import individual loaders for tests / CI.
"""

from __future__ import annotations

import logging
import sys
from datetime import datetime
from typing import Any

from langchain_core.documents import Document

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s — %(message)s",
    datefmt="%H:%M:%S",
)
log = logging.getLogger("ingest")


# ─────────────────────────────────────────────────────────────────────────────
# RAW DATA — Tours
# ─────────────────────────────────────────────────────────────────────────────

RAW_TOURS: list[dict[str, Any]] = [
    {
        "id": "tour-001",
        "name": "Japan Cherry Blossom Tour",
        "destination": "Tokyo, Kyoto, Osaka — Japan",
        "duration_days": 10,
        "price_usd": 3199,
        "price_bdt": 351890,
        "category": "Cultural",
        "rating": 5.0,
        "reviews": 489,
        "group_size_max": 14,
        "difficulty": "Easy",
        "highlights": [
            "Bullet train (Shinkansen) pass included",
            "Private sakura hanami picnic in Maruyama Park",
            "Tea ceremony in a traditional machiya house",
            "Fushimi Inari Taisha shrine at sunrise",
            "Nishiki Market guided food tasting",
        ],
        "includes": ["Accommodation (9 nights)", "Daily breakfast", "Private guides", "Airport transfers"],
        "excludes": ["International flights", "Personal expenses", "Travel insurance"],
        "itinerary_summary": (
            "Day 1-3: Tokyo — Shibuya, Shinjuku, Asakusa and robot restaurant. "
            "Day 4-6: Kyoto — geisha district Gion, 1,000 torii gates hike, bamboo grove. "
            "Day 7-8: Osaka — street food tour, Dotonbori canal, Osaka Castle. "
            "Day 9-10: Free exploration and departure."
        ),
        "best_time": "Late March to mid-April",
        "departure_dates": ["2025-03-29", "2026-03-28"],
        "cancellation_policy": "Full refund 30+ days before departure.",
        "badge": "Top Rated",
    },
    {
        "id": "tour-002",
        "name": "African Safari Classic",
        "destination": "Serengeti & Ngorongoro Crater — Tanzania",
        "duration_days": 9,
        "price_usd": 4299,
        "price_bdt": 472890,
        "category": "Adventure / Wildlife",
        "rating": 5.0,
        "reviews": 334,
        "group_size_max": 8,
        "difficulty": "Moderate",
        "highlights": [
            "Morning and evening game drives in open 4×4 vehicles",
            "Great Wildebeest Migration viewing (July–Oct)",
            "Ngorongoro Crater floor descent — Big Five guaranteed",
            "Maasai village cultural visit",
            "Sundowner bush dinner under acacia trees",
        ],
        "includes": ["Luxury tented camp (8 nights)", "All meals", "Park fees", "Specialist guide"],
        "excludes": ["International flights", "Visa fees", "Tips"],
        "itinerary_summary": (
            "Day 1: Arusha arrival, welcome dinner. "
            "Day 2-5: Serengeti — four days of twice-daily game drives. "
            "Day 6-7: Ngorongoro Crater — crater rim camp and floor descent. "
            "Day 8: Tarangire National Park — elephant herds. "
            "Day 9: Return to Arusha, depart."
        ),
        "best_time": "June to October (dry season, peak migration)",
        "departure_dates": ["2025-06-10", "2025-09-15", "2026-06-09"],
        "cancellation_policy": "50% refund 45+ days before departure; no refund within 30 days.",
        "badge": "Luxury",
    },
    {
        "id": "tour-003",
        "name": "European Highlights",
        "destination": "Paris → Rome → Barcelona",
        "duration_days": 14,
        "price_usd": 2499,
        "price_bdt": 274890,
        "category": "City / Cultural",
        "rating": 4.9,
        "reviews": 312,
        "group_size_max": 20,
        "difficulty": "Easy",
        "highlights": [
            "Eiffel Tower after-dark light show",
            "Vatican Museums skip-the-line access",
            "Private Colosseum underground tour",
            "Sagrada Família guided architecture visit",
            "Montmartre art district walking tour",
        ],
        "includes": ["13 nights hotels (3★)", "Daily breakfast", "High-speed trains between cities", "Group guide"],
        "excludes": ["Flights", "Lunches/dinners", "Optional excursions"],
        "itinerary_summary": (
            "Day 1-5: Paris — Louvre, Seine cruise, Versailles day trip. "
            "Day 6-10: Rome — ancient ruins, Vatican, Trastevere. "
            "Day 11-14: Barcelona — Gaudí architecture, Gothic Quarter, Costa Brava beach."
        ),
        "best_time": "April–June or September–October",
        "departure_dates": ["2025-04-12", "2025-09-13", "2026-04-11"],
        "cancellation_policy": "Full refund 21+ days; 50% within 21 days.",
        "badge": "Best Seller",
    },
    {
        "id": "tour-004",
        "name": "Iceland Ring Road Adventure",
        "destination": "Reykjavík & Entire Ring Road — Iceland",
        "duration_days": 10,
        "price_usd": 3499,
        "price_bdt": 384890,
        "category": "Adventure / Nature",
        "rating": 4.9,
        "reviews": 198,
        "group_size_max": 10,
        "difficulty": "Moderate",
        "highlights": [
            "Northern Lights chasing (October–March)",
            "Golden Circle: Geysir, Gullfoss, Þingvellir",
            "Jökulsárlón glacier lagoon boat tour",
            "Skaftafell glacier hiking with crampons",
            "Whale watching from Húsavík",
        ],
        "includes": ["9 nights guesthouses", "4×4 SUV rental with GPS", "All park fees", "Expert guide"],
        "excludes": ["Flights", "Fuel", "Personal meals", "Winter tyres surcharge"],
        "itinerary_summary": (
            "Day 1-2: Reykjavík — city tour, Blue Lagoon geothermal spa. "
            "Day 3-4: Golden Circle and South Coast. "
            "Day 5-6: East Fjords and glacier lagoon. "
            "Day 7-8: North Iceland — Akureyri, Mývatn, whale watching. "
            "Day 9-10: Snæfellsnes Peninsula and return."
        ),
        "best_time": "June–August (midnight sun) or October–February (Northern Lights)",
        "departure_dates": ["2025-07-12", "2025-10-18", "2026-07-11"],
        "cancellation_policy": "Full refund 30+ days; no refund within 14 days.",
        "badge": "Limited Spots",
    },
    {
        "id": "tour-005",
        "name": "Moroccan Desert Journey",
        "destination": "Marrakech, Fez, Sahara Desert — Morocco",
        "duration_days": 8,
        "price_usd": 1399,
        "price_bdt": 153890,
        "category": "Cultural / Adventure",
        "rating": 4.7,
        "reviews": 175,
        "group_size_max": 16,
        "difficulty": "Easy–Moderate",
        "highlights": [
            "Camel trek into the Erg Chebbi sand dunes",
            "Overnight luxury desert camp (Berber tent)",
            "Marrakech medina souk guided tour",
            "Fez ancient tanneries viewpoint",
            "Atlas Mountains Berber village visit",
        ],
        "includes": ["7 nights riad/camp", "Daily breakfast + 3 dinners", "Private driver", "Guide"],
        "excludes": ["Flights", "Lunches", "Optional camel upgrade"],
        "itinerary_summary": (
            "Day 1-2: Marrakech — Jemaa el-Fnaa, Bahia Palace, souks. "
            "Day 3: Ait Ben Haddou kasbah (UNESCO). "
            "Day 4-5: Merzouga — camel trek, desert camp. "
            "Day 6-7: Fez — medina, tanneries, madrasa. "
            "Day 8: Return to Marrakech."
        ),
        "best_time": "March–May or September–November",
        "departure_dates": ["2025-03-15", "2025-10-04", "2026-03-14"],
        "cancellation_policy": "Full refund 14+ days before.",
        "badge": None,
    },
    {
        "id": "tour-006",
        "name": "Machu Picchu Inca Trek",
        "destination": "Cusco & Machu Picchu — Peru",
        "duration_days": 8,
        "price_usd": 2199,
        "price_bdt": 241890,
        "category": "Adventure / Heritage",
        "rating": 4.8,
        "reviews": 241,
        "group_size_max": 12,
        "difficulty": "Challenging",
        "highlights": [
            "4-day Classic Inca Trail hike to the Sun Gate",
            "Machu Picchu sunrise private guided tour",
            "Sacred Valley — Pisac ruins and market",
            "Cusco — Plaza de Armas, Qorikancha temple",
            "Altitude acclimatisation day in Cusco",
        ],
        "includes": ["7 nights (hotels + trail camping)", "All trail meals", "Porter team", "Licensed guide", "Train Aguas Calientes"],
        "excludes": ["Flights to Cusco", "Inca Trail permit ($200 — booked 6 mo ahead)", "Tips"],
        "itinerary_summary": (
            "Day 1: Cusco arrival, acclimatisation. "
            "Day 2: Sacred Valley day trip. "
            "Day 3-6: Classic Inca Trail — 4 days, 3 nights camping. "
            "Day 7: Machu Picchu sunrise, Aguas Calientes evening. "
            "Day 8: Return to Cusco, departure."
        ),
        "best_time": "May–September (dry season)",
        "departure_dates": ["2025-05-03", "2025-08-02", "2026-05-02"],
        "cancellation_policy": "60-day full refund policy; permit non-refundable.",
        "badge": "Heritage",
    },
    # ── Bangladesh tours ────────────────────────────────────────────────────
    {
        "id": "tour-007",
        "name": "Cox's Bazar Sea Beach Getaway",
        "destination": "Cox's Bazar, Inani Beach, Himchari — Bangladesh",
        "duration_days": 4,
        "price_usd": 199,
        "price_bdt": 21900,
        "category": "Beach / Relaxation",
        "rating": 4.6,
        "reviews": 832,
        "group_size_max": 20,
        "difficulty": "Easy",
        "highlights": [
            "World's longest natural sea beach (120 km)",
            "Inani Beach — crystal-clear water and coral stones",
            "Himchari National Park waterfall and hill views",
            "Fresh seafood dinner at Kolatoli Beach",
            "Optional boat ride to Saint Martin's Island",
        ],
        "includes": ["3 nights hotel (sea view)", "Daily breakfast", "Air-conditioned transport", "Local guide"],
        "excludes": ["Flights/bus from Dhaka", "Personal meals (lunch/dinner)", "Saint Martin ferry (optional)"],
        "itinerary_summary": (
            "Day 1: Depart Dhaka, arrive Cox's Bazar, beach walk at sunset. "
            "Day 2: Inani Beach, Himchari waterfall, souvenir shopping. "
            "Day 3: Optional Saint Martin Island day trip or local fishing village visit. "
            "Day 4: Morning beach walk, depart for Dhaka."
        ),
        "best_time": "November to March (dry and cool season)",
        "departure_dates": ["2025-11-07", "2025-12-05", "2026-01-09", "2026-02-06"],
        "cancellation_policy": "Full refund 7+ days before; 50% within 7 days.",
        "badge": "Most Popular",
    },
    {
        "id": "tour-008",
        "name": "Sundarbans Mangrove Forest Safari",
        "destination": "Sundarbans — Khulna, Bangladesh",
        "duration_days": 3,
        "price_usd": 149,
        "price_bdt": 16400,
        "category": "Wildlife / Nature",
        "rating": 4.8,
        "reviews": 421,
        "group_size_max": 15,
        "difficulty": "Easy–Moderate",
        "highlights": [
            "Cruise through the world's largest mangrove forest (UNESCO World Heritage Site)",
            "Royal Bengal Tiger spotting opportunity",
            "Spotted deer, crocodile, and Irrawaddy dolphin sightings",
            "Overnight on a private riverboat with full board",
            "Karamjal wildlife breeding centre visit",
        ],
        "includes": ["2 nights on private vessel", "All meals", "Forest entry permits", "Forest guide & ranger"],
        "excludes": ["Transport to Mongla/Khulna", "Personal expenses", "Tips"],
        "itinerary_summary": (
            "Day 1: Arrive Mongla, board riverboat, cruise into Sundarbans core zone. "
            "Day 2: Morning and evening jungle walks with ranger, bird watching, dolphin cruise. "
            "Day 3: Karamjal centre, return to Mongla, depart."
        ),
        "best_time": "October to March (cooler, clearer water)",
        "departure_dates": ["2025-11-14", "2025-12-12", "2026-01-16", "2026-02-13"],
        "cancellation_policy": "Full refund 10+ days before; no refund within 5 days.",
        "badge": "Eco Certified",
    },
    {
        "id": "tour-009",
        "name": "Sylhet Tea Garden & Waterfall Tour",
        "destination": "Sylhet, Jaflong, Ratargul — Bangladesh",
        "duration_days": 3,
        "price_usd": 129,
        "price_bdt": 14200,
        "category": "Nature / Cultural",
        "rating": 4.7,
        "reviews": 563,
        "group_size_max": 18,
        "difficulty": "Easy",
        "highlights": [
            "Tea garden walks in Srimangal (Tea Capital of Bangladesh)",
            "Ratargul Swamp Forest — Bangladesh's only freshwater swamp forest",
            "Jaflong stone quarry and Khasi tribal village",
            "Madhabkunda waterfall, the largest in Bangladesh",
            "Seven-layer tea tasting at Nilkantha Tea Cabin",
        ],
        "includes": ["2 nights guesthouse", "Daily breakfast", "Car hire", "Local guide"],
        "excludes": ["Train/bus to Sylhet", "Lunches and dinners", "Boat rides (optional, ~$2)"],
        "itinerary_summary": (
            "Day 1: Arrive Sylhet, visit Hazrat Shah Jalal shrine, evening at tea garden resort. "
            "Day 2: Jaflong, Ratargul swamp forest boat tour, sunset at Salutikar tea estate. "
            "Day 3: Srimangal seven-layer tea, Madhabkunda waterfall, depart."
        ),
        "best_time": "October to April (monsoon brings waterfalls but roads may flood)",
        "departure_dates": ["2025-10-10", "2025-11-21", "2025-12-19", "2026-02-20"],
        "cancellation_policy": "Full refund 5+ days before.",
        "badge": None,
    },
]


# ─────────────────────────────────────────────────────────────────────────────
# RAW DATA — Hotels
# ─────────────────────────────────────────────────────────────────────────────

RAW_HOTELS: list[dict[str, Any]] = [
    {
        "id": "hotel-001",
        "name": "The Grand Parisian",
        "destination": "Paris",
        "country": "France",
        "address": "15 Rue de Rivoli, 75001 Paris",
        "star_rating": 5,
        "guest_rating": 4.9,
        "review_count": 2847,
        "price_per_night_usd": 420,
        "price_per_night_bdt": 46200,
        "room_types": ["Deluxe City View", "Junior Suite", "Eiffel Suite"],
        "amenities": ["Free WiFi", "Rooftop Pool", "Spa & Wellness", "Michelin Restaurant", "Concierge", "Valet Parking"],
        "description": (
            "A palace-style 5-star hotel steps from the Louvre and the Seine. "
            "All rooms feature hand-painted ceilings, Italian marble bathrooms, and panoramic Paris views. "
            "The rooftop pool offers an unobstructed Eiffel Tower vista. "
            "The in-house restaurant holds one Michelin star for French haute cuisine."
        ),
        "cancellation_policy": "Free cancellation up to 48 hours before check-in.",
        "check_in": "15:00",
        "check_out": "12:00",
        "badge": "5★ Luxury",
    },
    {
        "id": "hotel-002",
        "name": "Maldives Pearl Overwater Villas",
        "destination": "North Malé Atoll",
        "country": "Maldives",
        "address": "North Malé Atoll, Maldives (speedboat from airport: 25 min)",
        "star_rating": 5,
        "guest_rating": 4.9,
        "review_count": 876,
        "price_per_night_usd": 1250,
        "price_per_night_bdt": 137500,
        "room_types": ["Lagoon Water Villa", "Ocean Water Villa with Pool", "Sunset Overwater Suite"],
        "amenities": ["Private Pool (per villa)", "Direct Lagoon Access", "Snorkelling Gear", "Diving Centre", "Spa", "All-Inclusive Option"],
        "description": (
            "50 standalone overwater villas on stilts above a crystalline turquoise lagoon. "
            "Each villa has a glass floor panel for reef viewing, private sun deck with steps "
            "directly into the ocean, outdoor rain shower, and a hammock over the water. "
            "House reef snorkelling is complimentary. The resort restaurant specialises in "
            "freshly caught seafood and Maldivian curry."
        ),
        "cancellation_policy": "Non-refundable within 30 days of arrival.",
        "check_in": "14:00",
        "check_out": "11:00",
        "badge": "Luxury Resort",
    },
    {
        "id": "hotel-003",
        "name": "Sakura Ryokan & Onsen Spa",
        "destination": "Kyoto (Higashiyama District)",
        "country": "Japan",
        "address": "Higashiyama-ku, Kyoto 605-0862",
        "star_rating": 5,
        "guest_rating": 5.0,
        "review_count": 1203,
        "price_per_night_usd": 580,
        "price_per_night_bdt": 63800,
        "room_types": ["Traditional Tatami Room", "Kaiseki Suite with Private Onsen"],
        "amenities": ["Private Onsen (hot spring) per room", "Kaiseki 7-course dinner", "Yukata robes", "Tea ceremony", "Garden Views"],
        "description": (
            "A 12-room traditional Japanese inn (ryokan) in the historic Higashiyama geisha district. "
            "Rooms are minimalist tatami with futon beds, shoji screens, and engawa verandas overlooking "
            "a moss garden. The kaiseki dinner is prepared by a third-generation chef using seasonal "
            "Kyoto vegetables and Wagyu beef. Private open-air onsen fed by a natural hot spring."
        ),
        "cancellation_policy": "Full refund 72 hours before arrival.",
        "check_in": "15:00",
        "check_out": "11:00",
        "badge": "5★ Cultural",
    },
    {
        "id": "hotel-004",
        "name": "Bali Jungle Eco Lodge",
        "destination": "Ubud, Bali",
        "country": "Indonesia",
        "address": "Jl. Raya Kedewatan, Ubud, Bali 80571",
        "star_rating": 4,
        "guest_rating": 4.9,
        "review_count": 934,
        "price_per_night_usd": 165,
        "price_per_night_bdt": 18150,
        "room_types": ["Jungle Bungalow", "Treehouse Villa", "Garden Pool Suite"],
        "amenities": ["Infinity Pool (jungle view)", "Yoga Pavilion", "Vegan Restaurant", "Bicycle Hire", "Rice Terrace Walks", "Airport Transfer"],
        "description": (
            "An award-winning eco-resort nestled in Ubud's river gorge, surrounded by 2 hectares of "
            "tropical forest and working rice terraces. Solar-powered bungalows are built from "
            "reclaimed teak with open-air bathrooms. The on-site restaurant uses produce from their "
            "organic garden. Daily sunrise yoga and guided rice terrace walks are included."
        ),
        "cancellation_policy": "Free cancellation 7 days before check-in.",
        "check_in": "14:00",
        "check_out": "12:00",
        "badge": "Eco Certified",
    },
    {
        "id": "hotel-005",
        "name": "Dubai Heights Tower",
        "destination": "Dubai Marina",
        "country": "UAE",
        "address": "Dubai Marina Walk, Dubai, UAE",
        "star_rating": 5,
        "guest_rating": 4.8,
        "review_count": 3412,
        "price_per_night_usd": 390,
        "price_per_night_bdt": 42900,
        "room_types": ["Deluxe Marina View", "Premier Suite", "Penthouse (3 floors)"],
        "amenities": ["Infinity Sky Pool (67th floor)", "Rooftop Bar", "Beach Club Access", "Personal Butler", "Spa", "Valet", "EV Charging"],
        "description": (
            "A 72-floor ultra-luxury tower in Dubai Marina. The sky-level infinity pool on the 67th "
            "floor overlooks the Palm Jumeirah, Burj Al Arab, and the Arabian Gulf. Rooms feature "
            "floor-to-ceiling windows, Italian furniture, and smart-home controls. The beach club "
            "provides access to a private stretch of Jumeirah Beach."
        ),
        "cancellation_policy": "Free cancellation 48 hours before check-in.",
        "check_in": "15:00",
        "check_out": "12:00",
        "badge": "Featured",
    },
    {
        "id": "hotel-006",
        "name": "Pan Pacific Sonargaon Dhaka",
        "destination": "Dhaka",
        "country": "Bangladesh",
        "address": "107 Kazi Nazrul Islam Avenue, Dhaka 1215",
        "star_rating": 5,
        "guest_rating": 4.7,
        "review_count": 1876,
        "price_per_night_usd": 120,
        "price_per_night_bdt": 13200,
        "room_types": ["Deluxe Room", "Club Floor Room", "Executive Suite", "Presidential Suite"],
        "amenities": ["Outdoor Pool", "Fitness Centre", "Spa", "7 Restaurants & Bars", "Business Centre", "Free WiFi", "Airport Shuttle"],
        "description": (
            "The iconic 5-star landmark of Dhaka, located in the heart of the commercial district. "
            "The hotel has hosted heads of state and international delegations. Rooms are spacious "
            "with city views, and the property features Bangladesh's finest buffet breakfast. "
            "Close to Bashundhara City Mall, Gulshan diplomatic zone, and Hatirjheel lake."
        ),
        "cancellation_policy": "Free cancellation up to 24 hours before check-in.",
        "check_in": "14:00",
        "check_out": "12:00",
        "badge": "5★ Business",
    },
    {
        "id": "hotel-007",
        "name": "Long Beach Hotel Cox's Bazar",
        "destination": "Cox's Bazar",
        "country": "Bangladesh",
        "address": "Kolatoli Beach Road, Cox's Bazar 4700",
        "star_rating": 4,
        "guest_rating": 4.5,
        "review_count": 2341,
        "price_per_night_usd": 55,
        "price_per_night_bdt": 6050,
        "room_types": ["Sea View Room", "Deluxe Twin", "Family Suite"],
        "amenities": ["Direct Beach Access", "Rooftop Restaurant", "Swimming Pool", "Free WiFi", "Airport Transfer", "Travel Desk"],
        "description": (
            "Beachfront hotel directly on the world's longest natural sea beach. "
            "Sea-view rooms offer sunrise views from private balconies. The rooftop "
            "restaurant serves fresh seafood caught daily by local fishermen. "
            "The hotel's travel desk can arrange day trips to Inani Beach, Himchari "
            "waterfall, and Saint Martin's Island."
        ),
        "cancellation_policy": "Free cancellation 48 hours before check-in.",
        "check_in": "14:00",
        "check_out": "11:00",
        "badge": "Beachfront",
    },
]


# ─────────────────────────────────────────────────────────────────────────────
# RAW DATA — FAQs (English)
# ─────────────────────────────────────────────────────────────────────────────

RAW_FAQS: list[dict[str, Any]] = [
    {
        "id": "faq-001",
        "category": "Booking",
        "question": "How do I book a tour or hotel?",
        "answer": (
            "You can book directly through the Travel SuperApp website or mobile app. "
            "Navigate to the tour or hotel listing, select your dates and guest count, "
            "then click 'Book Now'. Payment is processed securely via card, PayPal, or "
            "Apple/Google Pay. A confirmation email is sent within minutes. "
            "You can also call our 24/7 helpline or start a live chat with our AI assistant."
        ),
    },
    {
        "id": "faq-002",
        "category": "Cancellation",
        "question": "What is the cancellation and refund policy?",
        "answer": (
            "Cancellation policies vary by product. Most tours offer a full refund if cancelled "
            "30+ days before the departure date, and a 50% refund within 30 days. Hotels generally "
            "offer free cancellation 48–72 hours before check-in unless marked 'non-refundable'. "
            "All policies are clearly listed on each listing page. Refunds are processed within "
            "5–10 business days back to the original payment method."
        ),
    },
    {
        "id": "faq-003",
        "category": "Payment",
        "question": "What payment methods are accepted?",
        "answer": (
            "We accept Visa, Mastercard, American Express, and Discover credit/debit cards. "
            "Alternative payment options include PayPal, Apple Pay, and Google Pay. "
            "For Bangladeshi customers we also accept bKash, Nagad, Rocket, and DBBL Nexus. "
            "Bank transfers are available for group bookings of 10+ people. "
            "All transactions are PCI-DSS compliant and encrypted with TLS 1.3."
        ),
    },
    {
        "id": "faq-004",
        "category": "Loyalty",
        "question": "How does the loyalty reward points system work?",
        "answer": (
            "Earn 1 point per $1 (or 100 BDT) spent on bookings. Tour packages earn a 5× multiplier. "
            "Tiers: Silver (0–4,999 pts), Gold (5,000–14,999 pts), Platinum (15,000–29,999 pts), "
            "Diamond (30,000+ pts). Higher tiers unlock perks: priority support, room upgrades, "
            "exclusive departure dates, and lounge access. Points expire after 24 months of inactivity."
        ),
    },
    {
        "id": "faq-005",
        "category": "Visa & Travel Documents",
        "question": "Do I need a visa for the destinations offered?",
        "answer": (
            "Visa requirements depend on your nationality and destination. Japanese visa for Bangladeshi "
            "passport holders requires an application to the Japanese Embassy in Dhaka (processing ~5 working days). "
            "UAE offers visa on arrival or e-Visa for Bangladeshi travellers ($90). "
            "Morocco requires a visa for Bangladeshi passport holders (apply at the Moroccan Embassy). "
            "Maldives grants free 30-day tourist visas on arrival (no visa required). "
            "Always check the official embassy website of your destination 3+ months before travel."
        ),
    },
    {
        "id": "faq-006",
        "category": "Group Bookings",
        "question": "Are group discounts available?",
        "answer": (
            "Yes. Groups of 10–19 people receive a 10% discount on the base tour or hotel price. "
            "Groups of 20+ receive a 15% discount plus a complimentary dedicated group coordinator. "
            "Custom itineraries and private departures are available for groups of 8+. "
            "Contact our groups team at groups@travelai.com or call +1-800-TRAVEL for a tailored quote."
        ),
    },
    {
        "id": "faq-007",
        "category": "Travel Insurance",
        "question": "Is travel insurance included or recommended?",
        "answer": (
            "Travel insurance is not included in the tour price but is strongly recommended. "
            "Our partner AXA Travel Insurance offers comprehensive plans covering medical evacuation, "
            "trip cancellation, lost luggage, and COVID-related disruptions. Plans start from $3/day. "
            "You can add insurance during the booking checkout flow. Certain visa applications "
            "(e.g., Schengen) require proof of travel insurance."
        ),
    },
    {
        "id": "faq-008",
        "category": "Health & Safety",
        "question": "What vaccinations or health precautions do I need?",
        "answer": (
            "Requirements vary by destination. For Tanzania (Safari) we recommend Yellow Fever "
            "(required if arriving from endemic countries), Hepatitis A & B, Typhoid, and anti-malarial "
            "medication. For Peru (Machu Picchu Trek) consider altitude sickness medication (Acetazolamide) "
            "and Hepatitis A. For Japan, no mandatory vaccinations are required. Consult a travel health "
            "clinic 6–8 weeks before departure for personalised advice."
        ),
    },
    {
        "id": "faq-009",
        "category": "Packing",
        "question": "What should I pack for a safari or trekking tour?",
        "answer": (
            "Safari essentials: neutral-coloured clothing (khaki, olive, beige), wide-brimmed hat, "
            "polarised sunglasses, SPF 50+ sunscreen, insect repellent (DEET 40%+), binoculars, "
            "and a lightweight fleece for cool early-morning game drives. "
            "Trekking essentials: broken-in waterproof hiking boots, moisture-wicking base layers, "
            "rain jacket, trekking poles, headlamp, and a 3-litre hydration pack. "
            "We provide a detailed packing list PDF after booking."
        ),
    },
    {
        "id": "faq-010",
        "category": "AI Chatbot",
        "question": "What can the Travel SuperApp AI assistant help me with?",
        "answer": (
            "The AI chatbot can help you: discover tours and hotels matching your budget, dates, and interests; "
            "compare destinations; explain visa requirements for Bangladeshi and other passport holders; "
            "check booking and cancellation policies; answer packing and weather questions; "
            "calculate loyalty points; and suggest personalised itineraries. "
            "The AI understands both English and Bangla (Bengali) — you can ask questions in either language. "
            "The AI has real-time access to our full tour and hotel catalogue via RAG. "
            "For booking changes or refunds, the AI can connect you to a human agent instantly."
        ),
    },
    {
        "id": "faq-011",
        "category": "Booking Process",
        "question": "What is the step-by-step booking process?",
        "answer": (
            "Step 1: Search — use the search bar or AI chatbot to find a tour or hotel. "
            "Step 2: Select — choose your dates, room type or tour package, and number of travellers. "
            "Step 3: Review — check the itinerary, inclusions, cancellation policy, and total price. "
            "Step 4: Guest details — enter passenger names exactly as shown on passports. "
            "Step 5: Payment — choose your payment method (card, bKash, PayPal, etc.) and complete checkout. "
            "Step 6: Confirmation — receive a booking confirmation email with your voucher and booking reference. "
            "Step 7: Pre-travel — receive pre-departure info, packing tips, and visa guidance 2 weeks before travel. "
            "Need help? Our 24/7 support team is available via live chat, WhatsApp (+88017XXXXXXXX), or email."
        ),
    },
]


# ─────────────────────────────────────────────────────────────────────────────
# RAW DATA — FAQs (Bangla / Bengali)
# ─────────────────────────────────────────────────────────────────────────────

RAW_BANGLA_FAQS: list[dict[str, Any]] = [
    {
        "id": "bangla-faq-001",
        "category": "বুকিং",
        "question": "ট্যুর বা হোটেল কিভাবে বুক করব?",
        "answer": (
            "Travel SuperApp ওয়েবসাইট বা মোবাইল অ্যাপে সরাসরি বুক করা যাবে। "
            "আপনার পছন্দের ট্যুর বা হোটেল বেছে নিন, তারিখ ও যাত্রী সংখ্যা দিন, "
            "তারপর 'এখনই বুক করুন' বাটনে ক্লিক করুন। কার্ড, bKash, Nagad, Rocket, "
            "PayPal বা Google Pay দিয়ে নিরাপদে পেমেন্ট করুন। "
            "বুকিং কনফার্মেশন কয়েক মিনিটের মধ্যে ইমেইলে আসবে। "
            "সাহায্যের জন্য ২৪/৭ লাইভ চ্যাট বা হেল্পলাইনে যোগাযোগ করুন।"
        ),
    },
    {
        "id": "bangla-faq-002",
        "category": "বাতিলকরণ",
        "question": "বুকিং বাতিল করলে কি টাকা ফেরত পাব?",
        "answer": (
            "হ্যাঁ, বেশিরভাগ ক্ষেত্রেই টাকা ফেরত পাওয়া যায়। ট্যুরের জন্য: "
            "ভ্রমণের ৩০+ দিন আগে বাতিল করলে সম্পূর্ণ অর্থ ফেরত, "
            "৩০ দিনের মধ্যে বাতিল করলে ৫০% ফেরত। "
            "হোটেলের জন্য: চেক-ইনের ৪৮–৭২ ঘণ্টা আগে বাতিল করলে সম্পূর্ণ অর্থ ফেরত "
            "(নন-রিফান্ডেবল হোটেল ছাড়া)। "
            "রিফান্ড ৫–১০ কার্যদিবসের মধ্যে মূল পেমেন্ট পদ্ধতিতে ফেরত দেওয়া হয়।"
        ),
    },
    {
        "id": "bangla-faq-003",
        "category": "পেমেন্ট",
        "question": "কোন কোন পেমেন্ট পদ্ধতি আছে?",
        "answer": (
            "আমরা নিচের পেমেন্ট পদ্ধতি গ্রহণ করি: "
            "• ডেবিট/ক্রেডিট কার্ড (Visa, Mastercard, Amex) "
            "• মোবাইল ব্যাংকিং: bKash, Nagad, Rocket, DBBL Nexus "
            "• ডিজিটাল ওয়ালেট: PayPal, Apple Pay, Google Pay "
            "• ব্যাংক ট্রান্সফার (১০+ জনের গ্রুপ বুকিংয়ের জন্য) "
            "সব পেমেন্ট TLS 1.3 এনক্রিপশনে সুরক্ষিত।"
        ),
    },
    {
        "id": "bangla-faq-004",
        "category": "ভিসা",
        "question": "বাংলাদেশি পাসপোর্টে কোন দেশে ভিসা ছাড়া যাওয়া যায়?",
        "answer": (
            "বাংলাদেশি পাসপোর্টধারীরা ভিসা ছাড়া বা অন-অ্যারাইভাল ভিসায় যেতে পারেন: "
            "• মালদ্বীপ — ভিসা ছাড়া ৩০ দিন (সম্পূর্ণ বিনামূল্যে) "
            "• নেপাল — অন-অ্যারাইভাল ভিসা বিনামূল্যে "
            "• শ্রীলঙ্কা — ই-ভিসা (অনলাইনে আবেদন, $20) "
            "• ভুটান — ভিসা লাগে তবে অনলাইনে আবেদন করা যায় ($40/দিন) "
            "• সংযুক্ত আরব আমিরাত (UAE/দুবাই) — অন-অ্যারাইভাল বা ই-ভিসা ($90) "
            "ভিসার বিস্তারিত তথ্যের জন্য আমাদের ভিসা গাইড দেখুন বা চ্যাটে জিজ্ঞেস করুন।"
        ),
    },
    {
        "id": "bangla-faq-005",
        "category": "ভিসা",
        "question": "জাপান ভিসার জন্য কি কি কাগজপত্র লাগবে?",
        "answer": (
            "বাংলাদেশি পাসপোর্টধারীদের জাপান ভিসার জন্য যা লাগবে: "
            "• বৈধ পাসপোর্ট (কমপক্ষে ৬ মাসের মেয়াদ) "
            "• পূরণকৃত ভিসা আবেদন ফরম "
            "• সাম্প্রতিক পাসপোর্ট সাইজ ছবি "
            "• হোটেল বুকিং কনফার্মেশন "
            "• ফ্লাইট ইটিনেরারি (কনফার্মড টিকেট) "
            "• ব্যাংক স্টেটমেন্ট (সর্বশেষ ৩–৬ মাস, পর্যাপ্ত ব্যালেন্স) "
            "• চাকরির সনদ বা ব্যবসার প্রমাণ "
            "ঢাকার জাপান দূতাবাসে জমা দিন। প্রসেসিং সময়: সাধারণত ৫–১০ কার্যদিবস। "
            "ভিসা ফি: সিঙ্গেল এন্ট্রি ৩,০০০ টাকা।"
        ),
    },
    {
        "id": "bangla-faq-006",
        "category": "আবহাওয়া",
        "question": "কক্সবাজার যাওয়ার সেরা সময় কখন?",
        "answer": (
            "কক্সবাজার ভ্রমণের সেরা সময় হলো নভেম্বর থেকে মার্চ। "
            "এই সময়ে আবহাওয়া শুষ্ক ও আরামদায়ক (তাপমাত্রা ১৮–২৮°C)। "
            "সমুদ্র তুলনামূলকভাবে শান্ত থাকে, সাঁতার ও বিচ ওয়াকের জন্য আদর্শ। "
            "এড়িয়ে চলুন: জুন–সেপ্টেম্বর (বর্ষা মৌসুম — ঝড় ও ভারী বৃষ্টি)। "
            "পিক সিজন (ডিসেম্বর–জানুয়ারি): হোটেল আগেভাগে বুক করুন কারণ দ্রুত ভরে যায়।"
        ),
    },
    {
        "id": "bangla-faq-007",
        "category": "বুকিং প্রক্রিয়া",
        "question": "ট্যুর বুক করার ধাপগুলো কি কি?",
        "answer": (
            "আমাদের অ্যাপে ট্যুর বুক করার সহজ ধাপসমূহ: "
            "১. সার্চ করুন: পছন্দের গন্তব্য বা ট্যুরের নাম লিখুন "
            "২. বেছে নিন: তারিখ, যাত্রী সংখ্যা ও প্যাকেজ সিলেক্ট করুন "
            "৩. রিভিউ করুন: ইটিনেরারি, কী কী অন্তর্ভুক্ত ও বাতিল নীতি পড়ুন "
            "৪. তথ্য দিন: পাসপোর্ট অনুযায়ী নাম ও বিবরণ পূরণ করুন "
            "৫. পেমেন্ট করুন: bKash/কার্ড/Nagad দিয়ে নিরাপদে পেমেন্ট করুন "
            "৬. কনফার্মেশন পান: বুকিং ভাউচার ও রেফারেন্স নম্বর ইমেইলে আসবে "
            "সাহায্যের জন্য WhatsApp বা লাইভ চ্যাটে আমাদের সাথে যোগাযোগ করুন।"
        ),
    },
    {
        "id": "bangla-faq-008",
        "category": "লয়্যালটি পয়েন্ট",
        "question": "লয়্যালটি পয়েন্ট কিভাবে কাজ করে?",
        "answer": (
            "প্রতিটি বুকিংয়ে পয়েন্ট অর্জন করুন: "
            "• প্রতি ১০০ টাকা বা $১ খরচে ১ পয়েন্ট "
            "• ট্যুর প্যাকেজে ৫ গুণ পয়েন্ট "
            "স্তরসমূহ: Silver (০–৪,৯৯৯), Gold (৫,০০০–১৪,৯৯৯), Platinum (১৫,০০০–২৯,৯৯৯), Diamond (৩০,০০০+) "
            "সুবিধা: রুম আপগ্রেড, প্রায়রিটি সাপোর্ট, বিশেষ ছাড়, লাউঞ্জ অ্যাক্সেস। "
            "পয়েন্ট ২৪ মাস নিষ্ক্রিয় থাকলে মেয়াদ শেষ হয়ে যায়।"
        ),
    },
]


# ─────────────────────────────────────────────────────────────────────────────
# RAW DATA — Visa Guide
# ─────────────────────────────────────────────────────────────────────────────

RAW_VISA: list[dict[str, Any]] = [
    {
        "id": "visa-001",
        "destination": "Japan",
        "for_nationality": "Bangladeshi",
        "visa_required": True,
        "visa_type": "Single/Multiple Entry Tourist Visa",
        "application_method": "In-person at Japan Embassy, Dhaka",
        "embassy_address": "5 & 7 Dutabash Road, Baridhara, Dhaka 1212",
        "processing_time_days": "5–10 working days",
        "fee_usd": 35,
        "fee_bdt": 3000,
        "validity": "Single entry: 90 days stay within 3-month validity",
        "documents_required": [
            "Valid passport (6+ months validity)",
            "Completed visa application form",
            "2 recent passport-size photos (white background)",
            "Confirmed hotel booking (all nights)",
            "Confirmed return flight itinerary",
            "Bank statement (last 3–6 months, min $2,000 balance recommended)",
            "Employment certificate or business registration",
            "Income tax certificate (last 3 years)",
            "No Objection Certificate (if government employee)",
        ],
        "notes": (
            "Apply at least 3–4 weeks before travel. Japan Embassy Dhaka does not accept walk-ins — "
            "appointment required online. Cherry blossom season (March–April) is peak; apply early. "
            "Bank balance is crucial — show clear inflow/outflow, not just a large one-time deposit."
        ),
    },
    {
        "id": "visa-002",
        "destination": "UAE (Dubai)",
        "for_nationality": "Bangladeshi",
        "visa_required": True,
        "visa_type": "Tourist Visa (30 or 60 days) / Visa on Arrival",
        "application_method": "Online e-Visa via UAE ICA website or through airline (Emirates/FlyDubai)",
        "processing_time_days": "3–5 working days",
        "fee_usd": 90,
        "fee_bdt": 9900,
        "validity": "30-day tourist visa; extendable once for 30 more days",
        "documents_required": [
            "Valid passport (6+ months validity, at least 2 blank pages)",
            "Passport-size photograph",
            "Confirmed hotel booking or host invitation letter",
            "Return flight booking",
            "Bank statement showing sufficient funds",
        ],
        "notes": (
            "Bangladeshi passport holders can apply for UAE e-Visa online via the ICA portal "
            "(icp.gov.ae) or through travel agents. Visa on arrival is available at Dubai Airport "
            "for holders of valid US/UK/EU/Schengen visas. Processing is usually 3–5 working days. "
            "Ramadan period may have stricter entry checks. Always carry printed visa copy."
        ),
    },
    {
        "id": "visa-003",
        "destination": "Maldives",
        "for_nationality": "Bangladeshi",
        "visa_required": False,
        "visa_type": "Free Tourist Visa on Arrival",
        "application_method": "Granted at Malé Velana International Airport on arrival",
        "processing_time_days": "Immediate (on arrival)",
        "fee_usd": 0,
        "fee_bdt": 0,
        "validity": "30 days, extendable",
        "documents_required": [
            "Valid passport",
            "Confirmed hotel/resort booking or host letter",
            "Return flight ticket",
            "Sufficient funds proof ($50/day recommended by Maldives immigration)",
        ],
        "notes": (
            "No advance visa application needed. Bangladeshi citizens receive a free 30-day tourist "
            "visa stamp upon arrival at Malé airport. The Maldives has no visa fees. "
            "Ensure your resort booking confirmation is printed. "
            "The resort speedboat or seaplane transfer must be pre-arranged."
        ),
    },
    {
        "id": "visa-004",
        "destination": "Thailand",
        "for_nationality": "Bangladeshi",
        "visa_required": True,
        "visa_type": "Tourist Visa (TR) — Single Entry",
        "application_method": "In-person at Royal Thai Embassy, Dhaka",
        "embassy_address": "18-20 Madani Avenue, Baridhara, Dhaka 1212",
        "processing_time_days": "3–5 working days",
        "fee_usd": 40,
        "fee_bdt": 4400,
        "validity": "60 days stay; entry within 3 months of issue",
        "documents_required": [
            "Valid passport (6+ months validity)",
            "Completed Thai visa application form",
            "2 passport photos",
            "Confirmed hotel booking (all nights)",
            "Return flight ticket",
            "Bank statement (last 6 months, min $500–$1,000 balance)",
            "Employment letter or proof of business",
        ],
        "notes": (
            "Thailand is one of the most popular destinations for Bangladeshi travellers. "
            "Apply at the Royal Thai Embassy in Dhaka (Baridhara). Bangkok, Phuket, Pattaya, "
            "and Chiang Mai are popular tourist spots. Thailand also offers a 30-day visa on arrival "
            "(~$35) but availability is limited; pre-apply to be safe. "
            "Travel SuperApp can assist with visa document checklist and hotel bookings."
        ),
    },
    {
        "id": "visa-005",
        "destination": "Malaysia",
        "for_nationality": "Bangladeshi",
        "visa_required": True,
        "visa_type": "eNTRI or Single Entry Visa",
        "application_method": "eNTRI online via esd.imi.gov.my or via travel agent",
        "processing_time_days": "1–3 working days",
        "fee_usd": 20,
        "fee_bdt": 2200,
        "validity": "15 days; single entry",
        "documents_required": [
            "Valid passport",
            "Return flight booking",
            "Hotel confirmation",
            "Bank statement",
            "Photo",
        ],
        "notes": (
            "Malaysia's eNTRI (Electronic Travel Registration & Information) allows Bangladeshi "
            "travellers to apply online for a 15-day single-entry visit. Longer stays need a "
            "regular visa from the Malaysian High Commission in Dhaka. Kuala Lumpur, Langkawi, "
            "Penang, and Genting Highlands are popular with Bangladeshi tourists."
        ),
    },
    {
        "id": "visa-006",
        "destination": "Turkey",
        "for_nationality": "Bangladeshi",
        "visa_required": True,
        "visa_type": "e-Visa (Online)",
        "application_method": "Online at evisa.gov.tr",
        "processing_time_days": "1–3 working days",
        "fee_usd": 54,
        "fee_bdt": 5940,
        "validity": "180 days, multiple entry, up to 90 days stay",
        "documents_required": [
            "Valid passport",
            "Credit/debit card for payment",
            "Email address for visa delivery",
        ],
        "notes": (
            "Turkey offers one of the easiest visa processes for Bangladeshi travellers — "
            "apply 100% online at evisa.gov.tr without visiting an embassy. "
            "The e-Visa is sent to your email within 1–3 working days. "
            "Istanbul, Cappadocia, Pamukkale, and Antalya are top destinations. "
            "Turkey is also popular for affordable shopping (Grand Bazaar in Istanbul)."
        ),
    },
    {
        "id": "visa-007",
        "destination": "Nepal",
        "for_nationality": "Bangladeshi",
        "visa_required": True,
        "visa_type": "Visa on Arrival or e-Visa",
        "application_method": "On arrival at Tribhuvan International Airport, Kathmandu, OR online at nepalimmigration.gov.np",
        "processing_time_days": "Immediate on arrival",
        "fee_usd": 30,
        "fee_bdt": 3300,
        "validity": "15 days (extendable); 30-day and 90-day options available",
        "documents_required": [
            "Valid passport",
            "Passport-size photo",
            "Confirmed return ticket",
            "Hotel booking",
            "Visa fee in USD (cash)",
        ],
        "notes": (
            "Nepal is one of the easiest destinations for Bangladeshi travellers. "
            "Visa on arrival is available at Kathmandu airport. Fee: $30 (15 days), $50 (30 days), $125 (90 days). "
            "Pre-apply online for e-Visa to skip the queue. "
            "Popular spots: Kathmandu, Pokhara, Chitwan National Park, Everest Base Camp trek. "
            "No need to show bank statement if carrying sufficient cash."
        ),
    },
    {
        "id": "visa-008",
        "destination": "Schengen (Europe — France, Italy, Spain, etc.)",
        "for_nationality": "Bangladeshi",
        "visa_required": True,
        "visa_type": "Schengen Tourist / Short-Stay Visa (Type C)",
        "application_method": "At the embassy or consulate of the main destination country (e.g., French Embassy, Italian Embassy in Dhaka)",
        "processing_time_days": "15–30 working days",
        "fee_usd": 90,
        "fee_bdt": 9900,
        "validity": "Up to 90 days within a 180-day period",
        "documents_required": [
            "Valid passport (3+ months after intended return date)",
            "Schengen visa application form",
            "2 recent passport photos (35×45 mm, white background)",
            "Travel insurance (min €30,000 coverage — mandatory)",
            "Confirmed hotel/accommodation for entire trip",
            "Confirmed round-trip flight itinerary",
            "Bank statement (last 6 months, min $3,000–5,000 balance recommended)",
            "Employment letter with salary confirmation",
            "Income tax certificates",
            "Proof of ties to Bangladesh (property, family, business)",
        ],
        "notes": (
            "Schengen visa is the most complex visa for Bangladeshi travellers. Apply to the embassy of "
            "the country where you will spend the most nights (e.g., if you visit Paris longer, apply at French Embassy). "
            "French Embassy in Dhaka is located in Gulshan. Apply 3 months in advance. "
            "Travel insurance covering medical evacuation is MANDATORY and must be purchased before applying. "
            "Rejection rate can be high if financials are weak — show consistent bank transactions, not lump-sum deposits. "
            "Travel SuperApp partners with European itinerary specialists to help prepare your visa file."
        ),
    },
]


# ─────────────────────────────────────────────────────────────────────────────
# RAW DATA — Weather & Climate Guide
# ─────────────────────────────────────────────────────────────────────────────

RAW_WEATHER: list[dict[str, Any]] = [
    {
        "id": "weather-001",
        "destination": "Japan (Tokyo, Kyoto, Osaka)",
        "climate_type": "Humid Subtropical / Humid Continental",
        "seasons": {
            "Spring (March–May)": "Cherry blossom season (late March–mid April). Mild 10–20°C. Crowded and exciting. Best time to visit.",
            "Summer (June–August)": "Hot and humid (28–35°C). Rainy season (June–July). Many festivals.",
            "Autumn (Sep–Nov)": "Comfortable 15–25°C. Stunning autumn foliage (koyo) in November. Second-best time to visit.",
            "Winter (Dec–Feb)": "Cold (2–10°C in Tokyo). Snow in mountains. Good for skiing. Fewer crowds.",
        },
        "best_months": "March–April (cherry blossoms) and October–November (autumn leaves)",
        "avoid_months": "June–July (rainy season), August (peak heat and humidity)",
        "packing_tips": "Spring: light layers + umbrella. Summer: lightweight breathable clothing, mosquito repellent. Winter: heavy coat for Kyoto, warm layers for Tokyo.",
        "typhoon_season": "September–October (risk of typhoons — check weather before travel)",
    },
    {
        "id": "weather-002",
        "destination": "Maldives",
        "climate_type": "Tropical Monsoon",
        "seasons": {
            "Dry Season (Nov–Apr)": "Best weather. Sunny, calm seas, 28–31°C. Excellent snorkelling and diving visibility.",
            "Wet Season (May–Oct)": "More clouds and rain, occasional storms. Cheaper prices, fewer tourists. Still warm (27–30°C). Water visibility remains good outside storms.",
        },
        "best_months": "November to April (peak season — book resorts well in advance)",
        "avoid_months": "May–June (heaviest rainfall and strongest winds)",
        "packing_tips": "Lightweight summer clothing. Reef-safe sunscreen. Rashguard for snorkelling. Waterproof sandals.",
        "note": "The Maldives has no cold season — it is warm year-round. Even the wet season is enjoyable.",
    },
    {
        "id": "weather-003",
        "destination": "Bangladesh — Cox's Bazar",
        "climate_type": "Tropical Monsoon",
        "seasons": {
            "Winter / Dry Season (Nov–Feb)": "Best time. Cool and sunny (18–26°C). Calm seas, perfect beach weather.",
            "Pre-Monsoon (Mar–May)": "Getting hotter (28–35°C). Still manageable but humid. Beach is less crowded.",
            "Monsoon (Jun–Sep)": "Heavy rain, strong waves. Sea swimming dangerous. Avoid unless you enjoy monsoon scenery.",
            "Post-Monsoon (Oct)": "Transition month. Drying out. Good if you want fewer crowds before peak season.",
        },
        "best_months": "November to February",
        "avoid_months": "June to September (cyclone and monsoon risk — Bangladesh Bay of Bengal is cyclone-prone)",
        "packing_tips": "Light cotton clothing. Sunscreen. Hat and sunglasses. Walking shoes for beach. Sarong for beach modesty.",
        "note": "December and January are peak tourist months — hotel prices double. Book 4–6 weeks in advance.",
    },
    {
        "id": "weather-004",
        "destination": "Bangladesh — Sundarbans",
        "climate_type": "Tropical Monsoon / Mangrove Delta",
        "seasons": {
            "Winter (Oct–Feb)": "Best for Sundarbans. Cool (15–25°C), dry, calm rivers. Best wildlife sightings — tigers, deer, dolphins visible.",
            "Summer (Mar–May)": "Hotter (30–38°C). Can still visit but uncomfortable heat.",
            "Monsoon (Jun–Sep)": "Forest partially flooded. Restricted boat access. Most tours suspended for safety.",
        },
        "best_months": "October to February (best tiger and wildlife sighting chances)",
        "avoid_months": "June to September (dangerous — cyclones, flooding, restricted access)",
        "packing_tips": "Neutral-coloured, long-sleeved clothing (mosquitoes and sun). DEET insect repellent. Binoculars. Waterproof bag for camera.",
        "note": "The Sundarbans is a UNESCO World Heritage Site. Entry requires a permit (included in our tour price).",
    },
    {
        "id": "weather-005",
        "destination": "Dubai, UAE",
        "climate_type": "Hot Desert",
        "seasons": {
            "Cool Season (Nov–Mar)": "Best time. Pleasant 18–28°C. Outdoor activities, desert safaris, beach walks all comfortable.",
            "Hot Season (Apr–Oct)": "Extreme heat (38–48°C in summer). Mostly indoor activities (malls, museums). Hotels much cheaper.",
        },
        "best_months": "November to March",
        "avoid_months": "June to August (dangerously hot for outdoor activities)",
        "packing_tips": (
            "Nov–Mar: Light layers — mornings and evenings can be cool. "
            "Apr–Oct: Lightweight, breathable clothing. Sunscreen SPF 50+. "
            "Modest clothing required in public areas and souks (cover shoulders and knees outside tourist zones)."
        ),
        "note": "Ramadan period: restaurants close during daylight hours. Respectful clothing is required in public. Hotels still serve food.",
    },
    {
        "id": "weather-006",
        "destination": "Thailand (Bangkok, Phuket, Chiang Mai)",
        "climate_type": "Tropical Monsoon",
        "seasons": {
            "Cool & Dry (Nov–Feb)": "Best season. 25–33°C, low humidity, clear skies. Phuket beaches at their best.",
            "Hot Season (Mar–May)": "Very hot (35–40°C). Songkran water festival in April.",
            "Rainy Season (Jun–Oct)": "Afternoon showers most days. Lush green scenery. Cheaper prices. Andaman coast (Phuket/Krabi) more affected than Gulf coast.",
        },
        "best_months": "November to February (cool and dry season)",
        "avoid_months": "September–October (heaviest rains, some islands close beach resorts)",
        "packing_tips": "Light cotton clothing. Reef shoes for rocky beaches. Sunscreen. Insect repellent for jungle areas. Modest temple cover-ups.",
        "note": "Different Thai coasts have opposite monsoon patterns — Gulf coast (Koh Samui) is best June–Oct while Andaman coast (Phuket) is best Nov–Apr.",
    },
    {
        "id": "weather-007",
        "destination": "Tanzania (Serengeti Safari)",
        "climate_type": "Tropical Savannah",
        "seasons": {
            "Dry Season (Jun–Oct)": "Best for safari. Grass is short, animals gather at water sources — easy sightings. Great Migration peak July–Sep.",
            "Green Season (Nov–May)": "Wetter, lush landscape. Calving season (Jan–Feb) — thousands of wildebeest born. Fewer tourists, cheaper lodges.",
        },
        "best_months": "June to October (Dry Season — best game viewing and Great Migration)",
        "avoid_months": "April–May (long rains, some roads impassable)",
        "packing_tips": "Neutral safari colours. Layers (cold early mornings). Wide-brimmed hat. SPF 50+. Anti-malarial medication. Binoculars.",
        "note": "Malaria is present in Tanzania — take prophylaxis and use DEET repellent, especially at dawn and dusk.",
    },
    {
        "id": "weather-008",
        "destination": "Turkey (Istanbul, Cappadocia, Antalya)",
        "climate_type": "Mediterranean / Semi-Arid (interior)",
        "seasons": {
            "Spring (Apr–Jun)": "Best for Istanbul and Cappadocia. Mild 15–25°C, blooming landscapes, hot air balloons run daily.",
            "Summer (Jul–Sep)": "Hot in Antalya (35–40°C) — great for beach. Istanbul 28–32°C. Peak tourist season.",
            "Autumn (Oct–Nov)": "Second best. Comfortable 15–25°C. Fewer crowds. Still good for sightseeing.",
            "Winter (Dec–Mar)": "Cold in Cappadocia (can snow). Istanbul 5–10°C. Snow-capped Cappadocia hot air balloons are magical.",
        },
        "best_months": "April–June and September–October",
        "avoid_months": "August (extremely crowded and hot at Antalya and Istanbul)",
        "packing_tips": "Layered clothing for Cappadocia. Comfortable walking shoes for Istanbul cobblestones. Modest clothing for mosque visits (headscarf for women).",
        "note": "Hot air balloon rides in Cappadocia are weather-dependent — morning calm is required. Book through reputable operators.",
    },
]


# ─────────────────────────────────────────────────────────────────────────────
# Document builders
# ─────────────────────────────────────────────────────────────────────────────

def _format_tour(tour: dict[str, Any]) -> str:
    highlights = "\n".join(f"  • {h}" for h in tour["highlights"])
    includes   = ", ".join(tour["includes"])
    excludes   = ", ".join(tour["excludes"])
    dates      = ", ".join(tour["departure_dates"])
    badge      = f" [{tour['badge']}]" if tour.get("badge") else ""
    price_bdt  = f" / BDT {tour['price_bdt']:,}" if tour.get("price_bdt") else ""

    return (
        f"TOUR: {tour['name']}{badge}\n"
        f"Destination: {tour['destination']}\n"
        f"Duration: {tour['duration_days']} days\n"
        f"Price: USD ${tour['price_usd']:,} per person{price_bdt}\n"
        f"Category: {tour['category']}\n"
        f"Difficulty: {tour['difficulty']}\n"
        f"Group size: up to {tour['group_size_max']} people\n"
        f"Rating: {tour['rating']}/5.0 ({tour['reviews']} reviews)\n"
        f"Best time to visit: {tour['best_time']}\n"
        f"Departure dates: {dates}\n\n"
        f"Highlights:\n{highlights}\n\n"
        f"Itinerary summary: {tour['itinerary_summary']}\n\n"
        f"Includes: {includes}\n"
        f"Excludes: {excludes}\n"
        f"Cancellation policy: {tour['cancellation_policy']}"
    )


def _format_hotel(hotel: dict[str, Any]) -> str:
    amenities = ", ".join(hotel["amenities"])
    rooms     = ", ".join(hotel["room_types"])
    badge     = f" [{hotel['badge']}]" if hotel.get("badge") else ""
    price_bdt = f" / BDT {hotel['price_per_night_bdt']:,}" if hotel.get("price_per_night_bdt") else ""

    return (
        f"HOTEL: {hotel['name']}{badge}\n"
        f"Location: {hotel['destination']}, {hotel['country']}\n"
        f"Address: {hotel['address']}\n"
        f"Star rating: {'★' * hotel['star_rating']}\n"
        f"Guest rating: {hotel['guest_rating']}/5.0 ({hotel['review_count']:,} reviews)\n"
        f"Price: USD ${hotel['price_per_night_usd']:,} per night{price_bdt}\n"
        f"Room types: {rooms}\n"
        f"Amenities: {amenities}\n\n"
        f"Description: {hotel['description']}\n\n"
        f"Check-in: {hotel['check_in']} | Check-out: {hotel['check_out']}\n"
        f"Cancellation: {hotel['cancellation_policy']}"
    )


def _format_faq(faq: dict[str, Any]) -> str:
    return (
        f"FAQ [{faq['category']}]\n"
        f"Q: {faq['question']}\n"
        f"A: {faq['answer']}"
    )


def _format_visa(visa: dict[str, Any]) -> str:
    docs = "\n".join(f"  • {d}" for d in visa.get("documents_required", []))
    required = "REQUIRED" if visa["visa_required"] else "NOT REQUIRED (visa-free / on arrival)"

    return (
        f"VISA GUIDE: {visa['destination']} — for {visa['for_nationality']} passport holders\n"
        f"Visa required: {required}\n"
        f"Visa type: {visa['visa_type']}\n"
        f"How to apply: {visa['application_method']}\n"
        f"Processing time: {visa['processing_time_days']}\n"
        f"Fee: USD ${visa['fee_usd']} / BDT {visa['fee_bdt']:,}\n"
        f"Validity: {visa['validity']}\n\n"
        f"Required documents:\n{docs}\n\n"
        f"Important notes: {visa['notes']}"
    )


def _format_weather(weather: dict[str, Any]) -> str:
    season_lines = "\n".join(
        f"  {season}: {description}"
        for season, description in weather["seasons"].items()
    )
    note = f"\nNote: {weather['note']}" if weather.get("note") else ""
    typhoon = f"\nTyphoon risk: {weather['typhoon_season']}" if weather.get("typhoon_season") else ""

    return (
        f"WEATHER GUIDE: {weather['destination']}\n"
        f"Climate type: {weather['climate_type']}\n\n"
        f"Seasons:\n{season_lines}\n\n"
        f"Best months to visit: {weather['best_months']}\n"
        f"Months to avoid: {weather['avoid_months']}\n"
        f"Packing tips: {weather['packing_tips']}"
        f"{typhoon}{note}"
    )


# ─────────────────────────────────────────────────────────────────────────────
# Public loader functions
# ─────────────────────────────────────────────────────────────────────────────

def load_tour_documents() -> list[Document]:
    docs = []
    for tour in RAW_TOURS:
        docs.append(
            Document(
                page_content=_format_tour(tour),
                metadata={
                    "source":        "tour",
                    "id":            tour["id"],
                    "name":          tour["name"],
                    "destination":   tour["destination"],
                    "price_usd":     tour["price_usd"],
                    "price_bdt":     tour.get("price_bdt"),
                    "duration_days": tour["duration_days"],
                    "category":      tour["category"],
                    "rating":        tour["rating"],
                    "difficulty":    tour["difficulty"],
                    "badge":         tour.get("badge", ""),
                    "ingested_at":   datetime.utcnow().isoformat(),
                },
            )
        )
    log.info("Loaded %d tour documents.", len(docs))
    return docs


def load_hotel_documents() -> list[Document]:
    docs = []
    for hotel in RAW_HOTELS:
        docs.append(
            Document(
                page_content=_format_hotel(hotel),
                metadata={
                    "source":              "hotel",
                    "id":                  hotel["id"],
                    "name":                hotel["name"],
                    "destination":         hotel["destination"],
                    "country":             hotel["country"],
                    "price_per_night_usd": hotel["price_per_night_usd"],
                    "price_per_night_bdt": hotel.get("price_per_night_bdt"),
                    "star_rating":         hotel["star_rating"],
                    "guest_rating":        hotel["guest_rating"],
                    "badge":               hotel.get("badge", ""),
                    "ingested_at":         datetime.utcnow().isoformat(),
                },
            )
        )
    log.info("Loaded %d hotel documents.", len(docs))
    return docs


def load_faq_documents() -> list[Document]:
    docs = []
    for faq in RAW_FAQS:
        docs.append(
            Document(
                page_content=_format_faq(faq),
                metadata={
                    "source":      "faq",
                    "id":          faq["id"],
                    "category":    faq["category"],
                    "question":    faq["question"],
                    "language":    "en",
                    "ingested_at": datetime.utcnow().isoformat(),
                },
            )
        )
    log.info("Loaded %d English FAQ documents.", len(docs))
    return docs


def load_bangla_faq_documents() -> list[Document]:
    docs = []
    for faq in RAW_BANGLA_FAQS:
        docs.append(
            Document(
                page_content=_format_faq(faq),
                metadata={
                    "source":      "faq",
                    "id":          faq["id"],
                    "category":    faq["category"],
                    "question":    faq["question"],
                    "language":    "bn",
                    "ingested_at": datetime.utcnow().isoformat(),
                },
            )
        )
    log.info("Loaded %d Bangla FAQ documents.", len(docs))
    return docs


def load_visa_documents() -> list[Document]:
    docs = []
    for visa in RAW_VISA:
        docs.append(
            Document(
                page_content=_format_visa(visa),
                metadata={
                    "source":           "visa",
                    "id":               visa["id"],
                    "destination":      visa["destination"],
                    "for_nationality":  visa["for_nationality"],
                    "visa_required":    visa["visa_required"],
                    "fee_usd":          visa["fee_usd"],
                    "fee_bdt":          visa["fee_bdt"],
                    "ingested_at":      datetime.utcnow().isoformat(),
                },
            )
        )
    log.info("Loaded %d visa documents.", len(docs))
    return docs


def load_weather_documents() -> list[Document]:
    docs = []
    for weather in RAW_WEATHER:
        docs.append(
            Document(
                page_content=_format_weather(weather),
                metadata={
                    "source":      "weather",
                    "id":          weather["id"],
                    "destination": weather["destination"],
                    "climate":     weather["climate_type"],
                    "best_months": weather["best_months"],
                    "ingested_at": datetime.utcnow().isoformat(),
                },
            )
        )
    log.info("Loaded %d weather documents.", len(docs))
    return docs


def load_all_documents() -> list[Document]:
    """Aggregate all knowledge sources into a single list for ingestion."""
    return (
        load_tour_documents()
        + load_hotel_documents()
        + load_faq_documents()
        + load_bangla_faq_documents()
        + load_visa_documents()
        + load_weather_documents()
    )


# ─────────────────────────────────────────────────────────────────────────────
# CLI entry point
# ─────────────────────────────────────────────────────────────────────────────

def main() -> None:
    """Run full ingestion pipeline: load → embed → store in pgvector."""
    from vector_store import VectorStoreManager  # noqa: PLC0415

    log.info("=== Travel SuperApp — Knowledge Base Ingestion ===")
    documents = load_all_documents()
    log.info("Total raw documents loaded: %d", len(documents))

    mgr = VectorStoreManager()

    log.info("Dropping and recreating vector collection…")
    mgr.reset_collection()

    log.info("Embedding and storing documents in pgvector (OpenAI text-embedding-3-small)…")
    chunks_stored = mgr.ingest(documents)

    log.info("✓ Ingestion complete — %d chunks stored in pgvector.", chunks_stored)
    log.info("Collection name: %s", mgr.settings.vector_collection_name)
    log.info("LLM: %s / %s", mgr.settings.llm_provider, mgr.settings.anthropic_model)


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        log.exception("Ingestion failed: %s", exc)
        sys.exit(1)
