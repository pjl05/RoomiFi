import { useEffect, useRef, useState } from "react";
import { NavBar, Button, Input, Toast } from "antd-mobile";
import { useNavigate, useParams } from "react-router-dom";
import { api, extractError } from "@/lib/api";
import { useMessages } from "@/hooks/useChat";
import { useAuthStore } from "@/stores/auth";
import type { ChatMessage } from "@/lib/types";

export default function ChatRoomPage() {
  const { id } = useParams<{ id: string }>();
  const conversationId = Number(id);
  const nav = useNavigate();
  const token = useAuthStore((s) => s.token);
  const me = useAuthStore((s) => s.user);
  const { data: history, refetch } = useMessages(conversationId);
  const [text, setText] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (history) setMessages(history);
  }, [history]);

  useEffect(() => {
    if (!token) return;
    const baseUrl = (import.meta.env.VITE_WS_BASE_URL || (window.location.protocol === "https:" ? "wss" : "ws") + "://" + (window.location.hostname === "localhost" ? "localhost:8000" : window.location.host));
    const url = `${baseUrl}/api/v1/ws/chat/${conversationId}?token=${encodeURIComponent(token)}`;
    const ws = new WebSocket(url);
    wsRef.current = ws;
    ws.onmessage = (evt) => {
      try {
        const data = JSON.parse(evt.data);
        if (data?.type === "message" && data.data?.conversation_id === conversationId) {
          setMessages((prev) => (prev.some((m) => m.id === data.data.id) ? prev : [...prev, data.data]));
          refetch();
        }
      } catch {
        // ignore
      }
    };
    ws.onclose = () => {
      wsRef.current = null;
    };
    return () => ws.close();
  }, [conversationId, refetch, token]);

  async function handleShowContact() {
    try {
      const res = await api.get(`/api/v1/conversations/${conversationId}/contact`);
      Toast.show({ icon: "success", content: `对方手机号: ${res.data.phone}` });
    } catch (err) {
      Toast.show({ icon: "fail", content: extractError(err) });
    }
  }

  function send() {
    const content = text.trim();
    if (!content) return;
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      Toast.show({ icon: "fail", content: "未连接到聊天服务器" });
      return;
    }
    ws.send(JSON.stringify({ content }));
    setText("");
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 56px)" }}>
      <NavBar
        onBack={() => nav(-1)}
        right={
          <Button size="mini" color="warning" onClick={handleShowContact}>
            联系方式
          </Button>
        }
      >
        聊天
      </NavBar>
      <div style={{ flex: 1, overflowY: "auto", padding: 12, background: "#f5f5f7" }}>
        {messages.map((m) => {
          const mine = m.sender_id === me?.id;
          return (
            <div key={m.id} style={{ display: "flex", justifyContent: mine ? "flex-end" : "flex-start", marginBottom: 8 }}>
              <div
                style={{
                  maxWidth: "70%",
                  padding: "8px 12px",
                  borderRadius: 8,
                  background: mine ? "#1677ff" : "#fff",
                  color: mine ? "#fff" : "#333",
                  fontSize: 14,
                }}
              >
                {m.content}
                <div style={{ fontSize: 10, opacity: 0.7, marginTop: 2 }}>
                  {new Date(m.created_at).toLocaleTimeString()}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", padding: 8, gap: 8, borderTop: "1px solid #eee", background: "#fff" }}>
        <Input value={text} onChange={(v) => setText(v)} placeholder="输入消息…" />
        <Button color="primary" onClick={send}>发送</Button>
      </div>
    </div>
  );
}
