"""163 网易邮箱 SMTP 封装（SSL）。"""
from __future__ import annotations

import smtplib
import ssl
from email.mime.text import MIMEText

from app.core.config import get_settings


EMAIL_BODY_TEMPLATE = """\
尊敬的用户：

您的验证码是：{code}

⚠️ 重要提醒（请务必阅读）
本平台仅限真实个人房东/租客使用，禁止任何中介、二房东（非真实转租）、托管公司发布信息。

我们采用「邮箱+手机号双绑定」追溯机制，您的注册信息将被永久记录。
一旦发现虚假房源、盗图、冒充房东或收取中介费，您的邮箱账号及绑定的手机号将被永久拉黑，
且无法通过任何方式解绑或重新注册。

如您确认本人操作且无违规意图，请输入上方验证码完成注册。

本验证码有效期 5 分钟，请尽快使用。
"""


def send_email_code(to_email: str, code: str) -> bool:
    """返回 True 表示已发送；若 SMTP 未配置则回退到控制台输出（开发模式）。"""
    settings = get_settings()
    if not settings.SMTP_USER or not settings.SMTP_PASSWORD:
        print(f"[DEV-EMAIL] -> {to_email}  验证码: {code}")
        return True

    body = EMAIL_BODY_TEMPLATE.format(code=code)
    msg = MIMEText(body, "plain", "utf-8")
    msg["Subject"] = "【真实租房】邮箱验证码"
    msg["From"] = f"{settings.SMTP_FROM_NAME} <{settings.SMTP_USER}>"
    msg["To"] = to_email

    context = ssl.create_default_context()
    try:
        with smtplib.SMTP_SSL(settings.SMTP_HOST, settings.SMTP_PORT, context=context, timeout=10) as server:
            server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.sendmail(settings.SMTP_USER, [to_email], msg.as_string())
        return True
    except Exception as exc:  # noqa: BLE001
        print(f"[EMAIL-ERROR] {to_email}: {exc}")
        print(f"[DEV-EMAIL] -> {to_email}  验证码: {code}")
        return False
