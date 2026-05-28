# adTrack 广告归因系统 — 架构设计

## 项目概述

adTrack 是一套广告归因微服务系统，提供广告监测数据接入、游戏事件上报、归因匹配计算、管理配置后台等功能。支持自定义归因算法插件和多种媒体回报协议。

---

## 系统架构

```
                    ┌──────────────────┐
                    │   Admin Frontend  │  React + Ant Design
                    │   (port 5173)     │
                    └────────┬─────────┘
                             │ /api proxy (dev)
                    ┌───────▼──────────┐
                    │   Admin API      │  Express, JWT auth
                    │   (port 4003)    │
                    └───────┬──────────┘
                            │
      ┌─────────────────────┼─────────────────────┐
      │                     │                     │
┌─────▼──────────┐  ┌──────▼──────────┐  ┌───────▼──────────┐
│ ad-report-svc  │  │ event-report-svc│  │attribution-engine│
│ (port 4001)    │  │ (port 4002)     │  │ (BullMQ Worker)  │
│ 监测数据上报    │  │ 游戏事件上报     │  │ 归因匹配 + 回调   │
└────────┬───────┘  └───────┬─────────┘  └────────┬─────────┘
         │                  │                      │
         └──────────┬───────┴──────────┐           │
                    │                  │           │
             ┌──────▼──────┐    ┌──────▼──────┐    │
             │    MySQL    │    │   Redis     │◄───┘
             │   (主存储)   │    │ (BullMQ队列) │  attribution-engine 消费
             └─────────────┘    └─────────────┘   game-event-match 队列
                                                  并写入 callback 队列
```

### 微服务职责

| 服务 | 端口 | 职责 |
|------|------|------|
| **ad-report-service** | 4001 | 接收广告媒体（华为、Facebook 等）的点击/展示回调，支持 GET/POST |
| **event-report-service** | 4002 | 接收游戏应用内用户行为事件，写入 DB 后入 BullMQ 队列 |
| **attribution-engine** | — | 消费队列，运行归因算法插件，匹配后执行回调协议 |
| **admin-backend API** | 4003 | 管理后台 REST API，JWT 认证 |
| **admin-backend UI** | 5173(dev) | React + Ant Design 管理界面，Vite dev proxy |

---

## 数据模型

### 实体关系

```
广告媒体 (AdNetwork)         游戏 (Game)
      │                          │
      └────────┬─────────────────┘
               │
         分发渠道 (TrackingChannel)     ← 一个媒体为某个游戏创建一个渠道
               │
         ┌─────┴──────────────────┐
         │                        │
   ad_tracking_events        attribution_rules
   (监测数据，含渠道ID)       (归因规则，关联游戏)
         │
    attribution_engine 匹配
         │
   attribution_results         →    callback 回传媒体
```

### 核心表

| 表 | 用途 | 关键字段 |
|----|------|---------|
| `games` | 游戏应用 | app_name, platform |
| `ad_networks` | 广告媒体 | network_name, network_type, config(含回调协议配置) |
| `tracking_channels` | 分发渠道 | game_id, network_id, **api_key**(监测鉴权), callback_url |
| `ad_tracking_events` | 监测原始数据 | **oaid**(唯一标识), event_type, referrer, raw_data |
| `game_events` | 游戏事件原始数据 | event_name, oaid, event_value |
| `attribution_rules` | 归因规则 | **algorithm**(插件名), algorithm_config, trigger_events |
| `attribution_accumulators` | 累计器 | 按设备累计事件计数，支持累计归因 |
| `attribution_results` | 归因结果 | match_type, callback_status |

---

## 核心设计

### 1. 监测接口鉴权

每个渠道（游戏 × 媒体）独立生成 API Key，格式 `adt_xxx`：

```
GET /api/v1/track/click?api_key=adt_xxx&oaid=...&referrer=...
POST /api/v1/track/click
X-API-Key: adt_xxx
```

- API Key 查 `tracking_channels` 表，直接定位到对应游戏和渠道
- 无需在请求参数中重复传递 `game_id` / `channel_id`
- 创建渠道时自动生成，支持复制

### 2. 归因算法插件化

引擎层不硬编码归因逻辑，通过 `AlgorithmRegistry` 按名称查找算法插件：

```
AttributionAlgorithm 接口:
  name          — 唯一标识，与 rule.algorithm 对应
  description   — 描述信息
  configSchema  — JSON Schema，前端动态渲染配置表单
  execute()     — 核心匹配逻辑

注册算法 → 规则指定 algorithm → execute 委派正确
新算法 = 新增文件 → 实现接口 → 注册 → 部署，零改动现有代码
```

**内置算法：**

| 算法 | 名称 | 说明 |
|------|------|------|
| 首次匹配 | `first-touch` | 事件触发后直接查最早点击/展示，适合简单场景 |
| 事件累计 | `event-accumulator` | 累计游戏事件达到阈值后才匹配，支持 count/sum + AND/OR |

