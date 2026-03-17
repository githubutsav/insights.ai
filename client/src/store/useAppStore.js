import { create } from "zustand";

function resolveNextState(next, current) {
  return typeof next === "function" ? next(current) : next;
}

function loadFavorites() {
  if (typeof window === "undefined") return [];

  try {
    return JSON.parse(localStorage.getItem("insightai_favorites") || "[]");
  } catch {
    return [];
  }
}

export const useAppStore = create((set) => ({
  theme: "ocean",
  setTheme: (theme) => set({ theme }),

  dashboard: null,
  setDashboard: (dashboard) => set({ dashboard }),

  chartOrder: [],
  setChartOrder: (next) =>
    set((state) => ({ chartOrder: resolveNextState(next, state.chartOrder) })),

  history: [],
  setHistory: (next) =>
    set((state) => ({ history: resolveNextState(next, state.history) })),

  dataset: null,
  setDataset: (dataset) => set({ dataset }),

  uploading: false,
  setUploading: (uploading) => set({ uploading }),

  datasets: [],
  setDatasets: (datasets) => set({ datasets }),

  sidebarTab: "saved",
  setSidebarTab: (sidebarTab) => set({ sidebarTab }),

  savedDashboards: [],
  setSavedDashboards: (savedDashboards) => set({ savedDashboards }),

  activeSavedId: null,
  setActiveSavedId: (activeSavedId) => set({ activeSavedId }),

  favorites: loadFavorites(),
  setFavorites: (next) =>
    set((state) => ({ favorites: resolveNextState(next, state.favorites) })),

  showFilters: false,
  setShowFilters: (next) =>
    set((state) => ({ showFilters: resolveNextState(next, state.showFilters) })),

  dateRange: { start: "", end: "" },
  setDateRange: (next) =>
    set((state) => ({ dateRange: resolveNextState(next, state.dateRange) })),

  activeFilters: {},
  setActiveFilters: (next) =>
    set((state) => ({ activeFilters: resolveNextState(next, state.activeFilters) })),

  showSaveModal: false,
  setShowSaveModal: (showSaveModal) => set({ showSaveModal }),

  saveName: "",
  setSaveName: (saveName) => set({ saveName }),

  shareModal: false,
  setShareModal: (shareModal) => set({ shareModal }),

  shareUrl: "",
  setShareUrl: (shareUrl) => set({ shareUrl }),

  query: "",
  setQuery: (query) => set({ query }),

  chatMessages: [],
  setChatMessages: (next) =>
    set((state) => ({ chatMessages: resolveNextState(next, state.chatMessages) })),
}));
