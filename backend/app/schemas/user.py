from datetime import datetime
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class SendCodeIn(BaseModel):
    email: EmailStr


class RegisterIn(BaseModel):
    email: EmailStr
    code: str = Field(min_length=4, max_length=8)
    password: str = Field(min_length=6, max_length=64)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class BindPhoneIn(BaseModel):
    phone: str = Field(pattern=r"^\+?\d{6,20}$")


class UpdateMeIn(BaseModel):
    nickname: str | None = Field(default=None, max_length=50)
    avatar: str | None = None
    bio: str | None = None
    role: str | None = Field(default=None, pattern=r"^(tenant|landlord|both)$")


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr
    phone: str | None
    nickname: str
    avatar: str | None
    bio: str | None
    email_verified: bool
    role: str
    status: int
    created_at: datetime


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut
