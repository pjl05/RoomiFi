import { NavBar, List, Badge, Empty } from "antd-mobile";
import { useNavigate } from "react-router-dom";
import { useConversations } from "@/hooks/useChat";
import { useAuthStore } from "@/stores/auth";

export default function ChatListPage() {
  const nav = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { data, isLoading } = useConversations();
  const items = (data || []).filter((c) => user && c.buyer_id !== c.seller_id);

  return (
    <div>
      <NavBar back={null}>我的聊天</NavBar>
      {isLoading && <div style={{ padding: 24, textAlign: "center" }}>加载中…</div>}
      {!isLoading && items.length === 0 && <Empty description="还没有聊天记录，去首页看看房源吧" />}
      <List>
        {items.map((c) => (
          <List.Item
            key={c.id}
            arrow
            onClick={() => nav(`/chat/${c.id}`)}
            description={
              <span className="muted" style={{ fontSize: 13 }}>
                {c.last_message || "暂无消息"}
              </span>
            }
            extra={
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
                {c.unread_count > 0 && <Badge content={c.unread_count} />}
                <span className="muted" style={{ fontSize: 12 }}>
                  {new Date(c.last_time).toLocaleString()}
                </span>
              </div>
            }
          >
            <strong>房源 #{c.listing_id} · {c.buyer_id === user?.id ? "我和房东" : "我和租客"}</strong>
          </List.Item>
        ))}
      </List>
    </div>
  );
}
