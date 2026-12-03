<template>
  <div class="detail-toolbar">
    <div class="detail-toolbar__back"><slot /></div>
    <ActorAttribution v-if="actor?.is_owner === false" class="detail-toolbar__actor" :actor="actor" />
  </div>
</template>
<script setup lang="ts">
import ActorAttribution from './ActorAttribution.vue';
import type { ActorSnapshot } from '@/api/modules/actor';
defineProps<{ actor?: ActorSnapshot | null }>();
</script>
<style scoped lang="scss">
.detail-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  min-width: 0;
}
.detail-toolbar__back {
  flex-shrink: 0;
  :deep(.app-back-button) {
    margin: 0;
  }
}
.detail-toolbar__actor {
  margin: 0;
  padding: 12px 18px;
  border: 1px solid #cbe7e5;
  border-radius: 12px;
  background: linear-gradient(110deg, #ebf9f6, #f4faff);
  color: #176b76;
  font-size: 15px;
  font-weight: 600;
  box-shadow: 0 4px 14px rgb(30 124 133 / 6%);
  max-width: 100%;
  overflow-wrap: anywhere;
  :deep(i) {
    font-size: 22px;
    color: #169d9a;
  }
  :deep(span) {
    font-size: 13px;
    font-weight: 400;
    color: #627f8b;
    overflow-wrap: anywhere;
  }
}
@media (max-width: 600px) {
  .detail-toolbar {
    gap: 12px;
  }
  .detail-toolbar__actor {
    width: 100%;
    padding: 12px 14px;
  }
}
</style>
