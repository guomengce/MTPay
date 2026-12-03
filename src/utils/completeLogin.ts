import type { AgentLoginResult } from '@/api/modules/auth';
import { useAuthStore } from '@/stores/modules/auth';
import { clearLoginChallenge, validLoginResult } from './loginChallenge';
export function completeLogin(result: AgentLoginResult) {
  if (!validLoginResult(result)) throw new Error('Invalid login response');
  useAuthStore().login({
    token: result.token,
    userInfo: {
      id: String(result.account_id ?? result.id),
      name: result.is_owner === false ? (result.member_name?.trim() || result.email) : result.company_name,
      role: result.portal,
      agentCode: result.agent_code,
      companyName: result.company_name,
      email: result.email,
      phone: result.phone,
      status: result.status,
      statusName: result.status_name,
      activatedAt: result.activated_at,
      lastLoginAt: result.last_login_at,
      isOwner: result.is_owner,
      accountId: result.account_id,
      agentId: result.agent_id,
      memberName: result.member_name,
      teamRole: result.role,
      menus: result.menus,
      actions: result.actions,
      businessAvailable: result.business_available,
      cryptoEnabled: Boolean(result.crypto_enabled),
    },
  });
  clearLoginChallenge();
}
