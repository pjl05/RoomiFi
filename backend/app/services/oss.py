"""OSS 临时上传凭证。

为了 Demo 简化，不引入完整 STS/RAM 角色机制，而是使用签名 PUT 直传。
"""
from __future__ import annotations

import base64
import hmac
import time
import uuid
from hashlib import sha1

from app.core.config import get_settings


def _sign(key: bytes, msg: str) -> bytes:
    return hmac.new(key, msg.encode("utf-8"), sha1).digest()


def _to_b64(d: bytes) -> str:
    return base64.b64encode(d).decode("utf-8").replace("\n", "")


def make_post_signature(params: dict[str, str]) -> str:
    """生成 V1 简单签名(签名URL,不推荐用于生产,Demo 演示用)。
    生产请使用阿里云官方 SDK 或 STS。
    """
    settings = get_settings()
    sorted_items = sorted(params.items())
    canonicalized = "&".join(f"{urllib_quote(k)}={urllib_quote(v)}" for k, v in sorted_items)
    string_to_sign = f"POST&{urllib_quote('/')}&{urllib_quote(canonicalized)}"

    key_secret = settings.OSS_ACCESS_KEY_SECRET + "&"
    signature = _to_b64(_sign(key_secret.encode("utf-8"), string_to_sign))
    return signature


def urllib_quote(s: str) -> str:
    from urllib.parse import quote

    return quote(s, safe="")


def make_oss_sts(filename: str, content_type: str = "image/jpeg") -> dict:
    """构造 OSS 直传所需的 policy + signature。
    返回前端用于表单上传的字段，filename: 前端追加随机串避免覆盖。
    """
    settings = get_settings()
    if not settings.OSS_ACCESS_KEY_ID or not settings.OSS_ACCESS_KEY_SECRET:
        # 未配置 OSS 时返回 mock,前端应识别 _mock 字段回退到本地服务器上传
        return {
            "_mock": True,
            "upload_url": "/api/v1/upload/local",
            "object_key": f"{settings.OSS_UPLOAD_DIR}/mock/{uuid.uuid4().hex}-{filename}",
        }

    import json

    dir_prefix = f"{settings.OSS_UPLOAD_DIR}/"
    expire = int(time.time()) + 3600
    policy_dict = {
        "expiration": time.strftime(
            "%Y-%m-%dT%H:%M:%SZ", time.gmtime(expire)
        ),
        "conditions": [
            ["starts-with", "$key", dir_prefix],
            ["content-length-range", 0, 50 * 1024 * 1024],
        ],
    }
    policy = _to_b64(json.dumps(policy_dict).encode("utf-8"))
    signature = _to_b64(_sign(settings.OSS_ACCESS_KEY_SECRET.encode("utf-8"), policy))

    object_key = f"{dir_prefix}{uuid.uuid4().hex}-{filename}"
    host = f"https://{settings.OSS_BUCKET_NAME}.{settings.OSS_ENDPOINT}"

    return {
        "_mock": False,
        "host": host,
        "object_key": object_key,
        "access_key_id": settings.OSS_ACCESS_KEY_ID,
        "policy": policy,
        "signature": signature,
        "expire": expire,
        "callback": None,
    }
