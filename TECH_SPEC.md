以下是项目的完整技术文档，涵盖功能模块、第三方服务、开发计划及准备工作，可直接作为项目实施指南。

---

# “真实租房”项目技术文档

**项目名称**：真实租房（暂定）  
**项目定位**：面向大学生及刚步入社会的年轻人，提供无中介、纯个人真实房源的直租与转租平台  
**技术路线**：React 19 + TypeScript（前端） + Python FastAPI（后端） + PostgreSQL/PostGIS（数据库）  
**文档版本**：v1.0  
**更新日期**：2026年7月3日


## 一、项目概述

### 1.1 项目背景

当下租房市场存在三大痛点：**中介泛滥**、**虚假房源多**、**信息不透明**。本项目旨在建立一个纯个人对个人的直租平台，通过严格的发布审核机制（邮箱警告+人工抽查）和“价格不公开显示”的设计，将租房回归到“人与人的连接”本质。

### 1.2 核心特色

| 特色           | 说明                                                         |
| -------------- | ------------------------------------------------------------ |
| **零中介费**   | 平台仅为个人房东/转租人提供信息发布，不收取任何费用          |
| **价格不公开** | 房源列表和详情页隐藏价格，仅显示“面议”，引导用户通过聊天沟通 |
| **附近房源**   | 基于LBS（基于位置的服务）展示用户当前位置附近的房源          |
| **短租支持**   | 支持1个月起的短租筛选，满足实习生/过渡期人群需求             |
| **角色互换**   | 同一账号可同时扮演“租客”和“房东”两种角色                     |
| **实时聊天**   | 内置IM聊天系统，点开房源即可与发布者直接对话                 |

### 1.3 目标用户

- 大学毕业刚进入社会的租房者
- 因工作/实习需要短期租房的年轻人
- 需要转租的个人租客


## 二、功能模块详细设计

### 2.1 用户模块（Auth Module）

| 功能点     | 描述                                   | 优先级 |
| ---------- | -------------------------------------- | ------ |
| 邮箱注册   | 用户输入邮箱+密码，系统发送验证码邮件  | P0     |
| 邮箱验证   | 输入6位验证码完成注册激活              | P0     |
| 手机号绑定 | 注册后绑定手机号（唯一约束，但不强制） | P0     |
| 登录/登出  | 邮箱+密码登录，JWT Token认证           | P0     |
| 个人资料   | 昵称、头像、个人简介编辑               | P1     |
| 角色切换   | “我是租客”/“我是房东”身份标签切换      | P1     |

**注册流程**：
1. 用户填写邮箱 + 设置密码
2. 点击“发送验证码” → 后端通过邮件发送6位数字验证码
3. 邮件正文包含警告语：“⚠️ 严禁发布虚假房源及中介信息。系统会记录您的邮箱及绑定的手机号，一旦核实违规，关联账户将永久封禁且不可申诉。”
4. 用户输入验证码完成注册
5. 引导用户绑定手机号（选填，但提示“请填写本人手机号，将作为联系方式展示”）

**防滥用机制**：
- 邮箱唯一（硬约束）
- 手机号唯一（允许为空，但不可重复）
- 管理员后台随机抽查 + 用户举报即封禁

---

### 2.2 房源模块（Listing Module）

| 功能点   | 描述                                          | 优先级 |
| -------- | --------------------------------------------- | ------ |
| 发布房源 | 上传图片（最多9张）+ 视频（30秒内）+ 文字描述 | P0     |
| 地图选点 | 发布时在地图上点选房源位置，自动解析城市/区域 | P0     |
| 房型选择 | 整租/合租/转租 + 单间/一室一厅/两室等         | P0     |
| 最短租期 | 下拉选择（1个月/3个月/6个月/12个月）          | P0     |
| 价格录入 | 后台存储但**不公开展示**，仅用于风控          | P0     |
| 房源列表 | 按距离、房型、租期筛选，瀑布流展示            | P0     |
| 房源详情 | 图片轮播、视频播放、房源信息、房东信息        | P0     |
| 状态切换 | “出租中” ↔ “已出租/已下架”一键切换            | P0     |
| 房源编辑 | 发布后允许编辑信息                            | P1     |
| 房源收藏 | 用户收藏心仪房源                              | P2     |
| 浏览记录 | 历史浏览房源记录                              | P2     |

