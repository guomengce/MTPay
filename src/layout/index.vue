<template>
  <div
    class="app-layout"
    :class="{ 'is-mobile': isMobile, 'is-collapsed': appStore.sidebarCollapsed }"
  >
    <AppAside class="app-layout__aside" />
    <div
      v-if="isMobile && !appStore.sidebarCollapsed"
      class="app-layout__mask"
      @click="appStore.toggleSidebar"
    />
    <section class="app-layout__body">
      <AppHeader />
      <PageProgress />
      <AppMain />
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from 'vue';

import AppAside from './components/AppAside.vue';
import AppHeader from './components/AppHeader.vue';
import AppMain from './components/AppMain.vue';
import PageProgress from './components/PageProgress.vue';
import { useAppStore } from '@/stores/modules/app';
import { useRouteStore } from '@/stores/modules/route';
import { featureRoutes } from '@/router/modules';
import { useAuthStore } from '@/stores/modules/auth';

const appStore = useAppStore();
const routeStore = useRouteStore();
const authStore = useAuthStore();
const isMobile = computed(() => appStore.device === 'mobile');

function syncDevice() {
  appStore.setDevice(window.innerWidth <= 768 ? 'mobile' : 'desktop');
}

onMounted(() => {
  routeStore.generateMenus(featureRoutes);
  syncDevice();
  window.addEventListener('resize', syncDevice);
});
watch(()=>authStore.userInfo,()=>routeStore.generateMenus(featureRoutes));

onBeforeUnmount(() => {
  window.removeEventListener('resize', syncDevice);
});
</script>

<style scoped lang="scss">
.app-layout {
  position: relative;
  display: flex;
  width: 100%;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  background: var(--portal-bg);

  &__aside {
    width: var(--portal-aside-width);
    flex: 0 0 var(--portal-aside-width);
    transition:
      width 0.2s ease,
      flex-basis 0.2s ease,
      transform 0.2s ease;
  }

  &__body {
    display: flex;
    flex: 1;
    min-width: 0;
    min-height: 0;
    height: 100%;
    flex-direction: column;
    background: var(--portal-bg);
  }

  &__mask {
    position: fixed;
    inset: 0;
    z-index: 19;
    background: rgb(15 23 42 / 35%);
  }

  &.is-collapsed:not(.is-mobile) {
    .app-layout__aside {
      width: var(--portal-aside-width);
      flex-basis: var(--portal-aside-width);
    }
  }

  @include narrow {
    .app-layout__aside {
      width: var(--portal-aside-width);
      flex-basis: var(--portal-aside-width);
    }
  }

  @include mobile {
    position: fixed;
    top: var(--app-viewport-top, 0px);
    left: 0;
    height: var(--app-viewport-height, 100dvh);
    padding: env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px) env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px);

    .app-layout__aside {
      position: fixed;
      inset: var(--app-viewport-top, 0px) auto auto 0;
      height: var(--app-viewport-height, 100dvh);
      padding-top: env(safe-area-inset-top, 0px);
      padding-bottom: env(safe-area-inset-bottom, 0px);
      z-index: 20;
      width: var(--portal-aside-width);
      flex-basis: var(--portal-aside-width);
      transform: translateX(0);
    }

    &.is-collapsed {
      .app-layout__aside {
        transform: translateX(-100%);
      }
    }
  }
}
</style>
