import { Activity } from 'lucide-react';
import { EmptyFeatureView } from '@/shared/ui';

export function RadarView() {
  return (
    <EmptyFeatureView
      icon={Activity}
      title="Passive Drift & Expiry Radar"
      summary="Zero-agent background checks run only during active sessions: SSL cert expiry (<14d), disk/inode pressure (>85%), and pending reboot-required flags."
      cratePath="crates/tiphys-core/src/radar/"
    />
  );
}