**房源数据模型**：
```sql
-- 核心字段
id, user_id, title, description, 
city, district, address_detail, 
latitude, longitude,  -- PostGIS POINT类型
house_type, room_type, 
min_rent_months, is_short_term,
price,  -- 存储但不展示
images (JSON数组), video,
is_rented, views,
created_at, updated_at
```

---

### 2.3 地图与位置模块（Location Module）

| 功能点       | 描述                                  | 优先级 |
| ------------ | ------------------------------------- | ------ |
| 当前位置获取 | 通过浏览器Geolocation API获取用户位置 | P0     |
| 附近房源查询 | 基于PostGIS空间索引，查询3公里内房源  | P0     |
| 地图选点发布 | 发布房源时在地图上拖拽/点击选点       | P0     |
| 逆地理编码   | 将经纬度转换为城市/区域/详细地址      | P0     |
| 地图浏览     | 首页迷你地图，拖动地图列表实时刷新    | P1     |
| 距离显示     | 房源卡片显示“距您 X.X km”             | P1     |

**PostGIS查询示例**：
```sql
-- 查询距离用户3公里内的房源，按距离排序
SELECT *, 
  ST_Distance(location, ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)) as distance
FROM listings
WHERE ST_DWithin(location, ST_SetSRID(ST_MakePoint(:lng, :lat), 4326), 3000)
  AND is_rented = false
ORDER BY distance
LIMIT 20;
```

---

### 2.4 聊天模块（Chat Module）

| 功能点       | 描述                             | 优先级 |
| ------------ | -------------------------------- | ------ |
| 发起聊天     | 房源详情页点击“联系房东”进入聊天 | P0     |
| 实时消息     | WebSocket实现消息即时收发        | P0     |
| 消息历史     | 进入聊天窗加载最近20条历史消息   | P0     |
| 已读/未读    | 消息已读状态标记                 | P1     |
| 联系方式展示 | 双方同意后显示对方手机号         | P1     |
| 未读消息提醒 | 首页/导航栏显示未读消息数        | P1     |
| 消息推送     | PWA推送通知（需用户授权）        | P2     |

**聊天流程**：
1. 用户A点击房源 → 进入聊天窗口
2. 系统自动创建会话（Conversation）
3. 双方发送消息通过WebSocket实时传递
4. 消息存储到数据库（持久化）
5. 点击“查看联系方式”→ 双方手机号互相可见（需双方均已绑定）

---

### 2.5 个人中心模块（Profile Module）

| 功能点       | 描述                                     | 优先级 |
| ------------ | ---------------------------------------- | ------ |
| 我发布的房源 | 管理自己发布的房源（编辑/下架/状态切换） | P0     |
| 我的聊天     | 所有进行中的聊天会话列表                 | P0     |
| 我的收藏     | 收藏的房源列表                           | P2     |
| 角色切换     | 身份标签切换                             | P1     |
| 个人设置     | 头像、昵称、手机号修改                   | P1     |


## 三、技术栈详解

### 3.1 前端技术栈

| 技术                  | 版本      | 用途                            |
| --------------------- | --------- | ------------------------------- |
| **React**             | 19.x      | 前端框架                        |
| **TypeScript**        | 5.x       | 类型安全                        |
| **Vite**              | 5.x / 7.x | 构建工具，极速HMR               |
| **vite-plugin-pwa**   | 1.3.x     | PWA支持，Service Worker自动生成 |
| **Ant Design Mobile** | 5.x       | 移动端UI组件库                  |
| **TanStack Query**    | 5.x       | 服务端状态管理、缓存、乐观更新  |
| **Zustand**           | 4.x       | 客户端全局状态管理              |
| **React Router**      | 6.x       | 路由管理                        |
| **Axios**             | 1.x       | HTTP请求封装                    |
| **Socket.io-client**  | 4.x       | WebSocket客户端                 |

