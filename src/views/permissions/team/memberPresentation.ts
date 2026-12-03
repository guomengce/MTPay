import type { TeamMember } from '@/api/modules/team';
export const twoFactorEnabled = (row: TeamMember) =>
  row.two_factor_enabled === true || row.two_factor_enabled === 1 || row.two_factor_enabled === '1';
export const hasTwoFactorStatus = (row: TeamMember) =>
  [true, false, 1, 0, '1', '0'].includes(row.two_factor_enabled as boolean | number | string);
export const canDisableTwoFactor = (row: TeamMember) =>
  ['active', 'paused'].includes(row.status) && twoFactorEnabled(row);
