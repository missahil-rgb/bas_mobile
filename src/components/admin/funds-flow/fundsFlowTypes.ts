// Breadcrumb: bas_mobile/src/components/admin/funds-flow/fundsFlowTypes.ts

export interface IFundsFlowItem {
  key: string;
  label: string;
  amount: number;
  isSubtotal?: boolean;
  category: 'SOURCES' | 'APPLICATIONS';
}

export interface IWorkingCapitalItem {
  particulars: string;
  groupName: string;
  openingAmount: number;
  closingAmount: number;
  increaseInWC: number;
  decreaseInWC: number;
}

export interface IFundsFlowStatement {
  companyName: string;
  period: {
    fromDate: string;
    toDate: string;
    formattedRange: string;
    financialYear: string;
  };
  generatedAt: string;
  isLiveTallyData: boolean;
  summary: {
    totalSources: number;
    totalApplications: number;
    netWorkingCapitalChange: number;
    workingCapitalIncrease: boolean;
    fundsFromOperations: number;
  };
  sources: { title: string; total: number; items: IFundsFlowItem[] };
  applications: { title: string; total: number; items: IFundsFlowItem[] };
  workingCapitalSchedule: {
    title: string;
    currentAssets: { openingTotal: number; closingTotal: number; items: IWorkingCapitalItem[] };
    currentLiabilities: { openingTotal: number; closingTotal: number; items: IWorkingCapitalItem[] };
    openingWorkingCapital: number;
    closingWorkingCapital: number;
    netChange: number;
    isIncrease: boolean;
  };
}
