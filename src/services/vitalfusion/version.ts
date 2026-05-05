/**
 * VitalFusion Version - DEPRECATED
 * 
 * This file is deprecated. Use AcuVital One pipeline.
 * Stub retained for backwards compatibility.
 * 
 * @deprecated
 */

export const VITALFUSION_VERSION = {
  core: '2.5.0-deprecated',
  build: '2025-01-26',
  codename: 'AcuVital One Migration',
  deprecated: true,
};

export const VITALFUSION_BUILD_DATE = '2025-01-26';
export const VITALFUSION_CODENAME = 'AcuVital One Migration';

export function getVersionInfo() {
  return {
    version: VITALFUSION_VERSION.core,
    buildDate: VITALFUSION_BUILD_DATE,
    codename: VITALFUSION_CODENAME,
    deprecated: true,
    migrateTo: 'AcuVital One',
  };
}
