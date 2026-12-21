import { Lock, PanelLeft } from 'lucide-react';
import { Bell, Switch, PrivacyEye, Search, Memory, Helm, Keyboard, Guard } from '@/shared/icons';
import type { NavSectionId } from '@/shared/types';
import { IconButton } from '@/shared/ui';
import { areas, ids, modifier, pages } from './navigation';
import mark from '@/shared/ui/mark.svg';

interface Props {
  page: NavSectionId;
  inactive?: boolean;
  collapsed: boolean;
  toggle: () => void;
  search: () => void;
  privacy: () => void;
  lock: () => void;
  navigate: (id: NavSectionId) => void;
}
export function Sidebar({
  inactive,
  page,
  collapsed,
  toggle,
  search,
  privacy,
  lock,
  navigate,
}: Props) {
  const [area] = pages[page];
  return (
    <aside inert={inactive} className="sidebar" data-collapsed={collapsed}>
      <div className="identity">
        <button
          onClick={() => navigate('inventory')}
          title="Workspace inventory"
          className="workspace-name"
        >
          <img src={mark} alt="" />
          <span>Tiphys</span>
          <span className="tag">Preview</span>
          <Switch width={15} height={15} />
        </button>
        <IconButton title="Toggle sidebar" onClick={toggle} aria-expanded={!collapsed}>
          <PanelLeft strokeWidth={1.85} />
        </IconButton>
      </div>
      <button
        title="Search hosts and tools"
        aria-label="Search hosts and tools"
        className="menu-item search-trigger"
        onClick={search}
      >
        <Search />
        <span>Search</span>
        <kbd>{modifier} K</kbd>
      </button>
      <nav className="primary-nav" aria-label="Work areas">
        {areas.map(([label, Icon]) => {
          if (label === 'Settings') return null;
          const target = ids.find((id) => pages[id][0] === label);
          return (
            target && (
              <button
                key={label}
                className="menu-item"
                title={label}
                aria-label={label}
                aria-current={area === label ? 'page' : undefined}
                onClick={() => navigate(target)}
              >
                <Icon />
                <span>{label}</span>
              </button>
            )
          );
        })}
        <div className="menu-separator" />
        <button
          className="menu-item"
          title="Command memory"
          aria-label="Command memory"
          onClick={() => navigate('memory')}
        >
          <Memory />
          <span>Command memory</span>
        </button>
        <button
          className="menu-item"
          title="Guardrails"
          aria-label="Guardrails"
          onClick={() => navigate('guardrails')}
        >
          <Guard />
          <span>Guardrails</span>
        </button>
      </nav>
      <div className="utilities">
        <button
          className="menu-item"
          title="Screen privacy"
          aria-label="Screen privacy"
          onClick={privacy}
        >
          <PrivacyEye />
          <span>Screen privacy</span>
          <kbd>{modifier} ⇧ B</kbd>
        </button>
        <button
          className="menu-item"
          title="Settings"
          aria-label="Settings"
          aria-current={area === 'Settings' ? 'page' : undefined}
          onClick={() => navigate('settings')}
        >
          <Helm />
          <span>Settings</span>
        </button>
      </div>
      <div className="account">
        <button className="account-button" onClick={() => navigate('sync')} title="Local workspace">
          <span className="avatar">
            <Keyboard width={17} height={17} />
          </span>
          <span>
            Demo workspace<small>Local preview</small>
          </span>
          <Switch width={15} height={15} />
        </button>
        <IconButton title="Expiry radar" onClick={() => navigate('radar')}>
          <Bell />
        </IconButton>
        <IconButton title="Lock workspace" onClick={lock}>
          <Lock strokeWidth={1.85} />
        </IconButton>
      </div>
    </aside>
  );
}
