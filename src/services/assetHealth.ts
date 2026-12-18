export const assetChecks = {
  lost: 'Lost assets',
  damaged: 'Damaged assets',
  repair: 'Under repair',
  warranty: 'Warranties expiring in 30 days',
} as const;
export type AssetCheck = keyof typeof assetChecks;
export type AssetHealth = Record<AssetCheck, number>;
type AssetRecord = {
  status?: string;
  condition?: string;
  warrantyExpiry?: string;
  deletedAt?: string | null;
};

export function assetCheck(value?: string): AssetCheck | undefined {
  return value && Object.prototype.hasOwnProperty.call(assetChecks, value)
    ? (value as AssetCheck)
    : undefined;
}

export function matchesAssetCheck(item: AssetRecord, check: AssetCheck, now: number) {
  if (item.deletedAt || !item.status || item.status === 'SCRAPPED' || item.status === 'EXPIRED')
    return false;
  if (check === 'lost') return item.status === 'LOST';
  if (item.status === 'LOST') return false;
  if (check === 'repair') return item.status === 'UNDER_REPAIR';
  if (check === 'damaged')
    return item.status !== 'UNDER_REPAIR' && (item.status === 'DAMAGED' || item.condition === 'DAMAGED');
  const expiry = Date.parse(item.warrantyExpiry ?? '');
  const day = 86400000;
  const offset = 330 * 60000;
  const start = Math.floor((now + offset) / day) * day - offset;
  return expiry >= start && expiry < start + 30 * day;
}

export function summarizeAssets(items: AssetRecord[], now: number): AssetHealth {
  const result: AssetHealth = { lost: 0, damaged: 0, repair: 0, warranty: 0 };
  for (const item of items) {
    if (!item.status) throw new Error('Missing asset status');
    for (const key of Object.keys(assetChecks) as AssetCheck[]) {
      if (matchesAssetCheck(item, key, now)) result[key]++;
    }
  }
  return result;
}
