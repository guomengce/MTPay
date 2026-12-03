<template>
  <p v-if="actor?.is_owner === false" class="actor-attribution" :class="{ 'is-emphasized': emphasized }">
    <i class="ri-user-line" aria-hidden="true" />
    <strong>{{ t('identity.submittedBy', { name: actor.name || actor.email }) }}</strong>
    <span v-if="actor.name && actor.email">（{{ actor.email }}）</span>
  </p>
</template>
<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { ActorSnapshot } from '@/api/modules/actor';
const { t } = useI18n();
defineProps<{ actor?: ActorSnapshot | null; emphasized?: boolean }>();
</script>
<style scoped>
.actor-attribution {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  color: #65768c;
  font-size: 13px;
  margin: 12px 0;
}
.actor-attribution span {
  color: #8993a3;
}
.actor-attribution.is-emphasized { margin:0; padding:12px 18px; border:1px solid #cbe7e5; border-radius:12px; background:linear-gradient(110deg,#ebf9f6,#f4faff); color:#176b76; font-size:15px; box-shadow:0 4px 14px rgb(30 124 133 / 6%); overflow-wrap:anywhere; }
.actor-attribution.is-emphasized i {font-size:22px;color:#169d9a;}
.actor-attribution.is-emphasized span {font-size:13px;color:#627f8b;overflow-wrap:anywhere;}
@media(max-width:768px){.actor-attribution.is-emphasized{padding:12px 14px;}}
</style>

