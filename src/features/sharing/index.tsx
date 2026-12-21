import { Share2 } from 'lucide-react';
import { EmptyFeatureView } from '@/shared/ui';

export function SharingView() {
  return (
    <EmptyFeatureView
      icon={Share2}
      title="Ephemeral Borrow My Access"
      summary="Time-boxed, auto-revoking read-only session sharing with strict command allowlists so teammates can inspect logs without ever receiving your SSH key."
      cratePath="crates/tiphys-core/src/sharing/"
    />
  );
}
