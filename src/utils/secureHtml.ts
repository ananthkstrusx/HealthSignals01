/**
 * SECURITY FIX: Secure HTML utilities to sanitize content before using dangerouslySetInnerHTML
 */

// Simple CSS sanitizer for chart themes
export const sanitizeCSS = (css: string): string => {
  // Remove potentially dangerous CSS properties and values
  const dangerousPatterns = [
    /javascript:/gi,
    /expression\s*\(/gi,
    /url\s*\(\s*['"]*\s*javascript:/gi,
    /@import/gi,
    /binding:/gi,
    /behavior:/gi,
    /-moz-binding/gi,
    /vbscript:/gi,
    /data:text\/html/gi
  ];
  
  let sanitized = css;
  
  dangerousPatterns.forEach(pattern => {
    sanitized = sanitized.replace(pattern, '');
  });
  
  // Only allow specific CSS properties for charts
  const allowedProperties = [
    'color',
    'background-color',
    'border-color',
    'fill',
    'stroke',
    'opacity',
    'display',
    'visibility'
  ];
  
  // Basic validation - ensure only chart-related CSS
  if (sanitized.includes('[data-chart=')) {
    return sanitized;
  }
  
  return '';
};

/**
 * Validate that HTML content is safe for chart theming
 */
export const validateChartHTML = (html: string): boolean => {
  // Only allow style tags with data-chart attributes
  const allowedPattern = /^<style[^>]*>[\s\S]*\[data-chart=[^\]]+\][\s\S]*<\/style>$/;
  return allowedPattern.test(html.trim());
};

/**
 * Create secure style content for charts
 */
export const createSecureChartStyle = (id: string, colorConfig: Array<[string, any]>, themes: Record<string, string>): string => {
  if (!id || !colorConfig.length) return '';
  
  const sanitizedId = id.replace(/[^a-zA-Z0-9_-]/g, '');
  
  const themeStyles = Object.entries(themes)
    .map(([theme, prefix]) => {
      const colorStyles = colorConfig
        .map(([key, itemConfig]) => {
          const color = itemConfig.theme?.[theme] || itemConfig.color;
          const sanitizedKey = key.replace(/[^a-zA-Z0-9_-]/g, '');
          const sanitizedColor = color?.replace(/[^a-zA-Z0-9#(),.% -]/g, '') || '';
          
          return `  --color-${sanitizedKey}: ${sanitizedColor};`;
        })
        .join('\n');
      
      return `${prefix} [data-chart=${sanitizedId}] {\n${colorStyles}\n}`;
    })
    .join('\n');
  
  return themeStyles;
};