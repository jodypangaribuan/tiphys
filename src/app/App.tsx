import { useCallback, useEffect, useMemo, useState } from 'react';
import { BroadcastView } from '@/features/broadcast';
import { DriftDiffView } from '@/features/drift';
import { GuardrailsPanel } from '@/features/guardrails';
import { HostSidebar } from '@/features/hosts';
import { IncidentsView } from '@/features/incidents';
import { CommandMemoryView } from '@/features/memory';
import { RadarView } from '@/features/radar';
import { SftpWorkspace } from '@/features/sftp';
import { SharingView } from '@/features/sharing';
import { TerminalPane } from '@/features/terminal';
import { TimeMachinePanel } from '@/features/time-machine';
import { TopologyView } from '@/features/topology';
import { TunnelsView } from '@/features/tunnels';
import { listSshHosts } from '@/shared/ipc';
import type { HostProfile, NavSectionId } from '@/shared/types';
import { TopBar } from './TopBar';

export default function App() {
  const [hosts, setHosts] = useState<HostProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAlias, setSelectedAlias] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<NavSectionId>('terminal');
  const [redactMode, setRedactMode] = useState(false);

  const loadHosts = useCallback(async () => {
    setLoading(true);
    try {
      const items = await listSshHosts();
      setHosts(items);
      setSelectedAlias((prev) => prev ?? items[0]?.alias ?? null);
    } catch (err) {
      console.error('Failed to load SSH hosts:', err);
      setHosts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHosts();
  }, [loadHosts]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === 'b') {
        event.preventDefault();
        setRedactMode((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const selectedHost = useMemo(
    () => hosts.find((h) => h.alias === selectedAlias) ?? null,
    [hosts, selectedAlias],
  );

  const renderSection = () => {
    switch (activeSection) {
      case 'terminal':
        return <TerminalPane selectedHost={selectedHost} redactMode={redactMode} />;
      case 'sftp':
        return <SftpWorkspace />;
      case 'guardrails':
        return <GuardrailsPanel />;
      case 'time-machine':
        return <TimeMachinePanel />;
      case 'drift':
        return <DriftDiffView />;
      case 'broadcast':
        return <BroadcastView />;
      case 'memory':
        return <CommandMemoryView />;
      case 'topology':
        return <TopologyView />;
      case 'tunnels':
        return <TunnelsView />;
      case 'incidents':
        return <IncidentsView />;
      case 'radar':
        return <RadarView />;
      case 'sharing':
        return <SharingView />;
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-950 text-slate-100">
      <HostSidebar
        hosts={hosts}
        selectedAlias={selectedAlias}
        activeSection={activeSection}
        loading={loading}
        onSelectHost={setSelectedAlias}
        onChangeSection={setActiveSection}
      />

      <main className="flex min-w-0 flex-1 flex-col">
        <TopBar
          selectedHost={selectedHost}
          redactMode={redactMode}
          onToggleRedact={() => setRedactMode((prev) => !prev)}
          onReloadHosts={() => void loadHosts()}
        />

        <div className="min-h-0 flex-1">{renderSection()}</div>
      </main>
    </div>
  );
}
