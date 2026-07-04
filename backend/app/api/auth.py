import random
import string

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.deps.auth import CurrentUser, DbSession
from app.deps.redis_client import (
    delete_email_code,
    email_send_rate_limit,
    get_email_code,
    store_email_code,
)
from app.models import User
from app.schemas.user import (
    BindPhoneIn,
    LoginIn,
    RegisterIn,
    SendCodeIn,
    TokenOut,
    UpdateMeIn,
    UserOut,
)
from app.core.security import create_access_token, hash_password, verify_password
from app.services.email import send_email_code

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


def _gen_code() -> str:
    return "".join(random.choices(string.digits, k=6))


@router.post("/send-code", summary="发送邮箱验证码")
def send_code(payload: SendCodeIn, db: DbSession):
    email = payload.email.lower()
    exists = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
    if exists:
        raise HTTPException(status_code=400, detail="该邮箱已注册，请直接登录")
    if not email_send_rate_limit(email):
        raise HTTPException(status_code=429, detail="请求过于频繁，请稍后再试")

    code = _gen_code()
    store_email_code(email, code)
    send_email_code(email, code)
    return {"message": "验证码已发送，请检查邮箱（开发模式下控制台也会输出）"}


@router.post("/register", response_model=TokenOut, summary="注册账号")
def register(payload: RegisterIn, db: DbSession):
    email = payload.email.lower()
    cached = get_email_code(email)
    if not cached or cached != payload.code:
        raise HTTPException(status_code=400, detail="验证码错误或已过期")

    exists = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
    if exists:
        raise HTTPException(status_code=400, detail="该邮箱已注册")

    user = User(
        email=email,
        password_hash=hash_password(payload.password),
        email_verified=True,
        role="tenant",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    delete_email_code(email)
    token = create_access_token(user.id, extra={"email": user.email})
    return TokenOut(access_token=token, user=UserOut.model_validate(user))


@router.post("/login", response_model=TokenOut, summary="邮箱+密码登录")
def login(payload: LoginIn, db: DbSession):
    email = payload.email.lower()
    user = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="邮箱或密码错误")
    if user.status != 1:
        raise HTTPException(status_code=403, detail="账号已封禁")
    token = create_access_token(user.id, extra={"email": user.email})
    return TokenOut(access_token=token, user=UserOut.model_validate(user))


@router.put("/phone", response_model=UserOut, summary="绑定手机号")
def bind_phone(payload: BindPhoneIn, user: CurrentUser, db: DbSession):
    phone = payload.phone
    if phone in (user.phone, ""):
        user.phone = phone if phone else user.phone
    else:
        dup = db.execute(
            select(User).where(User.phone == phone, User.id != user.id)
        ).scalar_one_or_none()
        if dup:
            raise HTTPException(status_code=400, detail="该手机号已被使用")
        user.phone = phone
    db.add(user)
    db.commit()
    db.refresh(user)
    return UserOut.model_validate(user)


@router.get("/me", response_model=UserOut, summary="获取当前用户")
def get_me(user: CurrentUser):
    return UserOut.model_validate(user)


@router.put("/me", response_model=UserOut, summary="更新个人资料 / 角色切换")
def update_me(payload: UpdateMeIn, user: CurrentUser, db: DbSession):
    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(user, k, v)
    db.add(user)
    db.commit()
    db.refresh(user)
    return UserOut.model_validate(user)
