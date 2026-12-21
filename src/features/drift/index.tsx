import { GitCompareArrows } from 'lucide-react';
import { EmptyFeatureView } from '@/shared/ui';

export function DriftDiffView() {
  return (
    <EmptyFeatureView
      icon={GitCompareArrows}
      title="Cross-Server Drift Diff"
      summary="Compare staging vs prod or node-1 vs node-2 side by side: config directories, redacted env, open ports, runtime versions, and active services."
      cratePath="crates/tiphys-ssh/src/drift.rs"
    />
  );
}
