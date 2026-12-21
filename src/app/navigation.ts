import {
  Activity,
  Cable,
  Clock,
  FileWarning,
  FolderSync,
  GitCompareArrows,
  History,
  type LucideIcon,
  Network,
  Radio,
  Share2,
  ShieldAlert,
  TerminalSquare,
} from 'lucide-react';
import type { NavSectionId } from '@/shared/types';

export interface NavItem {
  id: NavSectionId;
  label: string;
  group: 'core' | 'ops' | 'network';
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'terminal', label: 'Terminal', group: 'core', icon: TerminalSquare },
  { id: 'sftp', label: 'Files & Scratchpad', group: 'core', icon: FolderSync },
  { id: 'guardrails', label: 'Guardrails', group: 'core', icon: ShieldAlert },
  { id: 'time-machine', label: 'Time Machine', group: 'core', icon: Clock },
  { id: 'drift', label: 'Drift Diff', group: 'ops', icon: GitCompareArrows },
  { id: 'broadcast', label: 'Canary Broadcast', group: 'ops', icon: Radio },
  { id: 'memory', label: 'Command Memory', group: 'ops', icon: History },
  { id: 'incidents', label: 'Blackbox Snapshot', group: 'ops', icon: FileWarning },
  { id: 'topology', label: 'Topology Map', group: 'network', icon: Network },
  { id: 'tunnels', label: 'Tunnel Presets', group: 'network', icon: Cable },
  { id: 'radar', label: 'Expiry Radar', group: 'network', icon: Activity },
  { id: 'sharing', label: 'Borrow Access', group: 'network', icon: Share2 },
];
