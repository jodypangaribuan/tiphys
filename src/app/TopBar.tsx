import { useEffect, useRef } from 'react';
import {
  Terminal,
  Host,
  Protocol,
  Discover,
  Folder,
  Edit,
  Transfer,
  History,
  Compare,
  Scratchpad,
  Gauge,
  Services,
  Radar,
  Snapshot,
  Web,
  Routes,
  Tunnel,
  Broadcast,
  Memory,
  Snippet,
  Playback,
  Lens,
  Guard,
  Recovery,
  Identity,
  Share,
  Team,
  Lock,
  Assistant,
  Code,
  Extensions,
  Helm,
  Preferences,
  Sync,
  Display,
  SidebarPanel,
  InspectorPanel,
  Add,
  Expand,
  type TiphysIcon,
} from '@/shared/icons';
import type { NavSectionId } from '@/shared/types';
import { IconButton } from '@/shared/ui';
import { ids, pages } from './navigation';

const icons: Record<NavSectionId, TiphysIcon> = {
  terminal: Terminal,
  inventory: Host,
  connections: Protocol,
  discovery: Discover,
  files: Folder,
  editor: Edit,
  transfers: Transfer,
  'time-machine': History,
  drift: Compare,
  scratchpad: Scratchpad,
  monitoring: Gauge,
  services: Services,
  radar: Radar,
  incidents: Snapshot,
  web: Web,
  topology: Routes,
  tunnels: Tunnel,
  broadcast: Broadcast,
  memory: Memory,
  snippets: Snippet,
  recordings: Playback,
  lens: Lens,
  guardrails: Guard,
  recovery: Recovery,
  vault: Identity,
  sharing: Share,
  team: Team,
  permissions: Lock,
  assistant: Assistant,
  automation: Code,
  plugins: Extensions,
  settings: Helm,
  sessions: Preferences,
  sync: Sync,
  platform: Display,
};

interface Props {
  page: NavSectionId;
  navigate: (id: NavSectionId) => void;
  toggleMenu: () => void;
  toggleInspector: () => void;
  inspecting: boolean;
  newSession: () => void;
}
export function TopBar({
  page,
  navigate,
  toggleMenu,
  toggleInspector,
  inspecting,
  newSession,
}: Props) {
  const tools = ids.filter((id) => pages[id][0] === pages[page][0]);
  const CurrentIcon = icons[page];
  const active = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    active.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [page]);
  return (
    <header className="topbar">
      <div className="mobile-only">
        <IconButton title="Open menu" onClick={toggleMenu}>
          <SidebarPanel />
        </IconButton>
      </div>
      <nav aria-label="Workspace tools" className="tool-tabs">
        {tools.map((id) => {
          const Icon = icons[id];
          return (
            <button
              key={id}
              ref={id === page ? active : null}
              aria-current={id === page ? 'page' : undefined}
              onClick={() => navigate(id)}
            >
              <Icon size={17} />
              {pages[id][1]}
            </button>
          );
        })}
      </nav>
      <label className="compact-tool">
        <CurrentIcon size={16} />
        <span className="truncate">{pages[page][1]}</span>
        <Expand size={15} />
        <select
          aria-label="Workspace tool"
          value={page}
          onChange={(event) => navigate(event.target.value as NavSectionId)}
        >
          {tools.map((id) => (
            <option key={id} value={id}>
              {pages[id][1]}
            </option>
          ))}
        </select>
      </label>
      <div className="bar-actions">
        <IconButton title="Toggle inspector" onClick={toggleInspector} aria-pressed={inspecting}>
          <InspectorPanel />
        </IconButton>
        <button className="primary-button" aria-label="New session" onClick={newSession}>
          <Add size={16} />
          <span>New session</span>
        </button>
      </div>
    </header>
  );
}
