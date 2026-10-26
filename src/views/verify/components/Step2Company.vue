<template>
  <el-form
    ref="formRef"
    :validate-on-rule-change="false"
    :model="form"
    :rules="rules"
    label-position="top"
  >
    <div class="verify-fields">
      <el-form-item :label="vt('公司名称')" prop="company_name">
        <el-input
          :placeholder="vt('请输入')"
          v-model="form.company_name"
          maxlength="100"
          show-word-limit
        />
      </el-form-item>
      <el-form-item :label="vt('实体类型')" prop="company_type">
        <el-select :placeholder="vt('请选择')" v-model="form.company_type">
          <el-option :label="vt('公司/有限公司/股份有限公司')" value="company" />
          <el-option :label="vt('合营企业/独资企业')" value="partnership" />
        </el-select>
      </el-form-item>
      <el-form-item :label="vt('商业登记号/注册号')" prop="registration_no">
        <el-input
          :placeholder="vt('请输入')"
          v-model="form.registration_no"
          maxlength="20"
          show-word-limit
        />
      </el-form-item>
      <el-form-item :label="vt('注册日期')" prop="registration_date">
        <el-date-picker
          :placeholder="vt('请选择')"
          v-model="form.registration_date"
          type="date"
          value-format="YYYY-MM-DD"
        />
      </el-form-item>
      <el-form-item :label="vt('注册地址')" prop="address">
        <el-input
          :placeholder="vt('请输入')"
          v-model="form.address"
          maxlength="100"
          show-word-limit
        />
      </el-form-item>
      <el-form-item :label="vt('经营范围')" prop="business_scope">
        <el-input
          :placeholder="vt('请输入')"
          v-model="form.business_scope"
          maxlength="200"
          show-word-limit
        />
      </el-form-item>
      <el-form-item :label="vt('资金来源（企业）')" prop="fund_source">
        <el-select
          :placeholder="vt('请选择')"
          v-model="form.fund_source"
          @change="changeFundSource"
        >
          <el-option :label="vt('物业买卖所得')" value="property" />
          <el-option :label="vt('出售股份或其他投资所得')" value="investment" />
          <el-option :label="vt('贷款')" value="loan" />
          <el-option :label="vt('出售公司所得')" value="company_sale" />
          <el-option :label="vt('公司利润/股息')" value="profit" />
          <el-option :label="vt('礼物所得')" value="gift" />
          <el-option :label="vt('预付货款/货款')" value="payment" />
          <el-option :label="vt('其它')" value="other" />
        </el-select>
      </el-form-item>
      <el-form-item :label="vt('其他资金来源说明')" prop="other_fund_source">
        <el-input
          :placeholder="vt('请输入')"
          v-model="form.other_fund_source"
          maxlength="20"
          show-word-limit
        />
      </el-form-item>
      <el-form-item :label="vt('所属行业（企业）')" prop="industry">
        <el-select :placeholder="vt('请选择')" v-model="form.industry">
          <el-option :label="vt('金融服务')" value="finance" />
          <el-option :label="vt('代理商')" value="agent" />
          <el-option :label="vt('电商')" value="ecommerce" />
          <el-option :label="vt('数字科技（包括线上游戏和直播）')" value="technology" />
          <el-option :label="vt('市场营销和广告')" value="marketing" />
          <el-option :label="vt('国际物流')" value="logistics" />
          <el-option :label="vt('休闲娱乐')" value="entertainment" />
          <el-option :label="vt('旅游及住宿')" value="travel" />
          <el-option :label="vt('教育')" value="education" />
          <el-option :label="vt('其他')" value="other" />
        </el-select>
      </el-form-item>
      <el-form-item :label="vt('网站地址（非必填）')">
        <el-input
          :placeholder="vt('请输入')"
          v-model="form.website"
          maxlength="100"
          show-word-limit
        />
      </el-form-item>
    </div>
  </el-form>
</template>

<script setup lang="ts">
import { useVerifyText } from '../useVerifyText';
import { computed, ref } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import type { CompanyForm } from '../types';

const { vt } = useVerifyText();
const form = defineModel<CompanyForm>({ required: true });
const formRef = ref<FormInstance>();
const rules = computed<FormRules>(() => ({
  company_name: [{ required: true, message: vt('请输入公司名称'), trigger: 'submit' }],
  company_type: [{ required: true, message: vt('请选择实体类型'), trigger: 'submit' }],
  registration_no: [
    { required: true, message: vt('请输入商业登记号/注册号'), trigger: 'submit' },
    { pattern: /^[a-zA-Z0-9]+$/, message: vt('注册号只能包含字母和数字'), trigger: 'submit' },
  ],
  registration_date: [{ required: true, message: vt('请选择注册日期'), trigger: 'submit' }],
  address: [{ required: true, message: vt('请输入注册地址'), trigger: 'submit' }],
  industry: [{ required: true, message: vt('请选择所属行业'), trigger: 'submit' }],
  business_scope: [{ required: true, message: vt('请输入经营范围'), trigger: 'submit' }],
  fund_source: [{ required: true, message: vt('请选择资金来源'), trigger: 'submit' }],
  other_fund_source: [
    {
      required: form.value.fund_source === 'other',
      whitespace: true,
      message: vt('请说明其他资金来源'),
      trigger: 'submit',
    },
  ],
}));

// 切换到其他已列出的来源时，清除不再适用的补充说明。
function changeFundSource() {
  if (form.value.fund_source !== 'other') form.value.other_fund_source = '';
  formRef.value?.clearValidate('other_fund_source');
}

async function validate() {
  return (await formRef.value?.validate().catch(() => false)) ?? false;
}
defineExpose({ validate });
</script>
