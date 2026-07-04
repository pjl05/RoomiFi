import redis

from app.core.config import get_settings

settings = get_settings()

_redis_client: redis.Redis | None = None


def get_redis() -> redis.Redis:
    global _redis_client
    if _redis_client is None:
        _redis_client = redis.from_url(settings.REDIS_URL, decode_responses=True)
    return _redis_client


# ---- 验证码 ----

EMAIL_CODE_TTL = 300  # 5 分钟


def store_email_code(email: str, code: str) -> None:
    get_redis().setex(f"email_code:{email}", EMAIL_CODE_TTL, code)


def get_email_code(email: str) -> str | None:
    return get_redis().get(f"email_code:{email}")


def delete_email_code(email: str) -> None:
    get_redis().delete(f"email_code:{email}")


def email_send_rate_limit(email: str, max_per_minute: int = 1) -> bool:
    """同一邮箱 1 分钟内最多请求一次。返回 True 表示允许。"""
    key = f"email_code_rate:{email}"
    pipe = get_redis().pipeline()
    pipe.incr(key)
    pipe.expire(key, 60)
    count, _ = pipe.execute()
    return int(count) <= max_per_minute
