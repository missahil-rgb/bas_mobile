export interface AdminOverviewStats {
  totalEmployees: number;
  presentToday: number;
  pendingLeaves: number;
  pendingReimbursements: number;
  openLeads: number;
  monthlyRevenue?: string;
}

export interface PendingApprovalItem {
  id: string;
  type: 'leave' | 'reimbursement' | 'penalty_waiver' | 'fms_escalation';
  employeeName: string;
  employeeId: string;
  department: string;
  title: string;
  amountOrDays: string;
  requestedAt: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface AdminEmployeeItem {
  id: string;
  name: string;
  employeeId: string;
  role: string;
  department: string;
  status: 'present' | 'absent' | 'leave' | 'late';
  clockInTime?: string;
}

export interface AdminCrmLead {
  id: string;
  companyName: string;
  contactPerson: string;
  dealValue: string;
  stage: 'New' | 'Contacted' | 'Proposal' | 'Negotiation' | 'Won';
  assignedTo: string;
  updatedAt: string;
}
