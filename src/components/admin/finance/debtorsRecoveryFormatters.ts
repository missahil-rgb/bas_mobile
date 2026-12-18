// Breadcrumb: bas_mobile/src/components/admin/finance/debtorsRecoveryFormatters.ts

export const formatInrCurrency = (val?: number | null): string => {
  const num = Number(val || 0);
  if (!Number.isFinite(num)) return '₹0';
  return '₹' + num.toLocaleString('en-IN', { maximumFractionDigits: 0 });
};

export const formatCompactInr = (val?: number | null): string => {
  const num = Number(val || 0);
  if (!Number.isFinite(num)) return '₹0';
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  if (abs >= 10000000) return `${sign}₹${(abs / 10000000).toFixed(2)} Cr`;
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(2)} L`;
  if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(1)}K`;
  return `${sign}₹${abs.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
};

export const formatShortDate = (dateStr?: string | null): string => {
  if (!dateStr) return 'No Date';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const formatDateTimeShort = (dateStr?: string | null): string => {
  if (!dateStr) return 'Never';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const toIsoDateInput = (dateStr?: string | null): string => {
  if (!dateStr) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const isDateTodayOrPast = (dateStr?: string | null): { isToday: boolean; isPast: boolean } => {
  if (!dateStr) return { isToday: false, isPast: false };
  const target = new Date(dateStr);
  if (isNaN(target.getTime())) return { isToday: false, isPast: false };
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const endOfToday = startOfToday + 24 * 60 * 60 * 1000 - 1;
  const t = target.getTime();
  return {
    isToday: t >= startOfToday && t <= endOfToday,
    isPast: t < startOfToday,
  };
};
