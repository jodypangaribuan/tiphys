import { type ReactNode, useEffect, useMemo, useState } from 'react';
import type { PreviewHost } from '@/shared/types';
import { CustomizationContext, type CustomizationContextValue } from './context';
import {
  type CustomizationState,
  type HostCategory,
  STORAGE_KEY,
  createInitialState,
  getContrastingTextColor,
  getOwnValue,
  lightenHex,
  loadState,
  slugifyCategoryId,
} from './helpers';

export function CustomizationProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CustomizationState>(() => loadState());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota or private-mode errors in preview UI.
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--accent', state.accent);
    root.style.setProperty('--accent-fg', getContrastingTextColor(state.accent));
    root.style.setProperty('--link', lightenHex(state.accent, 0.24));
  }, [state.accent]);

  const value = useMemo<CustomizationContextValue>(() => {
    const fallback = state.categories[0];

    const getCategoryForHost = (host: PreviewHost): HostCategory => {
      const mappedId = getOwnValue(state.hostCategories, host.id);
      return (
        state.categories.find((c) => c.id === mappedId) ??
        state.categories.find((c) => c.name.toLowerCase() === host.group.toLowerCase()) ??
        fallback
      );
    };

    const getColorForHost = (host: PreviewHost): string => {
      return getOwnValue(state.hostColors, host.id) ?? getCategoryForHost(host).color;
    };

    return {
      state,
      setAccent: (color) => setState((prev) => ({ ...prev, accent: color })),
      addCategory: (name, color, guardLevel) => {
        const trimmed = name.trim();
        if (!trimmed) return null;
        const existingIds = new Set(state.categories.map((c) => c.id));
        const created: HostCategory = {
          id: slugifyCategoryId(trimmed, existingIds),
          name: trimmed,
          color,
          guardLevel,
        };
        setState((prev) => {
          const ids = new Set(prev.categories.map((c) => c.id));
          const uniqueId = ids.has(created.id) ? slugifyCategoryId(trimmed, ids) : created.id;
          return {
            ...prev,
            categories: [...prev.categories, { ...created, id: uniqueId }],
          };
        });
        return created;
      },
      updateCategory: (id, patch) => {
        setState((prev) => ({
          ...prev,
          categories: prev.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        }));
      },
      removeCategory: (id) => {
        setState((prev) => {
          if (prev.categories.length <= 1) return prev;
          const remaining = prev.categories.filter((c) => c.id !== id);
          const nextFallback = remaining[0].id;
          const nextMap: Record<string, string> = {};
          for (const [hostId, catId] of Object.entries(prev.hostCategories)) {
            nextMap[hostId] = catId === id ? nextFallback : catId;
          }
          return {
            ...prev,
            categories: remaining,
            hostCategories: nextMap,
          };
        });
      },
      assignHostCategory: (hostId, categoryId) => {
        setState((prev) => ({
          ...prev,
          hostCategories: { ...prev.hostCategories, [hostId]: categoryId },
        }));
      },
      setHostColor: (hostId, color) => {
        setState((prev) => {
          const nextColors = { ...prev.hostColors };
          if (color === null) {
            delete nextColors[hostId];
          } else {
            nextColors[hostId] = color;
          }
          return { ...prev, hostColors: nextColors };
        });
      },
      getCategoryForHost,
      getColorForHost,
      resetAll: () => setState(createInitialState()),
    };
  }, [state]);

  return <CustomizationContext.Provider value={value}>{children}</CustomizationContext.Provider>;
}
