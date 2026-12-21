import { useCallback, useEffect, useMemo, useState } from 'react';
import { GuardrailsPanel } from './components/GuardrailsPanel';
import { SftpPlaceholder } from './components/SftpPlaceholder';
import { Sidebar } from './components/Sidebar';
import { TerminalPane } from './components/TerminalPane';
import { TimeMachinePanel } from './components/TimeMachinePanel';
import { TopBar } from './components/TopBar';
import { listSshHosts } from './lib/ipc';
import type { ActiveView, HostProfile } from './lib/types';

export default function App() {
  const [hosts, setHosts] = useState<HostProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAlias, setSelectedAlias] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<ActiveView>('terminal');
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

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-950 text-slate-100">
      <Sidebar
        hosts={hosts}
        selectedAlias={selectedAlias}
        activeView={activeView}
        loading={loading}
        onSelectHost={setSelectedAlias}
        onChangeView={setActiveView}
      />

      <main className="flex min-w-0 flex-1 flex-col">
        <TopBar
          selectedHost={selectedHost}
          redactMode={redactMode}
          onToggleRedact={() => setRedactMode((prev) => !prev)}
          onReloadHosts={() => void loadHosts()}
        />

        <div className="min-h-0 flex-1">
          {activeView === 'terminal' ? (
            <TerminalPane selectedHost={selectedHost} redactMode={redactMode} />
          ) : activeView === 'sftp' ? (
            <SftpPlaceholder />
          ) : activeView === 'guardrails' ? (
            <GuardrailsPanel />
          ) : (
            <TimeMachinePanel />
          )}
        </div>
      </main>
    </div>
  );
}
