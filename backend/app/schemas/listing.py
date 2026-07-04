from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class ListingBase(BaseModel):
    title: str = Field(min_length=2, max_length=100)
    description: str | None = None
    city: str = Field(max_length=50)
    district: str | None = None
    address_detail: str | None = Field(default=None, max_length=200)
    longitude: float = Field(ge=-180, le=180)
    latitude: float = Field(ge=-90, le=90)
    house_type: str | None = Field(default=None, pattern=r"^(整租|合租|转租)$")
    room_type: str | None = Field(
        default=None, pattern=r"^(单间|一室一厅|两室|三室|其他)$"
    )
    min_rent_months: int = Field(default=1, ge=1, le=120)
    is_short_term: bool = True
    price: int | None = Field(default=None, ge=0)
    images: list[str] = Field(default_factory=list, max_length=9)
    video: str | None = None


class ListingCreate(ListingBase):
    pass


class ListingUpdate(BaseModel):
    title: str | None = Field(default=None, max_length=100)
    description: str | None = None
    city: str | None = None
    district: str | None = None
    address_detail: str | None = None
    longitude: float | None = Field(default=None, ge=-180, le=180)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    house_type: str | None = None
    room_type: str | None = None
    min_rent_months: int | None = Field(default=None, ge=1, le=120)
    is_short_term: bool | None = None
    price: int | None = None
    images: list[str] | None = Field(default=None, max_length=9)
    video: str | None = None


class ListingPatch(BaseModel):
    is_rented: bool


class ListingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    title: str
    description: str | None
    city: str
    district: str | None
    address_detail: str | None
    longitude: float | None
    latitude: float | None
    house_type: str | None
    room_type: str | None
    min_rent_months: int
    is_short_term: bool
    price: int | None
    images: list[str] | None
    video: str | None
    is_rented: bool
    views: int
    distance_m: float | None = None
    created_at: datetime
    updated_at: datetime


class ListingListOut(BaseModel):
    items: list[ListingOut]
    total: int
