import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Listing, ListingListResponse } from "@/lib/types";

interface NearbyParams {
  lat?: number;
  lng?: number;
  radius?: number;
  city?: string;
  house_type?: string;
  is_short_term?: boolean;
  limit?: number;
  offset?: number;
}

export function useListings(params: NearbyParams = {}) {
  return useQuery({
    queryKey: ["listings", params],
    queryFn: async () => {
      const res = await api.get<ListingListResponse>("/api/v1/listings", { params });
      return res.data;
    },
    enabled: true,
  });
}

export function useListing(id?: number) {
  return useQuery({
    queryKey: ["listing", id],
    queryFn: async () => {
      const res = await api.get<Listing>(`/api/v1/listings/${id}`);
      return res.data;
    },
    enabled: !!id,
  });
}

export function useMyListings() {
  return useQuery({
    queryKey: ["my-listings"],
    queryFn: async () => {
      const res = await api.get<ListingListResponse>("/api/v1/listings/me/mine");
      return res.data;
    },
  });
}

export function useCreateListing() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Partial<Listing>) => {
      const res = await api.post<Listing>("/api/v1/listings", payload);
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["listings"] });
      qc.invalidateQueries({ queryKey: ["my-listings"] });
    },
  });
}

export function useToggleListingStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, is_rented }: { id: number; is_rented: boolean }) => {
      const res = await api.patch<Listing>(`/api/v1/listings/${id}/status`, { is_rented });
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["listings"] });
      qc.invalidateQueries({ queryKey: ["my-listings"] });
    },
  });
}

export function useDeleteListing() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/api/v1/listings/${id}`);
      return id;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["listings"] });
      qc.invalidateQueries({ queryKey: ["my-listings"] });
    },
  });
}
