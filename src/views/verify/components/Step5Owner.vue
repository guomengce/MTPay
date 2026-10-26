<template>
  <div class="owner-step">
    <el-collapse v-model="expandedOwners" class="owner-list">
      <el-collapse-item v-for="(owner, index) in owners" :key="owner.key" :name="owner.key">
        <template #title>
          <div class="owner-title">
            <strong>{{ vt('实际受益人信息') }} {{ index + 1 }}</strong>
            <i
              class="ri-arrow-right-s-line owner-title__arrow"
              :class="{ 'is-open': expandedOwners.includes(owner.key) }"
              aria-hidden="true"
            />
            <el-button
              text
              circle
              :icon="Close"
              class="owner-title__remove"
              :aria-label="`${vt('移除此人')} ${index + 1}`"
              @click.stop="removeOwner(owner.key)"
            />
          </div>
        </template>
        <OwnerForm
          :active="active"
          :ref="(instance) => setOwnerForm(owner.key, instance)"
          v-model="owners[index]"
          :max-share="maxShare(owner.key)"
        />
      </el-collapse-item>
    </el-collapse>
    <div class="owner-total" :class="{ 'is-over-limit': totalShare > 100 }">
      <el-icon :size="22"><PieChart /></el-icon>
      <span>{{ vt('持股占比总数：') }}</span>
      <strong>{{ totalShare.toFixed(2) }}%</strong>
      <small v-if="totalShare > 100">{{ vt('持股占比总数不能超过100%') }}</small>
    </div>
    <el-button plain type="primary" class="owner-add" @click="addOwner">
      {{ vt('＋ 继续添加实际受益人信息') }}
    </el-button>
  </div>
</template>

<script setup lang="ts">
import { useVerifyText } from '../useVerifyText';
import { computed, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { Close, PieChart } from '@element-plus/icons-vue';
import OwnerForm from './OwnerForm.vue';
import type { OwnerForm as OwnerFormData, StepForm } from '../types';

const { vt } = useVerifyText();
withDefaults(defineProps<{ active?: boolean }>(), { active: true });
const owners = defineModel<OwnerFormData[]>({ required: true });
const expandedOwners = ref<number[]>([]);
const ownerForms = new Map<number, StepForm>();
const nextOwnerKey = ref(Math.max(0, ...owners.value.map((owner) => owner.key)) + 1);
const totalShare = computed(
  () =>
    Math.round(owners.value.reduce((sum, owner) => sum + (owner.share_percent || 0), 0) * 100) /
    100,
);
function maxShare(key: number) {
  const otherShares = owners.value.reduce(
    (sum, owner) =>
      owner.key === key ? sum : sum + Math.round((Number(owner.share_percent) || 0) * 100),
    0,
  );
  return Math.max(0, 10000 - otherShares) / 100;
}

/** 每人使用独立 key，删除其他人不会复用其表单和附件。 */
function addOwner() {
  const key = nextOwnerKey.value++;
  owners.value.push({
    key,
    given_name: '',
    surname: '',
    owner_type: '',
    nationality: '',
    document_type: '',
    share_percent: null,
    document_no: '',
    long_term: false,
    expiry_date: '',
    document_front: null,
    document_back: null,
    residence_country: '',
    residence_address: '',
  });
  expandedOwners.value.push(key);
}

function removeOwner(key: number) {
  if (owners.value.length === 1) {
    ElMessage.warning(vt('至少保留一位实际受益人'));
    return;
  }
  owners.value = owners.value.filter((owner) => owner.key !== key);
  expandedOwners.value = expandedOwners.value.filter((activeKey) => activeKey !== key);
  ownerForms.delete(key);
}

function setOwnerForm(key: number, instance: unknown) {
  if (instance) ownerForms.set(key, instance as StepForm);
  else ownerForms.delete(key);
}

/** 检查每位受益人及持股占比；股东和董事的身份规则待后端审核。 */
async function validate() {
  if (!owners.value.length) {
    ElMessage.warning(vt('请至少填写一位实际受益人'));
    return false;
  }
  let valid = true;
  for (const owner of owners.value) {
    if (!(await ownerForms.get(owner.key)?.validate())) {
      expandedOwners.value = [...new Set([...expandedOwners.value, owner.key])];
      valid = false;
    }
  }
  if (totalShare.value > 100) {
    ElMessage.warning(vt('持股占比总数不能超过100%'));
    valid = false;
  }
  return valid;
}
defineExpose({ validate });
</script>

<style scoped lang="scss">
.owner-step,
.owner-list {
  display: grid;
  gap: 14px;
  min-width: 0;
}
.owner-list {
  border: 0;
}
.owner-list :deep(.el-collapse-item) {
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--portal-border);
  border-radius: 10px;
  box-shadow: 0 3px 12px rgb(8 37 81 / 5%);
}
.owner-list :deep(.el-collapse-item__header) {
  min-height: 56px;
  height: auto;
  padding: 10px 16px;
  border: 0;
  color: var(--portal-text);
  font-size: 14px;
}
.owner-list :deep(.el-collapse-item__arrow) {
  display: none;
}
.owner-list :deep(.el-collapse-item__wrap) {
  border-top: 1px solid var(--portal-border);
  border-bottom: 0;
}
.owner-list :deep(.el-collapse-item__content) {
  padding: 20px 20px 2px;
}
.owner-title {
  display: flex;
  width: 100%;
  min-width: 0;
  align-items: center;
  gap: 6px;
}
.owner-title__arrow {
  color: var(--portal-text-secondary);
  font-size: 18px;
  transition: transform 0.2s;
}
.owner-title__arrow.is-open {
  transform: rotate(90deg);
}
.owner-title__remove {
  margin-left: auto;
  background: #eef2f5;
  color: var(--portal-text-secondary);
}
.owner-total {
  display: flex;
  min-height: 54px;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 18px;
  border: 1px solid var(--el-color-primary-light-5);
  border-radius: 8px;
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary-dark-2);
  font-size: 16px;
  font-weight: 600;
}
.owner-total strong {
  font-size: 22px;
}
.owner-total small {
  font-weight: 600;
}
.owner-total.is-over-limit {
  border-color: var(--el-color-danger-light-5);
  background: var(--el-color-danger-light-9);
  color: var(--el-color-danger);
}
.owner-add {
  width: 100%;
  min-height: 54px;
  border-style: dashed;
  font-weight: 700;
}
@include mobile {
  .owner-list :deep(.el-collapse-item__content) {
    padding: 16px 12px 0;
  }
}
</style>