**前端项目初始化**：
```bash
npm create vite@latest real-rent-frontend -- --template react-ts
cd real-rent-frontend
npm install antd-mobile zustand @tanstack/react-query axios socket.io-client react-router-dom
npm install vite-plugin-pwa -D
```

### 3.2 后端技术栈

| 技术                | 版本   | 用途                           |
| ------------------- | ------ | ------------------------------ |
| **Python**          | 3.11+  | 后端语言                       |
| **FastAPI**         | 0.115+ | Web框架，自动生成OpenAPI文档   |
| **Uvicorn**         | 0.30+  | ASGI服务器                     |
| **SQLAlchemy**      | 2.0+   | ORM框架                        |
| **GeoAlchemy**      | 0.14+  | PostGIS空间数据支持            |
| **Pydantic**        | 2.x    | 数据验证与序列化               |
| **python-socketio** | 5.x    | WebSocket服务端                |
| **Celery**          | 5.x    | 异步任务队列（视频转码、邮件） |
| **Redis**           | 7.x    | 缓存、验证码存储、消息队列     |

**后端项目初始化**：
```bash
pip install fastapi uvicorn sqlalchemy geoalchemy2 psycopg2-binary redis celery python-socketio
pip install python-dotenv email-validator bcrypt PyJWT
```

### 3.3 数据库

| 技术           | 版本  | 用途                             |
| -------------- | ----- | -------------------------------- |
| **PostgreSQL** | 16.x  | 主数据库                         |
| **PostGIS**    | 3.4.x | 地理空间扩展（附近房源查询核心） |

**Docker一键启动PostgreSQL+PostGIS**：
```bash
docker run --name postgres -e POSTGRES_PASSWORD=your_password -p 5432:5432 -d postgis/postgis
```


## 四、第三方API与工具清单

### 4.1 地图服务：高德地图 JavaScript API

**用途**：地图展示、位置选点、逆地理编码、POI搜索

