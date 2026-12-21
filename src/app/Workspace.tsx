import type { NavSectionId, WorkspaceProps, PreviewHost } from '@/shared/types';
import { Inventory, Discovery } from '@/features/hosts';
import { GuardrailsPanel } from '@/features/guardrails';
import { TimeMachinePanel } from '@/features/time-machine';
import { FilesWorkspace, Transfers, Scratchpad } from '@/features/files';
import { DriftDiffView } from '@/features/drift';
import { BroadcastView } from '@/features/broadcast';
import { IncidentsView } from '@/features/incidents';
import { CommandMemoryView, Snippets, Lens, Recordings } from '@/features/memory';
import { MonitoringView, Services, WebWidget } from '@/features/monitoring';
import { RadarView } from '@/features/radar';
import { SettingsView, Sessions, Connections, Sync, Platform } from '@/features/settings';
import { SharingView } from '@/features/sharing';
import { Recovery, Vault, Team, Permissions } from '@/features/security';
import { Assistant, Automation, Plugins } from '@/features/automation';
import { TopologyView } from '@/features/topology';
import { TunnelsView } from '@/features/tunnels';

const views = {
  inventory: Inventory,
  discovery: Discovery,
  connections: Connections,
  files: FilesWorkspace,
  editor: (props: WorkspaceProps) => <FilesWorkspace {...props} editor />,
  transfers: Transfers,
  scratchpad: Scratchpad,
  'time-machine': TimeMachinePanel,
  drift: DriftDiffView,
  monitoring: MonitoringView,
  services: Services,
  web: WebWidget,
  radar: RadarView,
  incidents: IncidentsView,
  topology: TopologyView,
  tunnels: TunnelsView,
  broadcast: BroadcastView,
  memory: CommandMemoryView,
  snippets: Snippets,
  lens: Lens,
  recordings: Recordings,
  guardrails: GuardrailsPanel,
  recovery: Recovery,
  vault: Vault,
  team: Team,
  permissions: Permissions,
  sharing: SharingView,
  assistant: Assistant,
  automation: Automation,
  plugins: Plugins,
  settings: SettingsView,
  sessions: Sessions,
  sync: Sync,
  platform: Platform,
};
export function Workspace({
  page,
  tabs = [],
  inspectedHostId,
  onInspectHost,
  onNewHost,
  onEditHost,
  onDeleteHost,
  onNavigateHost,
  ...props
}: WorkspaceProps & {
  page: Exclude<NavSectionId, 'terminal'>;
  tabs?: PreviewHost[];
  inspectedHostId?: string;
  onInspectHost?: (id: string) => void;
  onNewHost?: () => void;
  onEditHost?: (host: PreviewHost) => void;
  onDeleteHost?: (host: PreviewHost) => void;
  onNavigateHost?: (id: NavSectionId, target: PreviewHost) => void;
  onPick: (host: PreviewHost) => void;
}) {
  if (page === 'inventory') {
    return (
      <Inventory
        {...props}
        tabs={tabs}
        inspectedHostId={inspectedHostId}
        onInspectHost={onInspectHost}
        onNewHost={onNewHost}
        onEditHost={onEditHost}
        onDeleteHost={onDeleteHost}
        onNavigateHost={onNavigateHost}
      />
    );
  }
  const View = views[page];
  return <View {...props} />;
}
