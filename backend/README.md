# 后端 (FastAPI)

> Python 3.11+ · FastAPI · SQLAlchemy 2.0 · GeoAlchemy2 · python-socketio-compatible WebSocket

## 启动

```bash
# 1) 启动基础设施(PostGIS + Redis)
cd .. && docker compose up -d postgres redis

# 2) 安装 Python 依赖
pip install -r requirements.txt

# 3) 复制并填写 .env
cp .env.example .env

# 4) 启动开发服务器(自动建表)
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

打开 <http://localhost:8000/docs> 查看 OpenAPI。

## 目录结构

```
backend/
├── app/
│   ├── api/         # 路由:auth / listings / chat
│   ├── core/        # config + JWT 密码
│   ├── db/          # SQLAlchemy 会话 / 初始化 SQL
│   ├── deps/        # 鉴权 / Redis 等依赖注入
│   ├── schemas/     # Pydantic 模型
│   ├── services/    # 邮件 / OSS
│   ├── main.py      # FastAPI 入口
│   └── models.py    # SQLAlchemy ORM 模型
├── requirements.txt
├── Dockerfile
└── .env.example
```

## 邮箱服务

默认使用 **网易 163 邮箱**(`smtp.163.com:465`)。

申请步骤:
1. 登录 163 邮箱 → 设置 → POP3/SMTP/IMAP
2. 开启 SMTP,获取**客户端授权码**(不是登录密码)
3. 填入 `.env` 中的 `SMTP_USER` 与 `SMTP_PASSWORD`

如果 SMTP 未配置,验证码会同时输出到后端控制台,便于本地调试。

## 关键 API 摘要

| Method | Path | 描述 |
| --- | --- | --- |
| POST | /api/v1/auth/send-code | 发送邮箱验证码 |
| POST | /api/v1/auth/register | 注册(邮箱+验证码+密码) |
| POST | /api/v1/auth/login | 登录,返回 JWT |
| PUT  | /api/v1/auth/phone | 绑定手机号 |
| GET  | /api/v1/auth/me | 获取当前用户 |
| PUT  | /api/v1/auth/me | 更新昵称/角色 |
| POST | /api/v1/listings | 发布房源 |
| GET  | /api/v1/listings | 房源列表(支持附近筛选) |
| GET  | /api/v1/listings/{id} | 房源详情 |
| PUT  | /api/v1/listings/{id} | 编辑房源 |
| PATCH | /api/v1/listings/{id}/status | 出租 / 已租切换 |
| DELETE | /api/v1/listings/{id} | 删除 |
| GET  | /api/v1/listings/me/mine | 我的发布 |
| GET  | /api/v1/upload/sts | 获取 OSS 直传凭证 |
| POST | /api/v1/upload/local | 本地上传(无 OSS 时 fallback) |
| POST | /api/v1/conversations | 发起/获取会话 |
| GET  | /api/v1/conversations | 会话列表 |
| GET  | /api/v1/messages/{cid} | 历史消息 |
| PUT  | /api/v1/messages/read | 标记已读 |
| GET  | /api/v1/conversations/{cid}/contact | 获取对方手机号 |
| WS   | /api/v1/ws/chat/{cid} | WebSocket 实时聊天(token 查询参数) |
