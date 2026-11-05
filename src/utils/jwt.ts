export interface JwtPayload {
  userId?: string;
  username?: string;
  email?: string;
  roles?: string[];
  portalGroups?: string[];
  capabilities?: string[];
  exp?: number;
  iat?: number;
  [key: string]: any;
}

export function decodeJwt(token: string): JwtPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    let base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4) {
      base64 += '=';
    }

    // Decode base64 across environments
    let jsonString: string;
    if (typeof atob === 'function') {
      jsonString = decodeURIComponent(
        escape(atob(base64))
      );
    } else {
      const globalBuffer = (globalThis as any).Buffer;
      if (globalBuffer) {
        jsonString = globalBuffer.from(base64, 'base64').toString('utf8');
      } else {
        jsonString = atob(base64);
      }
    }

    return JSON.parse(jsonString);
  } catch (err) {
    try {
      // Fallback simple base64 decode
      const parts = token.split('.');
      const raw = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'));
      return JSON.parse(raw);
    } catch {
      console.warn('Failed to decode JWT token', err);
      return null;
    }
  }
}
