import { create } from 'zustand';

interface FilterState {
  // Filter values
  method: string | null;
  host: string | null;
  tag: string | null;
  statusCode: number | null;
  search: string;
  isTracker: boolean | null;

  // Selection
  selectedRequestIds: string[];

  // Actions
  setFilter: (key: string, value: any) => void;
  clearFilters: () => void;
  toggleRequestSelection: (id: string) => void;
  clearSelection: () => void;
}

export const useFilterStore = create<FilterState>((set) => ({
  method: null,
  host: null,
  tag: null,
  statusCode: null,
  search: '',
  isTracker: null,
  selectedRequestIds: [],

  setFilter: (key, value) => {
    set({ [key]: value });
  },

  clearFilters: () => {
    set({
      method: null,
      host: null,
      tag: null,
      statusCode: null,
      search: '',
      isTracker: null,
    });
  },

  toggleRequestSelection: (id) => {
    set((state) => ({
      selectedRequestIds: state.selectedRequestIds.includes(id)
        ? state.selectedRequestIds.filter((rid) => rid !== id)
        : [...state.selectedRequestIds, id],
    }));
  },

  clearSelection: () => {
    set({ selectedRequestIds: [] });
  },
}));
