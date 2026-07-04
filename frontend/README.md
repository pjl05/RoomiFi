# 前端 (React 19 + Vite + TS)

> React 19 · TypeScript · Vite · Ant Design Mobile · TanStack Query · Zustand · 原生 WebSocket · vite-plugin-pwa

## 启动

```bash
npm install
cp .env.example .env       # 填入 VITE_AMAP_KEY 等
npm run dev
```

打开 <http://localhost:5173>。

构建:
```bash
npm run build
npm run preview
```

## 目录结构

```
frontend/
├── src/
│   ├── components/   # 复用组件 (ListingCard, 等)
│   ├── hooks/        # 数据 Hook (useAuth, useListings, useChat)
│   ├── lib/          # axios 封装 / 类型
│   ├── pages/        # 页面级组件
│   ├── stores/       # Zustand 全局 (auth, location)
│   ├── App.tsx       # 路由 + Shell + TabBar
│   ├── main.tsx
│   └── index.css
├── public/
├── vite.config.ts
└── package.json
```

## 页面说明

| 路径 | 文件 | 说明 |
| --- | --- | --- |
| `/` | Home | 首页附近房源流(筛选/短租切换) |
| `/listing/:id` | ListingDetail | 房源详情 + 联系房东(发会话) |
| `/publish` | Publish | 发布房源(图片上传/地图选点/地址) |
| `/chat` | ChatList | 会话列表 |
| `/chat/:id` | ChatRoom | 单聊(WebSocket 实时) |
| `/me` | Profile | 个人中心 + 角色切换 |
| `/me/listings` | MyListings | 我发布的管理 |
| `/me/phone` | BindPhone | 绑定/换绑手机号 |
| `/login` · `/register` | - | 登录注册 |

## 高德 Key

未配置时地图组件会回退到默认坐标(上海静安),
地图选点会提示并使用预设值。生产前请在 `.env` 中配置。
