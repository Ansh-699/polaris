import { create } from "zustand";

import type { Doc, Id } from "../../../../convex/_generated/dataModel";

interface TabState {
  openTabs: Id<"files">[];
  activeTabId: Id<"files"> | null;
  previewTabId: Id<"files"> | null;
};

const defaultTabState: TabState = {
  openTabs: [],
  activeTabId: null,
  previewTabId: null,
};

export function restoreTabs(saved: Partial<TabState> | null, files: Doc<"files">[]): TabState {
  const available = new Set(files.filter(file => file.type === "file" && !file.trashRootId).map(file => file._id));
  const tabs = Array.isArray(saved?.openTabs) ? saved.openTabs : [];
  const openTabs = [...new Set(tabs.filter(id => available.has(id)))];
  if (!openTabs.length) {
    const entry = ["App.jsx", "App.tsx", "server.js", "index.html"]
      .map(name => files.find(file => !file.parentId && file.name === name && available.has(file._id)))
      .find(Boolean);
    if (entry) openTabs.push(entry._id);
  }
  return {
    openTabs,
    activeTabId: saved?.activeTabId && openTabs.includes(saved.activeTabId) ? saved.activeTabId : openTabs[0] ?? null,
    previewTabId: saved?.previewTabId && openTabs.includes(saved.previewTabId) ? saved.previewTabId : null,
  };
}

interface EditorStore {
  moveTab: (projectId: Id<"projects">, source: Id<"files">, target: Id<"files">) => void;
  setTabs: (projectId: Id<"projects">, state: TabState) => void;
  tabs: Map<Id<"projects">, TabState>;
  getTabState: (projectId: Id<"projects">) => TabState;
  openFile: (
    projectId: Id<"projects">,
    fileId: Id<"files">,
    options: { pinned: boolean }
  ) => void;
  closeTab: (projectId: Id<"projects">, fileId: Id<"files">) => void;
  closeAllTabs: (projectId: Id<"projects">) => void;
  setActiveTab: (projectId: Id<"projects">, fileId: Id<"files">) => void;
};

export const useEditorStore = create<EditorStore>()((set, get) => ({
  tabs: new Map(),

  setTabs: (projectId, state) => set({ tabs: new Map(get().tabs).set(projectId, state) }),

  moveTab: (projectId, source, target) => {
    const state = get().getTabState(projectId);
    const openTabs = [...state.openTabs];
    const from = openTabs.indexOf(source);
    const to = openTabs.indexOf(target);
    if (from < 0 || to < 0 || from === to) return;
    openTabs.splice(from, 1);
    openTabs.splice(to, 0, source);
    get().setTabs(projectId, { ...state, openTabs });
  },

  getTabState: (projectId) => {
    return get().tabs.get(projectId) ?? defaultTabState;
  },

  openFile: (projectId, fileId, { pinned }) => {
    const tabs = new Map(get().tabs);
    const state = tabs.get(projectId) ?? defaultTabState;
    const { openTabs, previewTabId } = state;
    const isOpen = openTabs.includes(fileId);

    // Case 1: Opening as preview - replace existing preview or add new
    if (!isOpen && !pinned) {
      const newTabs = previewTabId
        ? openTabs.map((id) => (id === previewTabId) ? fileId : id)
        : [...openTabs, fileId]

      tabs.set(projectId, {
        openTabs: newTabs,
        activeTabId: fileId,
        previewTabId: fileId,
      });
      set({ tabs });
      return;
    }

    // Case 2: Opening as pinned - add new tab
    if (!isOpen && pinned) {
      tabs.set(projectId, {
        ...state,
        openTabs: [...openTabs, fileId],
        activeTabId: fileId,
      });
      set({ tabs });
      return;
    }

    // Case 3: File already open - just activate (and pin if double-clicked)
    const shouldPin = pinned && previewTabId === fileId;
    tabs.set(projectId, {
      ...state,
      activeTabId: fileId,
      previewTabId: shouldPin ? null : previewTabId,
    });
    set({ tabs });
  },

  closeTab: (projectId, fileId) => {
    const tabs = new Map(get().tabs);
    const state = tabs.get(projectId) ?? defaultTabState;
    const { openTabs, activeTabId, previewTabId } = state;
    const tabIndex = openTabs.indexOf(fileId);

    if (tabIndex === -1) return;

    const newTabs = openTabs.filter((id) => id !== fileId);

    let newActiveTabId = activeTabId;
    if (activeTabId === fileId) {
      if (newTabs.length === 0) {
        newActiveTabId = null;
      } else if (tabIndex >= newTabs.length) {
        newActiveTabId = newTabs[newTabs.length - 1];
      } else {
        newActiveTabId = newTabs[tabIndex];
      }
    }

    tabs.set(projectId, {
      openTabs: newTabs,
      activeTabId: newActiveTabId,
      previewTabId: previewTabId === fileId ? null : previewTabId,
    });
    set({ tabs });
  },

  closeAllTabs: (projectId) => {
    const tabs = new Map(get().tabs);
    tabs.set(projectId, defaultTabState);
    set({ tabs });
  },

  setActiveTab: (projectId, fileId) => {
    const tabs = new Map(get().tabs);
    const state = tabs.get(projectId) ?? defaultTabState;
    tabs.set(projectId, { ...state, activeTabId: fileId });
    set({ tabs });
  },
}));
