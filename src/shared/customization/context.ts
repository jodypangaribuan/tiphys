import { createContext, useContext } from 'react';
import type { PreviewHost } from '@/shared/types';
import type { CustomizationState, GuardLevel, HostCategory } from './helpers';

export interface CustomizationContextValue {
  state: CustomizationState;
  setAccent: (color: string) => void;
  addCategory: (name: string, color: string, guardLevel: GuardLevel) => HostCategory | null;
  updateCategory: (id: string, patch: Partial<Omit<HostCategory, 'id'>>) => void;
  removeCategory: (id: string) => void;
  assignHostCategory: (hostId: string, categoryId: string) => void;
  setHostColor: (hostId: string, color: string | null) => void;
  getCategoryForHost: (host: PreviewHost) => HostCategory;
  getColorForHost: (host: PreviewHost) => string;
  resetAll: () => void;
}

export const CustomizationContext = createContext<CustomizationContextValue | null>(null);

export function useCustomization(): CustomizationContextValue {
  const ctx = useContext(CustomizationContext);
  if (!ctx) {
    throw new Error('useCustomization must be used inside CustomizationProvider');
  }
  return ctx;
}
