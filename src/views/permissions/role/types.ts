export interface Role {
  memberCount?: number;
  id: string;
  name: string;
  description: string;
  permissions: string[];
  createdAt: string;
}
