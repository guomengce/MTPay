<template>
  <AgentDialog v-model="visible" :title="vt('授权提示')" @open="agreed = false">
    <el-space direction="vertical" fill class="verify-full">
      <strong>{{ vt('企业认证') }}</strong>
      <el-text>
        {{
          vt(
            '企业认证将收集企业注册信息、注册证明、地址证明及实际受益人资料，用于人工核实企业身份。请确保证件清晰，且与填报信息一致。',
          )
        }}
      </el-text>
      <el-checkbox v-model="agreed" class="verify-agreement">
        {{ vt('我已阅读并同意') }}
        <el-link
          class="verify-agreement__link"
          type="primary"
          :underline="true"
          :href="
            router.resolve({ name: 'LegalDocument', params: { document: 'user_agreement' } }).href
          "
          target="_blank"
          rel="noopener noreferrer"
          @click.stop
        >
          {{ vt('MTPay 用户协议') }}
        </el-link>
        {{ vt('与') }}
        <el-link
          class="verify-agreement__link"
          type="primary"
          :underline="true"
          :href="
            router.resolve({ name: 'LegalDocument', params: { document: 'privacy_policy' } }).href
          "
          target="_blank"
          rel="noopener noreferrer"
          @click.stop
        >
          {{ vt('隐私政策') }}
        </el-link>
        {{ vt('，授权平台收集上述资料用于身份核实。') }}
      </el-checkbox>
    </el-space>
    <template #footer>
      <el-button @click="visible = false">{{ vt('取消') }}</el-button>
      <el-button type="primary" :disabled="!agreed" @click="confirm">{{
        vt('确定授权')
      }}</el-button>
    </template>
  </AgentDialog>
</template>

<script setup lang="ts">
import { useVerifyText } from '../useVerifyText';
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import AgentDialog from '@/components/common/AgentDialog.vue';

const { vt } = useVerifyText();
const router = useRouter();
const visible = defineModel<boolean>({ required: true });
const emit = defineEmits<{ (event: 'confirm'): void }>();
const agreed = ref(false);
function confirm() {
  if (!agreed.value) return;
  visible.value = false;
  emit('confirm');
}
</script>

<style scoped lang="scss">
.verify-agreement {
  height: auto;
  :deep(.el-checkbox__label) {
    white-space: normal;
    line-height: 1.6;
  }
  :deep(.verify-agreement__link) {
    color: var(--el-color-primary);
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  :deep(.verify-agreement__link:hover) {
    color: var(--el-color-primary-dark-2);
  }
}
</style>
