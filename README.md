# adTrack — 广告归因服务器

一套完整的广告归因微服务系统，支持自定义归因算法插件和多种媒体回报协议。

## 快速开始

```bash
# 1. 配置数据库
cp config/local.example.json config/local.json
vi config/local.json

# 2. 启动
./start.sh
```

服务启动后：
- 管理后台：http://localhost:5173（开发）/ http://localhost:4003（生产）
- 默认账号：`admin` / `admin123`

## 架构概览

```
监测数据上报 (4001) ─┐
游戏事件上报 (4002) ─┼→ attribution-engine → 回调回传
管理后台 (4003)    ──┘
```

详细设计文档：[docs/architecture.md](docs/architecture.md)
API 接口文档：[docs/api.md](docs/api.md)
