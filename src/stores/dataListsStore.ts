import { create } from 'zustand';
import { apiClient } from '@/api/client';
import type { DataList } from '@/types/api';

interface DataListsState {
  lists: DataList[];
  loaded: boolean;
  /** Fetch every admin-built list; pages call it again after creating, renaming or deleting a list. */
  load: () => Promise<void>;
}

/** The admin-built lists, shared by the sidebar and the list pages (not persisted). */
export const useDataListsStore = create<DataListsState>((set) => ({
  lists: [],
  loaded: false,
  load: async () => {
    // A failed request is retried twice so the sidebar is not left without the lists.
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const response = await apiClient.getDataLists();
        set({ lists: response.data, loaded: true });
        return;
      } catch {
        if (attempt < 3) await new Promise((resolve) => window.setTimeout(resolve, 1000 * attempt));
      }
    }
    set({ loaded: true });
  },
}));
