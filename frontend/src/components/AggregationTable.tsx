import { Table, Tag, Slider, Space, Typography } from "antd";
import { useState } from "react";
import { useI18n } from "../i18n";

const { Text } = Typography;

interface TraderDetail {
  proxyWallet: string;
  userName: string;
  rank: string;
  pnl: number;
  size: number;
  currentValue: number;
  cashPnl: number;
  percentPnl: number;
  avgPrice: number;
}

interface AggRow {
  conditionId: string;
  title: string;
  outcome: string;
  curPrice: number;
  icon: string;
  eventSlug: string;
  holderCount: number;
  totalSize: number;
  totalCurrentValue: number;
  avgPnlPercent: number;
  traders: TraderDetail[];
}

function formatUSD(v: number) {
  if (Math.abs(v) >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
  if (Math.abs(v) >= 1_000) return `$${(v / 1_000).toFixed(1)}K`;
  return `$${v.toFixed(2)}`;
}

function shortAddr(addr: string) {
  if (!addr) return "";
  return addr.slice(0, 6) + "..." + addr.slice(-4);
}

export default function AggregationTable({
  data,
  loading,
}: {
  data: AggRow[];
  loading: boolean;
}) {
  const { t } = useI18n();
  const [minHolders, setMinHolders] = useState(2);

  const filtered = data.filter((r) => r.holderCount >= minHolders);

  const expandedRowRender = (record: AggRow) => {
    const cols = [
      {
        title: t.trader,
        dataIndex: "userName",
        render: (v: string, r: TraderDetail) => (
          <a
            href={`https://polymarket.com/profile/${r.proxyWallet}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {v || shortAddr(r.proxyWallet)}
          </a>
        ),
      },
      { title: t.rank, dataIndex: "rank", width: 60 },
      {
        title: t.traderPnl,
        dataIndex: "pnl",
        width: 120,
        render: (v: number) => (
          <span style={{ color: v >= 0 ? "#52c41a" : "#ff4d4f" }}>
            {formatUSD(v)}
          </span>
        ),
      },
      {
        title: t.positionSize,
        dataIndex: "size",
        width: 100,
        render: (v: number) => v.toFixed(0),
      },
      {
        title: t.value,
        dataIndex: "currentValue",
        width: 100,
        render: (v: number) => formatUSD(v),
      },
      {
        title: t.posPnl,
        dataIndex: "percentPnl",
        width: 90,
        render: (v: number) => (
          <span style={{ color: v >= 0 ? "#52c41a" : "#ff4d4f" }}>
            {v.toFixed(1)}%
          </span>
        ),
      },
    ];
    return (
      <Table
        dataSource={record.traders}
        columns={cols}
        rowKey="proxyWallet"
        pagination={false}
        size="small"
      />
    );
  };

  const columns = [
    {
      title: t.market,
      dataIndex: "title",
      ellipsis: true,
      render: (_: string, r: AggRow) => (
        <a
          href={`https://polymarket.com/event/${r.eventSlug}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {r.title}
        </a>
      ),
    },
    {
      title: t.side,
      dataIndex: "outcome",
      width: 70,
      render: (v: string) => <Tag color={v === "Yes" ? "green" : "red"}>{v}</Tag>,
    },
    {
      title: t.price,
      dataIndex: "curPrice",
      width: 80,
      render: (v: number) => `${(v * 100).toFixed(1)}%`,
    },
    {
      title: t.holders,
      dataIndex: "holderCount",
      width: 80,
      sorter: (a: AggRow, b: AggRow) => a.holderCount - b.holderCount,
      defaultSortOrder: "descend" as const,
      render: (v: number) => <b>{v}</b>,
    },
    {
      title: t.totalSize,
      dataIndex: "totalSize",
      width: 110,
      sorter: (a: AggRow, b: AggRow) => a.totalSize - b.totalSize,
      render: (v: number) => v.toFixed(0),
    },
    {
      title: t.totalValue,
      dataIndex: "totalCurrentValue",
      width: 120,
      sorter: (a: AggRow, b: AggRow) => a.totalCurrentValue - b.totalCurrentValue,
      render: (v: number) => formatUSD(v),
    },
    {
      title: t.avgPnl,
      dataIndex: "avgPnlPercent",
      width: 100,
      sorter: (a: AggRow, b: AggRow) => a.avgPnlPercent - b.avgPnlPercent,
      render: (v: number) => (
        <span style={{ color: v >= 0 ? "#52c41a" : "#ff4d4f" }}>
          {v.toFixed(1)}%
        </span>
      ),
    },
  ];

  return (
    <div>
      <Space style={{ marginBottom: 16 }} align="center">
        <Text>{t.minHolders}:</Text>
        <Slider
          min={2}
          max={20}
          value={minHolders}
          onChange={setMinHolders}
          style={{ width: 200 }}
        />
        <Tag>{minHolders}+</Tag>
        <Text type="secondary">{filtered.length} {t.groups}</Text>
      </Space>
      <Table
        dataSource={filtered}
        columns={columns}
        loading={loading}
        rowKey={(r) => r.conditionId + r.outcome}
        expandable={{ expandedRowRender }}
        pagination={{ pageSize: 50, showSizeChanger: false }}
        size="small"
      />
    </div>
  );
}
