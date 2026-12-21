import { useId, type ReactNode, type ButtonHTMLAttributes } from 'react';
import { metrics } from '@/shared/preview';

export function IconButton({
  title,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { title: string }) {
  return (
    <button type="button" title={title} aria-label={title} className="icon-button" {...props}>
      {children}
    </button>
  );
}
export function Action({ children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className="action" {...props}>
      {children}
    </button>
  );
}
export function Tool({
  title,
  sub,
  actions,
  children,
}: {
  title: string;
  sub?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="tool">
      <div className="tool-heading">
        <div>
          <h1>{title}</h1>
          {sub && <p>{sub}</p>}
        </div>
        <div className="flex flex-wrap gap-2">{actions}</div>
      </div>
      {children}
    </section>
  );
}
export function Rows({
  head,
  rows,
  onPick,
  selected,
}: {
  head: string[];
  rows: readonly (readonly ReactNode[])[];
  onPick?: (i: number) => void;
  selected?: number;
}) {
  return (
    <div className="overflow-auto">
      <table>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={i}
              data-selected={selected === i}
              onClick={onPick ? () => onPick(i) : undefined}
              className={onPick ? 'cursor-pointer' : ''}
            >
              {row.map((v, j) => (
                <td key={j}>
                  {!j && onPick ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onPick(i);
                      }}
                    >
                      {v}
                    </button>
                  ) : (
                    v
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function Options({ rows }: { rows: readonly (readonly [string, ReactNode])[] }) {
  return (
    <dl className="options">
      {rows.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
export function Charts() {
  const id = useId();
  return (
    <div className="charts">
      {metrics.map(({ label, value, color, points }, i) => {
        const low = Math.min(...points) - 4;
        const span = Math.max(...points) - low;
        const path = points
          .map(
            (n, k) =>
              (k ? 'L' : 'M') +
              ((k * 220) / (points.length - 1)).toFixed(1) +
              ' ' +
              (39 - (34 * (n - low)) / span).toFixed(1),
          )
          .join(' ');
        return (
          <figure key={label}>
            <figcaption>
              <span>{label}</span>
              <strong>{value}</strong>
            </figcaption>
            <svg viewBox="0 0 220 40" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id={id + i} x2="0" y2="1">
                  <stop stopColor={color} stopOpacity=".24" />
                  <stop offset="1" stopColor={color} stopOpacity=".01" />
                </linearGradient>
              </defs>
              <path d={path + ' L220 40 H0 Z'} fill={'url(#' + id + i + ')'} />
              <path
                d={path}
                stroke={color}
                fill="none"
                vectorEffect="non-scaling-stroke"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
          </figure>
        );
      })}
    </div>
  );
}
