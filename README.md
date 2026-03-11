# Polymarket Trader Observer

> 中文说明见下方 [Chinese version below](#polymarket-交易员观测台)

---

## Overview

**Polymarket Trader Observer** is a web tool for tracking and analyzing top traders on [Polymarket](https://polymarket.com), the world's largest prediction market. It shows profit leaderboards, individual positions, and aggregates consensus positions where multiple top traders bet in the same direction on the same market.

### Features

| Feature | Description |
|---|---|
| **Profit Leaderboard** | Top 50 traders by PnL for Today / This Week / This Month |
| **Position Viewer** | Click any trader to inspect their current active positions |
| **Consensus Analysis** | Aggregates positions shared by multiple top traders — surfaces where the "smart money" aligns |
| **Direct Links** | One-click links to trader profiles and market pages on Polymarket |
| **Language Toggle** | Switch between English and Chinese with one click |

### How Consensus Analysis Works

1. Fetch top 50 traders from each time window (Day/Week/Month)
2. Load each trader's current open positions
3. Group positions by `(market, outcome)` — e.g. "Will X happen? → Yes"
4. Rank groups by **number of top traders holding the same bet**
5. Filter out already-settled or expired markets

---

## Prerequisites

- Python 3.9+
- Node.js 18+ with pnpm

---

## Quick Start

### 1. Backend

```bash
cd backend

# Create virtual environment (first time only)
python3 -m venv venv

# Activate
source venv/bin/activate          # macOS / Linux
# venv\Scripts\activate           # Windows

# Install dependencies (first time only)
pip install -r requirements.txt

# Start server
python3 -m uvicorn main:app --host 0.0.0.0 --port 8899
```

On startup the backend automatically:
- Fetches the Day / Week / Month leaderboards from Polymarket
- Loads positions for all 50 traders in each leaderboard
- Schedules a refresh every **15 minutes**

### 2. Frontend

```bash
cd frontend

# Install dependencies (first time only)
pnpm install

# Start dev server
pnpm dev
```

Open **http://localhost:5173** in your browser.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python · FastAPI · httpx · APScheduler |
| Database | SQLite (cache layer) |
| Frontend | React · TypeScript · Vite · Ant Design |
| Data Source | Polymarket Data API (public, no auth required) |

---

## API Reference

```
GET  /api/leaderboard?timePeriod=DAY|WEEK|MONTH&orderBy=PNL|VOL
GET  /api/trader/{wallet}/positions
GET  /api/aggregation?timePeriod=DAY&orderBy=PNL&minHolders=2
GET  /api/status
POST /api/refresh
```

---

## Disclaimer

Data is for observation and research purposes only. This tool does not constitute financial or investment advice. All market data is sourced from Polymarket's public API.

---
---

# Polymarket 交易员观测台

> English version above · [↑ Back to top](#polymarket-trader-observer)

---

## 项目简介

**Polymarket 交易员观测台** 是一个用于追踪和分析 [Polymarket](https://polymarket.com)（全球最大预测市场平台）顶级交易员的 Web 工具。它展示盈利排行榜、个人持仓详情，并对多名顶级交易员同方向持仓的市场进行聚合分析，帮助发现"聪明钱"的共识所在。

### 功能特性

| 功能 | 说明 |
|---|---|
| **盈利排行榜** | 今日 / 本周 / 本月 盈利前 50 名交易员 |
| **持仓查看** | 点击任意交易员，查看其当前活跃持仓 |
| **共识持仓分析** | 汇总多名顶级交易员在同一市场同一方向的持仓，发现"聪明钱"共识 |
| **一键跳转** | 直接跳转到交易员的 Polymarket 主页或对应市场详情页 |
| **中英文切换** | 支持中文 / 英文界面一键切换 |

### 共识分析原理

1. 从每个时间窗口（今日/本周/本月）获取前 50 名盈利交易员
2. 加载每位交易员的当前活跃持仓
3. 按 `(市场, 预测方向)` 分组，例如"X 事件会发生吗？→ Yes"
4. 按**持有相同持仓的交易员人数**降序排列
5. 自动过滤已结算或已到期的市场（`redeemable=true` 或价格归零）

---

## 环境要求

- Python 3.9+
- Node.js 18+ 及 pnpm

---

## 快速启动

### 第一步：启动后端

```bash
cd backend

# 创建虚拟环境（仅首次需要）
python3 -m venv venv

# 激活虚拟环境
source venv/bin/activate          # macOS / Linux
# venv\Scripts\activate           # Windows

# 安装依赖（仅首次需要）
pip install -r requirements.txt

# 启动服务
python3 -m uvicorn main:app --host 0.0.0.0 --port 8899
```

后端启动后会自动执行：
- 拉取 Polymarket 今日 / 本周 / 本月 排行榜数据
- 加载所有上榜交易员的当前持仓
- 每 **15 分钟** 自动刷新一次（也可在页面手动触发）

### 第二步：启动前端

```bash
cd frontend

# 安装依赖（仅首次需要）
pnpm install

# 启动开发服务器
pnpm dev
```

用浏览器打开 **http://localhost:5173** 即可使用。

---

## 技术栈

| 层级 | 技术 |
|---|---|
| 后端框架 | Python · FastAPI · httpx · APScheduler |
| 数据存储 | SQLite（缓存层，避免频繁请求） |
| 前端框架 | React · TypeScript · Vite · Ant Design |
| 数据来源 | Polymarket Data API（公开接口，无需鉴权） |

---

## 后端接口

```
GET  /api/leaderboard?timePeriod=DAY|WEEK|MONTH&orderBy=PNL|VOL
GET  /api/trader/{wallet}/positions
GET  /api/aggregation?timePeriod=DAY&orderBy=PNL&minHolders=2
GET  /api/status
POST /api/refresh
```

---

## 免责声明

本工具数据仅供观察和研究使用，不构成任何投资建议。所有市场数据来源于 Polymarket 公开 API。