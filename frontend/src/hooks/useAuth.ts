import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth";
import type { TokenPayload, User } from "@/lib/types";

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const res = await api.get<User>("/api/v1/auth/me");
      return res.data;
    },
  });
}

export function useSendCode() {
  return useMutation({
    mutationFn: async (email: string) => {
      const res = await api.post("/api/v1/auth/send-code", { email });
      return res.data;
    },
  });
}

export function useRegister() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { email: string; code: string; password: string }) => {
      const res = await api.post<TokenPayload>("/api/v1/auth/register", payload);
      return res.data;
    },
    onSuccess: async (data) => {
      setAuth(data.access_token, data.user);
      await qc.invalidateQueries({ queryKey: ["me"] });
    },
  });
}

export function useLogin() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { email: string; password: string }) => {
      const res = await api.post<TokenPayload>("/api/v1/auth/login", payload);
      return res.data;
    },
    onSuccess: async (data) => {
      setAuth(data.access_token, data.user);
      await qc.invalidateQueries({ queryKey: ["me"] });
    },
  });
}

export function useBindPhone() {
  const setUser = useAuthStore((s) => s.setUser);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (phone: string) => {
      const res = await api.put<User>("/api/v1/auth/phone", { phone });
      return res.data;
    },
    onSuccess: async (user) => {
      setUser(user);
      await qc.invalidateQueries({ queryKey: ["me"] });
    },
  });
}

export function useUpdateMe() {
  const setUser = useAuthStore((s) => s.setUser);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Partial<Pick<User, "nickname" | "avatar" | "bio" | "role">>) => {
      const res = await api.put<User>("/api/v1/auth/me", payload);
      return res.data;
    },
    onSuccess: async (user) => {
      setUser(user);
      await qc.invalidateQueries({ queryKey: ["me"] });
    },
  });
}
