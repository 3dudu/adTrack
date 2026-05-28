#!/bin/bash
# adTrack 本地开发启动脚本（不包含 MySQL/Redis）
# 使用前先配置 config/local.json 指向你的数据库和 Redis

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

# 检查配置文件
if [ ! -f config/local.json ]; then
  echo "========================================"
  echo "  ❌ 未找到 config/local.json"
  echo "  ☞  执行: cp config/local.example.json config/local.json"
  echo "     然后编辑 config/local.json 填入数据库信息"
  echo "========================================"
  exit 1
fi

echo "========================================"
echo "  adTrack - 本地开发启动"
echo "========================================"
echo ""
echo "  服务端口:"
echo "    ad-report-service     :4001"
echo "    event-report-service  :4002"
echo "    admin-backend (API)   :4003"
echo "    admin-backend (UI)    :5173  (Vite dev proxy)"
echo ""
echo "  按 Ctrl+C 停止所有服务"
echo "========================================"
echo ""

# 安装依赖
npm install --legacy-peer-deps --silent 2>/dev/null

# 初始化数据库表
echo "⏳ 初始化数据库表..."
npx tsx ./node_modules/knex/bin/cli.js migrate:latest \
  --knexfile packages/shared/src/database/knexfile.ts 2>/dev/null && \
  echo "✅ 数据库表已就绪" || \
  echo "⚠️  迁移失败，请手动执行: npm run migrate"

# 启动所有服务
echo "🚀 启动服务..."
npm run dev
