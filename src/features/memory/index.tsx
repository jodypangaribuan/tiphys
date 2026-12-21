import { History } from 'lucide-react';
import { EmptyFeatureView } from '@/shared/ui';

export function CommandMemoryView() {
  return (
    <EmptyFeatureView
      icon={History}
      title="Context-Aware Command Memory Graph"
      summary="History bound to host, working directory, exit code, and duration. Find commands that actually fixed things and turn them into parameterized {{service}} runbooks."
      cratePath="crates/tiphys-core/src/memory/"
    />
  );
}
