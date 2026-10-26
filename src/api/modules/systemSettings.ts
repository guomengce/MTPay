import request from '../request';

export type LegalDocumentKey = 'user_agreement' | 'privacy_policy';

/** 与入金温馨提示共用接口，由请求语言决定返回的正文语言。 */
export function fetchLegalDocument(key: LegalDocumentKey) {
  return request.get<unknown, Partial<Record<LegalDocumentKey, string | null>>>(
    '/web/getSystemSettings',
    { params: { key } },
  );
}
