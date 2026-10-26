<template>
  <el-form
    ref="formRef"
    :validate-on-rule-change="false"
    :model="form"
    :rules="rules"
    label-position="top"
  >
    <div class="verify-fields">
      <el-form-item :label="vt('所在国家/地区（企业）')" prop="country">
        <CountrySelect :placeholder="vt('请选择')" v-model="form.country" />
      </el-form-item>
      <el-form-item :label="vt('办公地址')" prop="address">
        <el-input
          :placeholder="vt('请输入')"
          v-model="form.address"
          maxlength="200"
          show-word-limit
        />
      </el-form-item>
      <el-form-item :label="vt('地址证明文件类型')" prop="proof_type">
        <el-select :placeholder="vt('请选择')" v-model="form.proof_type">
          <el-option :label="vt('水费单')" value="water" />
          <el-option :label="vt('电费单')" value="electricity" />
          <el-option :label="vt('燃气单')" value="gas" />
          <el-option :label="vt('银行月结单')" value="bank" />
          <el-option :label="vt('信用卡月结单')" value="credit_card" />
          <el-option :label="vt('其它')" value="other" />
        </el-select>
      </el-form-item>
      <el-form-item :label="vt('地址证明文件')" prop="proof"
        ><FileUpload :active="active" v-model="form.proof"
      /></el-form-item>
    </div>
  </el-form>
</template>

<script setup lang="ts">
import { useVerifyText } from '../useVerifyText';
import { computed, ref } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import CountrySelect from '@/components/common/CountrySelect.vue';
import FileUpload from './FileUpload.vue';
import type { AddressForm } from '../types';

const { vt } = useVerifyText();
withDefaults(defineProps<{ active?: boolean }>(), { active: true });
const form = defineModel<AddressForm>({ required: true });
const formRef = ref<FormInstance>();
const rules = computed<FormRules>(() => ({
  country: [{ required: true, message: vt('请选择所在国家/地区'), trigger: 'submit' }],
  address: [{ required: true, message: vt('请输入办公地址'), trigger: 'submit' }],
  proof: [{ required: true, message: vt('请选择地址证明文件'), trigger: 'submit' }],
  proof_type: [{ required: true, message: vt('请选择地址证明文件类型'), trigger: 'submit' }],
}));
async function validate() {
  return (await formRef.value?.validate().catch(() => false)) ?? false;
}
defineExpose({ validate });
</script>
