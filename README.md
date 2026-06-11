# 🎰 抖音抽奖工具

> 输入抖音视频链接 → 按条件筛选评论用户 → 老虎机动画随机抽取中奖者

纯前端 + 可选 Node.js 代理的抖音抽奖工具。支持**演示模式**（无需任何配置即可体验），也支持**真实数据模式**（连接抖音 API 获取评论）。

## ✨ 功能亮点

| 特性 | 说明 |
|------|------|
| 🎨 **Canvas 老虎机动画** | 60fps 流畅动画、动态模糊、金色高亮 |
| 🔊 **Casino 音效** | 倒计时音效、滚动音效、中奖和弦（Web Audio API） |
| 🎬 **三种抽奖模式** | 老虎机（带倒计时）/ 闪电抽（无动画）/ 轮盘 |
| ⚖️ **加权抽奖** | 完全随机 / 按点赞数 / 按评论字数 / 综合热度 |
| 🔍 **智能筛选** | 关键词、点赞数、字数、日期、关注关系、带图/热评 |
| 📊 **统计面板** | 平均点赞、最高点赞、热评数、关注关系等深度分析 |
| 📋 **一键导出** | 复制中奖名单、导出 CSV 历史记录 |
| 🎉 **增强庆祝** | 密集彩带喷射 + 金色光晕动画 |
| 🌓 **深色/亮色主题** | 支持主题切换，保存偏好设置 |

## 🚀 快速体验（无需任何配置）

1. 打开 [GitHub Pages 地址](https://你的用户名.github.io/🎰抖音抽奖/)（部署后生效）
2. 点击 **「加载演示数据」**
3. 设置筛选条件 → 点 **「开始抽奖」**
4. 看老虎机动画 → 🎉 出结果！

> 演示模式完全在浏览器内运行，无需后端，无需安装任何东西。

## 🔧 本地完整版（需要 Node.js + 抖音数据）

### 一键启动（macOS）

```bash
# 方式一：双击桌面上的 📦🎰抖音抽奖.command
# 方式二：终端运行
cd scripts
chmod +x start.sh
./start.sh
```

### 手动启动

```bash
# 1. 安装依赖
cd server
npm install
cp ../.env.example .env

# 2. 配置 Cookie（或双击 .command 自动刷新）
# 打开 Chrome 登录 douyin.com → F12 → 复制 Cookie → 粘贴到 .env

# 3. 启动服务器
node proxy.js
```

浏览器打开 **http://localhost:3456**

### 获取抖音 Cookie

1. Chrome 打开 [douyin.com](https://www.douyin.com) 并登录
2. F12 → Application（应用） → Cookies → douyin.com
3. 复制所有 cookie 键值对，格式：`key1=value1; key2=value2; ...`
4. 粘贴到 `server/.env` 文件的 `DOUYIN_COOKIE=`

## 📁 项目结构

```
/
├── index.html           # 前端主页面（GitHub Pages 入口）
├── server/              # Node.js 代理服务器
│   ├── proxy.js         # Express 服务器
│   ├── package.json     # 依赖配置
│   └── .env.example     # Cookie 配置模板
├── scripts/
│   ├── start.sh         # macOS 一键启动脚本
│   └── auto-reply.js    # 自动回复中奖者脚本
├── .env.example         # 环境变量模板
├── .gitignore           # Git 忽略规则
└── README.md            # 本文件
```

## 📦 部署到 GitHub Pages

1. 创建 GitHub 仓库
2. 将所有文件推送到 `main` 分支
3. 仓库 Settings → Pages → 部署来源：`main` 分支，`/`（根目录）
4. 等待几分钟，你的域名就生效了：`https://你的用户名.github.io/仓库名/`

> **注意**：GitHub Pages 仅提供前端静态页面。自动拉取评论功能需要运行本地代理服务器（见上方「本地完整版」）。演示模式和手动粘贴模式无需后端。

## 📋 使用流程

1. **获取评论**：粘贴抖音链接自动拉取（需本地代理）或手动粘贴评论
2. **筛选条件**：设置关键词、点赞数、字数、日期、关注关系等
3. **加权抽奖**：选择权重策略 → 选择中奖人数 → 开始抽奖
4. **中奖结果**：动画展示 → 中奖卡片 → 导出功能
5. **历史记录**：每次抽奖自动保存，支持导出 CSV

## 🧩 系统要求

- **浏览器**：Chrome / Edge / Firefox / Safari（推荐 Chrome）
- **后端（可选）**：
  - Node.js 18+
  - Python 3 + pycookiecheat（Cookie 自动刷新）
  - Google Chrome（Cookie 提取 + 自动回复）

## 📝 License

MIT

---

Made with ❤️ for 抖音创作者
