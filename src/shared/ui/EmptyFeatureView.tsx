import type { LucideIcon } from 'lucide-react';

interface EmptyFeatureViewProps {
  icon: LucideIcon;
  title: string;
  summary: string;
  cratePath: string;
}

export function EmptyFeatureView({ icon: Icon, title, summary, cratePath }: EmptyFeatureViewProps) {
  return (
    <div className="flex h-full items-center justify-center bg-slate-950 p-6">
      <div className="max-w-md rounded-xl border border-slate-800 bg-slate-900/40 p-6 text-center">
        <Icon className="mx-auto h-7 w-7 text-teal-300" />
        <h2 className="mt-3 text-sm font-semibold text-slate-100">{title}</h2>
        <p className="mt-2 text-xs leading-relaxed text-slate-400">{summary}</p>
        <p className="mt-3 font-mono text-[10px] text-slate-500">Rust module: {cratePath}</p>
      </div>
    </div>
  );
}
