import { createContext, useContext } from 'react';
import type { PreviewHost } from '@/shared/types';

export type PreviewHostInput = Omit<PreviewHost, 'id' | 'latency'>;

export interface PreviewHostsContextValue {
  hosts: PreviewHost[];
  addHost: (input: PreviewHostInput) => PreviewHost;
  updateHost: (id: string, input: PreviewHostInput) => void;
  removeHost: (id: string) => void;
  resetHosts: () => void;
}

export const PreviewHostsContext = createContext<PreviewHostsContextValue | null>(null);

export function usePreviewHosts(): PreviewHostsContextValue {
  const ctx = useContext(PreviewHostsContext);
  if (!ctx) {
    throw new Error('usePreviewHosts must be used inside PreviewHostsProvider');
  }
  return ctx;
}
