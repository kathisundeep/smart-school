import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { storage } from '@/utils/storage';

interface QuickAccessModule {
  id: string;
  labelKey: string;
  icon: string;
  enabled: boolean;
  order: number;
  route: string;
}

interface QuickAccessState {
  customModules: QuickAccessModule[];
  isCustomized: boolean;
}

interface QuickAccessActions {
  setCustomModules: (modules: QuickAccessModule[]) => void;
  resetToDefault: () => void;
  selectAll: () => void;
  deselectAll: () => void;
  getEnabledModules: () => QuickAccessModule[];
  toggleModule: (id: string) => void;
  reorderModules: (fromIndex: number, toIndex: number) => void;
}

const initialState: QuickAccessState = {
  customModules: [],
  isCustomized: false,
};

export const useQuickAccessStore = create<QuickAccessState & QuickAccessActions>()(
  persist(
    (set, get) => ({
      ...initialState,

      setCustomModules: (modules: QuickAccessModule[]) => {
        set({
          customModules: modules,
          isCustomized: true,
        });
      },

      resetToDefault: () => {
        set({
          customModules: [],
          isCustomized: false,
        });
      },

      selectAll: () => {
        const { customModules } = get();
        set({
          customModules: customModules.map(mod => ({ ...mod, enabled: true })),
        });
      },

      deselectAll: () => {
        const { customModules } = get();
        set({
          customModules: customModules.map(mod => ({ ...mod, enabled: false })),
        });
      },

      getEnabledModules: () => {
        const { customModules, isCustomized } = get();
        if (!isCustomized) return [];
        return customModules
          .filter(mod => mod.enabled)
          .sort((a, b) => a.order - b.order);
      },

      toggleModule: (id: string) => {
        const { customModules } = get();
        set({
          customModules: customModules.map(mod =>
            mod.id === id ? { ...mod, enabled: !mod.enabled } : mod
          ),
        });
      },

      reorderModules: (fromIndex: number, toIndex: number) => {
        const { customModules } = get();
        const newModules = [...customModules];
        const [removed] = newModules.splice(fromIndex, 1);
        newModules.splice(toIndex, 0, removed);

        // Update order values
        const updatedModules = newModules.map((mod, index) => ({
          ...mod,
          order: index,
        }));

        set({ customModules: updatedModules });
      },
    }),
    {
      name: 'quick-access-storage',
      storage: createJSONStorage(() => storage),
    }
  )
);

export default useQuickAccessStore;
