<template>
  <section class="dashboard-page">
    <section v-if="permissionAuth.userInfo?.businessAvailable === false" class="dashboard-page__availability" role="alert">
      <span class="availability-icon" aria-hidden="true"><i class="ri-error-warning-line" /></span>
      <div>
        <strong>{{ t('dashboard.businessUnavailable') }}</strong>
        <p>{{ t('dashboard.businessUnavailableHint') }}</p>
      </div>
    </section>
    <el-skeleton v-if="loading" :rows="6" animated :aria-label="t('dashboard.loading')" />

    <template v-else>
      <AdminHero :title="t('dashboard.title')" icon="ri-dashboard-3-line" />
      <VerifyEntry v-if="canAccess('kyc')" />
      <div class="dashboard-page__balances">
        <BalanceCard
          v-for="item in balances"
          :key="item.code"
          v-bind="item"
          :class="{ 'dashboard-page__balance--wide': balances.length === 1 }"
        />
        <div class="dashboard-page__todo">
          <div class="dashboard-page__todo-head">
            <el-icon class="dashboard-page__todo-icon"><BellFilled /></el-icon>
            <strong>{{ t('dashboard.pendingItems') }}</strong>
          </div>
          <div class="dashboard-page__todo-body">
            <div class="dashboard-page__todo-count">
              <span>{{ pendingCount }}</span>
              <em>{{ t('dashboard.pending') }}</em>
            </div>
            <div class="dashboard-page__todo-scope">
              <button
                v-for="item in pendingCategories"
                :key="item.key"
                type="button"
                class="dashboard-page__todo-link"
                :disabled="item.count === 0"
                @click="openPendingCategory(item.route)"
              >
                <span>{{ item.label }}</span>
                <i class="ri-arrow-right-s-line" aria-hidden="true" />
              </button>
              <span v-if="!pendingCategories.length">—</span>
            </div>
          </div>
        </div>
      </div>

      <div class="dashboard-page__actions">
        <QuickActionCard
          v-for="item in visibleQuickActions"
          :key="item.title"
          :icon="item.icon"
          :title="item.title"
          @click="openQuickAction(item.route)"
        />
      </div>

      <div class="dashboard-page__content">
        <RecentTransactions :transactions="recentTransactions" />
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { usePermission } from '@/composables/usePermission';
const { canAccess, can } = usePermission();
import { useAuthStore as usePermissionAuth } from '@/stores/modules/auth';
const permissionAuth = usePermissionAuth();
import { computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter, type RouteLocationRaw } from 'vue-router';
import { usePageLoading } from '@/composables/usePageLoading';
import { useAuthStore } from '@/stores/modules/auth';
import { ArrowDown, BellFilled, Switch, Upload, UserFilled } from '@element-plus/icons-vue';
import BalanceCard from './components/BalanceCard.vue';
import QuickActionCard from './components/QuickActionCard.vue';
import RecentTransactions from './components/RecentTransactions.vue';
import VerifyEntry from '../verify/components/VerifyEntry.vue';
import { useDashboard } from './composables/useDashboard';

const { loading, balances, pendingCount, pendingCategories, recentTransactions, loadOverview } =
  useDashboard();
usePageLoading(loading);
const router = useRouter();
const authStore = useAuthStore();
const { t } = useI18n();

function openPendingCategory(name: string) {
  void router.push({ name, query: { status: '0' }, hash: name === 'Whitelist' ? '' : '#records' });
}

const quickActions = computed(() => [
  ...(authStore.cryptoEnabled
    ? [
        { icon: ArrowDown, title: t('menu.deposit'), route: { name: 'Deposit' } },
        { icon: Switch, title: t('menu.exchange'), route: { name: 'Exchange' } },
      ]
    : []),
  {
    icon: UserFilled,
    title: t('menu.whitelist'),
    route: { name: 'Whitelist', query: { action: 'create' } },
  },
  {
    icon: Upload,
    title: t('menu.withdrawal'),
    route: { name: 'Withdrawal' },
  },
]);

const visibleQuickActions = computed(() =>
  quickActions.value.filter(
    (a) =>
      can(
        (
          {
            Deposit: 'deposit.address',
            Exchange: 'exchange.submit',
            Withdrawal: 'withdrawal.submit',
            Whitelist: 'whitelist.create',
          } as Record<string, string>
        )[String(a.route.name)] || '',
      ) &&
      canAccess(
        (
          {
            Deposit: 'deposit',
            Exchange: 'exchange',
            Withdrawal: 'withdrawal',
            Whitelist: 'whitelist',
            Verify: 'kyc',
          } as Record<string, string>
        )[String(a.route.name)] || 'account',
      ),
  ),
);
function openQuickAction(route: RouteLocationRaw) {
  void router.push(route);
}

onMounted(loadOverview);
</script>

