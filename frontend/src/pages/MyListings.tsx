import { NavBar, Card, Tag, Button, Dialog, Empty, Toast } from "antd-mobile";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  useMyListings,
  useToggleListingStatus,
  useDeleteListing,
} from "@/hooks/useListings";

export default function MyListingsPage() {
  const nav = useNavigate();
  const { data, isLoading } = useMyListings();
  const toggle = useToggleListingStatus();
  const remove = useDeleteListing();
  const [busyId, setBusyId] = useState<number | null>(null);

  async function onToggle(id: number, is_rented: boolean) {
    try {
      setBusyId(id);
      await toggle.mutateAsync({ id, is_rented });
    } finally {
      setBusyId(null);
    }
  }

  function onDelete(id: number) {
    Dialog.confirm({
      title: "确认删除此房源?",
      content: "删除后将无法恢复",
      onConfirm: async () => {
        try {
          await remove.mutateAsync(id);
          Toast.show({ icon: "success", content: "已删除" });
        } catch {
          Toast.show({ icon: "fail", content: "删除失败" });
        }
      },
    });
  }

  return (
    <div>
      <NavBar onBack={() => nav(-1)} right={<a onClick={() => nav("/publish")}>+ 发布</a>}>
        我发布的房源
      </NavBar>
      {isLoading && <div style={{ padding: 24, textAlign: "center" }}>加载中…</div>}
      {!isLoading && (!data || data.items.length === 0) && (
        <Empty description="还没发布过房源，去首页发一个吧" />
      )}
      <div style={{ padding: 12 }}>
        {data?.items.map((it) => (
          <Card
            key={it.id}
            style={{ marginBottom: 12, borderRadius: 12 }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 15,
                    fontWeight: 600,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {it.title}
                </div>
                <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                  {[it.city, it.district, it.house_type, it.room_type].filter(Boolean).join(" · ")}
                </div>
                <div className="tag-row" style={{ marginTop: 6 }}>
                  {it.is_rented ? (
                    <Tag color="default">已出租</Tag>
                  ) : (
                    <Tag color="success">出租中</Tag>
                  )}
                  <Tag color="primary">面议 ¥</Tag>
                </div>
              </div>
              <div style={{ width: 80, height: 80, background: "#f0f0f0", borderRadius: 6, overflow: "hidden" }}>
                {it.images && it.images[0] && (
                  <img src={it.images[0]} width={80} height={80} style={{ objectFit: "cover" }} />
                )}
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <Button
                block
                size="small"
                loading={busyId === it.id}
                onClick={() => onToggle(it.id, !it.is_rented)}
              >
                {it.is_rented ? "标为出租中" : "标为已出租"}
              </Button>
              <Button block size="small" color="danger" onClick={() => onDelete(it.id)}>
                删除
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
