export interface ClientServiceItem {
  id: string;
  name: string;
  category: string;
  currentStage: string;
  progressPercent: number;
  assignedManager: string;
  targetDate: string;
  status: 'in_progress' | 'completed' | 'on_hold' | 'action_needed';
}

export interface ClientInvoiceItem {
  id: string;
  invoiceNumber: string;
  description: string;
  amount: string;
  dueDate: string;
  status: 'paid' | 'pending' | 'overdue';
  hasChallan: boolean;
}

export interface ClientSupportTicket {
  id: string;
  ticketNumber: string;
  subject: string;
  category: 'GST' | 'Billing' | 'Tally' | 'General';
  status: 'open' | 'in_review' | 'resolved';
  lastUpdated: string;
}

export interface ClientOverviewStats {
  activeServices: number;
  pendingInvoicesCount: number;
  pendingAmount: string;
  taxChallansReady: number;
  openTickets: number;
}
