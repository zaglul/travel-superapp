import uuid
from datetime import datetime

from pydantic import BaseModel, Field, model_validator


class ReviewCreate(BaseModel):
    tour_id:  uuid.UUID | None = None
    hotel_id: uuid.UUID | None = None
    rating:   int = Field(ge=1, le=5)
    title:    str | None = Field(default=None, max_length=150)
    comment:  str | None = None

    @model_validator(mode="after")
    def exactly_one_target(self) -> "ReviewCreate":
        if bool(self.tour_id) == bool(self.hotel_id):
            raise ValueError("Provide exactly one of tour_id or hotel_id.")
        return self


class ReviewOut(BaseModel):
    id:          uuid.UUID
    user_id:     uuid.UUID
    tour_id:     uuid.UUID | None
    hotel_id:    uuid.UUID | None
    rating:      int
    title:       str | None
    comment:     str | None
    is_verified: bool
    created_at:  datetime

    model_config = {"from_attributes": True}