**准备工作**：
1. 访问[高德开放平台](https://lbs.amap.com/)注册账号
2. 完成实名认证
3. 进入控制台 → 应用管理 → 创建新应用
4. 服务平台选择 **“Web端(JS API)”**
5. 获取 **Key** 和 **安全密钥(jscode)**

**关键配置**：
```html
<!-- 安全密钥必须放在JSAPI脚本之前 -->
<script>
  window._AMapSecurityConfig = {
    securityJsCode: '你的安全密钥'
  };
</script>
<!-- 加载JS API -->
<script src="https://webapi.amap.com/maps?v=2.0&key=你的Key"></script>
```

**NPM方式（推荐）**：
```bash
npm install @amap/amap-jsapi-loader
```

**配额说明**：
- 地图展示：150万次/月（日均约5万次）
- 逆地理编码/POI搜索：30万次/日
- 免费版：日均1万次调用额度
- 个人项目实测：日均3万次以内免费

**注意事项**：
- Key必须绑定域名白名单
- 必须在HTTPS协议下运行（localhost除外）
- 推荐使用`@amap/amap-jsapi-loader`实现按需加载

---

### 4.2 对象存储：阿里云OSS

**用途**：存储用户上传的房源图片和视频

**准备工作**：
1. 访问[阿里云官网](https://www.aliyun.com/)注册账号
2. 开通对象存储OSS服务
3. 创建Bucket（存储空间）
4. 获取AccessKey ID和AccessKey Secret
5. 配置Bucket的跨域规则（允许前端直传）

**计费说明**（中国大陆地域）：

| 计费项                            | 价格         | 说明              |
| --------------------------------- | ------------ | ----------------- |
| **存储费用**（标准存储-本地冗余） | 0.09元/GB/月 | 按实际容量计费    |
| **公网上传流量**                  | **免费**     | 文件从本地传到OSS |
| **内网流量**                      | **免费**     | 同地域ECS访问OSS  |
| **公网下载流量**                  | 按量计费     | 通过公网分发数据  |

**开通免费项**：
- 开通OSS服务免费
- 创建Bucket免费
- 公网上传流量免费
- 内网流量免费

**前端直传方案**（推荐）：
- 前端通过`@aliyun/oss-upload`或直接调用OSS API上传
- 后端生成临时STS凭证或签名URL
- 上传完成后将文件URL存入数据库

**注意事项**：
- 2026年起OSS逐步禁止V1签名，需使用V4签名
- 建议开启CDN加速降低流量费用
- 图片处理（缩放、裁剪）会产生额外费用

---

### 4.3 邮件服务：Nodemailer（Python版：smtplib / yagmail）

**用途**：发送邮箱注册验证码

**准备工作**（以网易邮箱为例）：

1. 登录网易邮箱
2. 进入 **设置 → 账户**
3. 开启 **POP3/IMAP/SMTP服务**
4. 生成 **授权码**（用于代替密码登录SMTP）

**Python配置示例**：
```python
import smtplib
from email.mime.text import MIMEText

# 配置
smtp_host = "smtp.qq.com"
smtp_port = 465  # SSL
sender_email = "your_email@qq.com"
auth_code = "你的授权码"  # 不是QQ密码
```

**验证码存储**：
- 使用Redis存储，Key为邮箱，Value为验证码
- 设置过期时间：5分钟
- 验证成功后立即删除

**邮件内容模板**：
```
主题：【真实租房】邮箱验证码

尊敬的用户：

您的验证码是：{code}

⚠️ 重要提醒（请务必阅读）
本平台仅限真实个人房东/租客使用，禁止任何中介、二房东（非真实转租）、托管公司发布信息。

我们采用“邮箱+手机号双绑定”追溯机制，您的注册信息将被永久记录。
一旦发现虚假房源、盗图、冒充房东或收取中介费，您的邮箱账号及绑定的手机号将被永久拉黑，且无法通过任何方式解绑或重新注册。

如您确认本人操作且无违规意图，请输入上方验证码完成注册。

本验证码有效期5分钟，请尽快使用。
```

---

### 4.4 其他工具与服务

| 工具/服务                   | 用途                          | 备注                          |
| --------------------------- | ----------------------------- | ----------------------------- |
| **Git**                     | 版本控制                      | 建议使用GitHub/GitLab托管代码 |
| **Docker / Docker Compose** | 容器化部署                    | 一键编排所有服务              |
| **Nginx**                   | 反向代理、静态文件托管、HTTPS | 生产环境必备                  |
| **mkcert**                  | 本地HTTPS证书生成             | PWA必须在HTTPS下工作          |
| **Postman / Insomnia**      | API接口测试                   | 开发调试工具                  |
| **TablePlus / DBeaver**     | 数据库可视化工具              | 支持PostgreSQL+PostGIS        |


## 五、开发计划

### 5.1 总工期估算：8-10周

| 阶段                    | 周期  | 核心交付物                             | 里程碑         |
| ----------------------- | ----- | -------------------------------------- | -------------- |
| **Phase 0：环境准备**   | 3天   | Docker环境、项目初始化、第三方服务开通 | 本地环境可运行 |
| **Phase 1：用户模块**   | 1.5周 | 注册/登录/邮箱验证/JWT认证             | 用户可注册登录 |
| **Phase 2：房源发布**   | 2周   | 发布表单、图片上传、视频上传、地图选点 | 用户可发布房源 |
| **Phase 3：房源列表**   | 1.5周 | 附近房源查询、筛选、详情页             | 用户可浏览房源 |
| **Phase 4：聊天模块**   | 2周   | WebSocket实时聊天、消息历史、联系方式  | 用户可在线沟通 |
| **Phase 5：个人中心**   | 1周   | 我的发布、状态切换、角色切换           | 完整闭环体验   |
| **Phase 6：PWA与优化**  | 1周   | PWA配置、离线缓存、推送通知            | 可“添加到桌面” |
| **Phase 7：测试与部署** | 1周   | 功能测试、Bug修复、生产环境部署        | 项目上线       |

---

### 5.2 详细任务拆解

#### Phase 0：环境准备（第1-3天）

**前端**：
- [ ] 初始化React + TypeScript + Vite项目
- [ ] 配置vite-plugin-pwa
- [ ] 安装Ant Design Mobile、Zustand、TanStack Query
- [ ] 配置ESLint + Prettier
- [ ] 创建基础路由结构（首页/发布/聊天/个人中心）

**后端**：
- [ ] 创建FastAPI项目结构
- [ ] 编写docker-compose.yml（PostgreSQL+PostGIS+Redis）
- [ ] 配置SQLAlchemy + 数据库连接
- [ ] 配置环境变量（.env）

**第三方服务**：
- [ ] 高德开放平台注册 + 创建应用 + 获取Key
- [ ] 阿里云OSS开通 + 创建Bucket + 获取AccessKey
- [ ] QQ邮箱开启SMTP + 获取授权码

---

#### Phase 1：用户模块（第4-10天）

**后端API**：
| 接口         | 方法 | 路径                   | 描述                   |
| ------------ | ---- | ---------------------- | ---------------------- |
| 发送验证码   | POST | /api/v1/auth/send-code | 向邮箱发送验证码       |
| 注册         | POST | /api/v1/auth/register  | 邮箱+验证码+密码注册   |
| 登录         | POST | /api/v1/auth/login     | 邮箱+密码登录，返回JWT |
| 绑定手机     | PUT  | /api/v1/auth/phone     | 绑定手机号             |
| 获取个人信息 | GET  | /api/v1/users/me       | 获取当前用户信息       |
| 更新个人信息 | PUT  | /api/v1/users/me       | 更新昵称/头像等        |

**前端页面**：
- [ ] 登录页（邮箱+密码）
- [ ] 注册页（邮箱+验证码+密码+警告语展示）
- [ ] 绑定手机页
- [ ] Axios封装（自动携带JWT）
- [ ] TanStack Query封装useAuth Hook
- [ ] Zustand存储用户信息

---

#### Phase 2：房源发布模块（第11-24天）

**后端API**：
| 接口            | 方法   | 路径                         | 描述             |
| --------------- | ------ | ---------------------------- | ---------------- |
| 创建房源        | POST   | /api/v1/listings             | 发布新房源       |
| 获取房源详情    | GET    | /api/v1/listings/{id}        | 获取单个房源     |
| 更新房源        | PUT    | /api/v1/listings/{id}        | 编辑房源         |
| 切换状态        | PATCH  | /api/v1/listings/{id}/status | 切换出租/已租    |
| 删除房源        | DELETE | /api/v1/listings/{id}        | 下架房源         |
| 获取OSS上传凭证 | POST   | /api/v1/upload/sts           | 获取临时上传凭证 |

**前端页面**：
- [ ] 发布表单页（Ant Design Mobile Form）
- [ ] 多图上传组件（最多9张）
- [ ] 视频上传组件（30秒内）
- [ ] 地图选点组件（高德地图）
- [ ] 房型/租期选择器

**关键技术点**：
- 图片/视频直传OSS（不经过后端服务器）
- 地图选点后自动逆地理编码获取地址

---

#### Phase 3：房源列表模块（第25-35天）

**后端API**：
| 接口         | 方法 | 路径                    | 描述                   |
| ------------ | ---- | ----------------------- | ---------------------- |
| 附近房源列表 | GET  | /api/v1/listings/nearby | 基于位置查询附近房源   |
| 房源筛选     | GET  | /api/v1/listings        | 支持房型/租期/城市筛选 |
| 我的发布     | GET  | /api/v1/listings/me     | 获取当前用户发布的房源 |

**前端页面**：
- [ ] 首页（列表 + 迷你地图）
- [ ] 房源卡片组件（隐藏价格，显示“面议”）
- [ ] 筛选栏（房型/租期/短租开关）
- [ ] 房源详情页（图片轮播、视频、信息、联系按钮）
- [ ] TanStack Query实现无限滚动加载

**PostGIS查询实现**：
```python
# 附近房源查询（FastAPI + SQLAlchemy + GeoAlchemy）
from geoalchemy2.functions import ST_DWithin, ST_Distance, ST_MakePoint

async def get_nearby_listings(db, lat: float, lng: float, radius: int = 3000):
    user_point = func.ST_SetSRID(func.ST_MakePoint(lng, lat), 4326)
    query = (
        select(Listing)
        .where(ST_DWithin(Listing.location, user_point, radius))
        .where(Listing.is_rented == False)
        .order_by(ST_Distance(Listing.location, user_point))
        .limit(20)
    )
    result = await db.execute(query)
    return result.scalars().all()
```

---

#### Phase 4：聊天模块（第36-49天）

**后端WebSocket**：
```python
# FastAPI WebSocket 聊天示例
from fastapi import WebSocket

@app.websocket("/ws/chat/{conversation_id}")
async def chat_websocket(websocket: WebSocket, conversation_id: int):
    await websocket.accept()
    try:
        while True:
            data = await websocket.receive_text()
            # 存储消息到数据库
            # 广播给接收方
    except WebSocketDisconnect:
        # 处理断开连接
        pass
```

**后端API**：
| 接口         | 方法 | 路径                               | 描述                 |
| ------------ | ---- | ---------------------------------- | -------------------- |
| 获取会话列表 | GET  | /api/v1/conversations              | 获取用户所有聊天会话 |
| 获取消息历史 | GET  | /api/v1/messages/{conversation_id} | 获取最近20条消息     |
| 标记已读     | PUT  | /api/v1/messages/read              | 批量标记消息为已读   |
| 获取联系方式 | GET  | /api/v1/conversations/{id}/contact | 获取对方手机号       |

**前端页面**：
- [ ] 聊天列表页（所有会话）
- [ ] 聊天窗口（消息气泡、输入框、发送按钮）
- [ ] Socket.io客户端连接
- [ ] 已读/未读状态展示
- [ ] “查看联系方式”按钮

---

#### Phase 5：个人中心（第50-56天）

**前端页面**：
- [ ] 个人中心主页（头像、昵称、角色切换）
- [ ] 我的发布列表（管理房源：编辑/下架/状态切换）
- [ ] 个人设置（修改昵称、头像、手机号）

---

#### Phase 6：PWA与优化（第57-63天）

**PWA配置**：
```typescript
// vite.config.ts
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: '真实租房 - 无中介个人直租',
        short_name: '真实租房',
        description: '大学生/毕业生真实个人直租平台',
        theme_color: '#1677ff',
        background_color: '#ffffff',
        display: 'standalone',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/webapi\.amap\.com\/.*/i,
            handler: 'CacheFirst',
            options: { cacheName: 'amap-cache' }
          }
        ]
      }
    })
  ]
})
```

**PWA功能清单**：
- [ ] Web App Manifest配置（可添加到桌面）
- [ ] Service Worker注册（离线缓存）
- [ ] 静态资源预缓存
- [ ] 高德地图API缓存
- [ ] 推送通知（需用户授权）
- [ ] HTTPS环境配置（使用mkcert）

---

#### Phase 7：测试与部署（第64-70天）

**测试清单**：
- [ ] 注册/登录流程测试
- [ ] 房源发布全流程测试（图片/视频上传+地图选点）
- [ ] 附近房源列表测试（不同位置）
- [ ] 聊天功能测试（实时收发+历史消息）
- [ ] 状态切换测试
- [ ] PWA安装与离线测试
- [ ] 移动端适配测试

**部署流程**：
1. 购买云服务器（推荐2核4G起步）
2. 安装Docker + Docker Compose
3. 配置Nginx反向代理 + SSL证书（Let's Encrypt）
4. 部署后端（FastAPI + Uvicorn）
5. 构建前端（npm run build）
6. 配置Nginx托管前端静态文件
7. 配置域名解析


## 六、数据库设计（完整建表语句）

### 6.1 用户表（users）

```sql
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(20) UNIQUE DEFAULT NULL,
    nickname VARCHAR(50) DEFAULT '租客',
    avatar VARCHAR(255) DEFAULT NULL,
    email_verified BOOLEAN DEFAULT FALSE,
    role VARCHAR(20) DEFAULT 'tenant', -- 'tenant' | 'landlord' | 'both'
    status SMALLINT DEFAULT 1, -- 1:正常 0:封禁
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_phone ON users(phone) WHERE phone IS NOT NULL;
```

### 6.2 房源表（listings）

```sql
-- 启用PostGIS扩展
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE listings (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(100) NOT NULL,
    description TEXT,
    city VARCHAR(50) NOT NULL,
    district VARCHAR(50),
    address_detail VARCHAR(200),
    location GEOMETRY(POINT, 4326), -- PostGIS空间列
    house_type VARCHAR(20), -- '整租' | '合租' | '转租'
    room_type VARCHAR(20), -- '单间' | '一室一厅' | '两室' | '三室'
    min_rent_months SMALLINT DEFAULT 1,
    is_short_term BOOLEAN DEFAULT TRUE,
    price INTEGER, -- 存储但不展示
    images JSON, -- ['url1', 'url2', ...]
    video VARCHAR(255) DEFAULT NULL,
    is_rented BOOLEAN DEFAULT FALSE,
    views INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 空间索引（附近查询的核心）
CREATE INDEX idx_listings_location ON listings USING GIST(location);

-- 常规索引
CREATE INDEX idx_listings_user_id ON listings(user_id);
CREATE INDEX idx_listings_city ON listings(city);
CREATE INDEX idx_listings_is_rented ON listings(is_rented);
CREATE INDEX idx_listings_created_at ON listings(created_at DESC);
```

### 6.3 聊天会话表（conversations）

```sql
CREATE TABLE conversations (
    id SERIAL PRIMARY KEY,
    listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    buyer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    seller_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    last_message VARCHAR(500),
    last_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(listing_id, buyer_id, seller_id)
);

CREATE INDEX idx_conversations_buyer_id ON conversations(buyer_id);
CREATE INDEX idx_conversations_seller_id ON conversations(seller_id);
CREATE INDEX idx_conversations_listing_id ON conversations(listing_id);
CREATE INDEX idx_conversations_last_time ON conversations(last_time DESC);
```

### 6.4 聊天消息表（messages）

```sql
CREATE TABLE messages (
    id BIGSERIAL PRIMARY KEY,
    conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    receiver_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content VARCHAR(1000) NOT NULL,
    content_type SMALLINT DEFAULT 1, -- 1:文字 2:图片
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX idx_messages_sender_id ON messages(sender_id);
CREATE INDEX idx_messages_receiver_id ON messages(receiver_id);
CREATE INDEX idx_messages_created_at ON messages(created_at DESC);
CREATE INDEX idx_messages_is_read ON messages(is_read) WHERE is_read = FALSE;
```


## 七、部署架构

### 7.1 Docker Compose配置

```yaml
# docker-compose.yml
version: '3.8'

services:
  postgres:
    image: postgis/postgis:16-3.4
    environment:
      POSTGRES_USER: rent_user
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: rent_db
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U rent_user"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  backend:
    build: ./backend
    environment:
      DATABASE_URL: postgresql://rent_user:${DB_PASSWORD}@postgres:5432/rent_db
      REDIS_URL: redis://redis:6379
    ports:
      - "8000:8000"
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    volumes:
      - ./backend:/app
    command: uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./frontend/dist:/usr/share/nginx/html
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - backend

volumes:
  postgres_data:
  redis_data:
```

### 7.2 部署命令

```bash
# 1. 构建前端
cd frontend && npm run build

# 2. 启动所有服务
docker-compose up -d

# 3. 查看日志
docker-compose logs -f

# 4. 停止服务
docker-compose down
```


## 八、环境变量清单（.env）

### 8.1 后端环境变量

```env
# 数据库
DATABASE_URL=postgresql://rent_user:password@localhost:5432/rent_db

# Redis
REDIS_URL=redis://localhost:6379

# JWT
JWT_SECRET=your_jwt_secret_key
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=43200  # 30天

# 邮件（QQ邮箱）
SMTP_HOST=smtp.qq.com
SMTP_PORT=465
SMTP_USER=your_email@qq.com
SMTP_PASSWORD=your_authorization_code  # 授权码，不是QQ密码

# 阿里云OSS
OSS_ACCESS_KEY_ID=your_access_key_id
OSS_ACCESS_KEY_SECRET=your_access_key_secret
OSS_BUCKET_NAME=your_bucket_name
OSS_ENDPOINT=oss-cn-hangzhou.aliyuncs.com
OSS_REGION=cn-hangzhou

# 高德地图
AMAP_KEY=your_amap_web_key
AMAP_SECURITY_CODE=your_amap_security_code

# 应用
APP_ENV=development
APP_DEBUG=true
CORS_ORIGINS=http://localhost:5173,https://your-domain.com
```

### 8.2 前端环境变量

```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_WS_BASE_URL=ws://localhost:8000/ws
VITE_AMAP_KEY=your_amap_web_key
VITE_AMAP_SECURITY_CODE=your_amap_security_code
VITE_OSS_REGION=cn-hangzhou
VITE_OSS_BUCKET=your_bucket_name
```


## 九、风险与应对

| 风险                   | 影响           | 应对措施                                |
| ---------------------- | -------------- | --------------------------------------- |
| 高德API配额超限        | 地图功能不可用 | 初期控制调用量；申请企业认证提升配额    |
| OSS流量费用激增        | 运营成本上升   | 开启CDN加速；配置防盗链                 |
| 虚假房源/中介混入      | 平台信任度下降 | 邮件警告威慑+人工抽查+举报封禁          |
| WebSocket连接不稳定    | 聊天体验差     | 实现自动重连机制；消息本地缓存          |
| 用户量增长后数据库性能 | 查询变慢       | PostGIS空间索引已优化；未来可按城市分区 |


## 十、后续可拓展方向

1. **通勤时间计算**：输入公司地址，计算30分钟地铁/公交可达房源
2. **画圈选房**：在地图上框选任意区域查看房源
3. **房源热力图**：展示各区域房源密度
4. **电子合同**：提供标准租房电子合同模板
5. **信用体系**：基于历史交易和评价建立信用分
6. **小程序版本**：基于现有API快速构建微信小程序


## 附录：快速启动命令汇总

```bash
# 1. 克隆项目（假设已创建仓库）
git clone your-repo-url
cd real-rent

# 2. 启动数据库和缓存
docker-compose up -d postgres redis

# 3. 启动后端（开发模式）
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload

# 4. 启动前端（开发模式）
cd frontend
npm install
npm run dev

# 5. 访问
# 前端: http://localhost:5173
# 后端API文档: http://localhost:8000/docs
```

---

> **文档说明**：本文档为项目实施的技术指南，所有技术选型和架构设计均已考虑未来可扩展性。如有疑问或需要调整，可随时修改对应章节。建议将本文档与项目代码一同纳入版本控制，作为团队协作的参考依据。