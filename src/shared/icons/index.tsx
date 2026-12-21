import type { ReactElement } from 'react';

type Props = { size?: number; className?: string };
export type TiphysIcon = (props: Props) => ReactElement;

// 20-unit grid. The outline carries the silhouette. The solid path marks
// the moving part or point of interest, even when rendered in one color.
function draw(outline: string, signal?: string, shade?: string): TiphysIcon {
  return function Glyph({ size = 20, className }: Props) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 20 20"
        width={size}
        height={size}
        className={className}
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        {shade && <path fill="currentColor" opacity=".21" d={shade} />}
        {outline && (
          <path
            stroke="currentColor"
            strokeWidth="1.55"
            strokeLinecap="round"
            strokeLinejoin="round"
            d={outline}
          />
        )}
        {signal && <path fill="var(--signal, currentColor)" fillRule="evenodd" d={signal} />}
      </svg>
    );
  };
}

// Work areas. Sloping bows and pointed needles echo the sails on the app mark.
export const Fleet = draw(
  'M2 10 6 4h8l4 6v5l-2 2H4l-2-2zM2 10h16M6 7h4',
  'M4.5 12.5h6l-1.2 2H4.5zM14 12.5h2v2h-2z',
  'M2 10 6 4h8l4 6z',
);
export const Archive = draw(
  'M2 5.5h5L9.5 8H18v6l-2.5 2.5H2zM5 2.5h4l2.5 2.5H17',
  'M4.5 11h7l-1.7 2H4.5z',
  'M2 8h16v6l-2.5 2.5H2z',
);
export const Gauge = draw(
  'M4 16a8 8 0 1 1 12 0M4 10h1.5M10 4.5V6M14.5 10H16M7 17h6',
  'M8.4 10.2 14 6l-2.5 6.3a1.9 1.9 0 1 1-3.1-2.1z',
);
export const Routes = draw(
  'M7 5.5H5a2.5 2.5 0 0 0 0 5h10a2.5 2.5 0 0 1 0 5h-3M2 15.5l2.5-2.4L7 15.5 4.5 18z',
  'M10.5 5.5 18 2l-2 7-1.6-2.5z',
);
export const Operations = draw(
  'M3 3.5h8l-3 4H3zM3 12.5h5l3 4H3z',
  'M10 10 17.5 4v12z',
  'M3 3.5h8l-3 4H3zM3 12.5h5l3 4H3z',
);
export const Shield = draw(
  'M10 2 17 5v4q0 5-7 9-7-4-7-9V5z',
  'M10 5.3 14.3 7v2q0 3-4.3 5.9z',
  'M10 5.3 5.7 7v2q0 3 4.3 5.9z',
);
export const Relay = draw(
  'M2 6l3-3 3 3-3 3zM8 6h6q3 0 3 3v1M12 14H6q-3 0-3-3M9 12l-2 2 2 2',
  'M15 10.5 19 14l-4 4-4-4z',
);
export const Helm = draw(
  'M16 10A6 6 0 1 1 4 10a6 6 0 0 1 12 0M10 1.5V5m0 10v3.5M1.5 10H5m10 0h3.5M4 4l2 2m8 8 2 2M4 16l2-2m8-8 2-2',
  'M10 7.1 12.9 10 10 12.9 7.1 10z',
);

// Hosts and terminal
export const Terminal = draw(
  'M2 3.5h13l3 3v10H5l-3-3zM5.5 7 9 10l-3.5 3',
  'M10.5 11.5H16l-1.3 2h-4.2z',
  'M2 13.5h16v3H5z',
);
export const Host = draw(
  'M2 8V5l2-2h14v5zM2 12h16v3l-2 2H2zM5 5.5h4M5 14.5h4',
  'M13 4.5h2v2h-2zm0 9h2v2h-2z',
);
export const Protocol = draw(
  'M5 3v4h10V3M3.5 7h13v2l-4 4h-5l-4-4zM10 13v4.5',
  'M7.5 8.5h5L11 11H9z',
);
export const Discover = draw(
  'M3 6V3h5m4 0h5v3M3 12v3l2 2h10l2-2v-3M10 3v7',
  'M5 8.5 10 14l5-5.5-5 1.2z',
);
export const Inventory = draw(
  'M2.5 3v11l2 2H7M2.5 6H7M10 4h8l-2 4h-6z',
  'M9.2 12.5h9.6l-2.4 4.7H9.2z',
);
export const Device = draw(
  'M3 13V4h12l2 2v7M1.5 13.5h17L16 17H4z',
  'M6 7h7l-1.5 2H6z',
  'M1.5 13.5h17L16 17H4z',
);
export const Session = draw(
  'M2 6h6M2 10h4M2 14h6M13 3v4m0 6v4M9 10l4-4 4 4-4 4z',
  'M11.5 10 13 8.5l1.5 1.5-1.5 1.5z',
);
export const Keyboard = draw(
  'M1.5 5h15l2 2v8h-15l-2-2zM6 12h8',
  'M4 7.5h2v2H4zm5 0h2v2H9zm5 0h2v2h-2z',
);
export const Sail = draw(
  'M2 14h16l-4 4H6zM9 2v9H2.5z',
  'M11.5 4.5 18 11h-6.5z',
  'M2 14h16l-4 4H6z',
);

