from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pathlib import Path

from app.api import auth, chat, listings
from app.core.config import get_settings
from app.db.session import Base, engine

settings = get_settings()

app = FastAPI(
    title="真实租房 API",
    description="无中介、纯个人直租/转租平台的后端接口",
    version="1.0.0",
)

origins = [o.strip() for o in settings.CORS_ORIGINS.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 上传文件静态服务
UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")


@app.get("/api/v1/health", tags=["health"])
def health():
    return {"status": "ok", "env": settings.APP_ENV}


@app.on_event("startup")
def on_startup() -> None:
    """自动建表(Demo 用;生产请使用 Alembic)。"""
    try:
        Base.metadata.create_all(bind=engine)
    except Exception as exc:  # noqa: BLE001
        print(f"[DB-INIT-ERROR] {exc}")


app.include_router(auth.router)
app.include_router(listings.router)
app.include_router(listings.upload_router)
app.include_router(chat.router)
