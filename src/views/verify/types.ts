/** 认证表单的页面状态；保存时由 payload.ts 转换成后端字段。 */
export interface ProofFile {
  raw?: File;
  id?: number;
  name: string;
  preview_url: string;
}

export interface AccountForm {
  registration_country: string;
}

export interface CompanyForm {
  company_name: string;
  company_type: string;
  registration_no: string;
  registration_date: string | null;
  address: string;
  industry: string;
  business_scope: string;
  fund_source: string;
  other_fund_source: string;
  website: string;
}

export interface FilesForm {
  long_term: boolean;
  expiry_date: string | null;
  effective_date: string | null;
  certificate: ProofFile | null;
  business_certificate: ProofFile | null;
  annual_return: ProofFile | null;
  articles: ProofFile | null;
  standing: ProofFile | null;
  directors: ProofFile | null;
  ownership: ProofFile | null;
  other: ProofFile | null;
}

export interface AddressForm {
  country: string;
  address: string;
  proof: ProofFile | null;
  proof_type: string;
}

export interface OwnerForm {
  key: number;
  given_name: string;
  surname: string;
  owner_type: string;
  nationality: string;
  document_type: string;
  share_percent: number | null;
  document_no: string;
  long_term: boolean;
  expiry_date: string | null;
  document_front: ProofFile | null;
  document_back: ProofFile | null;
  residence_country: string;
  residence_address: string;
}

export interface BusinessForm {
  country: string;
  customer_source: string;
  platform_name: string;
  products: string[];
  api_enabled: boolean | null;
  api_type: string;
  counterparties: string;
  monthly_volume: string;
}

export interface SurveyForm {
  customer_type: string;
  business_description: string;
  employee_count: string;
  contact: string;
  initial_wealth: string;
  ongoing_income: string;
  expected_funds: string;
  annual_income: string;
  purpose: string;
  ownership_proof: ProofFile | null;
  shopping_proof: ProofFile | null;
}

/** 各步骤提供同一个校验方法，页面入口负责按顺序调用。 */
export interface StepForm {
  validate: () => Promise<boolean>;
}

export interface VerifyForm {
  account: AccountForm;
  company: CompanyForm;
  files: FilesForm;
  address: AddressForm;
  owners: OwnerForm[];
  business: BusinessForm;
  survey: SurveyForm;
  authorized: boolean;
}
