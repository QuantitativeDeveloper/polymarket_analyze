import { createContext, useContext, useState, ReactNode } from "react";

const en = {
  title: "Polymarket Trader Observer",
  updated: "Updated",
  refresh: "Refresh",
  refreshTriggered: "Refresh triggered, data will update shortly",
  loadFailed: "Failed to load data",

  today: "Today",
  thisWeek: "This Week",
  thisMonth: "This Month",

  leaderboard: "Leaderboard",
  consensusPositions: "Consensus Positions",
  consensusDesc: "Positions held by multiple top traders in the same direction.",
  basedOn: "Based on {count} traders with cached positions.",

  rank: "#",
  trader: "Trader",
  pnl: "PnL",
  volume: "Volume",
  positions: "Positions",

  market: "Market",
  side: "Side",
  size: "Size",
  avg: "Avg",
  now: "Now",
  value: "Value",
  noActivePositions: "No active positions",

  price: "Price",
  holders: "Holders",
  totalSize: "Total Size",
  totalValue: "Total Value",
  avgPnl: "Avg PnL%",
  minHolders: "Min holders",
  groups: "groups",

  traderPnl: "Trader PnL",
  positionSize: "Position Size",
  posPnl: "Pos PnL%",
  viewProfile: "Profile",
  viewMarket: "Market",
  action: "Action",
};

const zh: typeof en = {
  title: "Polymarket 交易员观测台",
  updated: "更新时间",
  refresh: "刷新",
  refreshTriggered: "已触发刷新，数据稍后更新",
  loadFailed: "加载数据失败",

  today: "今日",
  thisWeek: "本周",
  thisMonth: "本月",

  leaderboard: "盈利排行榜",
  consensusPositions: "共识持仓分析",
  consensusDesc: "多名顶级交易员在同一市场、同一方向上的持仓汇总。",
  basedOn: "基于 {count} 名已缓存持仓的交易员。",

  rank: "#",
  trader: "交易员",
  pnl: "盈亏",
  volume: "交易量",
  positions: "持仓",

  market: "市场",
  side: "方向",
  size: "数量",
  avg: "均价",
  now: "现价",
  value: "价值",
  noActivePositions: "暂无活跃持仓",

  price: "价格",
  holders: "持仓人数",
  totalSize: "总数量",
  totalValue: "总价值",
  avgPnl: "平均盈亏%",
  minHolders: "最少持仓人数",
  groups: "组",

  traderPnl: "交易员盈亏",
  positionSize: "持仓数量",
  posPnl: "持仓盈亏%",
  viewProfile: "主页",
  viewMarket: "市场",
  action: "操作",
};

export type Lang = "en" | "zh";
export type Locale = typeof en;

const locales: Record<Lang, Locale> = { en, zh };

interface I18nContextType {
  lang: Lang;
  t: Locale;
  setLang: (lang: Lang) => void;
}

const I18nContext = createContext<I18nContextType>({
  lang: "en",
  t: en,
  setLang: () => {},
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => {
    const saved = localStorage.getItem("lang");
    return (saved === "zh" || saved === "en") ? saved : "en";
  });

  const handleSetLang = (l: Lang) => {
    setLang(l);
    localStorage.setItem("lang", l);
  };

  return (
    <I18nContext.Provider value={{ lang, t: locales[lang], setLang: handleSetLang }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
