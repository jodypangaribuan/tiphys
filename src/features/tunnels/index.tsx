import { Cable } from 'lucide-react';
import { EmptyFeatureView } from '@/shared/ui';

export function TunnelsView() {
  return (
    <EmptyFeatureView
      icon={Cable}
      title="One-Click Time-Boxed Tunnel Presets"
      summary="Bundle DB, Redis, and internal API tunnels per project with automatic port conflict detection, TTL auto-expiry, and live throughput."
      cratePath="crates/tiphys-ssh/src/tunnel.rs"
    />
  );
}
