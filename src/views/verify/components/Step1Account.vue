<template>
  <el-form
    ref="formRef"
    :validate-on-rule-change="false"
    class="account-form"
    :model="form"
    :rules="rules"
    label-position="top"
  >
    <el-card class="account-section" shadow="never">
      <template #header
        ><strong>1. {{ vt('选择账户类型') }}</strong></template
      >
      <!-- 个人账户认证后续再添加。 -->
      <div class="account-types">
        <div class="account-choice">
          <span class="account-choice__icon" aria-hidden="true">
            <i class="ri-building-4-line" />
          </span>
          <span class="account-choice__content">
            <strong>{{ vt('企业账户') }}</strong>
            <small>{{ vt('以企业身份完成资料认证') }}</small>
          </span>
          <span class="account-choice__selected" aria-hidden="true">
            <i class="ri-check-line" />
          </span>
        </div>
      </div>
    </el-card>

    <el-card class="account-section" shadow="never">
      <template #header
        ><strong>2. {{ vt('选择企业注册地') }}</strong></template
      >
      <el-form-item :label="vt('企业注册地')" prop="registration_country">
        <CountrySelect :placeholder="vt('请选择')" v-model="form.registration_country" />
      </el-form-item>
    </el-card>
  </el-form>
</template>

<script setup lang="ts">
import { useVerifyText } from '../useVerifyText';
import { computed, ref } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import CountrySelect from '@/components/common/CountrySelect.vue';
import type { AccountForm } from '../types';

const { vt } = useVerifyText();
const form = defineModel<AccountForm>({ required: true });
const formRef = ref<FormInstance>();
const rules = computed<FormRules>(() => ({
  registration_country: [{ required: true, message: vt('请选择企业注册地'), trigger: 'submit' }],
}));
async function validate() {
  return (await formRef.value?.validate().catch(() => false)) ?? false;
}
defineExpose({ validate });
</script>

<style scoped lang="scss">
.account-form {
  display: grid;
  gap: 20px;
}
.account-section {
  border-color: var(--portal-border);
  border-radius: 10px;
  box-shadow: 0 4px 16px rgb(8 37 81 / 5%);
}
.account-section :deep(.el-card__header) {
  background: #f8fafc;
  color: var(--portal-text);
  font-size: 15px;
}
.account-section :deep(.el-form-item:last-child) {
  margin-bottom: 0;
}
.account-types {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}
.account-choice {
  display: flex;
  min-height: 72px;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border: 1px solid var(--el-color-primary);
  border-radius: 8px;
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary-dark-2);
}
.account-choice__icon {
  display: grid;
  width: 44px;
  height: 44px;
  flex: none;
  place-items: center;
  border-radius: 8px;
  background: #fff;
  color: var(--el-color-primary);
  font-size: 22px;
}
.account-choice__content {
  display: grid;
  min-width: 0;
  gap: 4px;
}
.account-choice__content strong {
  font-size: 15px;
}
.account-choice__content small {
  color: var(--portal-text-secondary);
  font-size: 13px;
  font-weight: 400;
}
.account-choice__selected {
  display: grid;
  width: 18px;
  height: 18px;
  margin-left: auto;
  place-items: center;
  border-radius: 50%;
  background: var(--el-color-primary);
  color: #fff;
  font-size: 13px;
}
@include mobile {
  .account-types {
    grid-template-columns: 1fr;
  }
}
</style>
