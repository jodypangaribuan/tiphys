import type { PreviewHost } from './types';

// Offline layout fixtures. Never merge these with the user's SSH profiles.
export const demoHosts: PreviewHost[] = (
  [
    ['web-prod-01', 'Production', 11, 24],
    ['web-prod-02', 'Production', 12, 26],
    ['db-primary', 'Production', 21, 31],
    ['redis-01', 'Production', 22, 22],
    ['api-staging', 'Staging', 42, 38],
    ['worker-staging', 'Staging', 43, 36],
    ['dev-box', 'Development', 61, 14],
    ['docker-lab', 'Development', 65, 12],
  ] as const
).map(([name, group, ip, latency]) => ({
  id: name,
  alias: name,
  group,
  address: '192.0.2.' + ip,
  user: 'deploy',
  latency,
}));

export const historyRows = [
  ['14:32:05', 'docker ps', '0.14s'],
  ['14:31:42', 'fastfetch', '0.06s'],
  ['14:28:09', 'systemctl status nginx', '0.18s'],
  ['14:21:37', 'df -h', '0.04s'],
];
export const containers = [
  ['4ee76bb7', 'nginx:1.27', 'Up 6 days', '80', 'gateway'],
  ['cd930fd9', 'node:22-alpine', 'Up 6 days', '3000', 'web-app'],
  ['b30a0c85', 'redis:7.4', 'Up 12 days', '6379', 'cache'],
];
export const metrics = [
  {
    label: 'CPU',
    value: '24%',
    color: '#ff8852',
    points: [
      12, 15, 13, 14, 18, 15, 13, 23, 17, 22, 15, 13, 14, 12, 16, 21, 18, 14, 34, 28, 22, 25, 18,
      16, 17, 20, 15, 24, 19, 21, 30, 26, 22, 24, 16, 15, 19, 18, 21, 24,
    ],
  },
  {
    label: 'Memory',
    value: '3.2 / 8 GB',
    color: '#d1d1d1',
    points: [
      30, 30, 31, 31, 30, 32, 30, 32, 33, 34, 33, 31, 32, 32, 38, 37, 37, 39, 38, 37, 37, 39, 38,
      39, 37, 37, 35, 35, 35, 39, 40, 41, 39, 39, 40, 39, 38, 40, 39, 40,
    ],
  },
  {
    label: 'Network',
    value: '1.8 MB/s',
    color: '#e1b26d',
    points: [
      5, 10, 6, 5, 8, 12, 24, 8, 9, 7, 9, 6, 8, 11, 7, 9, 14, 24, 34, 10, 5, 7, 12, 8, 10, 6, 4, 9,
      16, 14, 8, 13, 7, 6, 11, 12, 25, 18, 12, 16,
    ],
  },
];
