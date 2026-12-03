import { usePermission, routeModule } from '@/composables/usePermission';
import { setPendingDestination } from '@/utils/loginDestination';
import { getLoginChallenge, clearLoginChallenge } from '@/utils/loginChallenge';
import router from '@/router';
import { useAuthStore } from '@/stores/modules/auth';
import { usePageLoadingStore } from '@/stores/modules/pageLoading';
import { fetchAgentProfile } from '@/api/modules/auth';

let initialNavigation = true;

router.beforeEach(async (to) => {
  if (initialNavigation) usePageLoadingStore().startRoute();
  const authStore = useAuthStore();
  if (to.meta?.requiresAuth) setPendingDestination(to.fullPath);
  // 仅当前运行期间已成功取得用户资料，才可确认会话有效并跳过登录页。
  // 本地存储里单独存在 Token 不代表它仍有效。
  if (
    (to.name === 'Login' || to.name === 'TwoFactor') &&
    authStore.isLoggedIn &&
    authStore.profileReady
  ) {
    return { path: '/dashboard', replace: true };
  }

  if (to.meta?.requiresAuth && !authStore.isLoggedIn) {
    return {
      name: 'Login',
      query: {
        redirect: to.fullPath,
      },
      replace: true,
    };
  }
  if (to.meta?.requiresAuth && authStore.isLoggedIn) {
    const result = await fetchAgentProfile();
    authStore.setUserInfo({
      id: String(result.account_id ?? result.id),
      name: result.is_owner === false ? (result.member_name?.trim() || result.email) : result.company_name,
      role: 'agent',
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
    });
  }
  if (
    to.meta?.requiresAuth &&
    !['Forbidden', 'NotFound', 'LegalDocument'].includes(String(to.name)) &&
    !usePermission().canAccess(routeModule(to.path))
  )
    return { path: '/403', replace: true };
  if (to.meta?.cryptoOnly && !authStore.cryptoEnabled) return { path: '/dashboard', replace: true };

  if (to.name === 'TwoFactor' && !getLoginChallenge()) return { name: 'Login', replace: true };
  if (to.name !== 'TwoFactor') clearLoginChallenge();
  return true;
});

router.afterEach((_to, _from, failure) => {
  if (!failure) setPendingDestination();
  if (!initialNavigation) return;
  initialNavigation = false;
  usePageLoadingStore().finishRoute();
});
router.onError(() => {
  if (!initialNavigation) return;
  initialNavigation = false;
  usePageLoadingStore().finishRoute();
});
