import request from '../request';
export interface Page<T> {
  data: T[];
  total: number;
  current_page: number;
  per_page: number;
}
export interface TeamRoleSummary {
  id: number;
  name: string;
  description: string | null;
  member_count: number;
  created_at: string;
}
export interface TeamRole extends TeamRoleSummary {
  menus: string[];
  actions: string[];
}
export interface TeamMember {
  two_factor_enabled?: boolean | 0 | 1 | '0' | '1' | null;
  id: number;
  name: string;
  email: string;
  role_id: number;
  role_name: string;
  status: string;
  status_name: string;
  invited_at: string;
  joined_at: string | null;
  invitation_id: number | null;
}
export interface Invitation {
  company_name: string;
  inviter: string;
  name: string;
  email: string;
  role_name: string;
  status: 'pending' | 'expired' | 'revoked' | 'accepted';
  expires_at: string;
  can_accept: boolean;
}
export interface MailResult {
  mail: { status: number };
  expires_at: string;
}
const get = <T>(path: string, params?: object) =>
  request.get<unknown, T>('/web/' + path, { params });
const post = <T>(path: string, data: object) => request.post<unknown, T>('/web/' + path, data);
export const getTeamPermissionCatalog = () =>
  get<Record<string, unknown>>('getTeamPermissionCatalog');
export const getTeamRoleList = (params: object) =>
  get<Page<TeamRoleSummary>>('getTeamRoleList', params);
export const getTeamRoleInfo = (id: number) => get<TeamRole>('getTeamRoleInfo', { id });
export const saveTeamRole = (data: {
  id?: number;
  name: string;
  description: string;
  menus: string[];
  actions: string[];
}) => post<TeamRole>('saveTeamRole', data);
export const deleteTeamRole = (id: number) => post('deleteTeamRole', { id });
export const getTeamMemberList = (params: object) =>
  get<Page<TeamMember>>('getTeamMemberList', params);
export const inviteTeamMember = (data: { name: string; email: string; role_id: number }) =>
  post<MailResult>('inviteTeamMember', data);
export const changeTeamMemberRole = (id: number, role_id: number) =>
  post<TeamMember>('changeTeamMemberRole', { id, role_id });
export const setTeamMemberStatus = (id: number, status: 1 | 2) =>
  post<TeamMember>('setTeamMemberStatus', { id, status });
export const removeTeamMember = (id: number) => post('removeTeamMember', { id });
export const resendTeamInvitation = (invitation_id: number) =>
  post<MailResult>('resendTeamInvitation', { invitation_id });
export const revokeTeamInvitation = (invitation_id: number) =>
  post('revokeTeamInvitation', { invitation_id });
export const getTeamInvitation = (token: string) => get<Invitation>('getTeamInvitation', { token });
export const sendTeamInvitationCode = (token: string) =>
  post<{ expires_in: number; resend_after: number }>('sendTeamInvitationCode', { token });
export const acceptTeamInvitation = (data: {
  token: string;
  code: string;
  password: string;
  password_confirmation: string;
}) => post<{ email: string }>('acceptTeamInvitation', data);

export const disableTeamMemberTwoFactor = (id: number) =>
  post<unknown>('disableTeamMemberTwoFactor', { id });
