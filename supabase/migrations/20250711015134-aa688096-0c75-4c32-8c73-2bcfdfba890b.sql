
-- Create table for synthetic document training data
CREATE TABLE public.synthetic_document_training_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  country TEXT NOT NULL CHECK (country IN ('United States', 'Canada', 'United Kingdom', 'India', 'Malaysia', 'Singapore', 'Indonesia', 'China')),
  document_type TEXT NOT NULL CHECK (document_type IN ('lab_report', 'prescription', 'medical_record', 'imaging_report', 'vaccination_record', 'discharge_summary', 'consultation_notes')),
  synthetic_content JSONB NOT NULL DEFAULT '{}',
  ocr_text TEXT NOT NULL,
  extracted_entities JSONB NOT NULL DEFAULT '{}',
  training_metadata JSONB NOT NULL DEFAULT '{}',
  confidence_score NUMERIC DEFAULT 0.95,
  language_code TEXT DEFAULT 'en',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.synthetic_document_training_data ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view all synthetic training data" 
  ON public.synthetic_document_training_data 
  FOR SELECT 
  USING (true);

CREATE POLICY "Super users can manage synthetic training data" 
  ON public.synthetic_document_training_data 
  FOR ALL 
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role = 'super_user'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role = 'super_user'
    )
  );

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION public.update_synthetic_document_training_data_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_synthetic_document_training_data_updated_at
  BEFORE UPDATE ON public.synthetic_document_training_data
  FOR EACH ROW
  EXECUTE FUNCTION public.update_synthetic_document_training_data_updated_at();

-- Insert sample synthetic data for each country
INSERT INTO public.synthetic_document_training_data (user_id, country, document_type, synthetic_content, ocr_text, extracted_entities, training_metadata) 
VALUES 
-- United States
(gen_random_uuid(), 'United States', 'lab_report', 
 '{"patient_name": "John Smith", "dob": "1985-03-15", "test_date": "2024-01-15"}',
 'MERCY GENERAL HOSPITAL\nLABORATORY REPORT\nPatient: John Smith\nDOB: 03/15/1985\nTest Date: 01/15/2024\nGlucose: 95 mg/dL\nCholesterol: 180 mg/dL',
 '{"patient_name": "John Smith", "dob": "1985-03-15", "glucose": 95, "cholesterol": 180}',
 '{"source_hospital": "Mercy General Hospital", "region": "North America"}'),

-- Canada
(gen_random_uuid(), 'Canada', 'prescription',
 '{"patient_name": "Sarah Johnson", "medication": "Metformin", "dosage": "500mg"}',
 'TORONTO GENERAL HOSPITAL\nPRESCRIPTION\nPatient: Sarah Johnson\nMedication: Metformin 500mg\nQuantity: 30 tablets\nDirections: Take twice daily with meals',
 '{"patient_name": "Sarah Johnson", "medication": "Metformin", "dosage": "500mg", "quantity": 30}',
 '{"source_hospital": "Toronto General Hospital", "region": "North America"}'),

-- United Kingdom
(gen_random_uuid(), 'United Kingdom', 'medical_record',
 '{"patient_name": "James Wilson", "condition": "Hypertension", "bp": "140/90"}',
 'NHS TRUST HOSPITAL\nMEDICAL RECORD\nPatient: James Wilson\nCondition: Essential Hypertension\nBlood Pressure: 140/90 mmHg\nRecommendations: Lifestyle modifications',
 '{"patient_name": "James Wilson", "condition": "Hypertension", "systolic_bp": 140, "diastolic_bp": 90}',
 '{"source_hospital": "NHS Trust Hospital", "region": "Europe"}'),

-- India
(gen_random_uuid(), 'India', 'lab_report',
 '{"patient_name": "Priya Sharma", "hba1c": "6.2", "creatinine": "0.9"}',
 'APOLLO HOSPITALS\nपैथोलॉजी रिपोर्ट\nPatient Name: Priya Sharma\nHbA1c: 6.2%\nSerum Creatinine: 0.9 mg/dL\nUrea: 25 mg/dL',
 '{"patient_name": "Priya Sharma", "hba1c": 6.2, "creatinine": 0.9, "urea": 25}',
 '{"source_hospital": "Apollo Hospitals", "region": "Asia", "has_multilingual": true}'),

-- Malaysia
(gen_random_uuid(), 'Malaysia', 'vaccination_record',
 '{"patient_name": "Ahmad Rahman", "vaccine": "COVID-19", "date": "2024-01-10"}',
 'HOSPITAL KUALA LUMPUR\nREKOD VAKSINASI\nPatient: Ahmad Rahman\nVaccine: COVID-19 (Pfizer)\nDate: 10/01/2024\nBatch: PF123456',
 '{"patient_name": "Ahmad Rahman", "vaccine": "COVID-19", "manufacturer": "Pfizer", "batch": "PF123456"}',
 '{"source_hospital": "Hospital Kuala Lumpur", "region": "Southeast Asia"}'),

-- Singapore
(gen_random_uuid(), 'Singapore', 'imaging_report',
 '{"patient_name": "Li Wei", "scan_type": "Chest X-Ray", "findings": "Normal"}',
 'SINGAPORE GENERAL HOSPITAL\nRADIOLOGY REPORT\nPatient: Li Wei\nExamination: Chest X-Ray\nFindings: Lungs are clear. No acute cardiopulmonary abnormality.\nImpression: Normal chest radiograph',
 '{"patient_name": "Li Wei", "scan_type": "Chest X-Ray", "findings": "Normal", "impression": "Normal chest radiograph"}',
 '{"source_hospital": "Singapore General Hospital", "region": "Southeast Asia"}'),

-- Indonesia
(gen_random_uuid(), 'Indonesia', 'discharge_summary',
 '{"patient_name": "Sari Indira", "admission_date": "2024-01-05", "discharge_date": "2024-01-08"}',
 'RUMAH SAKIT CIPTO MANGUNKUSUMO\nRINGKASAN PULANG\nNama Pasien: Sari Indira\nTanggal Masuk: 05/01/2024\nTanggal Keluar: 08/01/2024\nDiagnosis: Gastritis Akut',
 '{"patient_name": "Sari Indira", "admission_date": "2024-01-05", "discharge_date": "2024-01-08", "diagnosis": "Gastritis Akut"}',
 '{"source_hospital": "RS Cipto Mangunkusumo", "region": "Southeast Asia", "has_multilingual": true}'),

-- China
(gen_random_uuid(), 'China', 'consultation_notes',
 '{"patient_name": "Zhang Ming", "chief_complaint": "Headache", "duration": "3 days"}',
 '北京协和医院\n门诊记录\n患者姓名: Zhang Ming (张明)\n主诉: Headache for 3 days\n体检: Blood pressure 130/80 mmHg\n诊断: Tension headache\n处方: Rest and hydration',
 '{"patient_name": "Zhang Ming", "chief_complaint": "Headache", "duration": "3 days", "bp": "130/80", "diagnosis": "Tension headache"}',
 '{"source_hospital": "Beijing Union Medical College Hospital", "region": "East Asia", "has_multilingual": true}');
