import { FileWarning } from 'lucide-react';
import { EmptyFeatureView } from '@/shared/ui';

export function IncidentsView() {
  return (
    <EmptyFeatureView
      icon={FileWarning}
      title="Blackbox Incident Snapshot"
      summary="One-click auto-redacted bundle collecting uptime, memory, disk, sockets, dmesg, top processes, failed services, and recent logs for post-mortems."
      cratePath="crates/tiphys-core/src/incident/"
    />
  );
}