### 3. 回调协议系统

回报协议是广告媒体的属性，在 `ad_networks.config` 中配置：

```
config.callback_protocol = "get"              → 标准 GET 回调
config.callback_protocol = "srn_petalads"    → 华为鲸鸿动能 SRN
```

运行时回调路由：
```
attribution-engine/callbackService
  → getCallbackProtocol(channelId)
    → 读 ad_networks.config.callback_protocol
    → srn_petalads  → sendSrnCallback(config.srn)
    → get           → fetch(callbackUrl, GET)
```

渠道可继承媒体协议，无需每渠道重复配置。

### 4. 华为鲸鸿动能 SRN 对接

数据流：
```
华为监测回调 → ad-report-service (存储) → 归因匹配 → SRN 回传
```

监测参数字段全部保留到 `raw_data`，SRN 回传时从 `raw_data` 读取：
- `oaid` → body.oaid
- `trace_time` → body.conversion_time
- `referrer` → body.referrer
- `tracking_enabled` → body.tracking_enabled
- 其他字段通过 `raw_data` 透传

### 5. 请求校验与流控

两层防护：
- **`zod` schema 校验**：所有上报请求在 middleware 层完成字段格式校验，无效数据返回 422
- **多级流控**：全局限流 → IP 限流 → API Key 限流，配置差异化

| 级别 | ad-report | event-report |
|------|-----------|-------------|
| 全局 | 20000/min | 10000/min |
| 单 IP | 1000/min | 500/min |
| 单 Key | 5000/min | 3000/min |

---

## 技术栈

| 层面 | 技术 |
|------|------|
| 运行时 | Node.js 22, TypeScript |
| Web 框架 | Express 5 |
| 数据库 | MySQL 8.0 (mysql2) |
| 缓存/队列 | Redis 7, BullMQ |
| 校验 | zod |
| 前端 | React 19, Ant Design, Vite |
| 部署 | Docker, Docker Compose |

---

## 项目结构

```
adTrack/
├── package.json                  # npm workspaces 根
├── tsconfig.base.json
├── docker-compose.yml
├── start.sh                      # 本地开发一键启动
├── config/
│   ├── default.json              # 默认配置（提交 git）
│   └── local.example.json        # 本地配置模板
├── docs/
│   ├── api.md                    # API 接口文档
│   └── architecture.md           # 本文件
├── scripts/init-db.sql
├── packages/
│   ├── shared/                   # 共享类型、常量、校验、数据库迁移
│   ├── ad-report-service/        # 广告监测上报
│   ├── event-report-service/     # 游戏事件上报
│   ├── attribution-engine/       # 归因匹配引擎
│   │   └── algorithms/
│   │       ├── interface.ts      # 算法插件接口
│   │       ├── first-touch.ts    # 内置：首次匹配
│   │       └── event-accumulator.ts  # 内置：事件累计
│   └── admin-backend/
│       ├── api/                  # 管理后台 API
│       └── admin-ui/             # 管理后台前端
```

---

## 开发指南

### 本地启动

```bash
# 1. 配置数据库连接
cp config/local.example.json config/local.json
# 编辑 config/local.json，填入 MySQL/Redis 信息

# 2. 创建数据库表
npm run migrate

# 3. 一键启动所有服务
./start.sh
```

### 命令行

| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动所有服务开发模式 |
| `npm run build` | 编译所有包 |
| `npm run test` | 运行测试 |
| `npm run migrate` | 执行数据库迁移 |
| `./start.sh` | 一键启动（含依赖安装 + 迁移） |
| `docker compose up` | 容器化启动 |

### 添加新归因算法

1. 在 `packages/attribution-engine/src/algorithms/` 下新建文件
2. 实现 `AttributionAlgorithm` 接口
3. 在 `registry.ts` 中注册
4. 部署后，后台创建规则时可选新算法

---

## 当前开发状态

| 模块 | 状态 | 说明 |
|------|------|------|
| 项目骨架 | ✅ 完成 | npm workspaces, TypeScript, 构建 |
| 数据库迁移 | ✅ 完成 | 8 表 + 3 次增量迁移 |
| 广告监测上报 | ✅ 完成 | GET/POST, api_key 鉴权, 多级流控 |
| 游戏事件上报 | ✅ 完成 | POST, BullMQ 入列 |
| 归因引擎算法 | ✅ 完成 | 插件架构 + first-touch + event-accumulator |
| 回调协议 | ✅ 完成 | 标准 GET + 华为鲸鸿动能 SRN |
| 管理后台 API | ✅ 完成 | JWT + CRUD + 统计 |
| 管理后台 UI | ✅ 完成 | React + Ant Design 全页面 |
| 监测接口文档 | ✅ 完成 | docs/api.md |
| 容器化部署 | ✅ 完成 | Docker Compose |
| 单元测试 | ✅ 完成 | 12 tests (算法 config 校验) |
