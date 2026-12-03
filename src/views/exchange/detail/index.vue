<template>
  <main class="business-detail">
    <DetailToolbar :actor="detail?.submitted_by"
      ><el-button class="app-back-button" plain :icon="Back" @click="router.push('/exchange')">{{
        t('exchange.back')
      }}</el-button></DetailToolbar
    >
    <div v-loading="loading" class="business-detail__content">
      <ExchangeDetailContent v-if="detail" :detail="detail" /><el-empty
        v-else-if="!loading"
        :description="t('exchange.notFound')"
      />
    </div>
  </main>
</template>
<script setup lang="ts">
import DetailToolbar from '@/components/detail/DetailToolbar.vue';
import { computed, onMounted, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Back } from '@element-plus/icons-vue';
import { useRoute, useRouter } from 'vue-router';
import { usePageLoading } from '@/composables/usePageLoading';
import ExchangeDetailContent from './components/ExchangeDetailContent.vue';
import { useExchangeDetail } from '../composables/useExchangeDetail';
const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const id = computed(() => Number(route.params.id));
const { loading, detail, fetchDetail } = useExchangeDetail();
usePageLoading(loading);
async function load() {
  if (Number.isInteger(id.value) && id.value > 0) await fetchDetail(id.value);
}
onMounted(load);
watch(id, load);
</script>
<style scoped lang="scss">
.business-detail {
  display: grid;
  min-width: 0;
  gap: 18px;
  padding: 20px;
}
.business-detail > .el-button {
  width: fit-content;
}
.business-detail__content {
  min-width: 0;
  min-height: 300px;
}
@include mobile {
  .business-detail {
    padding: 0;
    gap: 14px;
  }
}
</style>
