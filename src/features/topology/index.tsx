import { Network } from 'lucide-react';
import { EmptyFeatureView } from '@/shared/ui';

export function TopologyView() {
  return (
    <EmptyFeatureView
      icon={Network}
      title="Live Jump-Host Topology & Fault Pinpoint"
      summary="Visual bastion chains with per-hop latency and instant pinpointing of the exact hop where a connection broke."
      cratePath="crates/tiphys-ssh/src/topology.rs"
    />
  );
}
