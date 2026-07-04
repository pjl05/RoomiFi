import json
from datetime import datetime as _dt

from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect
from sqlalchemy import or_, select, func as sql_func

from app.core.security import decode_token
from app.db.session import SessionLocal
from app.deps.auth import CurrentUser, DbSession
from app.models import Conversation, Listing, Message, User
from app.schemas.chat import (
    ConversationOut,
    CreateConversationIn,
    MessageOut,
    SendMessageIn,
)

router = APIRouter(prefix="/api/v1", tags=["chat"])

# -------- HTTP --------


@router.post("/conversations", response_model=ConversationOut, summary="发起/获取会话")
def create_conversation(payload: CreateConversationIn, user: CurrentUser, db: DbSession):
    listing = db.get(Listing, payload.listing_id)
    if not listing:
        raise HTTPException(status_code=404, detail="房源不存在")
    if listing.user_id == user.id:
        raise HTTPException(status_code=400, detail="不能与自己发起会话")

    seller_id = listing.user_id
    buyer_id = user.id
    conv = db.execute(
        select(Conversation).where(
            Conversation.listing_id == listing.id,
            Conversation.buyer_id == buyer_id,
            Conversation.seller_id == seller_id,
        )
    ).scalar_one_or_none()
    if not conv:
        conv = Conversation(
            listing_id=listing.id,
            buyer_id=buyer_id,
            seller_id=seller_id,
            last_message=None,
            last_time=sql_func.now(),
        )
        db.add(conv)
        db.commit()
        db.refresh(conv)

    unread = db.execute(
        select(sql_func.count(Message.id)).where(
            Message.conversation_id == conv.id,
            Message.receiver_id == user.id,
            Message.is_read.is_(False),
        )
    ).scalar_one() or 0
    return ConversationOut(
        id=conv.id,
        listing_id=conv.listing_id,
        buyer_id=conv.buyer_id,
        seller_id=conv.seller_id,
        last_message=conv.last_message,
        last_time=conv.last_time,
        unread_count=int(unread),
    )


@router.get("/conversations", response_model=list[ConversationOut], summary="会话列表")
def list_conversations(user: CurrentUser, db: DbSession):
    rows = db.execute(
        select(Conversation)
        .where(or_(Conversation.buyer_id == user.id, Conversation.seller_id == user.id))
        .order_by(Conversation.last_time.desc())
    ).scalars().all()
    out: list[ConversationOut] = []
    for c in rows:
        unread = db.execute(
            select(sql_func.count(Message.id)).where(
                Message.conversation_id == c.id,
                Message.receiver_id == user.id,
                Message.is_read.is_(False),
            )
        ).scalar_one() or 0
        out.append(
            ConversationOut(
                id=c.id,
                listing_id=c.listing_id,
                buyer_id=c.buyer_id,
                seller_id=c.seller_id,
                last_message=c.last_message,
                last_time=c.last_time,
                unread_count=int(unread),
            )
        )
    return out


@router.get(
    "/messages/{conversation_id}",
    response_model=list[MessageOut],
    summary="获取最近消息历史(默认 50 条)",
)
def list_messages(conversation_id: int, user: CurrentUser, db: DbSession, limit: int = 50):
    conv = db.get(Conversation, conversation_id)
    if not conv or user.id not in (conv.buyer_id, conv.seller_id):
        raise HTTPException(status_code=403, detail="无权访问该会话")
    rows = (
        db.execute(
            select(Message)
            .where(Message.conversation_id == conversation_id)
            .order_by(Message.id.desc())
            .limit(limit)
        )
        .scalars()
        .all()
    )
    return [MessageOut.model_validate(r) for r in reversed(rows)]


@router.put("/messages/read", summary="批量标记已读")
def mark_read(payload: dict, user: CurrentUser, db: DbSession):
    conversation_id = int(payload["conversation_id"])
    conv = db.get(Conversation, conversation_id)
    if not conv or user.id not in (conv.buyer_id, conv.seller_id):
        raise HTTPException(status_code=403, detail="无权访问该会话")
    db.query(Message).filter(
        Message.conversation_id == conversation_id,
        Message.receiver_id == user.id,
    ).update({Message.is_read: True})
    db.commit()
    return {"ok": True}


