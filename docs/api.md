# adTrack API 文档

## 概述

adTrack 提供两类上报接口：

| 接口 | 服务 | 端口 | 用途 |
|------|------|------|------|
| 广告监测数据上报 | ad-report-service | 4001 | 接收广告媒体（华为、Facebook 等）的点击/展示回调 |
| 游戏事件上报 | event-report-service | 4002 | 接收游戏应用内的用户行为事件 |

所有上报接口均有多级流控保护（全局 / IP / API Key），超出配额返回 `429`。

---

## 一、广告监测数据上报

媒体渠道在用户点击或展示广告时，回调 adTrack 系统。

### 鉴权方式

每个渠道（游戏 × 媒体）分配独立的 **API Key**，创建渠道时自动生成。

支持两种传参方式（二选一）：

| 方式 | 示例 |
|------|------|
| URL 查询参数 | `?api_key=adt_xxx` |
| 请求头 | `X-API-Key: adt_xxx` |

> **媒体回调通常用 GET + URL 参数**，直接在监测链接后拼 `&api_key=adt_xxx` 即可。

### POST /api/v1/track/click

上报广告点击事件。

### GET /api/v1/track/click

支持 GET 方式（媒体通过 URL 查询参数回调）。

### POST /api/v1/track/impression

上报广告展示事件。

### GET /api/v1/track/impression

支持 GET 方式。

> `game_id` 和 `channel_id` 由 API Key 自动识别，无需在请求参数中重复传递。

**请求体字段（完整列表，覆盖华为鲸鸿动能等媒体监测参数）：**

#### 设备标识（至少提供一个）

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `device_idfa` | string | 见说明 | iOS IDFA，格式 `XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX` |
| `device_gaid` | string | 见说明 | Google 广告 ID，格式同上 |
| `device_oaid` | string | **首选** | 厂商 OAID，32 位小写 hex，系统唯一用户标识 |

#### 设备与网络

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `device_ip` | string | 否 | 设备 IP 地址 |
| `device_ua` | string | 否 | User-Agent，最长 1024 字符 |
| `os_version` | string | 否 | 操作系统版本 |
| `network_type` | string | 否 | 网络类型，如 `WIFI`、`4G` |
| `screen_width` | number | 否 | 设备屏幕宽度 |
| `screen_height` | number | 否 | 设备屏幕高度 |

#### 华为鲸鸿动能特有

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `tracking_enabled` | string | 否 | `0`=不允许跟踪，`1`=允许跟踪 |
| `oaid_md5` | string | 否 | OAID 的 MD5 加密值 |
| `emui_version` | string | 否 | EMUI 系统版本 |

#### 广告与活动信息

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `game_id` | number | **是** | 游戏 ID |
| `channel_id` | number | 否 | 分发渠道 ID |
| `click_id` | string | 否 | 通用点击 ID |
| `trace_time` | string | 否 | 华为监测时间戳，Unix 秒级 |
| `transunique_id` | string | 否 | 统一跟踪 ID |
| `campaign_id` | string | 否 | 广告计划 ID |
| `adgroup_id` | string | 否 | 广告任务 ID |
| `content_id` | string | 否 | 广告创意 ID |
| `campaign_name` | string | 否 | 广告计划名称 |
| `adgroup_name` | string | 否 | 广告任务名称 |
| `content_name` | string | 否 | 广告创意名称 |
| `corp_id` | string | 否 | 广告主标识 |
| `app_id` | string | 否 | 推广 App 标识 |

#### 回传与跟踪

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `callback` | string | 否 | 媒体回调参数（非 URL 格式，SRN 回传时携带） |
| `referrer` | string | 否 | 广告跟踪标识符，格式如 `huaweiadsglobal_{请求ID}` |
| `deep_link` | string | 否 | Deeplink 链接 |
| `product_id` | string | 否 | 推广商品 ID |
| `store_id` | string | 否 | 商品库 ID |

#### 媒体与发布商

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `channel` | string | 否 | 媒体渠道流量入口 |
| `publisher_type` | number | 否 | `1`=内部站点，`2`=外部站点 |
| `publisher_app_id` | string | 否 | 媒体 ID（加密字段，需向运营申请权限） |
| `log_id` | string | 否 | 日志 ID（一次请求下的日志 ID，对应点击 ID） |
| `first_industry` | string | 否 | 媒体行业一级分类 |
| `second_industry` | string | 否 | 媒体行业二级分类 |
| `exp_id` | string | 否 | 实验 ID |
| `dpa_referee` | string | 否 | 推荐方 |

