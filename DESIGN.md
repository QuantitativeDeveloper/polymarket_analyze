# Polymarket 交易员观测平台 - 设计文档

**版本**: 1.1
**日期**: 2026-03-06
**变更**: 修正 leaderboard API 路径及参数（经实际验证）

---

## 一、项目目标

构建一个 Web 观测平台，实现：

1. 查看 Polymarket 盈利排行榜（今日 / 每周 / 每月 前 50 名，受 API 限制）
2. 展示每位交易员的当前持仓数据
3. 汇总分析：对多个交易员持有相同市场、相同预测方向的信息进行聚合排序

---

## 二、数据来源与 API

### 2.1 Polymarket 官方 API

| API 类型 | Base URL | 用途 |
|---|---|---|
| Data API | `https://data-api.polymarket.com` | 排行榜、持仓、交易历史 |
| Gamma API | `https://gamma-api.polymarket.com` | 市场元数据 |
| CLOB API | `https://clob.polymarket.com` | 实时订单簿、价格 |

### 2.2 核心 Endpoint

#### 排行榜接口（已实际验证）
```
GET https://data-api.polymarket.com/v1/leaderboard
```

| 参数 | 类型 | 可选值 | 说明 |
|---|---|---|---|
| `timePeriod` | string | `DAY` / `WEEK` / `MONTH` / `ALL` | 时间窗口（注意大写） |
| `orderBy` | string | `PNL` / `VOL` | 排序依据 |
| `limit` | int | 1–50 | 返回数量，**最大值为 50**（不是 100） |
| `category` | string | `OVERALL` / `POLITICS` / `SPORTS` / `CRYPTO` 等 | 市场分类过滤（可选） |

**注意**：原文档中提到的 `/leaderboard`（无版本号）路径返回 404，正确路径为 `/v1/leaderboard`。

响应字段：`rank`, `proxyWallet`, `userName`, `vol`, `pnl`, `profileImage`, `xUsername`, `verifiedBadge`

示例请求：
```bash
curl "https://data-api.polymarket.com/v1/leaderboard?timePeriod=WEEK&orderBy=PNL&limit=50"
```

#### 用户持仓接口
```
GET https://data-api.polymarket.com/positions?user={proxyWallet}
```

完整响应字段（已实测验证）：

| 字段 | 说明 |
|---|---|
| `asset` | Token ID（唯一标识某市场某方向） |
| `conditionId` | 市场条件 ID，**聚合 key 之一** |
| `size` | 持有 token 数量 |
| `avgPrice` | 平均买入价格 |
| `curPrice` | 当前市场价格（已结算市场为 0） |
| `currentValue` | 当前价值 (USDC) |
| `initialValue` | 初始投入 (USDC) |
| `cashPnl` | 未实现盈亏 (USDC) |
| `percentPnl` | 未实现盈亏百分比 |
| `totalBought` | 总买入量（token 数） |
| `realizedPnl` | 已实现盈亏 |
| `percentRealizedPnl` | 已实现盈亏百分比 |
| `redeemable` | 是否可赎回（市场已结算） |
| `mergeable` | 是否可合并 |
| `title` | 市场标题 |
| `slug` | 市场 slug |
| `icon` | 市场图标 URL |
| `eventId` | 事件 ID |
| `eventSlug` | 事件 slug |
| `outcome` | 预测方向（"Yes" / "No"），**聚合 key 之二** |
| `outcomeIndex` | 方向索引（0=Yes, 1=No） |
| `oppositeOutcome` | 对立方向 |
| `oppositeAsset` | 对立方向的 Token ID |
| `endDate` | 市场到期日 |
| `negativeRisk` | 是否为负风险市场 |

#### 市场元数据接口
```
GET https://gamma-api.polymarket.com/markets?limit=100&offset=0
GET https://gamma-api.polymarket.com/events
```

---

## 三、系统架构

```
+------------------+        +-------------------+        +------------------+
|   前端 (SPA)     |  HTTP  |  后端 API Server  |  内部  |   任务调度器     |
|  React + Vite    | <----> |  Python FastAPI   | <----> |  APScheduler     |
+------------------+        +-------------------+        +------------------+
                                    |                            |
                                    v                            v
                             +-------------+          +--------------------+
                             |  SQLite DB  |          |  Polymarket APIs   |
                             |  (缓存层)   |          |  (外部数据源)      |
                             +-------------+          +--------------------+
```

### 组件说明

- **前端**: React + Vite + TailwindCSS，单页应用，直接调用本地后端
- **后端**: Python FastAPI，提供 REST API，负责数据聚合计算
- **数据库**: SQLite（轻量）存储缓存快照，避免重复请求
- **任务调度器**: APScheduler 定时拉取排行榜和持仓数据

---

## 四、功能模块设计

### 4.1 排行榜模块

**功能**：展示今日 / 每周 / 每月 盈利前 50 名交易员（受 API limit 上限限制）

**数据流**：
```
定时任务 --> 调用 /v1/leaderboard (timePeriod=DAY/WEEK/MONTH) --> 存入 DB --> 前端轮询后端接口展示
```

