<template>
  <el-form
    ref="formRef"
    :validate-on-rule-change="false"
    :model="form"
    :rules="rules"
    label-position="top"
  >
    <div class="verify-fields">
      <el-form-item :label="vt('公司注册证书')" prop="certificate">
        <FileUpload :active="active" v-model="form.certificate" />
      </el-form-item>
      <el-form-item :label="vt('周年申报表／法团成立表格')" prop="annual_return">
        <FileUpload :active="active" v-model="form.annual_return" />
      </el-form-item>
      <el-form-item :label="vt('商业登记证')" prop="business_certificate">
        <FileUpload :active="active" v-model="form.business_certificate" />
      </el-form-item>
      <el-form-item
        class="business-effective-date"
        :label="vt('商业登记证生效日期')"
        prop="effective_date"
      >
        <el-date-picker
          :placeholder="vt('请选择')"
          v-model="form.effective_date"
          type="date"
          value-format="YYYY-MM-DD"
        />
      </el-form-item>
      <el-form-item :label="vt('商业登记证有效期')" prop="expiry_date">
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
      <el-form-item :label="vt('公司章程（非必填）')"
        ><FileUpload :active="active" v-model="form.articles"
      /></el-form-item>
      <el-form-item :label="vt('公司迄今仍注册证书（非必填）')">
        <FileUpload :active="active" v-model="form.standing" />
      </el-form-item>
      <el-form-item :label="vt('股东及董事记录证明书（非必填）')">
        <FileUpload :active="active" v-model="form.directors" />
      </el-form-item>
      <el-form-item :label="vt('股权结构证明文件（非必填）')"
        ><FileUpload :active="active" v-model="form.ownership"
      /></el-form-item>
      <el-form-item :label="vt('其他文件（非必填）')"
        ><FileUpload :active="active" v-model="form.other"
      /></el-form-item>
    </div>
  </el-form>
</template>

<script setup lang="ts">
import { useVerifyText } from '../useVerifyText';
import { computed, ref } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import FileUpload from './FileUpload.vue';
import type { FilesForm } from '../types';

const { vt } = useVerifyText();
withDefaults(defineProps<{ active?: boolean }>(), { active: true });
const form = defineModel<FilesForm>({ required: true });
const formRef = ref<FormInstance>();
const rules = computed<FormRules>(() => ({
  expiry_date: [
    { required: !form.value.long_term, message: vt('请选择商业登记证有效期'), trigger: 'submit' },
  ],
  effective_date: [{ required: true, message: vt('请选择商业登记证生效日期'), trigger: 'submit' }],
  certificate: [{ required: true, message: vt('请选择公司注册证书'), trigger: 'submit' }],
  business_certificate: [{ required: true, message: vt('请选择商业登记证'), trigger: 'submit' }],
  annual_return: [
    { required: true, message: vt('请选择周年申报表／法团成立表格'), trigger: 'submit' },
  ],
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

<style scoped lang="scss">
.business-effective-date {
  grid-column: 1;
}
</style>
