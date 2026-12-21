import { Bell, ChevronDown, Eye, PanelLeft, PanelRight, Search } from 'lucide-react';
import { IconButton } from '@/shared/ui';
import { modifier } from './navigation';
interface HeaderProps {
  search: () => void;
  privacy: () => void;
  inventory: () => void;
  radar: () => void;
  left: boolean;
  right: boolean;
  toggleLeft: () => void;
  toggleRight: () => void;
}
export function TopBar({
  search,
  privacy,
  inventory,
  radar,
  left,
  right,
  toggleLeft,
  toggleRight,
}: HeaderProps) {
  return (
    <header className="topbar">
      <div className="flex min-w-0 items-center gap-2">
        <svg viewBox="0 0 32 30" width="29" height="29" aria-hidden="true">
          <path d="M17 1 3 20h14z" fill="#70e4d6" />
          <path d="M19 6v14h10z" fill="#51a9cb" />
          <path d="M1 22h30l-6 6H7z" fill="#68d9cc" />
        </svg>
        <span className="wordmark">tiphys</span>
        <button className="workspace-name" onClick={inventory} title="Open inventory">
          Demo workspace <ChevronDown size={14} />
        </button>
      </div>
      <button className="global-search" aria-label="Search hosts and tools" onClick={search}>
        <Search size={15} />
        <span>Search hosts and tools</span>
        <kbd>{modifier} K</kbd>
      </button>
      <div className="flex items-center gap-1">
        <IconButton title="Screen privacy" onClick={privacy}>
          <Eye />
        </IconButton>
        <IconButton title="Expiry radar" onClick={radar}>
          <Bell />
          <i className="notify" />
        </IconButton>
        <i className="divider" />
        <IconButton title="Toggle sidebar" aria-pressed={left} onClick={toggleLeft}>
          <PanelLeft />
        </IconButton>
        <IconButton title="Toggle inspector" aria-pressed={right} onClick={toggleRight}>
          <PanelRight />
        </IconButton>
      </div>
    </header>
  );
}
