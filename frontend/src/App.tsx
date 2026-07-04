import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { TabBar } from "antd-mobile";
import { useAuthStore } from "@/stores/auth";
import HomePage from "@/pages/Home";
import PublishPage from "@/pages/Publish";
import ChatListPage from "@/pages/ChatList";
import ChatRoomPage from "@/pages/ChatRoom";
import ProfilePage from "@/pages/Profile";
import MyListingsPage from "@/pages/MyListings";
import LoginPage from "@/pages/Login";
import RegisterPage from "@/pages/Register";
import BindPhonePage from "@/pages/BindPhone";
import ListingDetailPage from "@/pages/ListingDetail";
import { useEffect } from "react";
import { useMe } from "@/hooks/useAuth";

function RequireAuth({ children }: { children: React.ReactElement }) {
  const token = useAuthStore((s) => s.token);
  const location = useLocation();
  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return children;
}

function Shell({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const setUser = useAuthStore((s) => s.setUser);
  const me = useMe();

  useEffect(() => {
    if (me.data) setUser(me.data);
  }, [me.data, setUser]);

  const tabs = [
    { key: "/", title: "首页" },
    { key: "/publish", title: "发布" },
    { key: "/chat", title: "聊天" },
    { key: "/me", title: "我的" },
  ];

  const isTabRoute = tabs.some((t) =>
    t.key === "/" ? location.pathname === "/" : location.pathname.startsWith(t.key),
  );

  return (
    <div className="app-shell">
      <div className="app-content">{children}</div>
      {isTabRoute && (
        <TabBar
          style={{ position: "sticky", bottom: 0 }}
          activeKey={tabs.find((t) =>
            t.key === "/" ? location.pathname === "/" : location.pathname.startsWith(t.key),
          )?.key}
          onChange={(key) => {
            window.location.href = key;
          }}
        >
          {tabs.map((t) => (
            <TabBar.Item key={t.key} title={t.title} icon={<span />} />
          ))}
        </TabBar>
      )}
    </div>
  );
}

export default function App() {
  return (
    <Shell>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/" element={<HomePage />} />
        <Route path="/listing/:id" element={<ListingDetailPage />} />
        <Route
          path="/publish"
          element={
            <RequireAuth>
              <PublishPage />
            </RequireAuth>
          }
        />
        <Route
          path="/chat"
          element={
            <RequireAuth>
              <ChatListPage />
            </RequireAuth>
          }
        />
        <Route
          path="/chat/:id"
          element={
            <RequireAuth>
              <ChatRoomPage />
            </RequireAuth>
          }
        />
        <Route
          path="/me"
          element={
            <RequireAuth>
              <ProfilePage />
            </RequireAuth>
          }
        />
        <Route
          path="/me/listings"
          element={
            <RequireAuth>
              <MyListingsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/me/phone"
          element={
            <RequireAuth>
              <BindPhonePage />
            </RequireAuth>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Shell>
  );
}
