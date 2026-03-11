import { useState, useEffect, useCallback } from "react";
import { Tabs, Button, Typography, Space, message } from "antd";
import { ReloadOutlined, TranslationOutlined } from "@ant-design/icons";
import LeaderboardTable from "./components/LeaderboardTable";
import AggregationTable from "./components/AggregationTable";
import { fetchLeaderboard, fetchAggregation, triggerRefresh } from "./api/client";
import { useI18n } from "./i18n";

const { Title, Text } = Typography;

type TimePeriod = "DAY" | "WEEK" | "MONTH";

export default function App() {
  const { lang, t, setLang } = useI18n();
  const [period, setPeriod] = useState<TimePeriod>("DAY");
  const [tab, setTab] = useState("leaderboard");

  const [lbData, setLbData] = useState<any[]>([]);
  const [lbLoading, setLbLoading] = useState(false);
  const [lbTime, setLbTime] = useState<number | null>(null);

  const [aggData, setAggData] = useState<any[]>([]);
  const [aggLoading, setAggLoading] = useState(false);
  const [aggTraderCount, setAggTraderCount] = useState(0);

  const loadLeaderboard = useCallback(async () => {
    setLbLoading(true);
    try {
      const res = await fetchLeaderboard(period, "PNL");
      setLbData(res.data || []);
      setLbTime(res.fetchedAt);
    } catch {
      message.error(t.loadFailed);
    } finally {
      setLbLoading(false);
    }
  }, [period, t]);

  const loadAggregation = useCallback(async () => {
    setAggLoading(true);
    try {
      const res = await fetchAggregation(period, "PNL", 2);
      setAggData(res.data || []);
      setAggTraderCount(res.traderCount || 0);
    } catch {
      message.error(t.loadFailed);
    } finally {
      setAggLoading(false);
    }
  }, [period, t]);

  useEffect(() => {
    if (tab === "leaderboard") loadLeaderboard();
    else loadAggregation();
  }, [period, tab, loadLeaderboard, loadAggregation]);

  const handleRefresh = async () => {
    await triggerRefresh();
    message.success(t.refreshTriggered);
    setTimeout(() => {
      if (tab === "leaderboard") loadLeaderboard();
      else loadAggregation();
    }, 3000);
  };

  const formatTime = (ts: number | null) => {
    if (!ts) return "N/A";
    return new Date(ts * 1000).toLocaleTimeString();
  };

  const periodLabels: Record<TimePeriod, string> = {
    DAY: t.today,
    WEEK: t.thisWeek,
    MONTH: t.thisMonth,
  };

  return (
    <div style={{ maxWidth: 1200, margin: "0 auto", padding: "24px 16px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <Title level={3} style={{ margin: 0 }}>
          {t.title}
        </Title>
        <Space>
          <Button
            icon={<TranslationOutlined />}
            size="small"
            onClick={() => setLang(lang === "en" ? "zh" : "en")}
          >
            {lang === "en" ? "中文" : "EN"}
          </Button>
          <Text type="secondary">{t.updated}: {formatTime(lbTime)}</Text>
          <Button icon={<ReloadOutlined />} onClick={handleRefresh} size="small">
            {t.refresh}
          </Button>
        </Space>
      </div>

      <Tabs
        activeKey={period}
        onChange={(k) => setPeriod(k as TimePeriod)}
        items={Object.entries(periodLabels).map(([k, v]) => ({
          key: k,
          label: v,
        }))}
        style={{ marginBottom: 0 }}
      />

      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={[
          {
            key: "leaderboard",
            label: `${t.leaderboard} (${lbData.length})`,
            children: <LeaderboardTable data={lbData} loading={lbLoading} />,
          },
          {
            key: "aggregation",
            label: `${t.consensusPositions} (${aggData.length})`,
            children: (
              <>
                <Text type="secondary" style={{ display: "block", marginBottom: 12 }}>
                  {t.consensusDesc}
                  {t.basedOn.replace("{count}", String(aggTraderCount))}
                </Text>
                <AggregationTable data={aggData} loading={aggLoading} />
              </>
            ),
          },
        ]}
      />
    </div>
  );
}
