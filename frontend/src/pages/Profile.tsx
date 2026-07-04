import { Card, List, Button, Toast, Image } from "antd-mobile";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/auth";
import { useUpdateMe } from "@/hooks/useAuth";

export default function ProfilePage() {
  const nav = useNavigate();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const update = useUpdateMe();

  if (!user) return null;

  async function switchRole(role: "tenant" | "landlord" | "both") {
    try {
      await update.mutateAsync({ role });
      Toast.show({ icon: "success", content: "已切换身份" });
    } catch {
      Toast.show({ icon: "fail", content: "切换失败" });
    }
  }

  return (
    <div>
      <div style={{ padding: 16 }}>
        <Card style={{ borderRadius: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Image
              src={user.avatar || ""}
              width={56}
              height={56}
              fit="cover"
              style={{ borderRadius: 28 }}
              fallback={
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 28,
                    background: "#1677ff",
                    color: "#fff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 20,
                    fontWeight: 600,
                  }}
                >
                  {(user.nickname || "U").charAt(0)}
                </div>
              }
            />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 16, fontWeight: 600 }}>{user.nickname}</div>
              <div className="muted" style={{ fontSize: 12 }}>{user.email}</div>
              {user.phone ? (
                <div className="muted" style={{ fontSize: 12 }}>📱 {user.phone}</div>
              ) : (
                <a style={{ color: "#1677ff", fontSize: 12, display: "inline-block", marginTop: 4 }} onClick={() => nav("/me/phone")}>
                  绑定手机号(可查看对方联系方式) →
                </a>
              )}
            </div>
          </div>
        </Card>
      </div>

      <List header="身份切换" mode="card">
        <List.Item
          onClick={() => switchRole("tenant")}
          extra={user.role === "tenant" ? "✓" : null}
        >
          我是租客
        </List.Item>
        <List.Item
          onClick={() => switchRole("landlord")}
          extra={user.role === "landlord" ? "✓" : null}
        >
          我是房东(发布房源)
        </List.Item>
        <List.Item
          onClick={() => switchRole("both")}
          extra={user.role === "both" ? "✓" : null}
        >
          两者皆是
        </List.Item>
      </List>

      <List header="我的内容" mode="card">
        <List.Item arrow onClick={() => nav("/me/listings")}>
          我发布的房源
        </List.Item>
        <List.Item arrow onClick={() => nav("/chat")}>
          我的聊天
        </List.Item>
        <List.Item arrow onClick={() => nav("/me/phone")}>
          修改/绑定手机号
        </List.Item>
      </List>

      <div style={{ padding: 16 }}>
        <Button block color="danger" onClick={() => { logout(); nav("/login"); }}>
          退出登录
        </Button>
      </div>
    </div>
  );
}
