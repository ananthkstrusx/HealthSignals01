export interface HospitalStats {
  totalPatients: number;
  icuBeds: { total: number; occupied: number };
  activeAlerts: number;
  aiUptime: number;
  incomingEMS: number;
  dischargesPlanned: number;
}

export const mockHospitalStats: HospitalStats = {
  totalPatients: 54,
  icuBeds: { total: 12, occupied: 10 },
  activeAlerts: 16,
  aiUptime: 99.7,
  incomingEMS: 2,
  dischargesPlanned: 6,
};

export interface WardCard {
  ward: string;
  patients: number;
  capacity: number;
  criticalAlerts: number;
  riskLevel: 'low' | 'moderate' | 'high' | 'critical';
}

export const mockWards: WardCard[] = [
  { ward: 'ICU', patients: 10, capacity: 12, criticalAlerts: 3, riskLevel: 'high' },
  { ward: 'CCU', patients: 6, capacity: 8, criticalAlerts: 1, riskLevel: 'moderate' },
  { ward: 'Medical', patients: 24, capacity: 32, criticalAlerts: 0, riskLevel: 'low' },
  { ward: 'Surgical', patients: 14, capacity: 20, criticalAlerts: 1, riskLevel: 'moderate' },
  { ward: 'ER', patients: 8, capacity: 15, criticalAlerts: 2, riskLevel: 'high' },
  { ward: 'NICU', patients: 5, capacity: 8, criticalAlerts: 0, riskLevel: 'low' },
  { ward: 'Oncology', patients: 12, capacity: 16, criticalAlerts: 0, riskLevel: 'low' },
  { ward: 'Rehab', patients: 9, capacity: 12, criticalAlerts: 0, riskLevel: 'low' },
];
