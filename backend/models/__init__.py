"""
Import all models here so SQLAlchemy discovers them when create_all_tables() is called.
"""
from .base import TimestampMixin, UUIDPrimaryKey
from .user import User
from .hotel import Hotel, HotelRoom
from .flight import Flight
from .tour import TourPackage, TourItineraryDay
from .booking import Booking, BookingItem
from .payment import Payment
from .review import Review
from .chatbot_log import ChatbotLog

__all__ = [
    "UUIDPrimaryKey", "TimestampMixin",
    "User",
    "Hotel", "HotelRoom",
    "Flight",
    "TourPackage", "TourItineraryDay",
    "Booking", "BookingItem",
    "Payment",
    "Review",
    "ChatbotLog",
]