**展示字段**：排名、用户名、头像、Twitter、总盈亏 (PnL)、交易量

**刷新频率**：每 15 分钟全量刷新一次（可配置）

---

### 4.2 交易员持仓模块

**功能**：点击某交易员，展示其所有当前持仓

**数据流**：
```
前端请求 --> 后端检查 DB 缓存 (5分钟内有效) --> 若过期则调用 positions API --> 返回前端
```

**展示字段**：市场名称、预测方向、持仓数量、买入价、当前价、当前价值、盈亏

---

### 4.3 聚合分析模块（核心功能）

**功能**：汇总排行榜内多名交易员对同一市场同一方向的持仓，按"持仓人数"降序排列

**聚合逻辑**：

```
输入：N 名交易员的持仓列表
处理：
  按 (conditionId, outcome) 分组
  统计：
    - holder_count：持仓人数
    - total_size：总持仓量
    - total_current_value：总当前价值 (USDC)
    - avg_cur_price：加权平均当前价格
    - avg_pnl_pct：平均盈亏百分比
    - traders：持仓交易员列表（含各自 size、pnl）
输出：按 holder_count DESC 排序的聚合列表
```

**展示字段**：

| 字段 | 说明 |
|---|---|
| 市场标题 | 预测市场名称 |
| 预测方向 | Yes / No |
| 当前概率 | curPrice（市场共识价格） |
| 持仓人数 | 排行榜内持有该仓位的交易员数量 |
| 总持仓量 | 所有人持有的 token 总数 |
| 总当前价值 | 合计 USDC 价值 |
| 平均盈亏% | 平均未实现收益率 |
| 持仓交易员 | 列表展开显示各人仓位 |

---

## 五、数据库设计

### 表结构

```sql
-- 排行榜快照
CREATE TABLE leaderboard_snapshot (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    window TEXT NOT NULL,           -- '1d', '7d', '30d'
    sort_by TEXT NOT NULL,          -- 'PROFIT', 'VOLUME'
    fetched_at TIMESTAMP NOT NULL,
    data JSON NOT NULL              -- 原始 API 响应
);

-- 交易员持仓缓存
CREATE TABLE position_cache (
    proxy_wallet TEXT NOT NULL,
    fetched_at TIMESTAMP NOT NULL,
    data JSON NOT NULL,
    PRIMARY KEY (proxy_wallet)
);

-- 聚合结果缓存
CREATE TABLE aggregation_cache (
    window TEXT NOT NULL,
    sort_by TEXT NOT NULL,
    computed_at TIMESTAMP NOT NULL,
    data JSON NOT NULL,
    PRIMARY KEY (window, sort_by)
);
```

---

## 六、后端接口设计

```
GET /api/leaderboard?timePeriod={DAY|WEEK|MONTH}&orderBy={PNL|VOL}
  --> 返回排行榜，含 pnl、vol、用户信息（最多 50 条）

GET /api/trader/{proxyWallet}/positions
  --> 返回单个交易员持仓列表

GET /api/aggregation?timePeriod={DAY|WEEK|MONTH}&orderBy=PNL&minHolders=2
  --> 返回聚合后的多人共同持仓分析
  --> minHolders：最少持有人数过滤（默认2）

GET /api/status
  --> 返回数据最后更新时间、缓存状态
```

---

## 七、前端页面设计

### 页面结构

```
App
├── Header（标题 + 刷新时间 + 手动刷新按钮）
├── TabBar（今日 / 每周 / 每月）
│
├── [Tab: 排行榜]
│   └── LeaderboardTable（排名 | 头像 | 用户名 | PnL | 交易量 | 操作）
│       └── 点击行 --> 弹出 TraderPositionDrawer
│
├── [Tab: 聚合分析]
│   ├── FilterBar（最少持仓人数 slider、方向过滤）
│   └── AggregationTable（市场 | 方向 | 概率 | 持仓人数 | 总价值 | 平均盈亏%）
│       └── 展开行 --> 显示各交易员明细
│
└── TraderPositionDrawer（侧边栏）
    └── PositionList（市场 | 方向 | 持仓 | 买入价 | 当前价 | 盈亏）
```

---

## 八、关键问题与风险

### 问题 1：API 请求量（速率限制）

**描述**：排行榜最多返回 50 名交易员，需为每人调用一次 positions API，共 50 次请求。Polymarket 公开接口限制约 60 次/分钟，理论上不超限，但需做防护。

**解决方案**：
- 控制并发数（最多 5 个并发请求）
- 5 分钟缓存，避免重复请求
- 分批次后台拉取（非阻塞）
- 若遇 429 响应，指数退避重试

---

### 问题 2：持仓数据与排行榜时间窗口不一致

**描述**：leaderboard 返回的是某时间段的 PnL，但 positions API 返回的是**当前持仓**（非历史），无法精确还原某时间段的持仓组合。

**解决方案**：
- 明确标注数据含义：排行榜 PnL 为历史统计，持仓为当前实时快照
- 聚合分析基于"当前持仓"，不做历史还原
- 在 UI 中清晰展示时间戳和数据口径说明

