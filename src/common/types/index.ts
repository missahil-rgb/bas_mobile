export type UserRole = 'admin' | 'staff' | 'client';

export interface User {
  id: string;
  userId?: string;
  username: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  roles?: string[];
  portalGroups?: string[];
  capabilities?: string[];
  employeeId?: string;
  clientId?: string;
  employee?: any;
  client?: any;
  userRoles?: any[];
  [key: string]: any;
}

export interface MetricStat {
  label: string;
  value: string | number;
  change?: string;
  isPositive?: boolean;
  icon: string;
  iconColor: string;
  iconBgLight: string;
  iconBgDark: string;
}
