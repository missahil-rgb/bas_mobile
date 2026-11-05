export const buildFileUrl = (
  relativePath?: string | null,
  apiUrl?: string
): string | null => {
  if (!relativePath) return null;
  if (
    relativePath.startsWith('http://') ||
    relativePath.startsWith('https://') ||
    relativePath.startsWith('blob:') ||
    relativePath.startsWith('data:')
  ) {
    return relativePath;
  }
  const base = apiUrl ? apiUrl.replace(/\/api\/?$/, '') : '';
  let clean = relativePath.replace(/^\/+/, '');
  if (clean.startsWith('uploads/')) {
    clean = clean.substring('uploads/'.length);
  }
  return `${base}/uploads/${clean}`;
};
