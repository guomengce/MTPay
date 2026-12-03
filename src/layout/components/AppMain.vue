<template>
  <main class="app-main" :class="{ 'app-main--contained': route.name === 'Whitelist' }">
    <router-view v-slot="{ Component, route }">
      <KycAccessGate v-if="kycRequired">
        <component :is="Component" :key="route.fullPath" />
      </KycAccessGate>
      <component v-else :is="Component" :key="route.fullPath" />
    </router-view>
  </main>
</template>

<script setup lang="ts">
import { useRoute } from 'vue-router';
import { computed } from 'vue';
import KycAccessGate from '@/components/common/KycAccessGate.vue';

const route = useRoute();
const kycRequired = computed(() =>
  ['Deposit', 'FiatDeposit', 'Exchange', 'Withdrawal'].includes(String(route.name)),
);
</script>

<style scoped lang="scss">
.app-main {
  flex: 1;
  min-width: 0;
  overscroll-behavior: contain;
  min-height: 0;
  overflow: auto;
  padding: 24px;
  background: var(--portal-bg);

  &--contained {
    overflow: hidden;
  }

  @include narrow {
    padding: 20px;

    &.app-main--contained {
      overflow: auto;
    }
  }

  @include mobile {
    padding: 14px;

    &.app-main--contained {
      overflow: auto;
    }
  }
}
</style>
