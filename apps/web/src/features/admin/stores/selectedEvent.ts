import { create } from "zustand";
import { persist } from "zustand/middleware";

type SelectedEventState = {
  selectedEventId: string | null;
  setSelectedEventId: (id: string | null) => void;
};

export const useSelectedEventStore = create<SelectedEventState>()(
  persist(
    (set) => ({
      selectedEventId: null,
      setSelectedEventId: (id) => set({ selectedEventId: id }),
    }),
    { name: "admin.selected-event" },
  ),
);
