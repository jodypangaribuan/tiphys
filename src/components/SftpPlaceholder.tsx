import { FolderSync } from 'lucide-react';

export function SftpPlaceholder() {
  return (
    <div className="flex h-full items-center justify-center bg-slate-950 p-6">
      <div className="max-w-md rounded-xl border border-slate-800 bg-slate-900/40 p-6 text-center">
        <FolderSync className="mx-auto h-7 w-7 text-teal-300" />
        <h2 className="mt-3 text-sm font-semibold text-slate-100">Dual-Pane SFTP Workspace</h2>
        <p className="mt-2 text-xs leading-relaxed text-slate-400">
          Ready for <code className="text-slate-200">russh-sftp</code> integration inside{' '}
          <code className="text-slate-200">crates/tiphys-ssh</code>: local vs remote browser,
          atomic transfers, background queue, inline editing, and automatic snapshots before save.
        </p>
      </div>
    </div>
  );
}
