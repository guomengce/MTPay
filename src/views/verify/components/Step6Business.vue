<template>
  <el-form
    ref="formRef"
    :validate-on-rule-change="false"
    :model="form"
    :rules="rules"
    label-position="top"
  >
    <div class="verify-fields">
      <el-form-item :label="vt('主要业务所在国家/地区')" prop="country"
        ><CountrySelect :placeholder="vt('请选择')" v-model="form.country"
      /></el-form-item>
      <el-form-item :label="vt('主要获客方式')" prop="customer_source">
        <el-select :placeholder="vt('请选择')" v-model="form.customer_source">
          <el-option :label="vt('自营网站获客')" value="website" />
          <el-option :label="vt('第三方平台引流获客')" value="platform" />
          <el-option :label="vt('其他')" value="other" />
        </el-select>
      </el-form-item>
      <el-form-item :label="vt('第三方平台名称（非必填）')" class="verify-field-wide"
        ><el-input
          :placeholder="vt('请输入')"
          v-model="form.platform_name"
          maxlength="200"
          show-word-limit
      /></el-form-item>
      <el-form-item
        :label="vt('预计使用的产品/服务类型')"
        prop="products"
        class="verify-field-wide"
      >
        <el-select :placeholder="vt('请选择')" v-model="form.products" multiple>
          <el-option :label="vt('银行转账（代收/代发渠道）')" value="bank" />
          <el-option :label="vt('电汇转账')" value="wire" />
          <el-option :label="vt('电子钱包')" value="wallet" />
          <el-option :label="vt('人民币结汇')" value="rmb" />
          <el-option :label="vt('现金（仅限提现）')" value="cash" />
          <el-option :label="vt('PIX（二维码）')" value="pix" />
          <el-option
            :label="vt('拉丁美洲结汇（电子商务，如MercadoLibre）')"
            value="latin_america"
          />
        </el-select>
      </el-form-item>
      <el-form-item :label="vt('公司是否打算开通API网关支付？')" prop="api_enabled">
        <el-select :placeholder="vt('请选择')" v-model="form.api_enabled">
          <el-option :label="vt('是')" :value="true" />
          <el-option :label="vt('否')" :value="false" />
        </el-select>
      </el-form-item>
      <el-form-item :label="vt('如上答是，请选择API业务类型（非必填）')">
        <el-select :placeholder="vt('请选择')" v-model="form.api_type" clearable>
          <el-option :label="vt('API代收')" value="collect" />
          <el-option :label="vt('API代付')" value="pay" />
        </el-select>
      </el-form-item>
      <el-form-item :label="vt('该业务的主要交易对手（如有，非必填）')" class="verify-field-wide"
        ><el-input
          :placeholder="vt('请输入')"
          v-model="form.counterparties"
          type="textarea"
          :rows="3"
          maxlength="200"
          show-word-limit
      /></el-form-item>
      <el-form-item
        :label="vt('预计每月交易总额（美金）')"
        prop="monthly_volume"
        class="verify-field-wide"
      >
        <el-select :placeholder="vt('请选择')" v-model="form.monthly_volume">
          <el-option :label="vt('50,000及以下')" value="up_to_50000" />
          <el-option label="50,001–200,000" value="50001_200000" />
          <el-option label="200,001–500,000" value="200001_500000" />
          <el-option label="500,001–1,000,000" value="500001_1000000" />
          <el-option :label="vt('1,000,001及以上')" value="over_1000000" />
        </el-select>
      </el-form-item>
    </div>
  </el-form>
</template>

<script setup lang="ts">
import { useVerifyText } from '../useVerifyText';
import { computed, ref } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import CountrySelect from '@/components/common/CountrySelect.vue';
import type { BusinessForm } from '../types';

const { vt } = useVerifyText();
const form = defineModel<BusinessForm>({ required: true });
const formRef = ref<FormInstance>();
const rules = computed<FormRules>(() => ({
  country: [{ required: true, message: vt('请选择主要业务所在国家/地区'), trigger: 'submit' }],
  customer_source: [{ required: true, message: vt('请选择主要获客方式'), trigger: 'submit' }],
  products: [
    {
      required: true,
      type: 'array',
      min: 1,
      message: vt('请选择产品/服务类型'),
      trigger: 'submit',
    },
  ],
  api_enabled: [
    {
      required: true,
      type: 'boolean',
      message: vt('请选择是否开通API网关支付'),
      trigger: 'submit',
    },
  ],
  monthly_volume: [{ required: true, message: vt('请选择预计每月交易总额'), trigger: 'submit' }],
}));
async function validate() {
  return (await formRef.value?.validate().catch(() => false)) ?? false;
}
defineExpose({ validate });
</script>