<style scoped lang="scss">
.dashboard-page__availability {
  display: grid;
  grid-template-columns: 48px minmax(0, 1fr);
  align-items: center;
  gap: 16px;
  margin-bottom: 24px;
  padding: 17px 20px;
  border: 1px solid #f3b8bd;
  border-left: 4px solid #dc3d51;
  border-radius: 15px;
  background: linear-gradient(105deg, #fff3f4 0%, #fff 72%);
  box-shadow: 0 10px 28px rgb(190 48 66 / 8%);
  .availability-icon { display:grid; width:46px; height:46px; place-items:center; border-radius:13px; color:#fff; background:linear-gradient(135deg,#f06474,#c92e43); font-size:22px; box-shadow:0 8px 18px rgb(201 46 67 / 20%); }
  strong { color:#a92134; font-size:15px; }
  p { margin:5px 0 0; color:#83535a; font-size:13px; line-height:1.55; }
  @media(max-width:600px) { grid-template-columns:42px minmax(0,1fr); margin-bottom:16px; padding:15px; .availability-icon {width:40px;height:40px;border-radius:11px;} }
}
.dashboard-page {
  position: relative;
  min-width: 0;

  padding-top: 4px;

  &__banner {
    position: relative;
    height: 110px;
    margin: 0 0 18px;
    overflow: hidden;
    background:
      radial-gradient(circle at 92% 50%, rgb(40 120 255 / 14%), transparent 35%),
      radial-gradient(circle at 60% 100%, rgb(16 170 164 / 12%), transparent 40%),
      linear-gradient(135deg, #eaf6ff 0%, #f5fbff 60%, #ffffff 100%);
    border: 1px solid #e6f0f8;
    border-radius: 16px;
  }

  &__banner-orbit {
    position: absolute;
    top: 50%;
    right: 8%;
    border: 1px dashed rgb(40 120 255 / 25%);
    border-radius: 50%;
    transform: translate(0, -50%);

    &--outer {
      width: 220px;
      height: 220px;
    }

    &--inner {
      width: 140px;
      height: 140px;
      border-color: rgb(16 170 164 / 25%);
    }
  }

  &__banner-coin {
    position: absolute;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    color: #ffffff;
    font-weight: 800;
    box-shadow: 0 8px 18px rgb(16 80 130 / 18%);

    &--yuan {
      top: 16px;
      right: 16%;
      width: 44px;
      height: 44px;
      background: linear-gradient(135deg, #4fc6d5, #2a8fb8);
      font-size: 22px;
    }

    &--dollar {
      top: 6px;
      right: 4%;
      width: 38px;
      height: 38px;
      background: linear-gradient(135deg, #5fb8e3, #3a7fc0);
      font-size: 18px;
    }

    &--euro {
      top: 60%;
      right: 22%;
      width: 32px;
      height: 32px;
      background: linear-gradient(135deg, #6fc8d9, #3a92b8);
      font-size: 16px;
    }

    &--bitcoin {
      bottom: 12px;
      right: 10%;
      width: 36px;
      height: 36px;
      background: linear-gradient(135deg, #4ec0d0, #2c8eb0);
      font-size: 18px;
    }
  }

  &__balances {
    position: relative;
    z-index: 1;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 20px;
    margin-bottom: 18px;
  }

  &__balance--wide {
    grid-column: 1 / -2;
  }

  &__todo {
    grid-column: 4;
    min-width: 0;
    padding: 22px 24px;
    background: #ffffff;
    border: 1px solid #dfe7ef;
    border-radius: 16px;
    box-shadow: 0 14px 30px rgb(16 30 54 / 6%);
  }

  &__todo-head {
    display: flex;
    align-items: center;
    gap: 8px;
    color: #28384f;
    font-weight: 800;
  }

  &__todo-body {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, auto);
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 20px;
  }

  &__todo-scope {
    display: flex;
    min-width: 0;
    flex-direction: column;
    align-items: stretch;
    justify-self: end;
    gap: 6px;
    color: #66758b;
    font-size: 13px;
    font-weight: 600;
  }

  &__todo-link {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    min-height: 28px;
    padding: 3px 0;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: #397f7b;
    font: inherit;
    text-align: right;
    line-height: 1.5;
    cursor: pointer;
    text-decoration: none;
    text-underline-offset: 3px;
    transition: color 0.2s;

    i {
      flex-shrink: 0;
      font-size: 16px;
      opacity: 0.7;
    }

    &:hover:not(:disabled),
    &:focus-visible {
      color: #236560;
      span {
        text-decoration: underline;
      }
    }

    &:focus-visible {
      outline: 2px solid #397f7b;
      outline-offset: 3px;
    }

    &:disabled {
      color: #66758b;
      text-decoration: none;
      cursor: default;
      pointer-events: none;
      i {
        visibility: hidden;
      }
    }
  }

  &__todo-icon {
    color: #ff852f;
    font-size: 18px;
  }

  &__todo-count {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    min-width: 0;

    span {
      color: #f06d2f;
      font-size: 44px;
      font-weight: 800;
      line-height: 1;
      letter-spacing: -1.5px;
      font-variant-numeric: tabular-nums;
      overflow-wrap: anywhere;
    }

    em {
      color: #a87759;
      font-style: normal;
      font-size: 12px;
      font-weight: 500;
    }
  }

  &__actions {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 20px;
    margin-bottom: 22px;
  }

  &__content {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 22px;
  }

  @include narrow {
    &__balances,
    &__actions {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    &__banner {
      height: 96px;
    }

    &__todo {
      grid-column: auto;
    }

    &__banner-orbit--outer {
      width: 180px;
      height: 180px;
    }

    &__banner-orbit--inner {
      width: 110px;
      height: 110px;
    }
  }

  @include mobile {
    &__todo,
    &__balance--wide {
      grid-column: auto;
    }

    &__balances,
    &__actions {
      gap: 12px;
    }

    &__balances,
    &__actions {
      grid-template-columns: 1fr;
    }

    &__banner {
      height: 84px;
    }

    &__banner-orbit {
      right: -6%;

      &--outer {
        width: 140px;
        height: 140px;
      }

      &--inner {
        width: 90px;
        height: 90px;
      }
    }

    &__banner-coin {
      &--yuan {
        width: 36px;
        height: 36px;
        font-size: 18px;
      }

      &--dollar {
        width: 30px;
        height: 30px;
        font-size: 14px;
      }

      &--euro {
        width: 26px;
        height: 26px;
        font-size: 12px;
      }

      &--bitcoin {
        width: 30px;
        height: 30px;
        font-size: 14px;
      }
    }
  }
}
</style>
