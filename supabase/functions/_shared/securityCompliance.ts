/**
 * SECURITY COMPLIANCE: Automated checks to prevent regression of security fixes
 */

export interface SecurityViolation {
  file: string;
  line: number;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  issue: string;
  recommendation: string;
}

/**
 * Scan for insecure wildcard CORS patterns
 */
export const detectWildcardCors = (fileContent: string, fileName: string): SecurityViolation[] => {
  const violations: SecurityViolation[] = [];
  const lines = fileContent.split('\n');
  
  lines.forEach((line, index) => {
    if (line.includes("'Access-Control-Allow-Origin': '*'") || 
        line.includes('"Access-Control-Allow-Origin": "*"')) {
      violations.push({
        file: fileName,
        line: index + 1,
        severity: 'CRITICAL',
        issue: 'Wildcard CORS detected - allows any origin',
        recommendation: 'Replace with getSecureCorsHeaders() from _shared/corsSecure.ts'
      });
    }
  });
  
  return violations;
};

/**
 * Check for missing security headers middleware
 */
export const checkSecurityHeaders = (fileContent: string, fileName: string): SecurityViolation[] => {
  const violations: SecurityViolation[] = [];
  
  if (!fileContent.includes('SecurityHeadersMiddleware') && 
      !fileContent.includes('getSecureCorsHeaders')) {
    violations.push({
      file: fileName,
      line: 1,
      severity: 'HIGH',
      issue: 'Missing security headers implementation',
      recommendation: 'Import and use SecurityHeadersMiddleware.applyHeaders()'
    });
  }
  
  return violations;
};

/**
 * Run comprehensive security scan on edge function
 */
export const scanFunction = (fileContent: string, fileName: string): SecurityViolation[] => {
  return [
    ...detectWildcardCors(fileContent, fileName),
    ...checkSecurityHeaders(fileContent, fileName)
  ];
};

/**
 * REGRESSION PREVENTION: Auto-fix detected wildcard CORS
 */
export const autoFixWildcardCors = (fileContent: string): string => {
  return fileContent.replace(
    /'Access-Control-Allow-Origin':\s*'\*'/g,
    "'Access-Control-Allow-Origin': getSecureCorsHeaders(req.headers.get('origin')).['Access-Control-Allow-Origin']"
  ).replace(
    /"Access-Control-Allow-Origin":\s*"\*"/g,
    '"Access-Control-Allow-Origin": getSecureCorsHeaders(req.headers.get("origin")).["Access-Control-Allow-Origin"]'
  );
};

/**
 * REGRESSION PREVENTION: Add required imports if missing
 */
export const ensureSecurityImports = (fileContent: string): string => {
  if (!fileContent.includes('getSecureCorsHeaders')) {
    const importLine = "import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';\n";
    if (fileContent.includes('import {')) {
      return fileContent.replace(/import\s+{[^}]*}\s+from[^;]+;/, match => match + '\n' + importLine);
    } else {
      return importLine + fileContent;
    }
  }
  return fileContent;
};