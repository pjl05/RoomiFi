import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { ChatMessage, Conversation } from "@/lib/types";

export function useConversations() {
  return useQuery({
    queryKey: ["conversations"],
    queryFn: async () => {
      const res = await api.get<Conversation[]>("/api/v1/conversations");
      return res.data;
    },
  });
}

export function useMessages(conversationId?: number) {
  return useQuery({
    queryKey: ["messages", conversationId],
    queryFn: async () => {
      const res = await api.get<ChatMessage[]>(`/api/v1/messages/${conversationId}`, {
        params: { limit: 50 },
      });
      return res.data;
    },
    enabled: !!conversationId,
  });
}