@router.get("/conversations/{conversation_id}/contact", summary="获取对方联系方式")
def get_contact(conversation_id: int, user: CurrentUser, db: DbSession):
    conv = db.get(Conversation, conversation_id)
    if not conv or user.id not in (conv.buyer_id, conv.seller_id):
        raise HTTPException(status_code=403, detail="无权访问该会话")
    other_id = conv.seller_id if user.id == conv.buyer_id else conv.buyer_id
    other = db.get(User, other_id)
    if not other:
        raise HTTPException(status_code=404, detail="对方不存在")
    me = db.get(User, user.id)
    if not me.phone or not other.phone:
        raise HTTPException(
            status_code=400,
            detail="双方均需先绑定手机号才能查看联系方式",
        )
    return {"phone": other.phone, "nickname": other.nickname}


# -------- WebSocket --------


class WSManager:
    def __init__(self):
        self.connections: dict[int, set[WebSocket]] = {}

    async def connect(self, user_id: int, ws: WebSocket):
        self.connections.setdefault(user_id, set()).add(ws)

    def disconnect(self, user_id: int, ws: WebSocket):
        if user_id in self.connections:
            self.connections[user_id].discard(ws)
            if not self.connections[user_id]:
                self.connections.pop(user_id, None)

    async def push_to(self, user_id: int, payload: dict):
        sockets = list(self.connections.get(user_id, set()))
        text = json.dumps(payload, default=str)
        for ws in sockets:
            try:
                await ws.send_text(text)
            except Exception:
                self.disconnect(user_id, ws)


ws_manager = WSManager()


@router.websocket("/ws/chat/{conversation_id}")
async def chat_ws(websocket: WebSocket, conversation_id: int):
    token = websocket.query_params.get("token")
    if not token:
        await websocket.close(code=4401)
        return
    try:
        payload = decode_token(token)
        user_id = int(payload.get("sub", 0))
    except Exception:
        await websocket.close(code=4401)
        return

    db = next(SessionLocal().__class__())  # type: ignore[misc]
    try:
        conv = db.get(Conversation, conversation_id)
        if not conv or user_id not in (conv.buyer_id, conv.seller_id):
            await websocket.close(code=4403)
            return
    finally:
        db.close()

    await websocket.accept()
    await ws_manager.connect(user_id, websocket)

    try:
        while True:
            text = await websocket.receive_text()
            try:
                data = json.loads(text)
            except json.JSONDecodeError:
                continue
            content = (data.get("content") or "").strip()
            if not content:
                continue
            content_type = int(data.get("content_type", 1) or 1)

            db = SessionLocal()
            try:
                conv = db.get(Conversation, conversation_id)
                if not conv:
                    await websocket.close(code=4404)
                    return
                receiver_id = conv.seller_id if user_id == conv.buyer_id else conv.buyer_id
                msg = Message(
                    conversation_id=conv.id,
                    sender_id=user_id,
                    receiver_id=receiver_id,
                    content=content,
                    content_type=content_type,
                )
                db.add(msg)
                db.flush()
                db.refresh(msg)
                conv.last_message = content[:490]
                conv.last_time = msg.created_at or _dt.utcnow()
                db.commit()
                db.refresh(msg)
                payload_out = {
                    "type": "message",
                    "data": MessageOut.model_validate(msg).model_dump(),
                }
                await ws_manager.push_to(receiver_id, payload_out)
                await websocket.send_text(json.dumps(payload_out, default=str))
            finally:
                db.close()
    except WebSocketDisconnect:
        ws_manager.disconnect(user_id, websocket)
    except Exception:
        ws_manager.disconnect(user_id, websocket)
        try:
            await websocket.close()
        except Exception:
            pass
