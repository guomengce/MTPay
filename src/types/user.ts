export interface UserInfo {
  isOwner?: boolean;
  accountId?: number;
  agentId?: number;
  memberName?: string | null;
  teamRole?: { id: number; name: string; description: string } | null;
  menus?: string[];
  actions?: string[];
  businessAvailable?: boolean;
  id: string;
  name: string;
  role?: string;
  agentCode: string;
  companyName: string;
  email: string;
  phone: string | null;
  status: number;
  statusName: string;
  activatedAt: string | null;
  lastLoginAt: string | null;
  cryptoEnabled: boolean;
}
