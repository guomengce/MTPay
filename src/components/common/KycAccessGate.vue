<template>
  <el-skeleton v-if="loading" :rows="6" animated />
  <slot v-else-if="isVerified" />
  <section v-else class="kyc-gate">
    <div class="kyc-gate__card">
      <div class="kyc-gate__art" aria-hidden="true">
        <div class="kyc-gate__document"><strong>KYC</strong><span /><span /><span /></div>
        <span class="kyc-gate__symbol is-danger">
          <el-icon><Close /></el-icon>
        </span>
      </div>
      <h1>{{ copy.title }}</h1>
      <StatusBadge :label="`${copy.current}：${copy.unverified}`" type="danger" />
      <el-button type="primary" size="large" @click="router.push({ name: 'Verify' })">
        {{ copy.action }} <el-icon><ArrowRight /></el-icon>
      </el-button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { ArrowRight, Close } from '@element-plus/icons-vue';
import StatusBadge from '@/components/admin/StatusBadge.vue';
import { fetchKycStatus } from '@/api/modules/verify';

const route = useRoute();
const router = useRouter();
const { locale } = useI18n();
const loading = ref(true);
const isVerified = ref(false);
let requestVersion = 0;
const copy = computed(() =>
  locale.value.startsWith('en')
    ? {
        title: 'Complete business verification to continue',
        current: 'Current status',
        action: 'Go to verification center',
        unverified: 'Not Verified',
      }
    : locale.value.startsWith('zh-CN')
      ? {
          title: '完成企业认证后即可使用',
          current: '当前状态',
          action: '前往认证中心',
          unverified: '未认证',
        }
      : {
          title: '完成企業認證後即可使用',
          current: '目前狀態',
          action: '前往認證中心',
          unverified: '未認證',
        },
);
watch(
  () => route.fullPath,
  async () => {
    const version = ++requestVersion;
    loading.value = true;
    try {
      const info = await fetchKycStatus();
      if (version === requestVersion) isVerified.value = info?.is_verified === true;
    } catch {
      if (version === requestVersion) isVerified.value = false;
    } finally {
      if (version === requestVersion) loading.value = false;
    }
  },
  { immediate: true },
);
</script>

<style scoped lang="scss">
.kyc-gate {
  display: grid;
  min-height: min(680px, calc(100vh - 150px));
  padding: 32px;
  place-items: center;
  border-radius: 20px;
  background:
    radial-gradient(circle at 100% 0, #def4fc, transparent 40%),
    radial-gradient(circle at 0 100%, #e0f3fb, transparent 45%);
}
.kyc-gate__card {
  display: flex;
  width: 100%;
  max-width: 1100px;
  flex-direction: column;
  align-items: center;
  gap: 28px;
  padding: 56px 28px;
  border: 1px solid #edf4fa;
  border-radius: 28px;
  background: #fff;
  box-shadow: 0 16px 45px rgb(34 92 143 / 10%);
  text-align: center;
}
.kyc-gate__art {
  position: relative;
  width: 190px;
  height: 180px;
  padding: 10px;
  border-radius: 50%;
  background: #eff8fe;
}
.kyc-gate__document {
  display: grid;
  width: 130px;
  gap: 12px;
  padding: 22px;
  border-radius: 18px;
  background: linear-gradient(#fff, #e8f4ff);
  box-shadow: 0 6px 18px rgb(66 164 240 / 20%);
  strong {
    color: #10afcb;
    font-size: 32px;
  }
  span {
    height: 8px;
    border-radius: 5px;
    background: #cfe4fc;
  }
  span:last-child {
    width: 60%;
  }
}
.kyc-gate__symbol {
  position: absolute;
  right: 0;
  bottom: 10px;
  display: grid;
  width: 60px;
  height: 60px;
  place-items: center;
  border: 6px solid #fff;
  border-radius: 50%;
  color: #fff;
  font-size: 30px;
  &.is-danger {
    background: #ff5b66;
  }
  &.is-pending {
    background: #eca52b;
  }
}
.kyc-gate h1 {
  margin: 0;
  color: var(--portal-text);
  font-size: clamp(24px, 3vw, 36px);
  line-height: 1.4;
}
.kyc-gate :deep(.status-badge) {
  height: auto;
  min-height: 40px;
  padding: 10px 20px;
  font-size: 16px;
  white-space: normal;
}
.kyc-gate .el-button {
  min-width: 220px;
  height: 52px;
  margin-top: 8px;
  font-size: 17px;
  gap: 10px;
}
@include mobile {
  .kyc-gate {
    min-height: 480px;
    padding: 12px;
  }
  .kyc-gate__card {
    gap: 24px;
    padding: 36px 18px;
    border-radius: 18px;
  }
  .kyc-gate .el-button {
    width: 100%;
    min-width: 0;
  }
}
</style>
