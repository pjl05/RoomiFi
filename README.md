# 真实租房 (RoomiFi)

> 面向大学生与青年群体的无中介、纯个人直租/转租平台。价格不公开、邮箱警告、附近房源、IM 聊天。

详细需求与技术选型见 [`TECH_SPEC.md`](./TECH_SPEC.md)（根据《"真实租房"项目技术文档》原始稿归档）。

## 仓库结构

```
RoomiFi/
├── backend/           # Python FastAPI 后端
│   ├── app/           # 应用代码
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
├── frontend/          # React 19 + TypeScript + Vite 前端
│   ├── src/
│   ├── package.json
│   ├── vite.config.ts
│   └── .env.example
├── docker-compose.yml # PostgreSQL+PostGIS + Redis 一键启动
├── nginx/             # 生产环境反向代理(可选)
└── TECH_SPEC.md       # 项目技术文档归档
```

## 技术栈

- **前端**：React 19 + TypeScript + Vite + Ant Design Mobile + Zustand + TanStack Query + Socket.io-client + vite-plugin-pwa
- **后端**：Python 3.11+ + FastAPI + SQLAlchemy 2.0 + GeoAlchemy2 + python-socketio + Celery
- **存储**：PostgreSQL 16 + PostGIS 3.4、Redis 7

## 快速启动

### 1. 启动数据库与缓存

```bash
docker compose up -d postgres redis
```

### 2. 启动后端

```bash
cd backend
pip install -r requirements.txt
cp .env.example .env       # 填入 SMTP、OSS、JWT 等
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

API 文档：<http://localhost:8000/docs>

### 3. 启动前端

```bash
cd frontend
npm install
cp .env.example .env       # 填入高德 Key 等
npm run dev
```

Web：<http://localhost:5173>

## 开发路线（按 Phase 提交）

| Phase | 模块 | 状态 |
| --- | --- | --- |
| 0 | 环境、docker-compose、脚手架 | ✅ |
| 1 | 用户模块（注册/登录/JWT/163 邮箱验证） | ✅ |
| 2 | 房源发布（图片+地图选点） | ✅ |
| 3 | 房源列表与详情（PostGIS 附近查询） | ✅ |
| 4 | 聊天模块（WebSocket） | ✅ |
| 5 | 个人中心（我的发布/角色切换） | ✅ |
| 6 | PWA 与优化（生产可选） | — |
| 7 | 测试与部署（生产可选） | — |

> 邮件服务默认配置为 **网易 163 邮箱**（`smtp.163.com`），如需切换 QQ，改 backend `.env` 即可。

## 许可证

仅供学习与个人 Demo 使用。
