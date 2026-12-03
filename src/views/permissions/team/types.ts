export interface Member {
  id: string;
  name: string;
  email: string;
  roleId: string;
  status: 'active' | 'paused';
  createdAt: string;
}
