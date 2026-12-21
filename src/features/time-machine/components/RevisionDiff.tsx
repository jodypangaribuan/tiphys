import { useState } from 'react';
import { SplitColumns, Config, SplitRows } from '@/shared/icons';
import type { DiffLine, LineDiff } from '@/shared/types';
import { IconButton } from '@/shared/ui';
import './revision.css';

interface Row {
  left?: DiffLine;
  right?: DiffLine;
}

// Pad the shorter half of a change so unchanged lines stay aligned.
function pairLines(lines: DiffLine[]) {
  const rows: Row[] = [];
  let left = 0,
    right = 0;
  for (const line of lines) {
    if (line.tag === 'equal') {
      rows.push({ left: line, right: line });
      left = right = rows.length;
    } else {
      const index = line.tag === 'delete' ? left++ : right++;
      const row = (rows[index] ??= {});
      if (line.tag === 'delete') row.left = line;
      else row.right = line;
    }
  }
  return rows;
}

function Cell({ line, side }: { line?: DiffLine; side: 'left' | 'right' | 'both' }) {
  if (!line) return <div className="gap-cell" aria-hidden="true" />;
  return (
    <div className="revision-cell" data-kind={line.tag}>
      {side !== 'right' && <span>{line.oldIndex}</span>}
      {side !== 'left' && <span>{line.newIndex}</span>}
      <span>{line.tag === 'insert' ? '+' : line.tag === 'delete' ? '-' : ''}</span>
      <code>{line.content.replace(/\r?\n$/, '')}</code>
    </div>
  );
}

export function RevisionDiff({ diff, path }: { diff: LineDiff; path: string }) {
  const [split, setSplit] = useState(true);
  return (
    <section className="revision" aria-label="Changes">
      <header>
        <Config width={17} height={17} />
        <code className="flex-1 truncate" title={path}>
          {path}
        </code>
        <span className="font-mono text-(--negative)">-{diff.deletions}</span>
        <span className="font-mono text-(--positive)">+{diff.additions}</span>
        <div className="revision-actions">
          <IconButton title="Unified diff" aria-pressed={!split} onClick={() => setSplit(false)}>
            <SplitRows />
          </IconButton>
          <IconButton title="Split diff" aria-pressed={split} onClick={() => setSplit(true)}>
            <SplitColumns />
          </IconButton>
        </div>
      </header>
      {diff.lines.length === 0 ? (
        <p className="p-4">Both revisions are empty.</p>
      ) : split ? (
        pairLines(diff.lines).map(({ left, right }, i) => (
          <div key={i} className="revision-pair">
            <Cell line={left} side="left" />
            <Cell line={right} side="right" />
          </div>
        ))
      ) : (
        diff.lines.map((line, i) => <Cell key={i} line={line} side="both" />)
      )}
    </section>
  );
}
