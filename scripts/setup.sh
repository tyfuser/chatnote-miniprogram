#!/bin/bash

# ChatNote 微信小程序 - 快速设置脚本
# 作者: 小华同学 ai

echo "=========================================="
echo "ChatNote 微信小程序 - 快速设置"
echo "=========================================="
echo ""

# 检查 Node.js 版本
NODE_VERSION=$(node -v 2>/dev/null)
if [ -z "$NODE_VERSION" ]; then
    echo "❌ 未检测到 Node.js，请先安装 Node.js >= 18"
    exit 1
fi
echo "✅ Node.js 版本: $NODE_VERSION"

# 检查 npm 版本
NPM_VERSION=$(npm -v 2>/dev/null)
echo "✅ npm 版本: $NPM_VERSION"

# 进入项目目录
cd "$(dirname "$0")/.."
echo ""
echo "📁 项目目录: $(pwd)"
echo ""

# 安装依赖
echo "📦 正在安装依赖..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ 依赖安装失败"
    exit 1
fi
echo "✅ 依赖安装完成"
echo ""

# 检查配置
echo "⚙️ 配置检查:"
echo ""

# 检查 AppID
APPID=$(grep -o '"appid": "[^"]*"' project.config.json | cut -d'"' -f4)
if [ "$APPID" = "your-appid-here" ]; then
    echo "⚠️  请在 project.config.json 中配置你的小程序 AppID"
else
    echo "✅ AppID 已配置: $APPID"
fi

# 检查 API URL
API_URL=$(grep -o "BASE_URL = '[^']*'" src/services/request.ts | cut -d"'" -f2)
if [ "$API_URL" = "https://your-domain.com/api" ]; then
    echo "⚠️  请在 src/services/request.ts 中配置后端 API 地址"
else
    echo "✅ API 地址已配置: $API_URL"
fi

echo ""
echo "=========================================="
echo "🎉 设置完成！"
echo "=========================================="
echo ""
echo "接下来你可以："
echo ""
echo "1. 启动开发模式:"
echo "   npm run dev:weapp"
echo ""
echo "2. 打开微信开发者工具，导入项目目录"
echo ""
echo "3. 构建生产版本:"
echo "   npm run build:weapp"
echo ""
