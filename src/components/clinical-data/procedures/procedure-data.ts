export interface StandardProcedure {
  category: string;
  name: string;
  code: string;
  description?: string;
}

export const standardProcedures: StandardProcedure[] = [
  // Diagnostic Procedures
  { category: 'Diagnostic', name: 'Blood Draw (Phlebotomy)', code: '30233N1', description: 'Drainage of peripheral vein' },
  { category: 'Diagnostic', name: 'Electrocardiogram (ECG / EKG)', code: '5A1221D', description: 'Performance of heart electrical activity' },
  { category: 'Diagnostic', name: 'Chest X-Ray', code: 'BW210ZZ', description: 'Fluoroscopy of chest' },
  { category: 'Diagnostic', name: 'Ultrasound (Abdominal)', code: 'B368ZZZ', description: 'Ultrasound of abdominal cavity' },
  { category: 'Diagnostic', name: 'Colonoscopy', code: '0DJ08ZZ', description: 'Inspection of large intestine' },
  { category: 'Diagnostic', name: 'Mammography', code: 'B221ZZZ', description: 'X-ray mammography' },
  { category: 'Diagnostic', name: 'Skin Biopsy', code: '0HB6XZX', description: 'Excision of skin, external' },
  { category: 'Diagnostic', name: 'Spirometry', code: '5A0921D', description: 'Performance of respiratory function' },
  { category: 'Diagnostic', name: 'Lumbar Puncture', code: '006M3ZZ', description: 'Drainage of spinal canal' },
  { category: 'Diagnostic', name: 'Upper GI Endoscopy', code: '0DJD8ZZ', description: 'Inspection of esophagus' },
  { category: 'Diagnostic', name: 'MRI Brain', code: 'B030ZZZ', description: 'MRI of brain' },
  { category: 'Diagnostic', name: 'CT Chest', code: 'B210YZZ', description: 'CT scan of chest' },
  { category: 'Diagnostic', name: 'EEG', code: '4A1BXZZ', description: 'Measurement of brain electrical activity' },
  
  // Therapeutic Procedures
  { category: 'Therapeutic', name: 'IV Line Placement', code: '3E0M3TZ', description: 'Introduction of infusion device into peripheral vein' },
  { category: 'Therapeutic', name: 'Wound Dressing', code: '0HR90JZ', description: 'Repair of skin, external' },
  { category: 'Therapeutic', name: 'Physical Therapy', code: '97110', description: 'Therapeutic exercises' },
  { category: 'Therapeutic', name: 'Occupational Therapy', code: '97530', description: 'Therapeutic activities' },
  { category: 'Therapeutic', name: 'Chemotherapy Administration', code: '3E03305', description: 'Introduction of chemotherapy into peripheral vein' },
  { category: 'Therapeutic', name: 'Hemodialysis', code: '5A1D00Z', description: 'Performance of hemodialysis' },
  { category: 'Therapeutic', name: 'Radiation Therapy', code: 'D021ZZZ', description: 'Radiation therapy, whole body or site-specific' },
  { category: 'Therapeutic', name: 'Joint Injection', code: '3E0P3GC', description: 'Introduction of medication into joint' },
  { category: 'Therapeutic', name: 'Nebulizer Treatment', code: '5A09357', description: 'Performance of respiratory therapy' },
  { category: 'Therapeutic', name: 'Blood Transfusion', code: '30233N1', description: 'Transfusion of blood products' },
  
  // Surgical Procedures
  { category: 'Surgical', name: 'Appendectomy', code: '0DTJ0ZZ', description: 'Resection of appendix' },
  { category: 'Surgical', name: 'Cesarean Section', code: '10D00Z0', description: 'Delivery via cesarean' },
  { category: 'Surgical', name: 'CABG (Coronary Artery Bypass Graft)', code: '021009W', description: 'Bypass of coronary artery' },
  { category: 'Surgical', name: 'Hip Replacement', code: '0SR90J9', description: 'Replacement of hip joint' },
  { category: 'Surgical', name: 'Knee Arthroscopy', code: '0SRC0J9', description: 'Inspection of knee joint' },
  { category: 'Surgical', name: 'Cataract Surgery', code: '08RJ3ZZ', description: 'Extraction of lens' },
  { category: 'Surgical', name: 'Tonsillectomy', code: '0CTPXZZ', description: 'Excision of tonsils' },
  { category: 'Surgical', name: 'Hernia Repair (Inguinal)', code: '0YQF0ZZ', description: 'Repair of inguinal region' },
  { category: 'Surgical', name: 'Cholecystectomy', code: '0FT44ZZ', description: 'Removal of gallbladder' },
  { category: 'Surgical', name: 'Mastectomy', code: '0HTV0ZZ', description: 'Resection of breast' },
  
  // Emergency Procedures
  { category: 'Emergency', name: 'CPR', code: '5A12012', description: 'Performance of cardiac massage' },
  { category: 'Emergency', name: 'Intubation', code: '0BH17EZ', description: 'Insertion of endotracheal tube' },
  { category: 'Emergency', name: 'Chest Tube Insertion', code: '0W9F3ZZ', description: 'Insertion of drainage device into pleural cavity' },
  { category: 'Emergency', name: 'Defibrillation', code: '5A1221D', description: 'Cardiac defibrillation' },
  { category: 'Emergency', name: 'Emergency Tracheostomy', code: '0B110F4', description: 'Creation of tracheostomy' },
  
  // Imaging Procedures
  { category: 'Imaging', name: 'X-Ray (Chest)', code: 'BW210ZZ', description: 'Chest fluoroscopy' },
  { category: 'Imaging', name: 'X-Ray (Extremities)', code: 'BW230ZZ', description: 'Extremity X-ray' },
  { category: 'Imaging', name: 'MRI (Brain)', code: 'B030ZZZ', description: 'Brain MRI' },
  { category: 'Imaging', name: 'MRI (Spine)', code: 'B230ZZZ', description: 'Spine MRI' },
  { category: 'Imaging', name: 'CT Scan (Head)', code: 'B310ZZZ', description: 'Head CT' },
  { category: 'Imaging', name: 'CT Scan (Chest)', code: 'B210YZZ', description: 'Chest CT' },
  
  // Preventive Procedures
  { category: 'Preventive', name: 'Vaccination (Influenza)', code: '90658', description: 'Influenza vaccine' },
  { category: 'Preventive', name: 'Vaccination (COVID-19)', code: '91300', description: 'COVID-19 vaccine' },
  { category: 'Preventive', name: 'Pap Smear', code: 'BW31ZZZ', description: 'Cervical cytology' },
  { category: 'Preventive', name: 'Mammogram Screening', code: 'B221ZZZ', description: 'Mammogram' },
  { category: 'Preventive', name: 'Colonoscopy Screening', code: '0DJ08ZZ', description: 'Large intestine inspection' },
  { category: 'Preventive', name: 'Bone Density Test (DEXA)', code: 'BW030ZZ', description: 'Bone density scan' },
  
  // Other Procedures
  { category: 'Other', name: 'Allergy Testing (Skin Prick)', code: '95004', description: 'Skin prick allergen testing' },
  { category: 'Other', name: 'Urinary Catheterization', code: '0T9B30Z', description: 'Insertion of urinary catheter' },
  { category: 'Other', name: 'Pacemaker Insertion', code: '0JH604Z', description: 'Insertion of pacemaker device' }
];

export const procedureCategories = [...new Set(standardProcedures.map(procedure => procedure.category))];

export type ProcedureStatus = 'Completed' | 'Scheduled' | 'Canceled' | 'In Progress';
