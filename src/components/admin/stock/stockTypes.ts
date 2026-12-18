// Breadcrumb: bas_mobile/src/components/admin/stock/stockTypes.ts

export type StockViewMode =
  | 'overview'
  | 'register'
  | 'fsnd-aging'
  | 'abc-profit'
  | 'reorder-risk';
export type StockStatusType =
  | 'in_stock'
  | 'low_stock'
  | 'reorder'
  | 'overstock'
  | 'out_of_stock';
export type FsndCategory = 'fast' | 'slow' | 'non_moving' | 'dead';
export type AbcCategory = 'A' | 'B' | 'C';
export type AbcMethod = 'consumption' | 'sales' | 'profit' | 'stockValue';

export interface IStockItemRecord {
  id: string;
  name: string;
  sku: string;
  stockGroup: string;
  stockCategory: string;
  uom: string;
  openingQty: number;
  openingRate: number;
  openingValue: number;
  totalInwardQty: number;
  totalInwardValue: number;
  totalOutwardQty: number;
  totalOutwardValue: number;
  closingQty: number;
  purchaseRate: number;
  salesRate: number;
  stockValue: number;
  lastPurchaseDate: string | null;
  lastSalesDate: string | null;
  daysSinceLastPurchase: number;
  daysSinceLastSale: number;
  stockStatus: StockStatusType;
  primaryGodown: string;
  batchNumber?: string;
  gstHsnCode?: string;
  gstTaxability?: string;
  cogs: number;
  grossSales: number;
  salesReturns: number;
  netSales: number;
  grossProfit: number;
  grossMarginPct: number;
  purchaseRateVariationPct: number;
  sellingPriceVariationPct: number;
  averageDailySales: number;
  monthlySalesAvg: number;
  inventoryTurnoverRatio: number;
  inventoryDays: number;
  fsndClassification: FsndCategory;
  recommendedAction: string;
  ageing: {
    bucket0_30: number;
    bucket31_60: number;
    bucket61_90: number;
    bucket91_180: number;
    bucket181_365: number;
    bucket365Plus: number;
    ageingMethod: 'batch' | 'fifo_estimated';
  };
  abcConsumptionCategory: AbcCategory;
  abcSalesCategory: AbcCategory;
  abcProfitCategory: AbcCategory;
  abcStockValueCategory: AbcCategory;
  reorderPoint: number;
  safetyStock: number;
  minStockLevel: number;
  maxStockLevel: number;
  suggestedPurchaseQty: number;
  preferredSupplier: string;
  leadTimeDays: number;
  forecast7d: number;
  forecast15d: number;
  forecast30d: number;
  forecast60d: number;
  forecast90d: number;
  forecastConfidencePct: number;
  healthScore: number;
  riskLevel: 'low' | 'moderate' | 'high' | 'critical';
}

export interface IStockKpiMetric {
  current: number;
  previous: number;
  changePct: number;
  formattedCurrent?: string;
}

export interface IStockKpiData {
  totalInventoryValue: IStockKpiMetric;
  totalStockItems: IStockKpiMetric;
  totalStockQuantity: IStockKpiMetric;
  totalPurchaseValue: IStockKpiMetric;
  totalSalesValue: IStockKpiMetric;
  grossProfit: IStockKpiMetric & { marginPct: number };
  inventoryTurnoverRatio: IStockKpiMetric;
  inventoryDays: IStockKpiMetric;
  slowMovingStockValue: IStockKpiMetric;
  deadStockValue: IStockKpiMetric;
  excessStockValue: IStockKpiMetric;
  reorderAlertsCount: IStockKpiMetric;
  workingCapitalBlocked: number;
  healthScore: number;
  lastSyncTimestamp: string | null;
  isDemoMode: boolean;
}

export interface IStockInsightItem {
  id: string;
  type: 'critical' | 'warning' | 'info' | 'positive';
  title: string;
  description: string;
  metric: string;
  actionText?: string;
}

export interface IStockAgingBucket {
  bucket: string;
  minDays: number;
  maxDays: number;
  value: number;
  quantity: number;
  itemCount: number;
  percentage: number;
  isHighRisk: boolean;
}

export interface IStockMonthlyTrend {
  month: string;
  purchases: number;
  sales: number;
  grossProfit: number;
  stockValue: number;
}

export interface IStockFsndSummary {
  fast: { count: number; value: number; sharePct: number };
  slow: { count: number; value: number; sharePct: number };
  nonMoving: { count: number; value: number; sharePct: number };
  dead: { count: number; value: number; sharePct: number };
}

export interface IStockAbcSummary {
  method: AbcMethod;
  aItems: number;
  aValue: number;
  aPct: number;
  bItems: number;
  bValue: number;
  bPct: number;
  cItems: number;
  cValue: number;
  cPct: number;
}

export interface IStockGodownDistribution {
  godown: string;
  itemCount: number;
  totalQty: number;
  totalValue: number;
  percentage: number;
}

export interface IStockCategoryDistribution {
  category: string;
  itemCount: number;
  totalQty: number;
  totalValue: number;
  percentage: number;
}

export interface IStockReorderAlertItem {
  id: string;
  name: string;
  sku: string;
  stockGroup: string;
  currentStock: number;
  uom: string;
  reorderPoint: number;
  safetyStock: number;
  suggestedOrderQty: number;
  leadTimeDays: number;
  supplierName: string;
  lastPurchaseRate: number;
  estimatedOrderCost: number;
  urgency: 'critical' | 'high' | 'medium';
}

export interface IStockForecastItem {
  id: string;
  name: string;
  sku: string;
  currentStock: number;
  uom: string;
  avgDailySales: number;
  daysRemaining: number;
  forecast7d: number;
  forecast15d: number;
  forecast30d: number;
  forecast60d: number;
  forecast90d: number;
  confidencePct: number;
  recommendedSafetyStock: number;
}

export interface IStockRankingRow {
  id?: string;
  name: string;
  sku?: string;
  group?: string;
  value: number;
  qty?: number;
  fsnd?: string;
  marginPct?: number;
}

export interface IStockOverviewResponse {
  kpi: IStockKpiData;
  insights: IStockInsightItem[];
  monthlyTrend: IStockMonthlyTrend[];
  fsndSummary: IStockFsndSummary;
  ageingSummary: IStockAgingBucket[];
  godownDistribution: IStockGodownDistribution[];
  categoryDistribution: IStockCategoryDistribution[];
  topStockRanking: IStockRankingRow[];
  topPurchaseRanking: IStockRankingRow[];
  topSalesRanking: IStockRankingRow[];
  topProfitRanking: IStockRankingRow[];
}

export interface IStockProduct360 {
  item: IStockItemRecord;
  vouchers: Array<{
    date: string;
    voucherNumber: string;
    voucherType: string;
    partyLedger: string;
    movement: 'in' | 'out';
    quantity: number;
    unit: string;
    rate: number;
    amount: number;
    godown: string;
    batchNumber?: string;
  }>;
  supplierHistory: Array<{
    supplierName: string;
    lastPurchaseDate: string;
    purchasedQty: number;
    purchaseRate: number;
    rateChangePct: number;
  }>;
  godownBreakdown: Array<{ godownName: string; quantity: number; value: number }>;
  monthlyMovementHistory: Array<{
    month: string;
    inwardQty: number;
    outwardQty: number;
    closingQty: number;
    salesValue: number;
    profit: number;
  }>;
  recommendations: string[];
}
