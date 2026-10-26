<template>
  <el-form
    ref="formRef"
    :validate-on-rule-change="false"
    :model="form"
    :rules="rules"
    label-position="top"
  >
    <div class="verify-fields">
      <el-form-item :label="vt('名字')" prop="given_name"
        ><el-input
          :placeholder="vt('请输入')"
          v-model="form.given_name"
          maxlength="20"
          show-word-limit
      /></el-form-item>
      <el-form-item :label="vt('姓')" prop="surname"
        ><el-input
          :placeholder="vt('请输入')"
          v-model="form.surname"
          maxlength="20"
          show-word-limit
      /></el-form-item>
      <el-form-item :label="vt('受益人类型')" prop="owner_type">
        <el-select :placeholder="vt('请选择')" v-model="form.owner_type">
          <el-option :label="vt('股东')" value="shareholder" />
          <el-option :label="vt('法人')" value="legal_person" />
          <el-option :label="vt('董事')" value="director" />
          <el-option :label="vt('董事和法人')" value="director_legal_person" />
          <el-option :label="vt('董事和股东')" value="director_shareholder" />
          <el-option :label="vt('股东和法人')" value="shareholder_legal_person" />
          <el-option :label="vt('同时为董事/股东/法人')" value="all" />
        </el-select>
      </el-form-item>
      <el-form-item :label="vt('国籍')" prop="nationality"
        ><CountrySelect :placeholder="vt('请选择')" v-model="form.nationality"
      /></el-form-item>
      <el-form-item :label="vt('证件类型')" prop="document_type">
        <el-select :placeholder="vt('请选择')" v-model="form.document_type">
          <el-option :label="vt('身份证')" value="identity_card" />
          <el-option :label="vt('护照')" value="passport" />
        </el-select>
      </el-form-item>
      <el-form-item :label="vt('持股占比（百分比）')" prop="share_percent">
        <el-input-number
          :placeholder="vt('请输入')"
          v-model="form.share_percent"
          style="width: 100%"
          :min="0"
          :max="maxShare"
          :precision="2"
          :step="0.01"
          :controls="false"
        />
      </el-form-item>
      <el-form-item :label="vt('证件号码（受益人）')" prop="document_no"
        ><el-input
          :placeholder="vt('请输入')"
          v-model="form.document_no"
          maxlength="30"
          show-word-limit
      /></el-form-item>
      <el-form-item :label="vt('证件有效期（受益人）')" prop="expiry_date">
        <div class="verify-expiry">
          <el-checkbox v-model="form.long_term" border @change="changeExpiry">{{
            vt('长期有效')
          }}</el-checkbox>
          <el-date-picker
            :placeholder="vt('请选择')"
            v-model="form.expiry_date"
            :disabled="form.long_term"
            type="date"
            value-format="YYYY-MM-DD"
          />
        </div>
      </el-form-item>
      <el-form-item :label="vt('证件照正面')" prop="document_front"
        ><FileUpload :active="active" v-model="form.document_front"
      /></el-form-item>
      <el-form-item
        v-if="form.document_type !== 'passport'"
        :label="vt('证件照反面')"
        prop="document_back"
        ><FileUpload :active="active" v-model="form.document_back"
      /></el-form-item>
      <el-form-item :label="vt('居住国家')" prop="residence_country"
        ><CountrySelect :placeholder="vt('请选择')" v-model="form.residence_country"
      /></el-form-item>
      <el-form-item :label="vt('居住地址')" prop="residence_address"
        ><el-input
          :placeholder="vt('请输入')"
          v-model="form.residence_address"
          maxlength="100"
          show-word-limit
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
import type { OwnerForm as OwnerFormData } from '../types';

const { vt } = useVerifyText();
const props = withDefaults(defineProps<{ maxShare?: number; active?: boolean }>(), {
  maxShare: 100,
  active: true,
});
const form = defineModel<OwnerFormData>({ required: true });
const formRef = ref<FormInstance>();
const rules = computed<FormRules>(() => ({
  given_name: [{ required: true, message: vt('请输入名字'), trigger: 'submit' }],
  surname: [{ required: true, message: vt('请输入姓'), trigger: 'submit' }],
  owner_type: [{ required: true, message: vt('请选择受益人类型'), trigger: 'submit' }],
  nationality: [{ required: true, message: vt('请选择国籍'), trigger: 'submit' }],
  document_type: [{ required: true, message: vt('请选择证件类型'), trigger: 'submit' }],
  share_percent: [
    {
      required: true,
      type: 'number',
      min: 0,
      max: props.maxShare,
      message: vt('请输入0至100之间的持股占比'),
      trigger: 'submit',
    },
  ],
  document_no: [{ required: true, message: vt('请输入证件号码'), trigger: 'submit' }],
  expiry_date: [
    { required: !form.value.long_term, message: vt('请选择证件有效期'), trigger: 'submit' },
  ],
  document_front: [{ required: true, message: vt('请选择证件照正面'), trigger: 'submit' }],
  document_back: [
    {
      required: form.value.document_type !== 'passport',
      message: vt('请选择证件照反面'),
      trigger: 'submit',
    },
  ],
  residence_country: [{ required: true, message: vt('请选择居住国家'), trigger: 'submit' }],
  residence_address: [{ required: true, message: vt('请输入居住地址'), trigger: 'submit' }],
}));
function changeExpiry() {
  if (form.value.long_term) form.value.expiry_date = '';
  formRef.value?.clearValidate('expiry_date');
}
async function validate() {
  return (await formRef.value?.validate().catch(() => false)) ?? false;
}
defineExpose({ validate });
</script>
