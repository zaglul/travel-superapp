from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
# আপনার সেটিংস ফাইল থেকে Settings ক্লাস বা অবজেক্টটি ইমপোর্ট করুন
# উদাহরণস্বরূপ: from app.core.config import settings

# ১. সেটিংস থেকে কানেকশন স্ট্রিংটি নেওয়া
# (যদি settings অবজেক্ট অলরেডি তৈরি করা থাকে, তবে সরাসরি settings.pg_connection_string দিন)
DATABASE_URL = settings.pg_connection_string

# ২. SQLAlchemy Engine তৈরি করা
engine = create_engine(DATABASE_URL, echo=True)

# ৩. ডাটাবেজ সেশন তৈরি করা (যা দিয়ে আপনি ডেটা আদান-প্রদান করবেন)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# ৪. মডেল তৈরির জন্য বেস ক্লাস
Base = declarative_base()

# ৫. এই ফাংশনটি FastAPI-র ডিপেন্ডেন্সি হিসেবে লিংক সচল রাখতে সাহায্য করবে
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