#### 其他

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `raw_data` | object | 否 | 额外透传字段，任意 JSON |
| `reported_at` | string | 否 | 事件发生时间（ISO8601），不传则用服务器时间 |

**请求体示例（华为鲸鸿动能监测回调）：**

```json
{
  "game_id": 1,
  "oaid": "f7df757db3bb9352befb76d2bf431251",
  "tracking_enabled": "1",
  "device_ip": "192.168.5.23",
  "device_ua": "Mozilla/5.0 (Linux; Android 10; ...)",
  "trace_time": "1582160596",
  "referrer": "huaweiadsglobal_202109011137240191891",
  "campaign_id": "cmp_12345",
  "content_id": "creative_67890",
  "adgroup_id": "adg_11111",
  "callback": "huaweiadsglobal_202109011137240191891",
  "network_type": "4G",
  "os_version": "10",
  "channel": "huaweiads"
}
```

**响应：**

```json
{
  "code": 0,
  "message": "ok",
  "data": { "event_id": 1 }
}
```

---

### POST /api/v1/track/batch

批量上报广告事件（最多 500 条）。

```json
{
  "events": [
    { "game_id": 1, "oaid": "...", "event_type": "click", ... },
    { "game_id": 1, "oaid": "...", "event_type": "impression", ... }
  ]
}
```

**响应：**

```json
{
  "code": 0,
  "message": "ok",
  "data": { "accepted_count": 2 }
}
```

---

## 二、游戏事件上报

游戏客户端或服务端在用户触发事件时上报。

### POST /api/v1/events

**请求体字段：**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `game_id` | number | **是** | 游戏 ID |
| `event_name` | string | **是** | 事件名称，1-255 字符。如 `registration`、`level_up`、`purchase` |
| `device_idfa` | string | 见说明 | iOS IDFA |
| `device_gaid` | string | 见说明 | Google 广告 ID |
| `device_oaid` | string | **首选** | 厂商 OAID，32 位小写 hex，系统唯一用户标识 |
| `device_ip` | string | 否 | 设备 IP |
| `user_id` | string | 否 | 游戏内用户 ID |
| `event_value` | number | 否 | 事件数值（用于 sum 累计规则，如付费金额） |
| `occurred_at` | string | **是** | 事件发生时间（ISO8601） |
| `raw_data` | object | 否 | 额外透传字段 |

> 设备标识 `device_idfa`、`device_gaid`、`device_oaid` 至少提供一个。

**请求体示例：**

```json
{
  "game_id": 1,
  "event_name": "purchase",
  "device_oaid": "f7df757db3bb9352befb76d2bf431251",
  "device_ip": "192.168.1.1",
  "user_id": "user_10086",
  "event_value": 99.99,
  "occurred_at": "2026-05-28T12:00:00Z"
}
```

**响应：**

```json
{
  "code": 0,
  "message": "ok",
  "data": { "event_id": 1 }
}
```

---

## 三、错误码

| HTTP 状态码 | code | 说明 |
|-------------|------|------|
| 200 | 0 | 成功 |
| 422 | 422 | 请求体校验失败（字段格式错误、缺少必填字段） |
| 429 | 429 | 被限流（全局 / IP / API Key） |
| 403 | 403 | IP 被黑名单拦截 |
| 401 | 401 | API Key 不匹配 |

---

## 四、设备 ID 格式

| 类型 | 格式 | 正则 |
|------|------|------|
| IDFA | `XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX` | `/^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/i` |
| GAID | 同上（小写） | `/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i` |
| OAID | 32 位小写 hex | `/^[0-9a-f]{32}$/i` |

不满足格式的请求返回 `422`，被拒绝入库。

---

## 五、限流说明

每项服务配置三级限流：

| 限流级别 | ad-report-service | event-report-service |
|----------|-------------------|---------------------|
| 全局限流 | 20000 req/min | 10000 req/min |
| 单 IP | 1000 req/min | 500 req/min |
| 单 API Key | 5000 req/min | 3000 req/min |

超出返回：
```json
{ "code": 429, "message": "Too many requests from this IP" }
```
