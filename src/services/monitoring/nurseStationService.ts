export interface NurseStationPatient {
  id: string;
  name: string;
  bed: string;
  ward: string;
  riskScore: number;
  alertsCount: number;
  status: 'stable' | 'attention' | 'critical' | 'discharged';
  primaryDx: string;
  lastVitals: string;
}

export const mockNurseStationPatients: NurseStationPatient[] = [
  { id: 'P-1042', name: 'James Robertson', bed: 'ICU-4A', ward: 'ICU', riskScore: 87, alertsCount: 3, status: 'critical', primaryDx: 'Sepsis', lastVitals: '1 min ago' },
  { id: 'P-2087', name: 'Maria Santos', bed: 'ICU-2B', ward: 'ICU', riskScore: 72, alertsCount: 1, status: 'attention', primaryDx: 'Post-op CABG', lastVitals: '2 min ago' },
  { id: 'P-3011', name: 'Ahmad Hassan', bed: 'CCU-1A', ward: 'CCU', riskScore: 68, alertsCount: 2, status: 'attention', primaryDx: 'Acute MI', lastVitals: '30s ago' },
  { id: 'P-4055', name: 'Lisa Chen', bed: 'MED-12', ward: 'Medical', riskScore: 34, alertsCount: 0, status: 'stable', primaryDx: 'Pneumonia', lastVitals: '5 min ago' },
  { id: 'P-5023', name: 'Robert Williams', bed: 'MED-8', ward: 'Medical', riskScore: 28, alertsCount: 0, status: 'stable', primaryDx: 'CHF Exacerbation', lastVitals: '3 min ago' },
  { id: 'P-6099', name: 'Elena Petrova', bed: 'SURG-3', ward: 'Surgical', riskScore: 45, alertsCount: 1, status: 'attention', primaryDx: 'Post-op Hip Replacement', lastVitals: '4 min ago' },
];

export interface UnitOverview {
  ward: string;
  totalBeds: number;
  occupied: number;
  criticalCount: number;
  alertsCount: number;
}

export const mockUnitOverview: UnitOverview[] = [
  { ward: 'ICU', totalBeds: 12, occupied: 10, criticalCount: 3, alertsCount: 7 },
  { ward: 'CCU', totalBeds: 8, occupied: 6, criticalCount: 1, alertsCount: 4 },
  { ward: 'Medical', totalBeds: 32, occupied: 24, criticalCount: 0, alertsCount: 2 },
  { ward: 'Surgical', totalBeds: 20, occupied: 14, criticalCount: 1, alertsCount: 3 },
];