// Files and history
export const Folder = draw(
  'M2 4h6l2.5 2.5H18V14l-3 3H2zM2 9h9',
  'M12 8.3h5l-2 1.5h-3z',
  'M2 9h16v5l-3 3H2z',
);
export const OpenFolder = draw(
  'M2 15V4h6l2 2h6v1M2 16l3-6h13l-3 6z',
  'M6 12h6l-1.5 2H5z',
  'M2 16l3-6h13l-3 6z',
);
export const Document = draw('M4 2.5h8l4 4v11H4zM7 10h6M7 13.5h4', 'M11 2v5.5h5.5z');
export const Config = draw('M4 7V2h8l4 4v12H4v-2M6 9l-3 2.5L6 14m4-5 3 2.5-3 2.5', 'M11.5 2v5h5z');
export const Edit = draw(
  'M16 13v4H4V3h6M7 7h2M7 13l1-3 7-7 2.5 2.5-7 7z',
  'M13 5 15.5 2.5 18 5l-2.5 2.5z',
);
export const Transfer = draw('M2 6h13M18 14H5', 'M12 2l6 4-6 4 1.2-4zM8 10l-6 4 6 4-1.2-4z');
export const History = draw('M3 7a7.5 7.5 0 1 1 .2 6M10 6v4l3.5 2', 'M1.5 2.5 2 9l6-1.5z');
export const Compare = draw(
  'M6 2v9m8-2v9M3 14l3-3 3 3-3 3zM9 5H3m8 10h6',
  'M14 1.5 18 5l-4 4-4-4z',
);
export const Scratchpad = draw('M3 4h14v10l-4 4H3zM6 9h8M6 12h4', 'M7 1.5h6l-1 4H6zM12 13h5l-5 5z');

// Monitoring, routes and operations
export const Services = draw('M2 6l8-4 8 4-8 4zM2 10l8 4 8-4M2 14l8 4 8-4', 'M2 6l8-4v8z');
export const Radar = draw('M10 2a8 8 0 1 0 8 8M10 6a4 4 0 1 0 4 4', 'M9 11 13 1.8q4 1.7 5.2 5.2z');
export const Snapshot = draw(
  'M2 6h4l2-3h5l2 3h3v9l-2 2H2zM13 11a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  'M14 7h3v2h-3z',
);
export const Web = draw('M2 3.5h14l2 2v11H2zM2 8h16M12 8v8', 'M4 5h5.5l-1 1.5H4z', 'M12 8h6v8h-6z');
export const Hop = draw('M1.5 10H5L10 5l5 5h3.5M5 10l5 5 5-5', 'M10 7.5 12.5 10 10 12.5 7.5 10z');
export const Tunnel = draw(
  'M2 16V9a8 8 0 0 1 16 0v7M5.5 16V9a4.5 4.5 0 0 1 9 0v7',
  'M7.5 17 10 9l2.5 8z',
);
export const Broadcast = draw(
  'M4 3a8.5 8.5 0 0 0 0 12M16 3a8.5 8.5 0 0 1 0 12M6.5 6a4.5 4.5 0 0 0 0 6m7-6a4.5 4.5 0 0 1 0 6',
  'M8 9a2 2 0 1 1 4 0 2 2 0 0 1-4 0m2 2.5L13 18H7z',
);
export const Memory = draw('M2 5h9l2 2h5v10H2zM5 9l3 2.5L5 14M5 2h8', 'M10 12.5h5l-1.3 2H10z');
export const Snippet = draw(
  'M7 3H5v4l-3 3 3 3v4h2M13 3h2v4l3 3-3 3v4h-2',
  'M10 7.3 12.7 10 10 12.7 7.3 10z',
);
export const Playback = draw('M2 12V4h13l3 3v5M2 16h16', 'M8 6.5v7l5-3.5zM5 14h2v4H5z');
export const Lens = draw(
  'M2 3h16v11l-3 3H2zM2 8h16M2 12.5h16M8 8v9',
  'M4 4.5h8l-2 2H4z',
  'M2 3h16v5H2z',
);

