import { FolderSync } from 'lucide-react';
import { EmptyFeatureView } from '@/shared/ui';

export function SftpWorkspace() {
  return (
    <EmptyFeatureView
      icon={FolderSync}
      title="Dual-Pane SFTP & Ephemeral Scratchpad"
      summary="Local vs remote browser with atomic transfers, pause/resume queue, inline editing with Config Time Machine snapshots, and auto-cleaned stdin or /tmp scratchpad pipes."
      cratePath="crates/tiphys-ssh/src/{sftp,scratchpad}.rs"
    />
  );
}
