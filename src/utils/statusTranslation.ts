import type { TransactionItem } from '@/api/modules/transaction';

const withdrawalKeys: ReadonlyArray<string | undefined> = [
  'withdrawal.pending',
  'withdrawal.filesRequired',
  'withdrawal.processing',
  'withdrawal.completed',
  'withdrawal.rejected',
  'withdrawal.failed',
  undefined,
  'teamWithdrawal.pending',
  'teamWithdrawal.rejected',
];

export function withdrawalStatusKey(status: number) {
  return withdrawalKeys[status] ?? 'account.unknownStatus';
}

const transactionKeys = {
  deposit: ['deposit.statusPending', 'deposit.statusCredited', 'deposit.statusRejected'],
  fiat_deposit: ['fiatDeposit.pending', 'fiatDeposit.completed', 'fiatDeposit.rejected'],
  exchange: ['exchange.pending', 'exchange.completed', 'exchange.rejected'],
};

const groupKeys: Record<string, string> = {
  pending: 'records.pending',
  completed: 'records.completed',
  needs_supplement: 'records.supplement',
  processing: 'records.processing',
  rejected: 'records.rejected',
  failed: 'records.failed',
  cancelled: 'records.cancelled',
};

export function transactionStatusKey(row: TransactionItem) {
  switch (row.business_type) {
    case 'withdrawal':
      return withdrawalStatusKey(row.status);
    case 'deposit':
    case 'fiat_deposit':
    case 'exchange':
      return transactionKeys[row.business_type][row.status] ?? 'account.unknownStatus';
    default:
      return groupKeys[row.status_group] ?? 'account.unknownStatus';
  }
}

export function transactionPendingEffect(row: TransactionItem) {
  if (row.business_type === 'withdrawal') {
    return [0, 1, 7].includes(row.status) ? 'pending' : undefined;
  }

  return row.status_group === 'pending' || row.status_group === 'needs_supplement'
    ? 'pending'
    : undefined;
}
