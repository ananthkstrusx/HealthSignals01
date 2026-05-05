export interface MedicationCompliance {
  id: string;
  user_id: string;
  medication_name: string;
  medication_dosage: string;
  scheduled_time: string;
  taken_at: string;
  confirmed_by: string;
  notes?: string;
  created_at: string;
}

export const medicationComplianceService = {
  async recordCompliance(data: {
    userId: string;
    medicationName: string;
    medicationDosage: string;
    scheduledTime: string;
    notes?: string;
  }): Promise<MedicationCompliance> {
    // Store compliance in encrypted localStorage
    const compliance: MedicationCompliance = {
      id: `compliance_${Date.now()}`,
      user_id: data.userId,
      medication_name: data.medicationName,
      medication_dosage: data.medicationDosage,
      scheduled_time: data.scheduledTime,
      taken_at: new Date().toISOString(),
      confirmed_by: 'self',
      notes: data.notes,
      created_at: new Date().toISOString(),
    };

    // Store in encrypted localStorage
    const { encryptedMedicalStorage } = await import('./encryptedMedicalStorage');
    const existingData = await encryptedMedicalStorage.getItem<MedicationCompliance[]>('medication_compliance');
    const complianceHistory = existingData || [];
    complianceHistory.push(compliance);
    await encryptedMedicalStorage.setItem('medication_compliance', complianceHistory, 'compliance');

    console.log('Medication compliance recorded:', compliance);
    return compliance;
  },

  async getComplianceHistory(userId: string, days: number = 30): Promise<MedicationCompliance[]> {
    try {
      const { encryptedMedicalStorage } = await import('./encryptedMedicalStorage');
      const complianceHistory = await encryptedMedicalStorage.getItem<MedicationCompliance[]>('medication_compliance') || [];
      
      const fromDate = new Date();
      fromDate.setDate(fromDate.getDate() - days);

      return complianceHistory
        .filter(c => c.user_id === userId && new Date(c.taken_at) >= fromDate)
        .sort((a, b) => new Date(b.taken_at).getTime() - new Date(a.taken_at).getTime());
    } catch (error) {
      console.error('Error fetching compliance history:', error);
      return [];
    }
  },

  getComplianceRate(userId: string, days: number = 7): number {
    const history = this.getComplianceHistory(userId, days);
    if (history.length === 0) return 100;

    // Calculate compliance rate based on expected medications per day
    return Math.round((history.length / (days * 4)) * 100); // Assuming 4 meds per day
  },
};
