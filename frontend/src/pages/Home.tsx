import { useState, useEffect } from "react";
import { NavBar, Button, Toast, List, Switch } from "antd-mobile";
import { useNavigate } from "react-router-dom";
import { useListings } from "@/hooks/useListings";
import { useLocationStore } from "@/stores/location";
import { useAuthStore } from "@/stores/auth";
import ListingCard from "@/components/ListingCard";

export default function HomePage() {
  const nav = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { lat, lng, set } = useLocationStore();
  const [shortTerm, setShortTerm] = useState(false);
  const [houseType, setHouseType] = useState<string | undefined>();

  useEffect(() => {
    if (lat == null || lng == null) {
      if (!("geolocation" in navigator)) {
        set(31.2304, 121.4737);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => set(pos.coords.latitude, pos.coords.longitude),
        () => set(31.2304, 121.4737),
        { timeout: 4000 },
      );
    }
  }, [lat, lng, set]);

  const { data, isLoading } = useListings({
    lat: lat ?? undefined,
    lng: lng ?? undefined,
    radius: 50_000,
    house_type: houseType,
    is_short_term: shortTerm || undefined,
    limit: 30,
  });

  return (
    <div>
      <NavBar back={null} right={!user ? <a onClick={() => nav("/login")}>登录</a> : null}>
        真实租房
      </NavBar>
      <div style={{ padding: "12px 16px" }}>
        <div style={{ fontSize: 14, marginBottom: 8 }}>
          📍{" "}
          <span className="muted">
            {lat && lng ? "按您当前位置 · 50km 内" : "默认上海 (请允许定位)"}
          </span>
        </div>
        <List
          mode="card"
          style={{ "--prefix-width": "auto", "--border-top": "none" } as React.CSSProperties}
        >
          <List.Item
            extra={
              <Switch
                checked={shortTerm}
                onChange={(v) => setShortTerm(v)}
                style={{ "--height": "20px", "--width": "36px" }}
              />
            }
          >
            支持 1 个月起短租
          </List.Item>
          <List.Item>
            <div className="tag-row">
              {["", "整租", "合租", "转租"].map((t) => (
                <Button
                  key={t || "all"}
                  size="mini"
                  color={houseType === t || (!houseType && !t) ? "primary" : "default"}
                  onClick={() => setHouseType(t || undefined)}
                >
                  {t || "全部"}
                </Button>
              ))}
            </div>
          </List.Item>
        </List>
      </div>
      {isLoading && <div style={{ padding: 24, textAlign: "center" }}>加载中…</div>}
      {!isLoading && (!data || data.items.length === 0) && (
        <div style={{ padding: 32, textAlign: "center" }} className="muted">
          附近暂无{shortTerm ? "短租" : ""}房源，试试放宽筛选或在地图上换个位置
        </div>
      )}
      <div style={{ padding: "0 12px" }}>
        {data?.items.map((it) => <ListingCard key={it.id} item={it} />)}
      </div>
    </div>
  );
}
