#!/bin/bash
# 🎰 抖音抽奖工具 - 一键启动

DIR="$(cd "$(dirname "$0")" && pwd)"

echo "🎰 抖音抽奖工具启动中..."

# 1. 自动刷新 Cookie（从 Chrome 提取最新登录态）
python3 -c "
import pycookiecheat
cookies = pycookiecheat.chrome_cookies('https://www.douyin.com')
if cookies:
    cookie_str = '; '.join([f'{k}={v}' for k, v in cookies.items()])
    with open('$DIR/../server/.env', 'w') as f:
        f.write(f'DOUYIN_COOKIE={cookie_str}\nPORT=3456\n')
    print(f'✅ Cookie 已更新 ({len(cookies)} 条)')
else:
    print('⚠️  未获取到 Cookie，请确保 Chrome 已登录 douyin.com')
"

# 2. 启动代理（同时提供前端页面）
lsof -ti:3456 | xargs kill -9 2>/dev/null
node "$DIR/../server/proxy.js" &
sleep 2

# 3. 打开浏览器（代理已内置前端服务）
open "http://localhost:3456"

echo "✅ 启动完成！"
echo "   抽奖页面: http://localhost:3456"
echo ""
echo "关闭终端窗口可停止服务"
