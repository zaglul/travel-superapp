from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import computed_field

class Settings(BaseSettings):
    # API Keys (from .env)
    openai_api_key: str = ""
    anthropic_api_key: str = ""
    jwt_secret: str = "4g9p8x2v1m7s0h5w3n6r2k9q4d1f8l7z"
    
    # Application Config
    app_name: str = "Travel SuperApp Backend"
    app_version: str = "1.0.0"
    debug: bool = False
    environment: str = "development"

    # API Prefix
    api_v1_prefix: str = "/api/v1"
    allowed_origins: list[str] = ["http://localhost:3000", "http://localhost:80"]

    # Database Configuration
    postgres_host: str = "localhost"
    postgres_port: int = 5432
    postgres_db: str = "travel_superapp"
    postgres_user: str = "travel_user"
    postgres_password: str = "travel_secret"

    # AI Chatbot service
    chatbot_service_url: str = "http://localhost:8001"

    # JWT / Auth
    secret_key: str = "CHANGE_ME_IN_PRODUCTION_USE_LONG_RANDOM_STRING"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60
    refresh_token_expire_days: int = 7

    # Payment (Stripe)
    stripe_secret_key: str = ""
    stripe_webhook_secret: str = ""
    stripe_currency: str = "usd"

    # External flight/hotel APIs
    amadeus_api_key: str = ""
    amadeus_api_secret: str = ""

    # Pydantic Configuration
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore"  # এর মাধ্যমে .env ফাইলে অতিরিক্ত ভেরিয়েবল থাকলেও ক্র্যাশ করবে না
    )

    # Computed Fields for Database URLs
    @computed_field
    @property
    def database_url(self) -> str:
        return (
            f"postgresql+psycopg2://{self.postgres_user}:{self.postgres_password}"
            f"@{self.postgres_host}:{self.postgres_port}/{self.postgres_db}"
        )

    @computed_field
    @property
    def async_database_url(self) -> str:
        return (
            f"postgresql+asyncpg://{self.postgres_user}:{self.postgres_password}"
            f"@{self.postgres_host}:{self.postgres_port}/{self.postgres_db}"
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()
