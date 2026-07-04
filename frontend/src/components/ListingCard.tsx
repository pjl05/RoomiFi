import { Image, Tag, Card } from "antd-mobile";
import { useNavigate } from "react-router-dom";
import type { Listing } from "@/lib/types";

interface Props {
  item: Listing;
}

export default function ListingCard({ item }: Props) {
  const nav = useNavigate();
  const cover = item.images && item.images.length > 0 ? item.images[0] : undefined;

  return (
    <Card
      onClick={() => nav(`/listing/${item.id}`)}
      style={{ marginBottom: 12, borderRadius: 12, overflow: "hidden" }}
    >
      <div style={{ display: "flex", gap: 12 }}>
        <div style={{ width: 110, height: 110, flexShrink: 0, borderRadius: 8, overflow: "hidden", background: "#eee" }}>
          {cover ? (
            <Image src={cover} width={110} height={110} fit="cover" />
          ) : (
            <div style={{ width: 110, height: 110, display: "flex", alignItems: "center", justifyContent: "center" }} className="muted">
              暂无图
            </div>
          )}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {item.title}
          </div>
          <div style={{ fontSize: 12, color: "#666", marginBottom: 4 }}>
            {[item.house_type, item.room_type, item.city, item.district].filter(Boolean).join(" · ")}
          </div>
          <div style={{ fontSize: 13, color: "#1677ff", marginBottom: 4 }}>面议 ¥</div>
          <div className="tag-row">
            {item.is_short_term && <Tag color="primary">短租</Tag>}
            {item.min_rent_months && (
              <Tag color="warning" style={{ "--background-color": "#fffbe6" } as React.CSSProperties}>
                最短 {item.min_rent_months} 个月
              </Tag>
            )}
            {item.is_rented && <Tag color="default">已出租</Tag>}
            {item.distance_m != null && (
              <Tag color="default" style={{ marginLeft: "auto" }}>
                距您 {(item.distance_m / 1000).toFixed(1)} km
              </Tag>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
