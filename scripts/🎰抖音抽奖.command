#!/bin/bash
# 🎰 抖音抽奖工具 — 本地启动（双击运行）

PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_DIR"

lsof -ti:3456 | xargs kill -9 2>/dev/null
sleep 1

echo "🎰 启动中..."

# 刷新 Cookie（从 Chrome 提取最新登录态）
python3 -c "
import pycookiecheat
cookies = pycookiecheat.chrome_cookies('https://www.douyin.com')
if cookies:
    cookie_str = '; '.join([f'{k}={v}' for k, v in cookies.items()])
    with open('$PROJECT_DIR/server/.env', 'w') as f:
        f.write(f'DOUYIN_COOKIE={cookie_str}\nPORT=3456\n')
    print(f'🍪 Cookie 已刷新 ({len(cookies)} 条)')
else:
    print('⚠️  未获取到 Cookie，请确保 Chrome 已登录 douyin.com')
"

# 启动代理
node "$PROJECT_DIR/server/proxy.js" > /tmp/proxy.log 2>&1 &
sleep 3

echo "✅ 已启动"
echo "   抽奖页面: http://localhost:3456"
open "http://localhost:3456"
