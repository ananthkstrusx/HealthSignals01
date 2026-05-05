export interface EMSUnit {
  id: string;
  ambulanceId: string;
  incidentId: string;
  patientTempId: string;
  condition: string;
  eta: string;
  status: 'en-route' | 'arriving' | 'arrived' | 'transferring';
  riskScore: number;
  ecgAlert: boolean;
  vitals: {
    heartRate: number;
    spo2: number;
    bloodPressure: string;
    respiratoryRate: number;
  };
  timestamp: string;
}

export const mockEMSUnits: EMSUnit[] = [
  {
    id: '1', ambulanceId: 'AMB-7', incidentId: 'INC-20260316-042', patientTempId: 'EMS-T-9921',
    condition: 'STEMI - Chest Pain', eta: '4 min', status: 'arriving', riskScore: 92, ecgAlert: true,
    vitals: { heartRate: 112, spo2: 94, bloodPressure: '88/52', respiratoryRate: 24 },
    timestamp: '2026-03-16T14:20:00Z',
  },
  {
    id: '2', ambulanceId: 'AMB-12', incidentId: 'INC-20260316-043', patientTempId: 'EMS-T-9922',
    condition: 'Respiratory Distress', eta: '11 min', status: 'en-route', riskScore: 78, ecgAlert: false,
    vitals: { heartRate: 98, spo2: 89, bloodPressure: '142/88', respiratoryRate: 32 },
    timestamp: '2026-03-16T14:18:00Z',
  },
  {
    id: '3', ambulanceId: 'AMB-3', incidentId: 'INC-20260316-041', patientTempId: 'EMS-T-9920',
    condition: 'Trauma - MVA', eta: '—', status: 'arrived', riskScore: 65, ecgAlert: false,
    vitals: { heartRate: 88, spo2: 97, bloodPressure: '118/72', respiratoryRate: 18 },
    timestamp: '2026-03-16T14:10:00Z',
  },
  {
    id: '4', ambulanceId: 'AMB-19', incidentId: 'INC-20260316-044', patientTempId: 'EMS-T-9923',
    condition: 'Stroke - Right Hemiparesis', eta: '18 min', status: 'en-route', riskScore: 85, ecgAlert: false,
    vitals: { heartRate: 76, spo2: 96, bloodPressure: '178/98', respiratoryRate: 16 },
    timestamp: '2026-03-16T14:22:00Z',
  },
];
