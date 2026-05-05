/**
 * SECURITY FIX: Secure CORS headers for edge functions
 */

const getAllowedOrigins = (): string[] => {
  const origins = [
    'https://lovable.dev',
    'https://lovable.app',
    'https://smartforecura.forecura.ai',
    // Capacitor native app origins
    'capacitor://localhost',  // iOS Capacitor
    'ionic://localhost',      // Ionic alternative
  ];
  
  // Add localhost and Lovable preview domains
  origins.push(
    'http://localhost:3000', 
    'http://localhost:5173',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:5173',
    'http://localhost'        // Android WebView
  );
  
  return origins;
};

/**
 * Check if origin is a valid subdomain of a base domain
 * Uses regex with anchors to prevent subdomain hijacking attacks
 */
const isValidSubdomain = (origin: string, baseDomain: string): boolean => {
  // Escape dots in domain name and create regex for exact subdomain matching
  const escapedDomain = baseDomain.replace(/\./g, '\\.');
  // Match https://, http://, capacitor://, or ionic:// schemes with optional subdomains
  const regex = new RegExp(`^(https?|capacitor|ionic)://([a-z0-9-]+\\.)?${escapedDomain}(:[0-9]+)?$`, 'i');
  return regex.test(origin);
};

export const getSecureCorsHeaders = (origin?: string): Record<string, string> => {
  const allowedOrigins = getAllowedOrigins();
  
  // SECURITY FIX: Use proper subdomain validation instead of .includes()
  // to prevent subdomain hijacking attacks like "evil-lovable.dev.attacker.com"
  // Also allow null origin for native WebViews (Capacitor apps sometimes send this)
  const isOriginAllowed = origin && (
    origin === 'null' || // Native WebViews sometimes send null origin
    allowedOrigins.includes(origin) || 
    isValidSubdomain(origin, 'lovable.dev') ||
    isValidSubdomain(origin, 'lovable.app') ||
    isValidSubdomain(origin, 'lovableproject.com') ||
    isValidSubdomain(origin, 'gptengineer.app') ||
    isValidSubdomain(origin, 'forecura.ai') ||
    isValidSubdomain(origin, 'localhost')
  );
  
  // SECURITY: Reject unrecognized origins instead of wildcard fallback
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
    // Security headers
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin'
  };
  
  // Only set Access-Control-Allow-Origin for recognized origins
  if (isOriginAllowed && origin) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Credentials'] = 'true';
  }
  
  return headers;
};

// Deprecated - use getSecureCorsHeaders instead
export const corsSecureHeaders = getSecureCorsHeaders();

export const validateOrigin = (origin: string | null): boolean => {
  if (!origin) return false;
  const allowedOrigins = getAllowedOrigins();
  return allowedOrigins.includes(origin);
};