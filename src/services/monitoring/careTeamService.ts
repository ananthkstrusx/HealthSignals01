export type CareRole = 'doctor' | 'nurse' | 'respiratory_therapist' | 'cardiologist' | 'admin';

export interface CareTeamMember {
  id: string;
  name: string;
  role: CareRole;
  department: string;
  onDuty: boolean;
}

export interface PatientCareTeam {
  patientId: string;
  patientName: string;
  bed: string;
  members: CareTeamMember[];
}

export const mockCareTeams: PatientCareTeam[] = [
  {
    patientId: 'P-1042', patientName: 'James Robertson', bed: 'ICU-4A',
    members: [
      { id: 'D-1', name: 'Dr. Sarah Patel', role: 'doctor', department: 'Critical Care', onDuty: true },
      { id: 'N-1', name: 'Maria Gomez, RN', role: 'nurse', department: 'ICU', onDuty: true },
      { id: 'RT-1', name: 'Kevin Okafor, RT', role: 'respiratory_therapist', department: 'Respiratory', onDuty: true },
    ],
  },
  {
    patientId: 'P-3011', patientName: 'Ahmad Hassan', bed: 'CCU-1A',
    members: [
      { id: 'C-1', name: 'Dr. Michael Torres', role: 'cardiologist', department: 'Cardiology', onDuty: true },
      { id: 'N-2', name: 'Aisha Bello, RN', role: 'nurse', department: 'CCU', onDuty: true },
    ],
  },
  {
    patientId: 'P-4055', patientName: 'Lisa Chen', bed: 'MED-12',
    members: [
      { id: 'D-2', name: 'Dr. Jonathan Reed', role: 'doctor', department: 'Internal Medicine', onDuty: false },
      { id: 'N-3', name: 'Emily Park, RN', role: 'nurse', department: 'Medical', onDuty: true },
    ],
  },
];

export const ROLE_COLORS: Record<CareRole, string> = {
  doctor: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  nurse: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  respiratory_therapist: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
  cardiologist: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
  admin: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300',
};