// Security and automation
export const Guard = draw('M3 3h14v6q0 5-7 9-7-4-7-9z', 'M5.5 9 9 10.5 14.8 5 9 14z');
export const Recovery = draw('M6 5a7 7 0 1 1-3 7M3 3v5h5M8 1.5h4', 'M9 6v6l5 1-3-3V6z');
export const Identity = draw(
  'M9 11l-6 6M4 16l2 2m1-5 2 2M8 7l4-5 5 1 1 5-5 4-4-1z',
  'M14 4 16 6l-2 2-2-2z',
);
export const Share = draw('M11 6V3l7 5-7 5v-3c-4 0-6 1-9 4 1-5 4-8 9-8zM5 17h11', 'M12 5v6l4-3z');
export const Team = draw(
  'M2 17v-2q0-4 6-4t6 4v2zM11.5 6A3.5 3.5 0 1 1 4.5 6a3.5 3.5 0 1 1 7 0M14 11q4 0 4 5',
  'M13 3a3 3 0 0 1 0 6q2-3 0-6z',
);
export const Lock = draw(
  'M3 8h14v7l-2 2H3zM6 8V6a4 4 0 0 1 8 0v2',
  'M10 9.8 12 12l-2 3-2-3z',
  'M3 8h14v7l-2 2H3z',
);
export const Assistant = draw(
  'M2 3h14l2 2v9h-6l-5 4v-4H2z',
  'M6 9 9 8l1-3 1 3 3 1-3 1-1 2.5L9 10z',
);
export const Code = draw('M6 6l-4 4 4 4m8-8 4 4-4 4', 'M11 3h2L9 17H7z');
export const Extensions = draw('M2 4h6v5h5v8H4l-2-2zM6 13h3', 'M12 2h6v4l-2 2h-4z');
export const Preferences = draw(
  'M2 5h8m6 0h2M2 15h2m6 0h8M4 15l3-3 3 3-3 3z',
  'M13 1.5 16.5 5 13 8.5 9.5 5z',
);
export const Sync = draw('M2 9a8 8 0 0 1 14-4M18 11a8 8 0 0 1-14 4', 'M17.5 1v6h-6zM2.5 19v-6h6z');
export const Display = draw('M2 3h14l2 2v9H2zM7 17h6m-3-3v3', 'M4 10.5h7L9.5 12H4z');

// Window controls
const frame = 'M2 3.5h13l3 3v10H2z';
export const SidebarPanel = draw(frame + 'M7.5 4v12', 'M3.7 6H6v3H3.7z', 'M2 4h5.5v12H2z');
export const InspectorPanel = draw(
  frame + 'M12.5 4v12',
  'M14 8h2.5v3H14z',
  'M12.5 4H15l3 3v9h-5.5z',
);
export const BottomPanel = draw(frame + 'M2 11.5h16', 'M5 13h6l-1 2H5z', 'M2 12h16v4H2z');
export const SplitColumns = draw('M2 4h6v12H2zM12 4h4l2 2v10h-6z', 'M13.5 11h3v3.5h-3z');
export const SplitRows = draw('M2 3h14l2 2v3H2zM2 12h16v5H2z', 'M4 13.5h6l-1 2H4z');
export const Search = draw(
  'M14.5 8.5a6 6 0 1 1-12 0 6 6 0 0 1 12 0M13 13l4.5 4.5',
  'M5 9q0-4 4-4z',
);
export const PrivacyEye = draw(
  'M1.5 10q8.5-12 17 0-8.5 12-17 0z',
  'M13.2 10a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 0 1 6.4 0M10 10l3-1.2L11 7z',
);
export const Bell = draw(
  'M3 14l2-3V8a5 5 0 1 1 10 0v3l2 3zM10 3V1.5',
  'M7.5 16q2.5 5 5 0z',
  'M3 14l2-3h10l2 3z',
);
export const Switch = draw('M5.5 7 10 3l4.5 4M5.5 13l4.5 4 4.5-4');
export const Expand = draw('M4 7.5l6 5 6-5');
export const Forward = draw('M7.5 4l5 6-5 6');
export const Parent = draw('M10 17V4M4.5 9 10 3.5 15.5 9');
export const Close = draw('M4 4l12 12M4 16 16 4');
export const Add = draw('M3 10h14M10 3v14');
export const Success = draw('M2.5 10 8 15l9-11');
