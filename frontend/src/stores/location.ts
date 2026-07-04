import { create } from "zustand";
import { persist } from "zustand/middleware";

interface LocationState {
  lat: number | null;
  lng: number | null;
  set: (lat: number, lng: number) => void;
  clear: () => void;
}

export const useLocationStore = create<LocationState>()(
  persist(
    (set) => ({
      lat: null,
      lng: null,
      set: (lat, lng) => set({ lat, lng }),
      clear: () => set({ lat: null, lng: null }),
    }),
    { name: "roomifi-location" },
  ),
);