---

### 问题 3：相同市场的 Token ID 匹配

**描述**：同一市场的 Yes/No 对应不同的 `asset`（token ID），需通过 `conditionId` + `outcome` 来做分组，而不能直接用 `asset`。

**解决方案**：
- 聚合时以 `(conditionId, outcome)` 为 key
- 从 positions 响应中直接读取 `title`、`outcome` 字段（API 已包含）

---

### 问题 4：用户隐私与地址匿名

**描述**：部分交易员没有用户名（只有 proxyWallet 地址），且有些账户可能是合约/机器人。

**解决方案**：
- 无用户名时展示钱包地址缩写（前6+后4位）
- 不做机器人过滤（保持数据原始性），可在 UI 添加标注

---

### 问题 5：Polymarket API 稳定性

**描述**：data-api.polymarket.com 部分接口为非官方/未正式文档，可能存在字段变更或下线风险。

**解决方案**：
- 对 API 响应做 schema 校验（pydantic）
- 保存原始响应 JSON 入库，便于重新解析
- 添加 API 健康检查接口

---

### 问题 6：数据一致性（并发拉取）

**描述**：100 个交易员的持仓是分批拉取的，拉取过程中市场价格可能变动，导致各交易员数据的时间点不一致。

**解决方案**：
- 每次聚合分析时使用同一批次的 `fetched_at` 时间窗口内的数据
- 在聚合结果中标注最早和最晚的数据拉取时间

---

## 九、技术选型

| 层 | 技术 | 理由 |
|---|---|---|
| 后端框架 | Python FastAPI | 异步支持好，与 httpx 配合做并发请求 |
| HTTP 客户端 | httpx (async) | 支持 asyncio，便于并发控制 |
| 数据库 | SQLite + aiosqlite | 轻量，无需额外服务，够用 |
| 任务调度 | APScheduler | 简单，内嵌到 FastAPI 进程 |
| 前端框架 | React + Vite | 生态成熟，组件化 |
| UI 组件库 | Ant Design | 表格、侧边栏等开箱即用 |
| 样式 | TailwindCSS | 快速定制 |
| 包管理 | uv (Python) / pnpm (Node) | 快速 |

---

## 十、目录结构

```
polymarket_analyze/
├── DESIGN.md                    # 本设计文档
├── backend/
│   ├── main.py                  # FastAPI 入口
│   ├── config.py                # 配置（刷新间隔、缓存 TTL 等）
│   ├── database.py              # SQLite 操作
│   ├── scheduler.py             # 定时任务
│   ├── api/
│   │   ├── leaderboard.py       # 排行榜接口
│   │   ├── positions.py         # 持仓接口
│   │   └── aggregation.py       # 聚合分析接口
│   ├── services/
│   │   ├── polymarket_client.py # Polymarket API 封装
│   │   ├── position_fetcher.py  # 批量拉取持仓（含并发控制）
│   │   └── aggregator.py        # 聚合计算逻辑
│   └── models/
│       └── schemas.py           # Pydantic 数据模型
├── frontend/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── pages/
│   │   │   ├── Leaderboard.tsx
│   │   │   └── Aggregation.tsx
│   │   ├── components/
│   │   │   ├── LeaderboardTable.tsx
│   │   │   ├── PositionDrawer.tsx
│   │   │   └── AggregationTable.tsx
│   │   └── api/
│   │       └── client.ts        # 后端 API 调用
│   ├── package.json
│   └── vite.config.ts
└── README.md
```

---

## 十一、实现步骤（开发顺序）

### 阶段一：后端核心（约 2-3 天）

1. 初始化 FastAPI 项目，配置 SQLite
2. 实现 `polymarket_client.py`：封装 leaderboard 和 positions API 调用
3. 实现 `position_fetcher.py`：带并发控制（semaphore）的批量拉取
4. 实现 `aggregator.py`：按 `(conditionId, outcome)` 聚合逻辑
5. 实现三个 API 路由：leaderboard / positions / aggregation
6. 添加 APScheduler 定时任务（每 15 分钟刷新排行榜，触发持仓批量拉取）

### 阶段二：前端核心（约 2-3 天）

1. 初始化 React + Vite + Ant Design 项目
2. 实现排行榜页面（Tab 切换 + 表格）
3. 实现持仓侧边栏（点击交易员展示持仓）
4. 实现聚合分析页面（汇总表格 + 展开明细）
5. 添加加载状态、错误处理、数据时间戳展示

### 阶段三：完善（约 1 天）

1. 添加手动刷新功能
2. 添加最少持仓人数过滤
3. 优化移动端适配
4. 编写 README（启动说明）

---

## 十二、注意事项

- Polymarket API 无需鉴权（公开接口），但需遵守使用条款
- 数据仅作观察分析用途，不构成投资建议
- 需在 UI 中明确标注数据来源和更新时间，避免用户误读

---

*本文档基于 Polymarket 官方 API 文档及社区资料整理，API 接口以官方最新文档为准。*
