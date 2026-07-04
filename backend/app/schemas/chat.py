from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    conversation_id: int
    sender_id: int
    receiver_id: int
    content: str
    content_type: int
    is_read: bool
    created_at: datetime


class ConversationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    listing_id: int
    buyer_id: int
    seller_id: int
    last_message: str | None
    last_time: datetime
    unread_count: int = 0


class SendMessageIn(BaseModel):
    content: str = Field(min_length=1, max_length=1000)
    content_type: int = Field(default=1, ge=1, le=2)


class CreateConversationIn(BaseModel):
    listing_id: int
