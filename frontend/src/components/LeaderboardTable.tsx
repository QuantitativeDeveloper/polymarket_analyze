import { Table, Tag, Avatar, Tooltip, Drawer, Spin, Button } from "antd";
import { useState } from "react";
import { LinkOutlined } from "@ant-design/icons";
import { fetchPositions } from "../api/client";
import PositionDrawer from "./PositionDrawer";
import { useI18n } from "../i18n";

interface LeaderboardEntry {
  rank: string;
  proxyWallet: string;
  userName: string;
  vol: number;
  pnl: number;
  profileImage: string;
  xUsername: string;
  verifiedBadge: boolean;
}

function shortAddr(addr: string) {
  if (!addr) return "";
  return addr.slice(0, 6) + "..." + addr.slice(-4);
}

function formatUSD(v: number) {
  if (Math.abs(v) >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
  if (Math.abs(v) >= 1_000) return `$${(v / 1_000).toFixed(1)}K`;
  return `$${v.toFixed(2)}`;
}

export default function LeaderboardTable({
  data,
  loading,
}: {
  data: LeaderboardEntry[];
  loading: boolean;
}) {
  const { t } = useI18n();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [, setSelectedWallet] = useState("");
  const [selectedName, setSelectedName] = useState("");
  const [positions, setPositions] = useState<any[]>([]);
  const [posLoading, setPosLoading] = useState(false);

  const openDrawer = async (wallet: string, name: string) => {
    setSelectedWallet(wallet);
    setSelectedName(name || shortAddr(wallet));
    setDrawerOpen(true);
    setPosLoading(true);
    try {
      const res = await fetchPositions(wallet);
      setPositions(res.data || []);
    } finally {
      setPosLoading(false);
    }
  };

  const columns = [
    {
      title: t.rank,
      dataIndex: "rank",
      width: 50,
      render: (v: string) => <b>{v}</b>,
    },
    {
      title: t.trader,
      dataIndex: "userName",
      render: (_: any, r: LeaderboardEntry) => (
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Avatar src={r.profileImage} size="small">
            {(r.userName || "?")[0]}
          </Avatar>
          <a onClick={() => openDrawer(r.proxyWallet, r.userName)} style={{ cursor: "pointer" }}>
            {r.userName || shortAddr(r.proxyWallet)}
          </a>
          {r.verifiedBadge && <Tag color="blue">V</Tag>}
          {r.xUsername && (
            <Tooltip title={`@${r.xUsername}`}>
              <Tag color="default">X</Tag>
            </Tooltip>
          )}
        </div>
      ),
    },
    {
      title: t.pnl,
      dataIndex: "pnl",
      width: 140,
      sorter: (a: LeaderboardEntry, b: LeaderboardEntry) => a.pnl - b.pnl,
      render: (v: number) => (
        <span style={{ color: v >= 0 ? "#52c41a" : "#ff4d4f", fontWeight: 600 }}>
          {v >= 0 ? "+" : ""}
          {formatUSD(v)}
        </span>
      ),
    },
    {
      title: t.volume,
      dataIndex: "vol",
      width: 140,
      sorter: (a: LeaderboardEntry, b: LeaderboardEntry) => a.vol - b.vol,
      render: (v: number) => formatUSD(v),
    },
    {
      title: t.action,
      width: 80,
      render: (_: any, r: LeaderboardEntry) => (
        <a
          href={`https://polymarket.com/profile/${r.proxyWallet}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Button type="link" size="small" icon={<LinkOutlined />}>
            {t.viewProfile}
          </Button>
        </a>
      ),
    },
  ];

  return (
    <>
      <Table
        dataSource={data}
        columns={columns}
        loading={loading}
        rowKey="proxyWallet"
        pagination={{ pageSize: 50, showSizeChanger: false }}
        size="small"
      />
      <Drawer
        title={`${t.positions} - ${selectedName}`}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width={720}
      >
        {posLoading ? (
          <Spin />
        ) : (
          <PositionDrawer positions={positions} />
        )}
      </Drawer>
    </>
  );
}
