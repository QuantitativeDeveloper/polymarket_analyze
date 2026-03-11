import { Table, Tag } from "antd";
import { useI18n } from "../i18n";

interface Position {
  title: string;
  outcome: string;
  size: number;
  avgPrice: number;
  curPrice: number;
  currentValue: number;
  cashPnl: number;
  percentPnl: number;
  endDate: string;
  redeemable: boolean;
  eventSlug: string;
}

function formatUSD(v: number) {
  if (Math.abs(v) >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
  if (Math.abs(v) >= 1_000) return `$${(v / 1_000).toFixed(1)}K`;
  return `$${v.toFixed(2)}`;
}

export default function PositionDrawer({ positions }: { positions: Position[] }) {
  const { t } = useI18n();
  const active = positions.filter((p) => p.size > 0 && !p.redeemable);

  const columns = [
    {
      title: t.market,
      dataIndex: "title",
      ellipsis: true,
      width: 200,
      render: (v: string, r: Position) => (
        <a
          href={`https://polymarket.com/event/${r.eventSlug}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {v}
        </a>
      ),
    },
    {
      title: t.side,
      dataIndex: "outcome",
      width: 60,
      render: (v: string) => (
        <Tag color={v === "Yes" ? "green" : "red"}>{v}</Tag>
      ),
    },
    {
      title: t.size,
      dataIndex: "size",
      width: 80,
      render: (v: number) => v.toFixed(0),
    },
    {
      title: t.avg,
      dataIndex: "avgPrice",
      width: 70,
      render: (v: number) => `${(v * 100).toFixed(1)}%`,
    },
    {
      title: t.now,
      dataIndex: "curPrice",
      width: 70,
      render: (v: number) => `${(v * 100).toFixed(1)}%`,
    },
    {
      title: t.value,
      dataIndex: "currentValue",
      width: 90,
      render: (v: number) => formatUSD(v),
    },
    {
      title: t.pnl,
      dataIndex: "cashPnl",
      width: 90,
      sorter: (a: Position, b: Position) => a.cashPnl - b.cashPnl,
      render: (v: number, r: Position) => (
        <span style={{ color: v >= 0 ? "#52c41a" : "#ff4d4f" }}>
          {formatUSD(v)} ({r.percentPnl.toFixed(1)}%)
        </span>
      ),
    },
  ];

  return (
    <Table
      dataSource={active}
      columns={columns}
      rowKey="asset"
      pagination={false}
      size="small"
      locale={{ emptyText: t.noActivePositions }}
    />
  );
}
