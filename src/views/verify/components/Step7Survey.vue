<template>
  <el-form ref="formRef" :validate-on-rule-change="false" :model="form" label-position="top">
    <div class="verify-fields">
      <el-form-item :label="vt('主要客户类型（非必填）')" prop="customer_type">
        <el-select :placeholder="vt('请选择')" v-model="form.customer_type" clearable>
          <el-option :label="vt('企业')" value="company" />
          <el-option :label="vt('个人')" value="person" />
          <el-option :label="vt('企业和个人都有')" value="both" />
        </el-select>
      </el-form-item>
      <el-form-item
        :label="vt('公司与客户之间的业务模式以及与交易对手的资金流说明（非必填）')"
        prop="business_description"
        ><el-input :placeholder="vt('请输入')" v-model="form.business_description" show-word-limit
      /></el-form-item>
      <el-form-item :label="vt('员工数目（非必填）')"
        ><el-input
          :placeholder="vt('请输入')"
          v-model="form.employee_count"
          maxlength="200"
          show-word-limit
      /></el-form-item>
      <el-form-item :label="vt('联系人信息：姓名、联系电话和邮箱地址（非必填）')" prop="contact"
        ><el-input
          :placeholder="vt('请输入')"
          v-model="form.contact"
          maxlength="200"
          show-word-limit
      /></el-form-item>
      <el-form-item
        :label="vt('初始财富来源：整个主体的总资产来源（非必填）')"
        prop="initial_wealth"
      >
        <el-select :placeholder="vt('请选择')" v-model="form.initial_wealth" clearable>
          <el-option :label="vt('股东/母公司注资')" value="parent" />
          <el-option :label="vt('联营公司注资')" value="affiliate" />
          <el-option :label="vt('借贷/银行贷款')" value="loan" />
          <el-option :label="vt('股东个人储蓄')" value="savings" />
          <el-option :label="vt('业务/资产出售')" value="sale" />
          <el-option :label="vt('其他')" value="other" />
        </el-select>
      </el-form-item>
      <el-form-item :label="vt('持续的财富及收入来源（非必填）')" prop="ongoing_income">
        <el-select :placeholder="vt('请选择')" v-model="form.ongoing_income" clearable>
          <el-option :label="vt('股东/母公司注资')" value="parent" />
          <el-option :label="vt('联营公司注资')" value="affiliate" />
          <el-option :label="vt('借贷/银行贷款')" value="loan" />
          <el-option :label="vt('营业收入及利润')" value="profit" />
          <el-option :label="vt('其他')" value="other" />
        </el-select>
      </el-form-item>
      <el-form-item
        :label="vt('预期资金来源：将充值到 MTPay 的资金来源（非必填）')"
        prop="expected_funds"
      >
        <el-select :placeholder="vt('请选择')" v-model="form.expected_funds" clearable>
          <el-option :label="vt('出售资产所得的资金')" value="sale" />
          <el-option :label="vt('经营业务所得的资金')" value="business" />
          <el-option :label="vt('股东、母公司或联营公司的资金')" value="investment" />
          <el-option :label="vt('其他')" value="other" />
        </el-select>
      </el-form-item>
      <el-form-item :label="vt('全年总收入（美金，非必填）')" prop="annual_income"
        ><el-input
          :placeholder="vt('请输入')"
          v-model="form.annual_income"
          maxlength="200"
          show-word-limit
      /></el-form-item>
      <el-form-item
        :label="vt('与 MTPay 建立业务关系的目的（非必填）')"
        prop="purpose"
        class="verify-field-wide"
        ><el-input
          :placeholder="vt('请输入')"
          v-model="form.purpose"
          maxlength="200"
          show-word-limit
      /></el-form-item>
      <el-form-item :label="vt('店铺或网站所属权证明（非必填）')"
        ><FileUpload :active="active" v-model="form.ownership_proof"
      /></el-form-item>
      <el-form-item :label="vt('电商后台历史订单截图（非必填）')"
        ><FileUpload :active="active" v-model="form.shopping_proof"
      /></el-form-item>
    </div>
  </el-form>
</template>

<script setup lang="ts">
import { useVerifyText } from '../useVerifyText';
import { ref } from 'vue';
import type { FormInstance } from 'element-plus';
import FileUpload from './FileUpload.vue';
import type { SurveyForm } from '../types';

const { vt } = useVerifyText();
withDefaults(defineProps<{ active?: boolean }>(), { active: true });
const form = defineModel<SurveyForm>({ required: true });
const formRef = ref<FormInstance>();
async function validate() {
  return (await formRef.value?.validate().catch(() => false)) ?? false;
}
defineExpose({ validate });
</script>
