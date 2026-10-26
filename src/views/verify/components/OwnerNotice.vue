<template>
  <AgentDialog v-model="visible" :title="vt('温馨提示')">
    <strong>{{ vt('企业存在持股比例≥25%的股东') }}</strong>
    <ul>
      <li>{{ vt('需提供所有持股≥25%股东的信息') }}</li>
    </ul>
    <strong>{{ vt('企业无持股比例≥25%的股东') }}</strong>
    <ul>
      <li>{{ vt('企业董事人数≤2人，需提供全部董事的信息') }}</li>
      <li>{{ vt('企业董事人数＞2人，需至少提供2位董事的信息') }}</li>
    </ul>
    <template #footer
      ><el-button type="primary" @click="visible = false">{{ vt('知道了') }}</el-button></template
    >
  </AgentDialog>
</template>

<script setup lang="ts">
import { useVerifyText } from '../useVerifyText';
import AgentDialog from '@/components/common/AgentDialog.vue';
const { vt } = useVerifyText();
const visible = defineModel<boolean>({ required: true });
</script>
