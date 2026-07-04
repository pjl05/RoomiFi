import { Image, NavBar, Tag, Toast, Button, Space, Skeleton } from "antd-mobile";
import { useParams } from "react-router-dom";
import { useState } from "react";
import { useListing } from "@/hooks/useListings";
import { api } from "@/lib/api";
import { extractError } from "@/lib/api";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/auth";

export default function ListingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const listingId = Number(id);
  const { data, isLoading } = useListing(listingId);
  const user = useAuthStore((s) => s.user);
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);

  async function startChat() {
    if (!user) return nav("/login");
    try {
      setBusy(true);
      const res = await api.post("/api/v1/conversations", { listing_id: listingId });
      nav(`/chat/${res.data.id}`);
    } catch (err) {
      Toast.show({ icon: "fail", content: extractError(err) });
    } finally {
      setBusy(false);
    }
  }

  if (isLoading || !data) {
    return (
      <div>
        <NavBar onBack={() => nav(-1)}>房源详情</NavBar>
        <Skeleton style={{ padding: 16 }} />
      </div>
    );
  }

  return (
    <div>
      <NavBar onBack={() => nav(-1)}>房源详情</NavBar>
      <Image
        src={data.images?.[0] ?? undefined}
        width="100%"
        height={240}
        fit="cover"
        fallback={<div style={{ height: 240, background: "#eee" }} className="muted center">暂无图</div>}
      />
      <div style={{ padding: 16 }}>
        <h3 style={{ marginTop: 0 }}>{data.title}</h3>
        <div style={{ fontSize: 18, color: "#1677ff", fontWeight: 600, margin: "8px 0" }}>面议 ¥</div>
        <div className="tag-row" style={{ marginBottom: 12 }}>
          {data.house_type && <Tag color="primary">{data.house_type}</Tag>}
          {data.room_type && <Tag color="success">{data.room_type}</Tag>}
          {data.is_short_term && <Tag color="warning">可短租</Tag>}
          <Tag>最短 {data.min_rent_months} 个月</Tag>
          {data.is_rented && <Tag color="default">已出租</Tag>}
        </div>
        <div className="section-card">
          <div><strong>位置</strong></div>
          <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>
            {[data.city, data.district, data.address_detail].filter(Boolean).join(" ")}
          </div>
        </div>
        {data.description && (
          <div className="section-card">
            <div><strong>详细描述</strong></div>
            <div style={{ whiteSpace: "pre-wrap", marginTop: 6, fontSize: 14 }}>
              {data.description}
            </div>
          </div>
        )}
        {data.images && data.images.length > 1 && (
          <div className="section-card">
            <div><strong>更多图片</strong></div>
            <div style={{ marginTop: 8, display: "flex", gap: 6, overflowX: "auto" }}>
              {data.images.slice(1).map((url, idx) => (
                <img key={idx} src={url} width={140} height={100} style={{ borderRadius: 6, objectFit: "cover" }} />
              ))}
            </div>
          </div>
        )}
        <div className="section-card">
          <Space block style={{ "--gap": "12px" } as React.CSSProperties}>
            <Button
              block
              color="primary"
              loading={busy}
              disabled={data.is_rented || data.user_id === user?.id}
              onClick={startChat}
            >
              {data.is_rented
                ? "已出租"
                : data.user_id === user?.id
                ? "这是您发布的房源"
                : "联系房东 / 看房"}
            </Button>
          </Space>
        </div>
      </div>
    </div>
  );
}
