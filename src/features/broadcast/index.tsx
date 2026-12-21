import { Radio } from 'lucide-react';
import { EmptyFeatureView } from '@/shared/ui';

export function BroadcastView() {
  return (
    <EmptyFeatureView
      icon={Radio}
      title="Canary Broadcast Rollout"
      summary="Run commands on one canary host first, compare exit code and output diffs, then promote to remaining targets with auto-stop on failure."
      cratePath="crates/tiphys-ssh/src/broadcast.rs"
    />
  );
}
