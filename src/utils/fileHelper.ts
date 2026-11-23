export const PROD_SERVER_ORIGIN = 'https://finwellgrowth.cloud';

/**
 * Builds the primary file URL pointing to the active backend API.
 * In development, points to the local backend (which automatically caches from production).
 */
export const buildFileUrl = (
  relativePath?: string | null,
  apiUrl?: string
): string | null => {
  if (!relativePath || typeof relativePath !== 'string') return null;
  if (
    relativePath.startsWith('http://') ||
    relativePath.startsWith('https://') ||
    relativePath.startsWith('blob:') ||
    relativePath.startsWith('data:') ||
    relativePath.startsWith('file://') ||
    relativePath.startsWith('content://')
  ) {
    return relativePath;
  }
  const base = apiUrl ? apiUrl.replace(/\/api\/?$/, '') : PROD_SERVER_ORIGIN;
  let clean = relativePath.replace(/\\/g, '/').trim().replace(/^\/+/, '');
  if (clean.startsWith('uploads/')) {
    clean = clean.substring('uploads/'.length);
  }
  clean = clean.replace(/^\/+/, '');
  return `${base}/uploads/${clean}`;
};

/**
 * Directly points to the production file storage on https://finwellgrowth.cloud.
 * Used as a zero-latency fallback when running locally and files exist only in production.
 */
export const getProductionFileUrl = (
  relativePath?: string | null
): string | null => {
  if (!relativePath || typeof relativePath !== 'string') return null;
  if (
    relativePath.startsWith('http://') ||
    relativePath.startsWith('https://') ||
    relativePath.startsWith('blob:') ||
    relativePath.startsWith('data:') ||
    relativePath.startsWith('file://') ||
    relativePath.startsWith('content://')
  ) {
    return relativePath;
  }
  let clean = relativePath.replace(/\\/g, '/').trim().replace(/^\/+/, '');
  if (clean.startsWith('uploads/')) {
    clean = clean.substring('uploads/'.length);
  }
  clean = clean.replace(/^\/+/, '');
  return `${PROD_SERVER_ORIGIN}/uploads/${clean}`;
};
